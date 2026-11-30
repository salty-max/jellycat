import { cookieLocale, currentLocale, localeCookie, metaLocale, requestLocale, setLocale, useLocaleChoice } from "./locale";

test("a Cookie header names the language when it holds jc-lang=en or fr, and nothing otherwise", () => {
  expect(cookieLocale("jc-lang=fr")).toBe("fr");
  expect(cookieLocale("a=1; jc-lang=en; b=2")).toBe("en");
  expect(cookieLocale("jc-lang=de")).toBeNull();
  expect(cookieLocale("xjc-lang=fr")).toBeNull();
  expect(cookieLocale("")).toBeNull();
  expect(cookieLocale(null)).toBeNull();
});

test("a request is rendered in its cookie's language, else English: only the build's French pass sends one", () => {
  expect(requestLocale(new Request("http://localhost/", { headers: { Cookie: "jc-lang=fr" } }))).toBe("fr");
  expect(requestLocale(new Request("http://localhost/"))).toBe("en");
});

test("the cookie lasts a year, for the whole site, on the site's own navigations, over HTTPS where the page is", () => {
  expect(localeCookie("fr")).toBe("jc-lang=fr; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
  expect(localeCookie("en", false)).toBe("jc-lang=en; Path=/; Max-Age=31536000; SameSite=Lax");
});

test("the switch writes the cookie and the choice, which the page then follows over the language it was served in", () => {
  const written: string[] = [];
  const cookie = vi.spyOn(document, "cookie", "set").mockImplementation((value) => void written.push(value));
  document.documentElement.lang = "en";
  expect(currentLocale()).toBe("en");
  setLocale("fr");
  // jsdom's page is plain HTTP, so the cookie isn't marked Secure.
  expect(written).toEqual([localeCookie("fr", false)]);
  expect(useLocaleChoice.getState().chosen).toBe("fr");
  expect(currentLocale()).toBe("fr");
  cookie.mockRestore();
});

test("a route's meta describes the page in the root loader's language, or the switch's once it is used", () => {
  const matches = [{ id: "root", loaderData: { locale: "fr" } }, { id: "routes/home", loaderData: undefined }];
  expect(metaLocale(matches)).toBe("fr");
  expect(metaLocale([{ id: "root", loaderData: { locale: "xx" } }])).toBe("en");
  expect(metaLocale([])).toBe("en");
  useLocaleChoice.setState({ chosen: "en" });
  expect(metaLocale(matches)).toBe("en");
});

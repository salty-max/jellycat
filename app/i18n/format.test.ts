import { compareNames, formatDate, formatLogin, formatNumber } from "./format";

// A local date, so the test reads the same in any timezone.
const NOW = new Date(2026, 10, 30, 0, 34, 55);

test("numbers have their groups, the French with a no-break space VT323 draws (never the narrow one)", () => {
  expect(formatNumber(5000, "en")).toBe("5,000");
  expect(formatNumber(5000, "fr")).toBe("5\u00a0000");
  expect(formatNumber(65536, "fr")).not.toMatch(/\u202f/);
});

test("date prints the shell's English line, and in French what GNU date prints under fr_FR", () => {
  expect(formatDate(NOW, "en")).toBe("Mon Nov 30 2026 00:34:55");
  expect(formatDate(NOW, "fr")).toBe("lun. 30 nov. 2026 00:34:55");
});

test("the last login is to the minute", () => {
  expect(formatLogin(NOW, "en")).toBe("Mon Nov 30 2026 00:34");
  expect(formatLogin(NOW, "fr")).toBe("lun. 30 nov. 2026 00:34");
});

test("names sort in the language's order", () => {
  expect(["Outils", "écran", "Moteurs"].sort(compareNames("fr"))).toEqual(["écran", "Moteurs", "Outils"]);
});

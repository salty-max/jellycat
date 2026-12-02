import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { vi } from "vitest";
import { loadReadme } from "../../core/readme";
import { useSettings } from "../../core/settings";
import { LocaleContext, useLocaleChoice } from "../../i18n/locale";
import { settle } from "../../test-act";
import type { FullScreenSlot } from "./full-screen";
import { Shell, type ShellProps } from "./shell";

// The first load of a README chunk transforms it in jsdom: do it once, before the tests that read one.
beforeAll(() => loadReadme("hundo", "en"));

const prompt = (path = "~") => `guest@jellycat:${path}$ `;

function setup(props: ShellProps = {}) {
  const user = userEvent.setup();
  const view = render(<Shell {...props} />);
  const input = screen.getByLabelText("Terminal input");
  const log = screen.getByRole("log");
  const type = async (line: string) => {
    await user.click(input);
    await user.type(input, `${line}{Enter}`);
  };
  // A line that reads a README suspends on its chunk the first time (see settle): Enter goes through an awaited act.
  const typeSettled = async (line: string) => {
    await user.click(input);
    await user.type(input, line);
    await settle(() => fireEvent.keyDown(input, { key: "Enter" }));
  };
  return { user, input, log, type, typeSettled, ...view };
}

test("first paint is the welcome and the prompt, with a labelled input that has no focus", () => {
  const { input, log } = setup();
  expect(within(log).getByText(/Type help for the commands/)).toBeInTheDocument();
  expect(within(log).getByRole("button", { name: "open hundo" })).toBeInTheDocument();
  expect(input).not.toHaveFocus();
  expect(screen.getByText(/^guest@jellycat:~\$/)).toBeInTheDocument();
  expect(screen.getByText(/^\[jellycat\] 0:jsh\*$/)).toBeInTheDocument();
});

test("the clock is client-only: the server's markup has none, the client fills it in", async () => {
  expect(renderToString(<Shell />)).not.toMatch(/\d\d:\d\d/);
  setup();
  expect(await screen.findByText(/^\d\d:\d\d$/)).toBeInTheDocument();
});

test("a line is echoed with its prompt, and its names are links and buttons", async () => {
  const { log, type } = setup();
  await type("cd projects/web");
  await type("ls");
  expect(within(log).getByText(`${prompt()}cd projects/web`)).toBeInTheDocument();
  expect(within(log).getByText(`${prompt("~/projects/web")}ls`)).toBeInTheDocument();
  expect(within(log).getByRole("link", { name: "hundo/" })).toHaveAttribute("href", "/projects/hundo");
  expect(screen.getByText("~/projects/web")).toBeInTheDocument();
});

test("an unknown command prints the shell's message", async () => {
  const { log, type } = setup();
  await type("frobnicate");
  expect(within(log).getByText("jsh: frobnicate: command not found")).toBeInTheDocument();
});

test("pressing a command's name runs it, and the focus stays on the prompt", async () => {
  const { user, log, input } = setup();
  await user.click(input);
  await user.click(within(log).getByRole("button", { name: "tree" }));
  expect(within(log).getByText(`${prompt()}tree`)).toBeInTheDocument();
  expect(within(log).getByText("~/projects")).toBeInTheDocument();
  expect(input).toHaveFocus();
});

test("Tab completes a command, and lists names that share no more letters", async () => {
  const { user, input, log } = setup();
  await user.click(input);
  await user.type(input, "hel{Tab}");
  expect(input).toHaveValue("help ");
  await user.clear(input);
  await user.type(input, "c{Tab}");
  expect(within(log).getByText(/^cd\s+cat\s+crt\s+clear$/)).toBeInTheDocument();
});

test("Tab on an empty line, and Shift+Tab, move the focus: the keyboard can always leave the prompt", async () => {
  const { user, input } = setup();
  await user.click(input);
  await user.keyboard("{Tab}");
  expect(input).not.toHaveFocus();
  await user.click(input);
  await user.type(input, "hel");
  await user.keyboard("{Shift>}{Tab}{/Shift}");
  expect(input).not.toHaveFocus();
  expect(input).toHaveValue("hel");
});

test("↑ and ↓ walk the history", async () => {
  const { user, input, type } = setup();
  await type("pwd");
  await type("whoami");
  await user.keyboard("{ArrowUp}");
  expect(input).toHaveValue("whoami");
  await user.keyboard("{ArrowUp}");
  expect(input).toHaveValue("pwd");
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(input).toHaveValue("");
});

test("Ctrl-U clears the line, Ctrl-C abandons it with ^C, Ctrl-L clears the log", async () => {
  const { user, input, log } = setup();
  await user.click(input);
  await user.type(input, "abc{Control>}u{/Control}");
  expect(input).toHaveValue("");
  await user.type(input, "abc{Control>}c{/Control}");
  expect(input).toHaveValue("");
  expect(within(log).getByText(`${prompt()}abc^C`)).toBeInTheDocument();
  await user.keyboard("{Control>}l{/Control}");
  expect(within(log).queryByText(/Type help/)).not.toBeInTheDocument();
});

test("clear empties the log, its own echo included", async () => {
  const { log, type } = setup();
  await type("echo hi");
  await type("clear");
  expect(within(log).queryByText("hi")).not.toBeInTheDocument();
  expect(within(log).queryByText(`${prompt()}clear`)).not.toBeInTheDocument();
});

test("theme and crt go to the settings store", async () => {
  const { type } = setup();
  await type("theme amber");
  expect(useSettings.getState().phosphor).toBe("amber");
  await type("crt off");
  expect(useSettings.getState()).toMatchObject({ scanlines: false, glow: false });
});

test("open prints the card and tells the host; a project's link runs open", async () => {
  const onOpenProject = vi.fn();
  const { user, log, type } = setup({ onOpenProject });
  await type("open hundo");
  expect(onOpenProject).toHaveBeenCalledWith("hundo");
  expect(within(log).getByText("Stack")).toBeInTheDocument();
  expect(within(log).getByRole("button", { name: "~/projects/web/hundo/README" })).toBeInTheDocument();
  await type("tree");
  await user.click(within(log).getAllByRole("link", { name: "farseer" })[0]);
  expect(onOpenProject).toHaveBeenLastCalledWith("farseer");
});

test("cat prints a README as real headings, lists and code", async () => {
  const { log, typeSettled } = setup();
  await typeSettled("cat ~/projects/web/hundo/README");
  expect(await within(log).findByRole("heading", { level: 2, name: "Hundo" })).toBeInTheDocument();
  expect(within(log).getAllByRole("heading", { level: 3 }).length).toBeGreaterThan(0);
  expect(within(log).getAllByRole("list").length).toBeGreaterThan(0);
});

test("a view opened by Enter on a name in the log gives the focus to the prompt's input, so its keys reach it", async () => {
  const { user, type, input } = setup();
  await type("open hundo");
  act(() => screen.getByRole("button", { name: "~/projects/web/hundo/README" }).focus());
  await settle(() => fireEvent.click(screen.getByRole("button", { name: "~/projects/web/hundo/README" })));
  expect(await screen.findByRole("region", { name: "~/projects/web/hundo/README" })).toBeInTheDocument();
  expect(input).toHaveFocus();
  await user.keyboard("q");
  expect(screen.queryByRole("region", { name: "~/projects/web/hundo/README" })).toBeNull();
});

test("less pages a README full screen: the path, the position, the key bar, and q goes back", async () => {
  const { user, input, typeSettled } = setup();
  await typeSettled("less ~/projects/web/hundo/README");
  expect(await screen.findByRole("heading", { name: "Hundo" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "~/projects/web/hundo/README" })).toBeInTheDocument();
  expect(screen.getByText(/^\[jellycat\] 0:less\*$/)).toBeInTheDocument();
  expect(screen.getByText(/^(top|end|\d+%)$/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /scroll/ })).toBeInTheDocument();
  await user.type(input, "j");
  expect(screen.getByRole("log", { hidden: true })).not.toBeVisible();
  await user.type(input, "q");
  expect(screen.getByRole("log")).toBeVisible();
  expect(screen.getByText(/^\[jellycat\] 0:jsh\*$/)).toBeInTheDocument();
});

test("the key bar works without a keyboard", async () => {
  const { user, type } = setup();
  await type("less ~/README");
  await user.click(screen.getByRole("button", { name: /quit/ }));
  expect(screen.getByRole("log")).toBeVisible();
});

test("in the pager a project link closes it and runs open", async () => {
  const onOpenProject = vi.fn();
  const { user, typeSettled } = setup({ onOpenProject });
  await typeSettled("less ~/projects/web/hundo/README");
  await user.click(await screen.findByRole("link", { name: "harness" }));
  expect(onOpenProject).toHaveBeenCalledWith("harness");
  expect(screen.getByRole("log")).toBeVisible();
});

test("less pages a text file's lines; more prints a file that fits", async () => {
  const { type, log, user, input } = setup();
  await type("less ~/contact.txt");
  expect(screen.getByRole("region", { name: "~/contact.txt" })).toBeInTheDocument();
  await user.type(input, "q");
  // jsdom has no layout: give the screen room, so the two-line file fits.
  const term = log.parentElement!;
  Object.defineProperty(term, "clientHeight", { configurable: true, value: 23 * 20 });
  await type("more ~/contact.txt");
  expect(screen.getByRole("log")).toBeVisible();
  expect(within(log).getAllByText(/Email/).length).toBe(1);
});

test("browse goes to the host's full-screen slot, and q comes back", async () => {
  const fullScreen = vi.fn<FullScreenSlot>((view) => <p>host: {view.kind}</p>);
  const { type } = setup({ fullScreen });
  await type("browse");
  expect(screen.getByText("host: browse")).toBeInTheDocument();
  expect(screen.getByText(/^\[jellycat\] 0:browse\*$/)).toBeInTheDocument();
  expect(fullScreen).toHaveBeenCalledWith({ kind: "browse", cwd: [] }, expect.objectContaining({ close: expect.any(Function) }));
  // The host's view closes itself through the API it was given.
  const api = fullScreen.mock.calls.at(-1)![1];
  act(() => api.close());
  expect(screen.getByRole("log")).toBeVisible();
});

test("without a host the full-screen views are a placeholder, and q leaves it", async () => {
  const { type, user, input } = setup();
  await type("browse");
  expect(screen.getByText(/placeholder/)).toBeInTheDocument();
  await user.type(input, "q");
  expect(screen.getByRole("log")).toBeVisible();
});

test("a key in a full-screen view never reaches the prompt behind it", async () => {
  const { type, user, input } = setup();
  await type("browse");
  await user.type(input, "xyz");
  expect(input).toHaveValue("");
});

test("logout plays the typed login, and any key skips to the end", async () => {
  const { type, user, log } = setup();
  await type("logout");
  expect(within(log).getByText("Jelly-OS 1.0 tty1")).toBeInTheDocument();
  expect(within(log).queryByText(/Type help/)).not.toBeInTheDocument();
  await user.keyboard("x");
  await waitFor(() => expect(within(log).getByText(/^Last login: /)).toBeInTheDocument());
  expect(within(log).getByText("jellycat login: guest")).toBeInTheDocument();
  expect(within(log).getByText(/Type help for the commands/)).toBeInTheDocument();
});

test("a host's onPage takes a paged file and prints its lines; null leaves it to the pager", async () => {
  const taken = setup({ onPage: () => [[{ kind: "text", text: "opened by the host" }]] });
  await taken.type("less ~/README");
  expect(await screen.findByText("opened by the host")).toBeInTheDocument();
  expect(screen.getByText(/^\[jellycat\] 0:jsh\*$/)).toBeInTheDocument();
  taken.unmount();
  const left = setup({ onPage: () => null });
  await left.type("less ~/README");
  expect(await screen.findByText(/^\[jellycat\] 0:less\*$/)).toBeInTheDocument();
});

describe("gero", () => {
  const names = ["fizzbuzz", "gcd"];
  const lab = () => ({ onOpenLab: vi.fn(() => [[{ kind: "text" as const, text: "opened Lab" }]]), onLabPrograms: vi.fn(async () => names) });

  test("without a Lab to open it says so", async () => {
    const { log, type } = setup();
    await type("gero");
    expect(await within(log).findByText("gero: the Lab is not available here")).toBeInTheDocument();
    await type("gero run fizzbuzz");
    expect(await within(log).findAllByText("gero: the Lab is not available here")).toHaveLength(2);
  });

  test("gero opens the Lab and prints what the host says", async () => {
    const props = lab();
    const { log, type } = setup(props);
    await type("gero");
    expect(await within(log).findByText("opened Lab")).toBeInTheDocument();
    expect(props.onOpenLab).toHaveBeenCalledWith(null, false);
  });

  test("gero run opens it on a program and runs it; a name it hasn't is an error", async () => {
    const props = lab();
    const { log, type } = setup(props);
    await type("gero run gcd");
    expect(await within(log).findByText("opened Lab")).toBeInTheDocument();
    expect(props.onOpenLab).toHaveBeenCalledWith("gcd", true);
    await type("gero run foo");
    expect(await within(log).findByText("gero: no program named foo")).toBeInTheDocument();
    expect(props.onOpenLab).toHaveBeenCalledTimes(1);
  });

  test("gero help lists the programs as names that run them; Tab completes them once known", async () => {
    const props = lab();
    const { user, input, log, type } = setup(props);
    await type("gero help");
    await user.click(await within(log).findByRole("button", { name: "gcd" }));
    expect(props.onOpenLab).toHaveBeenCalledWith("gcd", true);
    await user.click(input);
    await user.type(input, "gero run fiz{Tab}");
    expect(input).toHaveValue("gero run fizzbuzz ");
  });

  test("an answer that waited for the programs is dropped when the log was cleared meanwhile", async () => {
    let release: (names: readonly string[]) => void = () => {};
    const props = { ...lab(), onLabPrograms: vi.fn(() => new Promise<readonly string[]>((done) => (release = done))) };
    const { log, type } = setup(props);
    await type("gero run gcd");
    await type("clear");
    await act(async () => release(names));
    expect(props.onOpenLab).not.toHaveBeenCalled();
    expect(within(log).queryByText("opened Lab")).not.toBeInTheDocument();
  });

  test("programs that cannot be fetched are said, and the Lab is not opened", async () => {
    const props = { ...lab(), onLabPrograms: vi.fn(async (): Promise<readonly string[]> => Promise.reject(new Error("no"))) };
    const { log, type } = setup(props);
    await type("gero run gcd");
    expect(await within(log).findByText("gero: could not load the programs")).toBeInTheDocument();
    expect(props.onOpenLab).not.toHaveBeenCalled();
  });
});

describe("sectors and bitmap, unlisted", () => {
  test("without a window to open they say so", async () => {
    const { log, type } = setup();
    await type("sectors");
    expect(await within(log).findByText("sectors: the game is not available here")).toBeInTheDocument();
    await type("bitmap");
    expect(await within(log).findByText("bitmap: Bitmap is not available here")).toBeInTheDocument();
  });

  test("with one they open it and print what the host says; the line ends there", async () => {
    const onOpenSectors = vi.fn(() => [[{ kind: "text" as const, text: "opened Sectors" }]]);
    const onOpenBitmap = vi.fn(() => [[{ kind: "text" as const, text: "opened Bitmap" }]]);
    const { log, type } = setup({ onOpenSectors, onOpenBitmap });
    await type("sectors && whoami");
    expect(await within(log).findByText("opened Sectors")).toBeInTheDocument();
    expect(within(log).queryByText("guest")).toBeNull();
    await type("bitmap");
    expect(await within(log).findByText("opened Bitmap")).toBeInTheDocument();
    expect(onOpenSectors).toHaveBeenCalledOnce();
    expect(onOpenBitmap).toHaveBeenCalledOnce();
  });
});

test("dmesg reads the machine when the line runs: what the browser doesn't give is `-`", async () => {
  const { log, type } = setup();
  await type("dmesg");
  expect(await within(log).findByText("Jelly-OS 1.0 tty1")).toBeInTheDocument();
  // jsdom has no deviceMemory; its hardwareConcurrency and screen are its own.
  expect(log.textContent).toMatch(/Memory\s+-/);
  expect(log.textContent).toMatch(/Clock\s+\w{3} \w{3} \d{2} \d{4} \d{2}:\d{2}:\d{2}/);
});

describe("in French", () => {
  // The switch's choice is global: a test that fails before putting it back must not leave the next ones in French.
  afterEach(() => act(() => useLocaleChoice.setState({ chosen: null })));

  function setupIn(locale: "en" | "fr", props: ShellProps = {}) {
    const user = userEvent.setup();
    const view = render(
      <LocaleContext value={locale}>
        <Shell {...props} />
      </LocaleContext>,
    );
    return { user, view };
  }

  test("the log, the input and the welcome are French; the prompt and the status bar are names", () => {
    setupIn("fr");
    const log = screen.getByRole("log", { name: "Sortie du terminal" });
    expect(screen.getByLabelText("Saisie du terminal")).toBeInTheDocument();
    expect(within(log).getByText(/Tapez help pour les commandes/)).toBeInTheDocument();
    // Testing Library reads a no-break space as a space.
    expect(log).toHaveTextContent("Essayez : ls tree open hundo browse");
    expect(screen.getByText(/^\[jellycat\] 0:jsh\*$/)).toBeInTheDocument();
  });

  test("what a line prints is French, the host's Lab messages too", async () => {
    const { user } = setupIn("fr");
    const input = screen.getByLabelText("Saisie du terminal");
    await user.click(input);
    await user.type(input, "frobnicate{Enter}");
    await user.type(input, "gero{Enter}");
    const log = screen.getByRole("log");
    expect(within(log).getByText("jsh: frobnicate : commande introuvable")).toBeInTheDocument();
    expect(within(log).getByText("gero: le Labo n'est pas disponible ici")).toBeInTheDocument();
  });

  test("open prints the project's card in French", async () => {
    const { user } = setupIn("fr");
    const input = screen.getByLabelText("Saisie du terminal");
    await user.click(input);
    await user.type(input, "open hundo{Enter}");
    const log = screen.getByRole("log");
    expect(within(log).getByText("Technologies")).toBeInTheDocument();
    expect(within(log).getByText("Lien")).toBeInTheDocument();
    expect(within(log).getByText("Application web")).toBeInTheDocument();
    expect(within(log).queryByText("Stack")).toBeNull();
    expect(within(log).queryByText("Web app")).toBeNull();
  });

  test("a switch of language redraws the log as the welcome in the new one, the directory kept", async () => {
    // The root draws in the switch's choice, as app/root.tsx does.
    function Root() {
      const chosen = useLocaleChoice((state) => state.chosen);
      return (
        <LocaleContext value={chosen ?? "en"}>
          <Shell />
        </LocaleContext>
      );
    }
    const user = userEvent.setup();
    render(<Root />);
    const input = screen.getByLabelText("Terminal input");
    await user.click(input);
    await user.type(input, "cd projects{Enter}");
    await user.type(input, "frobnicate{Enter}");
    expect(screen.getByText("jsh: frobnicate: command not found")).toBeInTheDocument();
    act(() => useLocaleChoice.setState({ chosen: "fr" }));
    const log = screen.getByRole("log", { name: "Sortie du terminal" });
    expect(within(log).queryByText(/command not found/)).toBeNull();
    expect(within(log).getByText(/Tapez help pour les commandes/)).toBeInTheDocument();
    expect(screen.getByText(/^guest@jellycat:~\/projects\$/)).toBeInTheDocument();
    // The history is the session's: ↑ brings back the last line typed.
    await user.type(input, "{ArrowUp}");
    expect(input).toHaveValue("frobnicate");
  });
});

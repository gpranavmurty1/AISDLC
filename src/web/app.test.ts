// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Todo } from "./api.js";
import { startApp } from "./app.js";

const PAGE = readFileSync("src/web/index.html", "utf8");
// The head is left out: happy-dom would try to load its stylesheet and script.
const BODY = PAGE.slice(PAGE.indexOf("<body>") + "<body>".length, PAGE.indexOf("</body>"));
const SAVE_FAILED = "Couldn't save. Your text is still here; try again.";

const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  document.body.innerHTML = BODY;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let nextId = 0;
const todo = (text: string, done = false): Todo => ({ id: `id-${(nextId += 1)}`, text, done });

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const answerList = (...todos: Todo[]) => fetchMock.mockResolvedValueOnce(answer(200, { todos }));
const timeOut = () =>
  fetchMock.mockRejectedValueOnce(new DOMException("The operation timed out.", "TimeoutError"));

/** A request that stays unanswered until the returned function is called. */
function answerLater(): (response: Response) => void {
  let resolve: (response: Response) => void = () => {};
  fetchMock.mockReturnValueOnce(new Promise((done) => (resolve = done)));
  return resolve;
}

function el<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`no #${id}`);
  return element as T;
}

const field = () => el<HTMLInputElement>("new-todo");
const addButton = () => el<HTMLButtonElement>("add-button");
const rows = () => [...document.querySelectorAll("#todo-list li")].map((row) => row.textContent);
const statusText = () => el("status").textContent;

function shownViews(): string[] {
  const views = ["loading-view", "load-error-view", "empty-view", "todo-list"];
  return views.filter((id) => !el(id).hidden);
}

async function submit(text: string): Promise<void> {
  field().value = text;
  addButton().click();
  await vi.waitFor(() => expect(addButton().textContent.trim()).toBe("Add"));
}

describe("views", () => {
  test("shows loading with the form disabled, then the list with the field focused", async () => {
    const respond = answerLater();
    const started = startApp();
    expect(shownViews()).toEqual(["loading-view"]);
    expect([field().disabled, addButton().disabled]).toEqual([true, true]);
    respond(answer(200, { todos: [todo("First"), todo("Second")] }));
    await started;
    expect(shownViews()).toEqual(["todo-list"]);
    expect(rows()).toEqual(["First", "Second"]);
    expect([field().disabled, addButton().disabled]).toEqual([false, false]);
    expect(document.activeElement).toBe(field());
  });

  test("shows the empty message, then the list once a todo is added", async () => {
    answerList();
    await startApp();
    expect(shownViews()).toEqual(["empty-view"]);
    expect(el("empty-view").textContent).toBe("No todos yet. Add the first one above.");
    fetchMock.mockResolvedValueOnce(answer(201, todo("First")));
    await submit("First");
    expect(shownViews()).toEqual(["todo-list"]);
  });

  test("a failed load shows the error, and Try again loads the list", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("network down"));
    await startApp();
    expect(shownViews()).toEqual(["load-error-view"]);
    expect(document.querySelector("[role=alert]")?.textContent).toBe(
      "Couldn't reach the todo list.",
    );
    expect(field().disabled).toBe(true);
    answerList(todo("Back"));
    el("try-again-button").click();
    await vi.waitFor(() => expect(shownViews()).toEqual(["todo-list"]));
    expect(rows()).toEqual(["Back"]);
  });

  test("shows 200 todos at once", async () => {
    answerList(...Array.from({ length: 200 }, (_, index) => todo(`Todo ${index}`)));
    await startApp();
    expect(rows()).toHaveLength(200);
  });
});

describe("add", () => {
  beforeEach(async () => {
    answerList(todo("Existing"));
    await startApp();
    fetchMock.mockClear();
  });

  test.each([
    ["   ", "A todo needs some text"],
    ["a".repeat(201), "Too long: 200 characters at most (201 now)"],
  ])("bad text shows an inline error, keeps the text and sends nothing", async (text, message) => {
    await submit(text);
    expect(el("new-todo-error").textContent).toBe(message);
    expect(el("new-todo-error").hidden).toBe(false);
    expect(field().getAttribute("aria-describedby")).toBe("new-todo-error");
    expect(statusText()).toBe(message);
    expect(field().value).toBe(text);
    expect(addButton().disabled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("success appends the todo, clears and focuses the field, and announces it", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fetchMock.mockResolvedValueOnce(answer(201, todo("Book room")));
    await submit("  Book room ");
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect([url, init?.method, init?.body]).toEqual(["/api/todos", "POST", '{"text":"Book room"}']);
    expect(timeout).toHaveBeenCalledWith(10_000);
    expect(rows()).toEqual(["Existing", "Book room"]);
    expect(field().value).toBe("");
    expect(document.activeElement).toBe(field());
    expect(statusText()).toBe("Todo added");
  });

  test("repeat presses are ignored while one add is waiting", async () => {
    const respond = answerLater();
    field().value = "Once";
    addButton().click();
    expect(addButton().textContent).toBe("Adding…");
    addButton().click();
    addButton().click();
    respond(answer(201, todo("Once")));
    await vi.waitFor(() => expect(addButton().textContent).toBe("Add"));
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(rows()).toEqual(["Existing", "Once"]);
  });

  test.each([
    ["a failed save", 500, "SAVE_FAILED", SAVE_FAILED],
    ["refused text", 400, "TEXT_INVALID", "The service says no"],
  ])("%s keeps the text and shows why", async (_name, status, code, shown) => {
    const error = { code, message: "The service says no" };
    fetchMock.mockResolvedValueOnce(answer(status, { error }));
    await submit("Keep me");
    expect(el("new-todo-error").textContent).toBe(shown);
    expect(statusText()).toBe(shown);
    expect(field().value).toBe("Keep me");
    expect(rows()).toEqual(["Existing"]);
  });

  test("a timeout reloads the list, then shows the error with the text kept", async () => {
    timeOut();
    answerList(todo("Existing"), todo("From a teammate"));
    await submit("Keep me");
    expect(fetchMock.mock.calls.map(([, init]) => init.method)).toEqual(["POST", "GET"]);
    expect(rows()).toEqual(["Existing", "From a teammate"]);
    expect(el("new-todo-error").textContent).toBe(SAVE_FAILED);
    expect(field().value).toBe("Keep me");
  });
});

describe("rendering", () => {
  test("markup in a todo is shown as plain text", async () => {
    const text = "<script>alert(1)</script><b>bold</b>";
    answerList(todo(text), todo(text, true));
    await startApp();
    expect(rows()[0]).toBe(text);
    expect(document.querySelectorAll("#todo-list script, #todo-list b")).toHaveLength(0);
  });

  test("a done todo shows a ticked, disabled box and the word (done)", async () => {
    answerList(todo("Open"), todo("Finished", true));
    await startApp();
    expect(rows()).toEqual(["Open", "Finished (done)"]);
    const boxes = [...document.querySelectorAll<HTMLInputElement>("#todo-list input")];
    expect(boxes.map((box) => [box.checked, box.disabled])).toEqual([[true, true]]);
    expect(boxes[0]?.getAttribute("aria-label")).toContain("Finished");
  });

  test("the page has its labels, regions and language, and no inline script or style", () => {
    expect(PAGE).toContain('<html lang="en">');
    expect(document.querySelector("h1")?.textContent).toBe("Team Todos");
    expect(document.querySelector("label[for=new-todo]")?.textContent).toBe("New todo");
    expect(document.querySelector("ul")?.getAttribute("aria-label")).toBe("Todos");
    expect(document.querySelector("[role=status]")?.getAttribute("aria-live")).toBe("polite");
    expect(PAGE).not.toMatch(/<style|\sstyle=|\son\w+=|<script(?![^>]*\ssrc=)/i);
  });
});

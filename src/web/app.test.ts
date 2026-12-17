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
const timeoutError = () => new DOMException("The operation timed out.", "TimeoutError");
const timeOut = () => fetchMock.mockRejectedValueOnce(timeoutError());

/** A request that times out once the returned function is called. */
function timeOutLater(): () => void {
  let reject: (error: Error) => void = () => {};
  fetchMock.mockReturnValueOnce(new Promise((_done, fail) => (reject = fail)));
  return () => reject(timeoutError());
}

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
/** Each row's text and "(done)", without its buttons. A row being edited has no text to read. */
const rows = () =>
  [...document.querySelectorAll("#todo-list li")].map(
    (row) => row.querySelector(".todo-body")?.textContent ?? "[editing]",
  );
const statusText = () => el("status").textContent;
const bannerText = () => el("banner").textContent;
const dialog = () => el<HTMLDialogElement>("delete-dialog");
const sent = () => fetchMock.mock.calls.map(([url, init]) => `${init.method} ${url}`);

type Control = "done-checkbox" | "edit-button" | "delete-button" | "save-button" | "cancel-button";

/** A control in the row at a position in the list. */
function control<T extends HTMLElement = HTMLButtonElement>(row: number, name: Control): T {
  const item = document.querySelectorAll("#todo-list li")[row];
  const found = item?.querySelector<T>(`[data-testid="todo-row-${name}"]`);
  if (!found) throw new Error(`row ${row} has no ${name}`);
  return found;
}
const box = (row: number) => control<HTMLInputElement>(row, "done-checkbox");
const rowControls = () =>
  [...document.querySelectorAll<HTMLButtonElement | HTMLInputElement>("#todo-list li > button")]
    .concat([...document.querySelectorAll<HTMLInputElement>("#todo-list [type=checkbox]")])
    .map((element) => element.disabled);

const editField = () => {
  const found = document.querySelector<HTMLInputElement>('[data-testid="todo-row-edit-input"]');
  if (!found) throw new Error("no row is being edited");
  return found;
};
const editError = () => el("todo-row-edit-error").textContent;

/** Presses a control as a person does: it gets the focus first. */
function press(element: HTMLElement): void {
  element.focus();
  element.click();
}

function type(text: string): void {
  editField().value = text;
  editField().dispatchEvent(new Event("input", { bubbles: true }));
}

/** What a browser does when Enter is pressed in the edit field. */
const pressEnter = () => editField().form?.requestSubmit();

const escape = () =>
  new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });

/** Lets every answer that is ready be handled, to check that something does not happen. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

/** Opens the page on these todos, with no request left in the mock's record. */
async function open(...todos: Todo[]): Promise<void> {
  answerList(...todos);
  await startApp();
  fetchMock.mockClear();
}

const refuse = (status: number, code: string, message = "The service says no") =>
  fetchMock.mockResolvedValueOnce(answer(status, { error: { code, message } }));
const loseConnection = () => fetchMock.mockRejectedValueOnce(new TypeError("network down"));
const answerNoContent = () => fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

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
    expect(document.querySelector("#load-error-view [role=alert]")?.textContent).toBe(
      "Couldn't reach the todo list.",
    );
    expect(field().disabled).toBe(true);
    answerList(todo("Back"));
    el("try-again-button").click();
    await vi.waitFor(() => expect(shownViews()).toEqual(["todo-list"]));
    expect(rows()).toEqual(["Back"]);
  });

  test("shows 200 todos at once, each with its controls", async () => {
    answerList(...Array.from({ length: 200 }, (_, index) => todo(`Todo ${index}`)));
    await startApp();
    expect(rows()).toHaveLength(200);
    expect(rowControls()).toEqual(Array.from({ length: 600 }, () => false));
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
    const boxes = [...document.querySelectorAll<HTMLInputElement>("#todo-list .done input")];
    expect(boxes.map((box) => [box.checked, box.disabled])).toEqual([[true, true]]);
    expect(boxes[0]?.getAttribute("aria-label")).toContain("Finished");
  });

  test("every control names its todo, and a done row has Delete but no Edit", async () => {
    await open(todo("Open"), todo("Finished", true));
    const labels = [...document.querySelectorAll("#todo-list li")].map((row) =>
      [...row.querySelectorAll("input, button")].map((item) => item.getAttribute("aria-label")),
    );
    expect(labels).toEqual([
      ["Mark 'Open' done", "Edit 'Open'", "Delete 'Open'"],
      ["Mark 'Finished' done", "Delete 'Finished'"],
    ]);
  });

  test("markup is plain text in the labels, the edit field, the banner and the dialog", async () => {
    const markup = "<b>bold</b><img src=x>";
    const marked = todo(markup);
    await open(marked);
    expect(control(0, "edit-button").getAttribute("aria-label")).toBe(`Edit '${markup}'`);
    press(control(0, "delete-button"));
    expect(el("delete-dialog-text").textContent).toBe(`"${markup}"`);
    el("delete-cancel-button").click();
    press(control(0, "edit-button"));
    expect(editField().value).toBe(markup);
    type(`${markup}!`);
    refuse(404, "NOT_FOUND");
    answerList(marked);
    pressEnter();
    await vi.waitFor(() => expect(bannerText()).toContain(`"${markup}!"`));
    expect(document.querySelectorAll("b, img")).toHaveLength(0);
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

const COMPLETE_FAILED = "Couldn't mark this todo done. Try again.";
const DELETE_FAILED = "Couldn't delete. Try again.";
const GONE_RELOADED = "This todo no longer exists. The list has been reloaded.";

describe("complete", () => {
  const first = todo("First");
  const second = todo("Second");

  beforeEach(() => open(first, second));

  test("shows the done row once answered, announces it and focuses Delete", async () => {
    const respond = answerLater();
    press(box(0));
    expect(sent()).toEqual([`POST /api/todos/${first.id}/complete`]);
    expect(rows()).toEqual(["First", "Second"]);
    expect(rowControls()).toEqual([true, true, false, false, true, false]);
    box(0).click(); // A second press while the first is waiting.
    respond(answer(200, { ...first, done: true }));
    await vi.waitFor(() => expect(rows()).toEqual(["First (done)", "Second"]));
    expect([box(0).checked, box(0).disabled]).toEqual([true, true]);
    expect(statusText()).toBe("Todo completed");
    expect(document.activeElement).toBe(control(0, "delete-button"));
    expect(control(0, "delete-button").disabled).toBe(false);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  test.each([
    ["the service can't save", () => refuse(500, "SAVE_FAILED")],
    ["the connection is lost", loseConnection],
  ])("when %s, the box is unticked and the banner says so", async (_name, fail) => {
    fail();
    press(box(0));
    await vi.waitFor(() => expect(bannerText()).toBe(COMPLETE_FAILED));
    expect(el("banner").getAttribute("role")).toBe("alert");
    expect([box(0).checked, box(0).disabled]).toEqual([false, false]);
    expect(rows()).toEqual(["First", "Second"]);
    expect(document.activeElement).toBe(box(0));
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  test("a todo that is gone reloads the list and says why", async () => {
    refuse(404, "NOT_FOUND");
    answerList(second);
    press(box(0));
    await vi.waitFor(() => expect(bannerText()).toBe(GONE_RELOADED));
    expect(rows()).toEqual(["Second"]);
    expect(document.activeElement).toBe(field());
  });

  test("a todo that is gone, when the reload fails too, shows both errors", async () => {
    refuse(404, "NOT_FOUND");
    loseConnection();
    press(box(0));
    await vi.waitFor(() => expect(bannerText()).toBe("This todo no longer exists."));
    expect(shownViews()).toEqual(["load-error-view"]);
    expect(document.activeElement).toBe(el("try-again-button"));
  });

  test("after a timeout, a todo that was saved as done counts as a success", async () => {
    timeOut();
    answerList({ ...first, done: true }, second);
    press(box(0));
    await vi.waitFor(() => expect(statusText()).toBe("Todo completed"));
    expect(rows()).toEqual(["First (done)", "Second"]);
    expect(bannerText()).toBe("");
    expect(document.activeElement).toBe(field());
  });

  test("after a timeout, a todo that wasn't saved shows the failure", async () => {
    timeOut();
    answerList(first, second);
    press(box(0));
    await vi.waitFor(() => expect(bannerText()).toBe(COMPLETE_FAILED));
    expect([box(0).checked, box(0).disabled]).toEqual([false, false]);
    expect(statusText()).toBe("");
  });

  test("an answer during a reload is applied after it, so an older list can't hide it", async () => {
    const respondFirst = answerLater();
    press(box(0));
    timeOut();
    const respondList = answerLater();
    press(box(1));
    await vi.waitFor(() => expect(shownViews()).toEqual(["loading-view"]));
    respondFirst(answer(200, { ...first, done: true }));
    await settle();
    expect(shownViews()).toEqual(["loading-view"]);
    respondList(answer(200, { todos: [first, second] }));
    await vi.waitFor(() => expect(rows()).toEqual(["First (done)", "Second"]));
  });

  test("a row drawn again by a reload stays off while its change is still running", async () => {
    const respondFirst = answerLater();
    press(box(0));
    timeOut();
    answerList(first, second);
    press(box(1));
    await vi.waitFor(() => expect(bannerText()).toBe(COMPLETE_FAILED));
    expect(rowControls()).toEqual([true, true, false, false, true, false]);
    respondFirst(answer(200, { ...first, done: true }));
    await vi.waitFor(() => expect(rows()).toEqual(["First (done)", "Second"]));
  });

  test("an answer doesn't take the focus from a field the person has moved to", async () => {
    const respond = answerLater();
    press(box(0));
    press(control(1, "edit-button"));
    respond(answer(200, { ...first, done: true }));
    await vi.waitFor(() => expect(rows()).toEqual(["First (done)", "[editing]"]));
    expect(document.activeElement).toBe(editField());
    expect(control(0, "delete-button").disabled).toBe(true);
  });
});

describe("edit", () => {
  const first = todo("First");
  const second = todo("Second");

  beforeEach(async () => {
    await open(first, second);
    press(control(0, "edit-button"));
  });

  test("opens a focused field with the text, and turns every other control off", async () => {
    expect(rows()).toEqual(["[editing]", "Second"]);
    expect(editField().value).toBe("First");
    expect(editField().getAttribute("aria-label")).toBe("Edit 'First'");
    expect(document.activeElement).toBe(editField());
    expect(box(0).disabled).toBe(true);
    const others = [box(1), control(1, "edit-button"), control(1, "delete-button")];
    expect(others.map((item) => item.disabled)).toEqual([true, true, true]);
    press(control(1, "edit-button"));
    expect(rows()).toEqual(["[editing]", "Second"]);

    // Adding still works, and the new row is off too.
    fetchMock.mockResolvedValueOnce(answer(201, todo("Third")));
    await submit("Third");
    expect(rows()).toEqual(["[editing]", "Second", "Third"]);
    expect(control(2, "delete-button").disabled).toBe(true);
    control(0, "cancel-button").click();
    expect(rowControls()).toEqual(Array.from({ length: 9 }, () => false));
  });

  test.each([
    ["Enter", pressEnter],
    ["Save", () => press(control(0, "save-button"))],
  ])("%s sends the trimmed text and shows what the service returned", async (_name, save) => {
    const respond = answerLater();
    type("  New words ");
    save();
    expect(sent()).toEqual([`PATCH /api/todos/${first.id}`]);
    expect(fetchMock.mock.calls[0]?.[1].body).toBe('{"text":"New words"}');
    expect(editField().readOnly).toBe(true);
    // While the save is running, none of these does anything.
    save();
    control(0, "cancel-button").click();
    editField().dispatchEvent(escape());
    respond(answer(200, { ...first, text: "New words!" }));
    await vi.waitFor(() => expect(rows()).toEqual(["New words!", "Second"]));
    expect(statusText()).toBe("Todo updated");
    expect(document.activeElement).toBe(control(0, "edit-button"));
    expect(control(0, "delete-button").getAttribute("aria-label")).toBe("Delete 'New words!'");
    expect(rowControls()).toEqual(Array.from({ length: 6 }, () => false));
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  test.each([
    ["Cancel", () => control(0, "cancel-button").click()],
    ["Escape", () => editField().dispatchEvent(escape())],
    ["saving the same text", () => (type("  First "), pressEnter())],
  ])("%s closes the edit and sends nothing", async (name, close) => {
    if (name !== "saving the same text") type("Never mind");
    close();
    expect(rows()).toEqual(["First", "Second"]);
    expect(document.activeElement).toBe(control(0, "edit-button"));
    await settle();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    ["   ", "A todo needs some text"],
    ["a".repeat(201), "Too long: 200 characters at most (201 now)"],
  ])("bad text shows a message under the field and sends nothing", (text, message) => {
    type(text);
    pressEnter();
    expect(editError()).toBe(message);
    expect(el("todo-row-edit-error").hidden).toBe(false);
    expect(editField().getAttribute("aria-describedby")).toBe("todo-row-edit-error");
    expect(editField().getAttribute("aria-invalid")).toBe("true");
    expect(statusText()).toBe(message);
    expect(editField().value).toBe(text);
    expect(document.activeElement).toBe(editField());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    ["a failed save", () => refuse(500, "SAVE_FAILED"), SAVE_FAILED],
    ["a refusal", () => refuse(400, "TEXT_INVALID"), "The service says no"],
    ["a timeout", timeOut, SAVE_FAILED],
  ])("%s keeps the edit open with its text, and it can be sent again", async (_n, fail, shown) => {
    fail();
    type("Keep me");
    pressEnter();
    await vi.waitFor(() => expect(editError()).toBe(shown));
    expect(statusText()).toBe(shown);
    expect([editField().value, editField().readOnly]).toEqual(["Keep me", false]);
    expect(document.activeElement).toBe(editField());
    expect(fetchMock).toHaveBeenCalledOnce(); // The list isn't reloaded.
    fetchMock.mockResolvedValueOnce(answer(200, { ...first, text: "Keep me" }));
    pressEnter();
    await vi.waitFor(() => expect(rows()).toEqual(["Keep me", "Second"]));
  });

  test.each([
    ["gone", 404, "NOT_FOUND", [second], "This todo no longer exists."],
    ["done", 409, "TODO_DONE", [first, second], "Completed todos can't be edited."],
  ])(
    "a todo that is %s ends the edit, and the banner keeps the typed text",
    async (_name, status, code, listed, reason) => {
      refuse(status, code);
      answerList(...listed);
      type("My words");
      pressEnter();
      const message = `${reason} Your text was: "My words"`;
      await vi.waitFor(() => expect(bannerText()).toBe(message));
      expect(rows()).toEqual(listed.map(({ text }) => text));
      expect(document.activeElement).toBe(field());
    },
  );

  test("the typed text also shows when the reload after that fails", async () => {
    refuse(404, "NOT_FOUND");
    loseConnection();
    type("My words");
    pressEnter();
    await vi.waitFor(() =>
      expect(bannerText()).toBe('This todo no longer exists. Your text was: "My words"'),
    );
    expect(shownViews()).toEqual(["load-error-view"]);
    expect(document.activeElement).toBe(el("try-again-button"));
    answerList(second);
    press(el("try-again-button"));
    await vi.waitFor(() => expect(rows()).toEqual(["Second"]));
    expect(bannerText()).toBe("");
    expect(document.activeElement).toBe(field());
  });

  test.each([
    ["the edit field", () => editField()],
    ["New todo", () => field()],
  ])("an add that times out keeps the open edit, and the focus on %s", async (_name, focused) => {
    type("Half typed");
    field().value = "Another";
    const giveUp = timeOutLater();
    press(addButton());
    focused().focus();
    answerList(first, second, todo("From a teammate"));
    giveUp();
    await vi.waitFor(() => expect(el("new-todo-error").textContent).toBe(SAVE_FAILED));
    expect(rows()).toEqual(["[editing]", "Second", "From a teammate"]);
    expect(editField().value).toBe("Half typed");
    expect(field().value).toBe("Another");
    expect(document.activeElement).toBe(focused());
    expect(control(2, "edit-button").disabled).toBe(true);
  });

  test("a reload that finds the todo done ends the edit and keeps its text", async () => {
    type("Half typed");
    timeOut();
    answerList({ ...first, done: true }, second);
    await submit("Another");
    expect(rows()).toEqual(["First (done)", "Second"]);
    expect(bannerText()).toBe('Completed todos can\'t be edited. Your text was: "Half typed"');
    expect(el("new-todo-error").textContent).toBe(SAVE_FAILED);
    expect(control(1, "edit-button").disabled).toBe(false);
  });

  test("an edit survives a failed reload and opens again after Try again", async () => {
    type("Half typed");
    timeOut();
    loseConnection();
    await submit("Another");
    expect(shownViews()).toEqual(["load-error-view"]);
    answerList(first, second);
    press(el("try-again-button"));
    await vi.waitFor(() => expect(shownViews()).toEqual(["todo-list"]));
    expect(editField().value).toBe("Half typed");
    expect(document.activeElement).toBe(editField());
  });

  test.each([
    ["a timeout", timeOut],
    ["a lost connection", loseConnection],
  ])("after %s, Cancel reloads the list to show what was saved", async (_name, fail) => {
    fail();
    type("Maybe saved");
    pressEnter();
    await vi.waitFor(() => expect(editError()).toBe(SAVE_FAILED));
    answerList({ ...first, text: "Maybe saved" }, second);
    control(0, "cancel-button").click();
    await vi.waitFor(() => expect(rows()).toEqual(["Maybe saved", "Second"]));
    expect(document.activeElement).toBe(field());
  });

  test("after a timeout, Save sends even the original text, also after a later refusal", async () => {
    timeOut();
    type("Maybe saved");
    pressEnter();
    await vi.waitFor(() => expect(editError()).toBe(SAVE_FAILED));
    refuse(500, "SAVE_FAILED");
    type("Something else");
    pressEnter();
    await vi.waitFor(() => expect(editField().readOnly).toBe(false));
    fetchMock.mockResolvedValueOnce(answer(200, first));
    type("First");
    pressEnter();
    await vi.waitFor(() => expect(rows()).toEqual(["First", "Second"]));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2]?.[1].body).toBe('{"text":"First"}');
  });
});

describe("delete", () => {
  const first = todo("First", true);
  const second = todo("Second");
  const cancelButton = () => el<HTMLButtonElement>("delete-cancel-button");
  const confirmButton = () => el<HTMLButtonElement>("delete-confirm-button");

  beforeEach(async () => {
    await open(first, second);
    press(control(0, "delete-button"));
  });

  test("asks first, naming the todo, with the focus on Cancel", () => {
    expect(dialog().open).toBe(true);
    const title = el(dialog().getAttribute("aria-labelledby") ?? "");
    expect([title.tagName, title.textContent]).toEqual(["H2", "Delete this todo?"]);
    expect(el("delete-dialog-text").textContent).toBe('"First"');
    expect(document.activeElement).toBe(cancelButton());
  });

  test.each([
    ["Cancel", () => press(cancelButton())],
    ["Escape", () => dialog().dispatchEvent(new Event("cancel", { cancelable: true }))],
    ["a close by the browser", () => dialog().close()],
  ])("%s changes nothing and goes back to the row's Delete", (_name, dismiss) => {
    dismiss();
    expect(dialog().open).toBe(false);
    expect(rows()).toEqual(["First (done)", "Second"]);
    expect(document.activeElement).toBe(control(0, "delete-button"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("a confirmed delete removes the row; the last one leaves the empty view", async () => {
    answerNoContent();
    press(confirmButton());
    await vi.waitFor(() => expect(rows()).toEqual(["Second"]));
    expect(sent()).toEqual([`DELETE /api/todos/${first.id}`]);
    expect(dialog().open).toBe(false);
    expect(statusText()).toBe("Todo deleted");
    expect(document.activeElement).toBe(field());
    press(control(0, "delete-button"));
    expect(el("delete-dialog-text").textContent).toBe('"Second"');
    answerNoContent();
    press(confirmButton());
    await vi.waitFor(() => expect(shownViews()).toEqual(["empty-view"]));
  });

  test("while the delete is running, the dialog ignores every key and button", async () => {
    const respond = answerLater();
    press(confirmButton());
    press(confirmButton());
    press(cancelButton());
    const key = escape();
    dialog().dispatchEvent(key);
    const cancel = new Event("cancel", { cancelable: true });
    dialog().dispatchEvent(cancel);
    expect([key.defaultPrevented, cancel.defaultPrevented]).toEqual([true, true]);
    expect(dialog().open).toBe(true);
    respond(new Response(null, { status: 204 }));
    await vi.waitFor(() => expect(rows()).toEqual(["Second"]));
    expect(dialog().open).toBe(false);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  test("a failed delete closes the dialog and keeps the row", async () => {
    refuse(500, "SAVE_FAILED");
    press(confirmButton());
    await vi.waitFor(() => expect(bannerText()).toBe(DELETE_FAILED));
    expect(dialog().open).toBe(false);
    expect(rows()).toEqual(["First (done)", "Second"]);
    expect(document.activeElement).toBe(control(0, "delete-button"));
  });

  test("a todo that is already gone reloads the list and says why", async () => {
    refuse(404, "NOT_FOUND");
    answerList(second);
    press(confirmButton());
    await vi.waitFor(() => expect(bannerText()).toBe(GONE_RELOADED));
    expect([dialog().open, rows()]).toEqual([false, ["Second"]]);
    expect(document.activeElement).toBe(field());
  });

  test.each([
    ["was saved", [second], "Todo deleted", ""],
    ["wasn't saved", [first, second], "", DELETE_FAILED],
  ])("after a timeout, the list shows that the delete %s", async (_n, listed, status, banner) => {
    timeOut();
    answerList(...listed);
    press(confirmButton());
    await vi.waitFor(() => expect(sent()).toHaveLength(2));
    await vi.waitFor(() => expect([statusText(), bannerText()]).toEqual([status, banner]));
    expect(rows()).toHaveLength(listed.length);
    expect(document.activeElement).toBe(field());
  });
});

describe("answers that meet a reload", () => {
  const first = todo("First");
  const second = todo("Second");
  const third = todo("Third");

  beforeEach(() => open(first, second, third));

  /** Ticks the third todo, whose time-out starts a reload. Gives the reload's answer. */
  async function startReload(): Promise<(response: Response) => void> {
    timeOut();
    const respondList = answerLater();
    press(box(2));
    await vi.waitFor(() => expect(shownViews()).toEqual(["loading-view"]));
    return respondList;
  }

  test("a complete answered during a reload that fails is left to Try again", async () => {
    const respondFirst = answerLater();
    press(box(0));
    const respondList = await startReload();
    respondFirst(answer(200, { ...first, done: true }));
    respondList(answer(500, { error: { code: "INTERNAL", message: "no" } }));
    await vi.waitFor(() => expect(bannerText()).toBe(COMPLETE_FAILED));
    expect(shownViews()).toEqual(["load-error-view"]);
    expect(statusText()).toBe("");
    answerList({ ...first, done: true }, second, third);
    press(el("try-again-button"));
    await vi.waitFor(() => expect(rows()).toEqual(["First (done)", "Second", "Third"]));
    expect(control(0, "delete-button").disabled).toBe(false);
  });

  test("an edit saved during a reload that fails opens again, and Save sends again", async () => {
    const giveUp = timeOutLater();
    press(box(2));
    press(control(0, "edit-button"));
    const respondEdit = answerLater();
    type("Changed");
    pressEnter();
    const respondList = answerLater();
    giveUp();
    await vi.waitFor(() => expect(shownViews()).toEqual(["loading-view"]));
    respondEdit(answer(200, { ...first, text: "Changed" }));
    respondList(answer(500, { error: { code: "INTERNAL", message: "no" } }));
    await vi.waitFor(() => expect(shownViews()).toEqual(["load-error-view"]));
    await settle();
    answerList({ ...first, text: "Changed" }, second, third);
    press(el("try-again-button"));
    await vi.waitFor(() => expect(shownViews()).toEqual(["todo-list"]));
    expect([editField().value, editField().readOnly]).toEqual(["Changed", false]);
    // Going back to the first text has to reach the service, which now holds another one.
    type("First");
    fetchMock.mockClear();
    fetchMock.mockResolvedValueOnce(answer(200, first));
    pressEnter();
    await vi.waitFor(() => expect(rows()).toEqual(["First", "Second", "Third"]));
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  test("a reload behind an open delete dialog leaves the focus in the dialog", async () => {
    const giveUp = timeOutLater();
    press(box(2));
    press(control(0, "delete-button"));
    answerList(second, third);
    giveUp();
    await vi.waitFor(() => expect(rows()).toEqual(["Second", "Third"]));
    expect(dialog().open).toBe(true);
    expect(document.activeElement).toBe(el("delete-cancel-button"));
    // The dialog's todo has gone, so there is no row to go back to.
    press(el("delete-cancel-button"));
    expect(document.activeElement).toBe(field());
  });

  test("typed text in the banner isn't pushed out by a later failure", async () => {
    const respondThird = answerLater();
    press(box(2));
    press(control(0, "edit-button"));
    refuse(404, "NOT_FOUND");
    answerList(second, third);
    type("My words");
    pressEnter();
    await vi.waitFor(() => expect(bannerText()).toContain('"My words"'));
    respondThird(answer(500, { error: { code: "SAVE_FAILED", message: "no" } }));
    await vi.waitFor(() => expect(bannerText()).toContain(COMPLETE_FAILED));
    expect(bannerText()).toContain('Your text was: "My words"');
  });
});

describe("banner", () => {
  const first = todo("First");

  /** Leaves a failure banner showing. */
  beforeEach(async () => {
    await open(first);
    refuse(500, "SAVE_FAILED");
    press(box(0));
    await vi.waitFor(() => expect(bannerText()).toBe(COMPLETE_FAILED));
  });

  test.each([
    ["adding", () => addButton().click()],
    ["ticking", () => (answerLater(), press(box(0)))],
    ["editing", () => press(control(0, "edit-button"))],
    [
      "confirming a delete",
      () => {
        answerLater();
        press(control(0, "delete-button"));
        press(el("delete-confirm-button"));
      },
    ],
  ])("is cleared by %s", (_name, act) => {
    act();
    expect(bannerText()).toBe("");
  });

  test("stays when a delete is cancelled", () => {
    press(control(0, "delete-button"));
    press(el("delete-cancel-button"));
    expect(bannerText()).toBe(COMPLETE_FAILED);
  });
});

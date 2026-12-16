import { RequestFailure, createTodo, listTodos, type Todo } from "./api.js";

const MAX_TEXT_LENGTH = 200;
const LOAD_FAILED = "Couldn't reach the todo list.";
const SAVE_FAILED = "Couldn't save. Your text is still here; try again.";

type View = "loading" | "error" | "empty" | "list";

/** Wires up the page and loads the list. */
export async function startApp(): Promise<void> {
  const page = findElements();
  let adding = false;

  page.form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (adding) {
      return;
    }
    adding = true;
    void add(page).finally(() => {
      adding = false;
    });
  });
  page.tryAgain.addEventListener("click", () => void retry(page));

  await load(page);
}

type Page = ReturnType<typeof findElements>;

function findElements() {
  return {
    form: byId("add-todo-form", HTMLFormElement),
    field: byId("new-todo", HTMLInputElement),
    addButton: byId("add-button", HTMLButtonElement),
    fieldError: byId("new-todo-error", HTMLElement),
    loading: byId("loading-view", HTMLElement),
    loadError: byId("load-error-view", HTMLElement),
    loadErrorMessage: byId("load-error-message", HTMLElement),
    tryAgain: byId("try-again-button", HTMLButtonElement),
    empty: byId("empty-view", HTMLElement),
    list: byId("todo-list", HTMLUListElement),
    status: byId("status", HTMLElement),
  };
}

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`The page has no #${id} of the expected type`);
  }
  return element;
}

/** Loads the whole list and shows it. Resolves false when the error view is shown instead. */
async function load(page: Page): Promise<boolean> {
  page.loadErrorMessage.textContent = "";
  showView(page, "loading");
  let todos: Todo[];
  try {
    todos = await listTodos();
  } catch {
    showView(page, "error");
    // Set after the region is visible, so that screen readers announce it.
    page.loadErrorMessage.textContent = LOAD_FAILED;
    return false;
  }
  const rows = document.createDocumentFragment();
  rows.append(...todos.map(createRow));
  page.list.replaceChildren(rows);
  showView(page, todos.length === 0 ? "empty" : "list");
  page.field.focus();
  return true;
}

async function retry(page: Page): Promise<void> {
  if (!(await load(page))) {
    page.tryAgain.focus();
  }
}

/** The add form works only when a list is showing (BR6.3). */
function showView(page: Page, view: View): void {
  page.loading.hidden = view !== "loading";
  page.loadError.hidden = view !== "error";
  page.empty.hidden = view !== "empty";
  page.list.hidden = view !== "list";
  const formDisabled = view === "loading" || view === "error";
  page.field.disabled = formDisabled;
  page.addButton.disabled = formDisabled;
}

async function add(page: Page): Promise<void> {
  clearMessages(page);
  const text = page.field.value.trim();
  const problem = checkText(text);
  if (problem) {
    showFieldError(page, problem);
    page.field.setAttribute("aria-invalid", "true");
    return;
  }

  setAdding(page, true);
  try {
    const todo = await createTodo(text);
    page.list.append(createRow(todo));
    showView(page, "list");
    page.field.value = "";
    page.field.focus();
    page.status.textContent = "Todo added";
  } catch (error) {
    await showAddFailure(page, error);
  } finally {
    setAdding(page, false);
  }
}

/** Keeps the typed text. After a timeout the todo may have been saved, so the list is reloaded. */
async function showAddFailure(page: Page, error: unknown): Promise<void> {
  if (error instanceof RequestFailure && error.reason === "timeout") {
    await load(page);
  }
  const refusal = error instanceof RequestFailure ? error.userMessage : undefined;
  showFieldError(page, refusal ?? SAVE_FAILED);
}

/** Read-only rather than disabled while waiting, so the field keeps the keyboard focus. */
function setAdding(page: Page, isAdding: boolean): void {
  page.field.readOnly = isAdding;
  page.addButton.textContent = isAdding ? "Adding…" : "Add";
}

/** Mirrors the service's text rule (BR1.1) for quick feedback; the service's answer is final. */
function checkText(trimmed: string): string | undefined {
  const length = [...trimmed].length;
  if (length === 0) {
    return "A todo needs some text";
  }
  if (length > MAX_TEXT_LENGTH) {
    return `Too long: ${MAX_TEXT_LENGTH} characters at most (${length} now)`;
  }
  return undefined;
}

function clearMessages(page: Page): void {
  page.status.textContent = "";
  page.fieldError.textContent = "";
  page.fieldError.hidden = true;
  page.field.removeAttribute("aria-invalid");
}

/** Shows the message under the field and announces it in the polite region. */
function showFieldError(page: Page, message: string): void {
  page.fieldError.textContent = message;
  page.fieldError.hidden = false;
  page.status.textContent = message;
}

/** BR6.1, BR6.6: text is only ever set as text content; a done todo is marked in words too. */
function createRow(todo: Todo): HTMLLIElement {
  const row = document.createElement("li");
  const text = document.createElement("span");
  text.className = "todo-text";
  text.textContent = todo.text;
  if (!todo.done) {
    row.append(text);
    return row;
  }
  row.className = "done";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = true;
  box.disabled = true;
  box.dataset["testid"] = "todo-row-done-checkbox";
  box.setAttribute("aria-label", `Mark '${todo.text}' done`);
  const word = document.createElement("span");
  word.className = "done-word";
  word.textContent = "(done)";
  row.append(box, text, " ", word);
  return row;
}

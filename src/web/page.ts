import { listTodos, type Todo } from "./api.js";
import {
  createEditRow,
  createRow,
  focusControl,
  setRowDisabled,
  showEditState,
  type EditState,
  type RowActions,
} from "./row.js";

export const SAVE_FAILED = "Couldn't save. Your text is still here; try again.";
export const TODO_GONE = "This todo no longer exists.";
export const TODO_DONE = "Completed todos can't be edited.";

const MAX_TEXT_LENGTH = 200;
const LOAD_FAILED = "Couldn't reach the todo list.";

type View = "loading" | "error" | "empty" | "list";

/** The one edit a person can have open. Kept apart from the rows, so redrawing can't lose it. */
export type OpenEdit = {
  readonly todoId: string;
  /** The todo's text when Edit was pressed. */
  readonly originalText: string;
  typedText: string;
  message: string | undefined;
  saving: boolean;
  /** A save got no clear answer, so the service may hold another text than the page shows. */
  uncertain: boolean;
};

type Elements = ReturnType<typeof findElements>;

/** The page's elements and everything it remembers between actions. */
export type Page = Elements & {
  readonly actions: RowActions;
  view: View;
  /** The todos shown, and their rows, by id and in list order. */
  todos: Map<string, Todo>;
  rows: Map<string, HTMLLIElement>;
  edit: OpenEdit | undefined;
  /** Todos with a complete or delete running. Their rows stay off, even when drawn again. */
  running: Set<string>;
  /** Set while the list is loading. Resolves true when the list is shown. */
  loading: Promise<boolean> | undefined;
  /** The part of the banner that holds typed text, which no other message may push out. */
  keptText: string;
};

export function createPage(actions: RowActions): Page {
  return {
    ...findElements(),
    actions,
    view: "loading",
    todos: new Map(),
    rows: new Map(),
    edit: undefined,
    running: new Set(),
    loading: undefined,
    keptText: "",
  };
}

function findElements() {
  return {
    form: byId("add-todo-form", HTMLFormElement),
    field: byId("new-todo", HTMLInputElement),
    addButton: byId("add-button", HTMLButtonElement),
    fieldError: byId("new-todo-error", HTMLElement),
    banner: byId("banner", HTMLElement),
    loadingView: byId("loading-view", HTMLElement),
    loadError: byId("load-error-view", HTMLElement),
    loadErrorMessage: byId("load-error-message", HTMLElement),
    tryAgain: byId("try-again-button", HTMLButtonElement),
    empty: byId("empty-view", HTMLElement),
    list: byId("todo-list", HTMLUListElement),
    status: byId("status", HTMLElement),
    dialog: byId("delete-dialog", HTMLDialogElement),
    dialogText: byId("delete-dialog-text", HTMLElement),
    dialogCancel: byId("delete-cancel-button", HTMLButtonElement),
    dialogConfirm: byId("delete-confirm-button", HTMLButtonElement),
  };
}

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`The page has no #${id} of the expected type`);
  }
  return element;
}

/** Mirrors the service's text rule (BR1.1) for quick feedback; the service's answer is final. */
export function checkText(trimmed: string): string | undefined {
  const length = [...trimmed].length;
  if (length === 0) {
    return "A todo needs some text";
  }
  if (length > MAX_TEXT_LENGTH) {
    return `Too long: ${MAX_TEXT_LENGTH} characters at most (${length} now)`;
  }
  return undefined;
}

/* Loading the list */

/** Loads the whole list and shows it. Only one load may run at a time, so callers wait first. */
export function load(page: Page): Promise<boolean> {
  const loading = fetchAndShow(page).finally(() => {
    page.loading = undefined;
  });
  page.loading = loading;
  return loading;
}

/** Loads the list again and puts the focus where the person can carry on (NFR3.3). */
export async function reload(page: Page): Promise<boolean> {
  while (page.loading) {
    await page.loading;
  }
  // Noted now, because the field is disabled while the list loads and loses the focus.
  const usingNewTodo = document.activeElement === page.field;
  const shown = await load(page);
  if (page.dialog.open) {
    return shown; // The focus belongs to the dialog until it closes.
  }
  const editRow = page.edit && page.rows.get(page.edit.todoId);
  if (shown && editRow && !usingNewTodo) {
    focusControl(editRow, "editField");
  } else {
    focusStart(page);
  }
  return shown;
}

async function fetchAndShow(page: Page): Promise<boolean> {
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
  page.todos = new Map(todos.map((todo) => [todo.id, todo]));
  endEditIfImpossible(page);
  page.rows = new Map(todos.map((todo) => [todo.id, buildRow(page, todo)]));
  const rows = document.createDocumentFragment();
  rows.append(...page.rows.values());
  page.list.replaceChildren(rows);
  showList(page);
  return true;
}

/** BR9.5: an edit can't go on once its todo is gone or done; the banner keeps its text. */
function endEditIfImpossible(page: Page): void {
  const edit = page.edit;
  const todo = edit && page.todos.get(edit.todoId);
  if (!edit || (todo && !todo.done)) {
    return;
  }
  page.edit = undefined;
  showTypedText(page, todo ? TODO_DONE : TODO_GONE, edit.typedText);
}

/** The add form works only when a list is showing (BR6.3). */
function showView(page: Page, view: View): void {
  page.view = view;
  page.loadingView.hidden = view !== "loading";
  page.loadError.hidden = view !== "error";
  page.empty.hidden = view !== "empty";
  page.list.hidden = view !== "list";
  const formDisabled = !isListShown(page);
  page.field.disabled = formDisabled;
  page.addButton.disabled = formDisabled;
}

function showList(page: Page): void {
  showView(page, page.todos.size === 0 ? "empty" : "list");
}

/** False while loading or after a failed load, when an answer about a todo has no row to go to. */
export function isListShown(page: Page): boolean {
  return page.view === "empty" || page.view === "list";
}

/* Rows */

/** Shows a todo in its own row, or in a new one at the end. */
export function showTodo(page: Page, todo: Todo): void {
  page.todos.set(todo.id, todo);
  const row = buildRow(page, todo);
  const old = page.rows.get(todo.id);
  if (old) {
    old.replaceWith(row);
  } else {
    page.list.append(row);
  }
  page.rows.set(todo.id, row);
  showList(page);
}

export function removeTodo(page: Page, id: string): void {
  page.rows.get(id)?.remove();
  page.rows.delete(id);
  page.todos.delete(id);
  showList(page);
}

/** Draws one todo's row again from what the page knows about it. */
export function redrawRow(page: Page, id: string): void {
  const todo = page.todos.get(id);
  if (todo) {
    showTodo(page, todo);
  }
}

function buildRow(page: Page, todo: Todo): HTMLLIElement {
  if (page.edit?.todoId === todo.id) {
    return createEditRow(todo, editState(page.edit), page.actions);
  }
  const row = createRow(todo, page.actions);
  setRowDisabled(row, isRowOff(page, todo.id));
  return row;
}

/** Turns every row's controls on or off in place, after an edit opens or ends or a change starts. */
export function updateRowControls(page: Page): void {
  for (const [id, row] of page.rows) {
    if (id !== page.edit?.todoId) {
      setRowDisabled(row, isRowOff(page, id));
    }
  }
}

/** BR9.1: while one todo is being edited, every other row is off. */
function isRowOff(page: Page, id: string): boolean {
  return page.edit !== undefined || page.running.has(id);
}

/** Brings the open edit's row up to date without drawing it again. */
export function updateEditRow(page: Page, edit: OpenEdit): void {
  const row = page.rows.get(edit.todoId);
  if (row) {
    showEditState(row, editState(edit));
  }
}

function editState({ typedText, message, saving }: OpenEdit): EditState {
  const invalid = message !== undefined && checkText(typedText.trim()) !== undefined;
  return { text: typedText, message, invalid, saving };
}

/* Focus */

export function focusRow(
  page: Page,
  id: string,
  control: Parameters<typeof focusControl>[1],
): void {
  const row = page.rows.get(id);
  if (row && page.view === "list") {
    focusControl(row, control);
  } else {
    focusStart(page);
  }
}

/** The place to start from: "New todo", or "Try again" when there is no list. */
export function focusStart(page: Page): void {
  (page.view === "error" ? page.tryAgain : page.field).focus();
}

/**
 * Notes where the focus is when a request starts. The returned function says whether it may be
 * moved once the answer is in: not if the person has gone on to something outside the row meanwhile.
 */
export function noteFocus(page: Page, id?: string): () => boolean {
  const before = document.activeElement;
  return () => {
    const now = document.activeElement;
    const row = id === undefined ? undefined : page.rows.get(id);
    return now === before || now === null || now === document.body || row?.contains(now) === true;
  };
}

/* Messages */

/** The person did something new, so the last result no longer matters (BR9.11). */
export function clearMessages(page: Page): void {
  page.status.textContent = "";
  page.banner.textContent = "";
  page.keptText = "";
}

export function showBanner(page: Page, message: string): void {
  page.banner.textContent = page.keptText ? `${page.keptText} ${message}` : message;
}

/** BR9.4: says why an edit ended and shows its text, so the person can copy it. */
export function showTypedText(page: Page, reason: string, typedText: string): void {
  page.keptText = `${reason} Your text was: "${typedText}"`;
  page.banner.textContent = page.keptText;
}

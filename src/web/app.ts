import {
  RequestFailure,
  completeTodo,
  createTodo,
  deleteTodo,
  settle,
  type FailureReason,
} from "./api.js";
import { DeleteDialog } from "./deleteDialog.js";
import { cancelEdit, saveEdit, startEdit, typeEdit } from "./editFlow.js";
import {
  SAVE_FAILED,
  TODO_GONE,
  checkText,
  clearMessages,
  createPage,
  focusRow,
  focusStart,
  isListShown,
  load,
  noteFocus,
  redrawRow,
  reload,
  removeTodo,
  showBanner,
  showTodo,
  updateRowControls,
  type Page,
} from "./page.js";

const TIMEOUT: FailureReason = "timeout";
const COMPLETE_FAILED = "Couldn't mark this todo done. Try again.";
const DELETE_FAILED = "Couldn't delete. Try again.";

/** Wires up the page and loads the list. */
export async function startApp(): Promise<void> {
  const page = createPage({
    complete: (id) => void complete(page, id),
    startEdit: (id) => startEdit(page, id),
    askDelete: (id) => askDelete(page, dialog, id),
    typeEdit: (text) => typeEdit(page, text),
    saveEdit: () => void saveEdit(page),
    cancelEdit: () => void cancelEdit(page),
  });
  const dialog = new DeleteDialog(
    {
      dialog: page.dialog,
      text: page.dialogText,
      cancelButton: page.dialogCancel,
      confirmButton: page.dialogConfirm,
    },
    {
      confirm: (id) => void confirmDelete(page, dialog, id),
      cancelled: (id) => focusRow(page, id, "delete"),
    },
  );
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
  page.tryAgain.addEventListener("click", () => {
    clearMessages(page);
    void reload(page);
  });

  if (await load(page)) {
    page.field.focus();
  }
}

/* Adding */

async function add(page: Page): Promise<void> {
  clearMessages(page);
  clearFieldError(page);
  const text = page.field.value.trim();
  const problem = checkText(text);
  if (problem) {
    showFieldError(page, problem);
    page.field.setAttribute("aria-invalid", "true");
    return;
  }

  const mayMoveFocus = noteFocus(page);
  setAdding(page, true);
  try {
    const todo = await createTodo(text);
    while (page.loading) {
      await page.loading;
    }
    if (isListShown(page)) {
      showTodo(page, todo);
    }
    page.field.value = "";
    page.status.textContent = "Todo added";
    if (mayMoveFocus()) {
      focusStart(page);
    }
  } catch (error) {
    await showAddFailure(page, error);
  } finally {
    setAdding(page, false);
  }
}

/** Keeps the typed text. After a timeout the todo may have been saved, so the list is reloaded. */
async function showAddFailure(page: Page, error: unknown): Promise<void> {
  if (error instanceof RequestFailure && error.reason === TIMEOUT) {
    await reload(page);
  }
  const refusal = error instanceof RequestFailure ? error.userMessage : undefined;
  showFieldError(page, refusal ?? SAVE_FAILED);
}

/** Read-only rather than disabled while waiting, so the field keeps the keyboard focus. */
function setAdding(page: Page, isAdding: boolean): void {
  page.field.readOnly = isAdding;
  page.addButton.textContent = isAdding ? "Adding…" : "Add";
}

function clearFieldError(page: Page): void {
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

/* Completing */

/** BR9.6: the row shows the todo as done only once the service has answered. */
async function complete(page: Page, id: string): Promise<void> {
  if (page.edit || page.running.has(id)) {
    return;
  }
  const mayMoveFocus = noteFocus(page, id);
  startChange(page, id);
  const { answer: done, failure } = await settle(completeTodo(id));
  while (page.loading) {
    await page.loading;
  }
  endChange(page, id);
  if (!isListShown(page)) {
    return; // "Try again" fetches the current list.
  }
  if (failure?.code === "NOT_FOUND") {
    await reloadGone(page);
  } else if (failure?.reason === TIMEOUT) {
    // The change may have been saved, so the new list decides what to say (BR9.9).
    if ((await reload(page)) && page.todos.get(id)?.done) {
      page.status.textContent = "Todo completed";
    } else {
      showBanner(page, COMPLETE_FAILED);
    }
  } else if (page.todos.has(id)) {
    const moveFocus = mayMoveFocus();
    if (failure) {
      redrawRow(page, id);
      showBanner(page, COMPLETE_FAILED);
    } else {
      showTodo(page, done);
      page.status.textContent = "Todo completed";
    }
    if (moveFocus) {
      focusRow(page, id, failure ? "box" : "delete");
    }
  }
}

/* Deleting */

function askDelete(page: Page, dialog: DeleteDialog, id: string): void {
  const todo = page.todos.get(id);
  if (todo && !page.edit && !page.running.has(id)) {
    dialog.open(todo);
  }
}

/** BR9.7, BR9.8: the dialog closes as soon as the service has answered, whatever it said. */
async function confirmDelete(page: Page, dialog: DeleteDialog, id: string): Promise<void> {
  startChange(page, id);
  const { failure } = await settle(deleteTodo(id));
  dialog.close();
  while (page.loading) {
    await page.loading;
  }
  endChange(page, id);
  if (!isListShown(page)) {
    focusStart(page); // "Try again" fetches the current list.
    return;
  }
  if (failure?.code === "NOT_FOUND") {
    await reloadGone(page);
  } else if (failure?.reason === TIMEOUT) {
    if ((await reload(page)) && !page.todos.has(id)) {
      page.status.textContent = "Todo deleted";
    } else {
      showBanner(page, DELETE_FAILED);
    }
  } else if (failure) {
    if (page.todos.has(id)) {
      showBanner(page, DELETE_FAILED);
    }
    focusRow(page, id, "delete");
  } else {
    removeTodo(page, id);
    page.status.textContent = "Todo deleted";
    focusStart(page);
  }
}

/* Shared by completing and deleting */

/** Turns the row off until the answer is in, so a repeat press sends nothing (BR9.10). */
function startChange(page: Page, id: string): void {
  clearMessages(page);
  page.running.add(id);
  updateRowControls(page);
}

function endChange(page: Page, id: string): void {
  page.running.delete(id);
  updateRowControls(page);
}

/** BR9.9: someone else deleted the todo. */
async function reloadGone(page: Page): Promise<void> {
  const shown = await reload(page);
  showBanner(page, shown ? `${TODO_GONE} The list has been reloaded.` : TODO_GONE);
}

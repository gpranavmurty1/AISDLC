import { editTodo, settle, type RequestFailure, type Todo } from "./api.js";
import {
  SAVE_FAILED,
  TODO_DONE,
  TODO_GONE,
  checkText,
  clearMessages,
  focusRow,
  isListShown,
  noteFocus,
  redrawRow,
  reload,
  showTodo,
  showTypedText,
  updateEditRow,
  updateRowControls,
  type OpenEdit,
  type Page,
} from "./page.js";

/** BR9.1: opens the row's text for editing. Only one edit can be open. */
export function startEdit(page: Page, id: string): void {
  const todo = page.todos.get(id);
  if (!todo || page.edit || page.running.has(id)) {
    return;
  }
  clearMessages(page);
  page.edit = {
    todoId: id,
    originalText: todo.text,
    typedText: todo.text,
    message: undefined,
    saving: false,
    uncertain: false,
  };
  redrawRow(page, id);
  updateRowControls(page);
  focusRow(page, id, "editField");
}

/** Keeps the typed text up to date, so a reload can show it again (BR9.5). */
export function typeEdit(page: Page, text: string): void {
  if (page.edit) {
    page.edit.typedText = text;
  }
}

/** BR9.2: drops the edit. After a save with no clear answer, the list shows what was kept. */
export async function cancelEdit(page: Page): Promise<void> {
  const edit = page.edit;
  if (!edit || edit.saving) {
    return;
  }
  closeEdit(page, edit);
  if (edit.uncertain) {
    await reload(page);
  } else {
    focusRow(page, edit.todoId, "edit");
  }
}

/** BR9.2, BR9.3: checks the text and sends it. */
export async function saveEdit(page: Page): Promise<void> {
  const edit = page.edit;
  if (!edit || edit.saving) {
    return;
  }
  clearMessages(page);
  const text = edit.typedText.trim();
  if (text === edit.originalText && !edit.uncertain) {
    closeEdit(page, edit);
    focusRow(page, edit.todoId, "edit");
    return;
  }
  edit.message = checkText(text);
  if (edit.message !== undefined) {
    showEditMessage(page, edit);
    focusRow(page, edit.todoId, "editField");
    return;
  }

  const mayMoveFocus = noteFocus(page, edit.todoId);
  edit.saving = true;
  updateEditRow(page, edit);
  const { answer: saved, failure } = await settle(editTodo(edit.todoId, text));
  while (page.loading) {
    await page.loading;
  }
  edit.saving = false;
  if (page.edit !== edit) {
    return; // A reload found the todo gone or done, and has already said so.
  }
  if (failure) {
    await showSaveFailure(page, edit, failure, mayMoveFocus());
  } else {
    finishSave(page, edit, saved, mayMoveFocus());
  }
}

function finishSave(page: Page, edit: OpenEdit, saved: Todo, moveFocus: boolean): void {
  if (!isListShown(page)) {
    // "Try again" fetches the current list. Until then the page can't show what was saved.
    edit.uncertain = true;
    return;
  }
  closeEdit(page, edit);
  showTodo(page, saved);
  page.status.textContent = "Todo updated";
  if (moveFocus) {
    focusRow(page, edit.todoId, "edit");
  }
}

async function showSaveFailure(
  page: Page,
  edit: OpenEdit,
  { reason, code, userMessage }: RequestFailure,
  moveFocus: boolean,
): Promise<void> {
  const isGone = code === "NOT_FOUND";
  if ((isGone || code === "TODO_DONE") && isListShown(page)) {
    closeEdit(page, edit);
    await reload(page);
    showTypedText(page, isGone ? TODO_GONE : TODO_DONE, edit.typedText);
    return;
  }
  if (reason === "timeout" || reason === "lost") {
    // Stays set until a save succeeds: a later refusal says nothing about what this one did.
    edit.uncertain = true;
  }
  edit.message = userMessage ?? SAVE_FAILED;
  if (!isListShown(page)) {
    return; // The message shows when "Try again" opens the edit again.
  }
  showEditMessage(page, edit);
  if (moveFocus) {
    focusRow(page, edit.todoId, "editField");
  }
}

/** Shows the message under the field and announces it in the polite region. */
function showEditMessage(page: Page, edit: OpenEdit): void {
  updateEditRow(page, edit);
  page.status.textContent = edit.message ?? "";
}

function closeEdit(page: Page, edit: OpenEdit): void {
  page.edit = undefined;
  redrawRow(page, edit.todoId);
  updateRowControls(page);
}

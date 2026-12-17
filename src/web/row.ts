import type { Todo } from "./api.js";

/** What a person can do in a row. The page decides what happens next. */
export type RowActions = {
  complete(id: string): void;
  startEdit(id: string): void;
  askDelete(id: string): void;
  /** The text in the edit field changed. */
  typeEdit(text: string): void;
  saveEdit(): void;
  cancelEdit(): void;
};

/** What an open edit shows besides its todo. */
export type EditState = {
  text: string;
  message: string | undefined;
  /** The text itself breaks the rule, as opposed to a save that failed. */
  invalid: boolean;
  saving: boolean;
};

/** The controls that can be given focus, by their `data-testid`. */
const TEST_IDS = {
  box: "todo-row-done-checkbox",
  edit: "todo-row-edit-button",
  delete: "todo-row-delete-button",
  editField: "todo-row-edit-input",
} as const;

const EDIT_ERROR_ID = "todo-row-edit-error";

/** BR6.1: todo text is only ever set as text content, an attribute or a field's value. */
export function createRow(todo: Todo, actions: RowActions): HTMLLIElement {
  const row = document.createElement("li");
  row.append(createBox(todo, actions), createText(todo));
  if (todo.done) {
    row.className = "done";
  } else {
    row.append(
      createButton("Edit", `Edit '${todo.text}'`, TEST_IDS.edit, () => actions.startEdit(todo.id)),
    );
  }
  row.append(
    createButton("Delete", `Delete '${todo.text}'`, TEST_IDS.delete, () =>
      actions.askDelete(todo.id),
    ),
  );
  return row;
}

/** The row while its text is being edited. The browser turns Enter in the field into a submit. */
export function createEditRow(todo: Todo, state: EditState, actions: RowActions): HTMLLIElement {
  const row = document.createElement("li");
  row.className = "editing";

  const field = document.createElement("input");
  field.type = "text";
  field.autocomplete = "off";
  field.value = state.text;
  field.dataset["testid"] = TEST_IDS.editField;
  field.setAttribute("aria-label", `Edit '${todo.text}'`);
  field.setAttribute("aria-describedby", EDIT_ERROR_ID);
  field.addEventListener("input", () => actions.typeEdit(field.value));

  const save = createButton("Save", `Save '${todo.text}'`, "todo-row-save-button");
  save.type = "submit";
  const cancel = createButton(
    "Cancel",
    `Cancel editing '${todo.text}'`,
    "todo-row-cancel-button",
    actions.cancelEdit,
  );
  const controls = document.createElement("div");
  controls.className = "edit-row";
  controls.append(field, save, cancel);

  const error = document.createElement("p");
  error.id = EDIT_ERROR_ID;
  error.className = "error-text";

  const form = document.createElement("form");
  form.noValidate = true;
  form.dataset["testid"] = "todo-row-edit-form";
  form.append(controls, error);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    actions.saveEdit();
  });
  form.addEventListener("keydown", (event) => {
    // While an input method is composing, Escape belongs to it.
    if (event.key === "Escape" && !event.isComposing) {
      event.preventDefault();
      actions.cancelEdit();
    }
  });

  const box = createBox(todo, actions);
  row.append(box, form);
  setRowDisabled(row, false);
  showEditState(row, state);
  return row;
}

/** Updates an open edit in place, so the field keeps its focus and cursor. */
export function showEditState(row: HTMLLIElement, state: EditState): void {
  const field = row.querySelector<HTMLInputElement>('input[type="text"]');
  const error = row.querySelector<HTMLElement>(".error-text");
  if (!field || !error) {
    return;
  }
  // Read-only and marked rather than disabled while saving, so nothing loses the keyboard focus.
  field.readOnly = state.saving;
  for (const button of row.querySelectorAll("button")) {
    button.setAttribute("aria-disabled", String(state.saving));
  }
  error.textContent = state.message ?? "";
  error.hidden = state.message === undefined;
  if (state.invalid) {
    field.setAttribute("aria-invalid", "true");
  } else {
    field.removeAttribute("aria-invalid");
  }
}

/** Turns a row's controls on or off. The box of a done or edited todo always stays off. */
export function setRowDisabled(row: HTMLLIElement, disabled: boolean): void {
  const boxStaysOff = row.className !== "";
  for (const button of row.querySelectorAll("button")) {
    button.disabled = disabled;
  }
  for (const box of row.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
    box.disabled = disabled || boxStaysOff;
  }
}

export function focusControl(row: HTMLLIElement, control: keyof typeof TEST_IDS): void {
  row.querySelector<HTMLElement>(`[data-testid="${TEST_IDS[control]}"]`)?.focus();
}

/** The label makes the pressable area larger than the box itself. */
function createBox(todo: Todo, actions: RowActions): HTMLLabelElement {
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = todo.done;
  box.dataset["testid"] = TEST_IDS.box;
  box.setAttribute("aria-label", `Mark '${todo.text}' done`);
  box.addEventListener("change", () => actions.complete(todo.id));
  const target = document.createElement("label");
  target.className = "box-target";
  target.append(box);
  return target;
}

/** A done todo is marked in words too, not only by its crossed-out text (FR7.2). */
function createText(todo: Todo): HTMLElement {
  const text = document.createElement("span");
  text.className = "todo-text";
  text.textContent = todo.text;
  const holder = document.createElement("div");
  holder.className = "todo-body";
  holder.append(text);
  if (todo.done) {
    const word = document.createElement("span");
    word.className = "done-word";
    word.textContent = "(done)";
    holder.append(" ", word);
  }
  return holder;
}

function createButton(
  text: string,
  label: string,
  testId: string,
  onClick?: () => void,
): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.dataset["testid"] = testId;
  button.setAttribute("aria-label", label);
  if (onClick) {
    button.addEventListener("click", onClick);
  }
  return button;
}

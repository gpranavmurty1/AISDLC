import type { Todo } from "./api.js";

export type DeleteDialogElements = {
  dialog: HTMLDialogElement;
  text: HTMLElement;
  cancelButton: HTMLButtonElement;
  confirmButton: HTMLButtonElement;
};

export type DeleteDialogActions = {
  /** Sends the delete. The dialog stays open until the caller closes it. */
  confirm(id: string): void;
  /** The person changed their mind; the dialog is already closed. */
  cancelled(id: string): void;
};

/** BR9.7: asks before a todo is deleted. While the delete is running, nothing in it responds. */
export class DeleteDialog {
  private todoId: string | undefined;
  private deleting = false;

  constructor(
    private readonly elements: DeleteDialogElements,
    private readonly actions: DeleteDialogActions,
  ) {
    const { dialog, cancelButton, confirmButton } = elements;
    cancelButton.addEventListener("click", () => this.cancel());
    confirmButton.addEventListener("click", () => this.confirm());
    // Browsers differ in whether the key press or the cancel event is what closes a dialog on
    // Escape, so both are stopped while a delete is running.
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && this.deleting) {
        event.preventDefault();
      }
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.cancel();
    });
    // A browser may close the dialog without a cancel event.
    dialog.addEventListener("close", () => this.cancel());
  }

  open(todo: Todo): void {
    if (this.todoId !== undefined) {
      return;
    }
    this.todoId = todo.id;
    this.elements.text.textContent = `"${todo.text}"`;
    this.elements.dialog.showModal();
    this.elements.cancelButton.focus();
  }

  close(): void {
    // Cleared first, so the close event isn't taken for a cancel.
    this.todoId = undefined;
    this.setDeleting(false);
    this.elements.dialog.close();
  }

  private cancel(): void {
    const id = this.todoId;
    if (id === undefined || this.deleting) {
      return;
    }
    this.close();
    this.actions.cancelled(id);
  }

  private confirm(): void {
    if (this.todoId === undefined || this.deleting) {
      return;
    }
    this.setDeleting(true);
    this.actions.confirm(this.todoId);
  }

  /** Marked rather than disabled, so the keyboard focus stays inside the dialog. */
  private setDeleting(deleting: boolean): void {
    this.deleting = deleting;
    this.elements.cancelButton.setAttribute("aria-disabled", String(deleting));
    this.elements.confirmButton.setAttribute("aria-disabled", String(deleting));
  }
}

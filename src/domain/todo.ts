/** One item on the team's shared list (entities.md, contract C2). */
export type Todo = {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
};

/** The data file's shape: the whole list is loaded and saved as one unit. */
export type TodoFile = {
  version: 1;
  todos: Todo[];
};

/** What a todo operation can end in (contract C2). HttpApi maps each kind to a C1 status. */
export type Outcome =
  | { kind: "ok"; todo?: Todo }
  | { kind: "textInvalid"; message: string }
  | { kind: "notFound" }
  | { kind: "todoDone" }
  | { kind: "saveFailed"; cause: string };

export type Refusal = Extract<Outcome, { kind: "textInvalid" | "notFound" | "todoDone" }>;
export type Success = Extract<Outcome, { kind: "ok" }>;

/**
 * A change refuses, succeeds with nothing to change (BR7.5), or gives the next list to save
 * (BR3.1). Only the last one saves.
 */
export type ChangeResult =
  { refused: Refusal } | { unchanged: Success } | { next: readonly Todo[]; outcome: Success };

export type TextCheck = { ok: true; text: string } | { ok: false; message: string };

export const MAX_TEXT_LENGTH = 200;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** BR1.1: trims, then accepts 1 to 200 Unicode code points (an emoji counts as one). */
export function normaliseText(input: string): TextCheck {
  const text = input.trim();
  const length = [...text].length;
  if (length === 0) {
    return { ok: false, message: "A todo needs some text" };
  }
  if (length > MAX_TEXT_LENGTH) {
    return {
      ok: false,
      message: `Too long: ${MAX_TEXT_LENGTH} characters at most (${length} now)`,
    };
  }
  return { ok: true, text };
}

/** BR4.4: a version-1 list of valid todos with unique ids. */
export function isValidTodoFile(value: unknown): value is TodoFile {
  if (!isRecord(value) || value["version"] !== 1 || !Array.isArray(value["todos"])) {
    return false;
  }
  const todos: unknown[] = value["todos"];
  if (!todos.every(isValidTodo)) {
    return false;
  }
  return new Set(todos.map((todo) => todo.id.toLowerCase())).size === todos.length;
}

function isValidTodo(value: unknown): value is Todo {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    UUID_PATTERN.test(value["id"]) &&
    typeof value["text"] === "string" &&
    isStoredText(value["text"]) &&
    typeof value["done"] === "boolean" &&
    typeof value["createdAt"] === "string" &&
    ISO_UTC_PATTERN.test(value["createdAt"]) &&
    !Number.isNaN(Date.parse(value["createdAt"]))
  );
}

/** Stored text was trimmed when it was accepted, so untrimmed text means the file was altered. */
function isStoredText(text: string): boolean {
  const check = normaliseText(text);
  return check.ok && check.text === text;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

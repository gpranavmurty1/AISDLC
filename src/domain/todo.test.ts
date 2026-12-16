import { describe, expect, test } from "vitest";
import { isValidTodoFile, normaliseText, type Todo } from "./todo.js";

const ID_A = "3f2b8a52-6a0e-4c43-9a51-0d6a3f1c7b10";
const ID_B = "9c1d4e77-2b5f-4f0a-8e3d-5b7a9c2e1f44";

function todo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: ID_A,
    text: "Write release notes",
    done: false,
    createdAt: "2026-12-16T09:00:00.000Z",
    ...overrides,
  };
}

describe("normaliseText (BR1.1)", () => {
  test("trims spaces, tabs and line breaks at both ends", () => {
    expect(normaliseText(" \t\n Book  room \r\n ")).toEqual({ ok: true, text: "Book  room" });
  });

  test.each(["", "   ", "\n\t"])("refuses %j, which has no text", (input) => {
    expect(normaliseText(input)).toEqual({ ok: false, message: "A todo needs some text" });
  });

  test("accepts 200 characters and refuses 201, saying how many there are", () => {
    expect(normaliseText("a".repeat(200))).toEqual({ ok: true, text: "a".repeat(200) });
    expect(normaliseText("a".repeat(201))).toEqual({
      ok: false,
      message: "Too long: 200 characters at most (201 now)",
    });
  });

  test("counts an emoji as one character", () => {
    expect(normaliseText("😀".repeat(200)).ok).toBe(true);
    expect(normaliseText("😀".repeat(201)).ok).toBe(false);
  });
});

describe("isValidTodoFile (BR4.4)", () => {
  test("accepts an empty list and a list of valid todos", () => {
    expect(isValidTodoFile({ version: 1, todos: [] })).toBe(true);
    expect(isValidTodoFile({ version: 1, todos: [todo(), todo({ id: ID_B, done: true })] })).toBe(
      true,
    );
  });

  test("refuses two todos with the same id", () => {
    expect(isValidTodoFile({ version: 1, todos: [todo(), todo({ text: "Other" })] })).toBe(false);
  });

  test.each([
    ["wrong version", { version: 2, todos: [] }],
    ["no version", { todos: [] }],
    ["todos not a list", { version: 1, todos: {} }],
    ["a bare list", []],
    ["null", null],
  ])("refuses %s", (_name, value) => {
    expect(isValidTodoFile(value)).toBe(false);
  });

  test.each([
    ["id that is not a UUID", { id: "1" }],
    ["empty text", { text: "" }],
    ["text over 200 characters", { text: "a".repeat(201) }],
    ["done that is not a boolean", { done: "yes" }],
    ["createdAt that is not a date", { createdAt: "yesterday" }],
    ["createdAt with an impossible month", { createdAt: "2026-13-01T00:00:00.000Z" }],
  ])("refuses a todo with %s", (_name, bad) => {
    expect(isValidTodoFile({ version: 1, todos: [{ ...todo(), ...bad }] })).toBe(false);
  });
});

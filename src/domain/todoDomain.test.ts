import { describe, expect, test, vi } from "vitest";
import type { Outcome, Todo } from "./todo.js";
import { MAX_WAITING_CHANGES, TodoDomain, type TodoStore } from "./todoDomain.js";

/** An in-memory store that can fail on demand and can hold a save until it is let go. */
class FakeStore implements TodoStore {
  saved: Todo[][] = [];
  failNext: Error | undefined;
  private gate: Promise<void> | undefined;

  constructor(private readonly initial: Todo[] = []) {}

  load(): Promise<Todo[]> {
    return Promise.resolve(this.initial);
  }

  async save(todos: readonly Todo[]): Promise<void> {
    await this.gate;
    if (this.failNext) {
      const error = this.failNext;
      this.failNext = undefined;
      throw error;
    }
    this.saved.push([...todos]);
  }

  /** Makes saves wait; the returned function lets them go. */
  hold(): () => void {
    let release = () => {};
    this.gate = new Promise((resolve) => {
      release = resolve;
    });
    return release;
  }
}

const EXISTING: Todo = {
  id: "3f2b8a52-6a0e-4c43-9a51-0d6a3f1c7b10",
  text: "Already here",
  done: true,
  createdAt: "2026-12-16T09:00:00.000Z",
};

const OPEN: Todo = {
  id: "7a1d9c34-52be-4f0e-8c6b-2f9e4b7d1a22",
  text: "Still open",
  done: false,
  createdAt: "2026-12-16T10:00:00.000Z",
};
const LAST: Todo = {
  id: "c05e7f81-0b3d-4a6c-b2d4-91e8a7c6f533",
  text: "Last one",
  done: false,
  createdAt: "2026-12-16T11:00:00.000Z",
};
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

/** A domain holding a done todo, then two that aren't done. */
async function openWithThree(): Promise<{ store: FakeStore; domain: TodoDomain }> {
  const store = new FakeStore([EXISTING, OPEN, LAST]);
  return { store, domain: await TodoDomain.open(store) };
}

const texts = (todos: readonly Todo[] | undefined) => todos?.map((todo) => todo.text);

/** Lets every promise that is ready run. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

describe("create", () => {
  test("adds a trimmed, not-done todo with a UUID at the end, and saves it", async () => {
    const store = new FakeStore([EXISTING]);
    const domain = await TodoDomain.open(store);
    const outcome = await domain.create("  Book room ");
    const created = domain.list()[1];
    expect(outcome).toEqual({ kind: "ok", todo: created });
    expect(created).toMatchObject({ text: "Book room", done: false });
    expect(created?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-/);
    expect(new Date(created?.createdAt ?? "").toISOString()).toBe(created?.createdAt);
    expect(domain.list()[0]).toEqual(EXISTING);
    expect(store.saved).toEqual([domain.list()]);
  });

  test.each([
    ["   ", "A todo needs some text"],
    ["a".repeat(201), "Too long: 200 characters at most (201 now)"],
  ])("refuses bad text and saves nothing", async (text, message) => {
    const store = new FakeStore();
    const domain = await TodoDomain.open(store);
    expect(await domain.create(text)).toEqual({ kind: "textInvalid", message });
    expect(domain.list()).toEqual([]);
    expect(store.saved).toEqual([]);
  });
});

describe("complete", () => {
  test("marks the todo done and keeps its place, text and creation time", async () => {
    const { store, domain } = await openWithThree();
    const done = { ...OPEN, done: true };
    expect(await domain.complete(OPEN.id)).toEqual({ kind: "ok", todo: done });
    expect(domain.list()).toEqual([EXISTING, done, LAST]);
    expect(store.saved).toEqual([[EXISTING, done, LAST]]);
  });

  test("completing again succeeds without saving, even when the store fails", async () => {
    const { store, domain } = await openWithThree();
    store.failNext = new Error("disk full");
    expect(await domain.complete(EXISTING.id)).toEqual({ kind: "ok", todo: EXISTING });
    expect(domain.list()).toEqual([EXISTING, OPEN, LAST]);
    expect(store.saved).toEqual([]);
  });

  test("an unknown id, or one in another case, is not found", async () => {
    const { store, domain } = await openWithThree();
    for (const id of [UNKNOWN_ID, OPEN.id.toUpperCase(), "", "not a uuid"]) {
      expect(await domain.complete(id)).toEqual({ kind: "notFound" });
    }
    expect(store.saved).toEqual([]);
  });
});

describe("edit", () => {
  test("trims and replaces the text and keeps everything else", async () => {
    const { store, domain } = await openWithThree();
    const edited = { ...OPEN, text: "New words" };
    expect(await domain.edit(OPEN.id, "  New words ")).toEqual({ kind: "ok", todo: edited });
    expect(domain.list()).toEqual([EXISTING, edited, LAST]);
    expect(store.saved).toEqual([[EXISTING, edited, LAST]]);
  });

  test.each([
    ["an unknown id, whatever the text", UNKNOWN_ID, "", { kind: "notFound" }],
    ["a done todo", EXISTING.id, "Fine", { kind: "todoDone" }],
    ["a done todo with bad text, as done", EXISTING.id, "   ", { kind: "todoDone" }],
    ["empty text", OPEN.id, "   ", { kind: "textInvalid", message: "A todo needs some text" }],
    [
      "too-long text",
      OPEN.id,
      "a".repeat(201),
      { kind: "textInvalid", message: "Too long: 200 characters at most (201 now)" },
    ],
  ])("refuses %s", async (_name, id, text, refusal) => {
    const { store, domain } = await openWithThree();
    expect(await domain.edit(id, text)).toEqual(refusal);
    expect(domain.list()).toEqual([EXISTING, OPEN, LAST]);
    expect(store.saved).toEqual([]);
  });

  test("the same text succeeds without saving, even when the store fails", async () => {
    const { store, domain } = await openWithThree();
    store.failNext = new Error("disk full");
    expect(await domain.edit(OPEN.id, ` ${OPEN.text} `)).toEqual({ kind: "ok", todo: OPEN });
    expect(store.saved).toEqual([]);
  });
});

describe("remove", () => {
  test("removes done and not-done todos, keeps the order, and finds nothing a second time", async () => {
    const { store, domain } = await openWithThree();
    expect(await domain.remove(OPEN.id)).toEqual({ kind: "ok" });
    expect(domain.list()).toEqual([EXISTING, LAST]);
    expect(await domain.remove(OPEN.id)).toEqual({ kind: "notFound" });
    expect(await domain.remove(EXISTING.id)).toEqual({ kind: "ok" });
    expect(store.saved).toEqual([[EXISTING, LAST], [LAST]]);
  });
});

describe("changes to existing todos in the queue", () => {
  const CHANGES: [string, (domain: TodoDomain, report: () => void) => Promise<Outcome>][] = [
    ["complete", (domain, report) => domain.complete(OPEN.id, report)],
    ["edit", (domain, report) => domain.edit(OPEN.id, "Lost", report)],
    ["delete", (domain, report) => domain.remove(OPEN.id, report)],
  ];

  test.each(CHANGES)(
    "a failed save of a %s leaves the list as it was, and the next change still runs",
    async (_name, change) => {
      const { store, domain } = await openWithThree();
      const before = structuredClone(domain.list());
      store.failNext = new Error("disk full");
      const report = vi.fn();
      expect(await change(domain, report)).toEqual({ kind: "saveFailed", cause: "disk full" });
      expect(report).toHaveBeenCalledExactlyOnceWith(new Error("disk full"));
      expect(domain.list()).toEqual(before);
      expect(await domain.complete(LAST.id)).toMatchObject({ kind: "ok" });
      expect(domain.list()).toEqual([EXISTING, OPEN, { ...LAST, done: true }]);
    },
  );

  test("of two edits sent together, the later text stays", async () => {
    const { domain } = await openWithThree();
    const outcomes = await Promise.all([domain.edit(OPEN.id, "One"), domain.edit(OPEN.id, "Two")]);
    expect(outcomes.map((outcome) => outcome.kind)).toEqual(["ok", "ok"]);
    expect(texts(domain.list())).toEqual(["Already here", "Two", "Last one"]);
  });

  test("an edit behind a complete is refused as done, and behind a delete as not found", async () => {
    const { domain } = await openWithThree();
    const complete = domain.complete(OPEN.id);
    const editDone = domain.edit(OPEN.id, "Too late");
    const remove = domain.remove(LAST.id);
    const editGone = domain.edit(LAST.id, "Too late");
    expect([await complete, await remove].map((outcome) => outcome.kind)).toEqual(["ok", "ok"]);
    expect(await editDone).toEqual({ kind: "todoDone" });
    expect(await editGone).toEqual({ kind: "notFound" });
    expect(domain.list()).toEqual([EXISTING, { ...OPEN, done: true }]);
  });
});

describe("change queue", () => {
  test("a failed save keeps the old list, reports the cause, and the next change still runs", async () => {
    const store = new FakeStore([EXISTING]);
    const domain = await TodoDomain.open(store);
    const diskFull = new Error("disk full");
    store.failNext = diskFull;
    const report = vi.fn();
    const failed = domain.create("Lost", report);
    const next = domain.create("Kept");
    expect(await failed).toEqual({ kind: "saveFailed", cause: "disk full" });
    expect(report).toHaveBeenCalledExactlyOnceWith(diskFull);
    expect(await next).toMatchObject({ kind: "ok" });
    expect(texts(domain.list())).toEqual(["Already here", "Kept"]);
  });

  test("a change that throws rejects its caller only", async () => {
    const domain = await TodoDomain.open(new FakeStore());
    const broken = domain.enqueue(() => {
      throw new Error("bug");
    });
    const next = domain.create("Still works");
    await expect(broken).rejects.toThrow("bug");
    expect(await next).toMatchObject({ kind: "ok" });
  });

  test("20 concurrent creates are each stored once, in order", async () => {
    const store = new FakeStore();
    const domain = await TodoDomain.open(store);
    const wanted = Array.from({ length: 20 }, (_, index) => `Todo ${index}`);
    await Promise.all(wanted.map((text) => domain.create(text)));
    expect(texts(domain.list())).toEqual(wanted);
    expect(store.saved.map((list) => list.length)).toEqual(wanted.map((_, index) => index + 1));
  });

  test("listing doesn't wait for a slow save and shows only saved todos", async () => {
    const store = new FakeStore([EXISTING]);
    const domain = await TodoDomain.open(store);
    const release = store.hold();
    const create = domain.create("Slow");
    await settle();
    expect(texts(domain.list())).toEqual(["Already here"]);
    release();
    await create;
    expect(texts(domain.list())).toEqual(["Already here", "Slow"]);
  });

  test("refuses the 101st waiting change at once", async () => {
    const store = new FakeStore();
    const domain = await TodoDomain.open(store);
    const release = store.hold();
    const running = domain.create("Running");
    await settle();
    const waiting = Array.from({ length: MAX_WAITING_CHANGES }, (_, i) => domain.create(`W${i}`));
    expect(await domain.create("One too many")).toEqual({ kind: "saveFailed", cause: "busy" });
    release();
    const outcomes = await Promise.all([running, ...waiting]);
    expect(outcomes.every((outcome) => outcome.kind === "ok")).toBe(true);
    expect(domain.list()).toHaveLength(101);
  });
});

describe("close", () => {
  test("finishes the change in progress and refuses the waiting and later ones", async () => {
    const store = new FakeStore();
    const domain = await TodoDomain.open(store);
    const release = store.hold();
    const running = domain.create("In progress");
    await settle();
    const waiting = domain.create("Waiting");
    let closed = false;
    const closing = domain.close().then((finished) => {
      closed = true;
      return finished;
    });
    const refused = { kind: "saveFailed", cause: "shutting down" };
    expect(await waiting).toEqual(refused);
    expect(await domain.create("Late")).toEqual(refused);
    expect(closed).toBe(false);
    release();
    expect(await closing).toBe(true);
    expect(await running).toMatchObject({ kind: "ok" });
    expect(texts(store.saved.at(-1))).toEqual(["In progress"]);
  });

  test("gives up on a save that takes longer than the grace time", async () => {
    const store = new FakeStore();
    const domain = await TodoDomain.open(store);
    const release = store.hold();
    const running = domain.create("Stuck");
    await settle();
    expect(await domain.close(20)).toBe(false);
    release();
    await running;
  });
});

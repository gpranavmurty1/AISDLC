import { randomUUID } from "node:crypto";
import { normaliseText, type ChangeResult, type Outcome, type Todo } from "./todo.js";

/** What the domain needs from storage; FileStore implements it. */
export type TodoStore = {
  load(): Promise<Todo[]>;
  save(todos: readonly Todo[]): Promise<void>;
};

/** Receives the cause of a `saveFailed` outcome, so the caller can log it with its request id. */
export type ReportSaveFailure = (cause: unknown) => void;

export type Change = (list: Todo[]) => ChangeResult;

export const MAX_WAITING_CHANGES = 100;
export const CLOSE_GRACE_MS = 5000;

/** Owns the list and every rule about it; applies changes one at a time (BR3.1, BR3.2). */
export class TodoDomain {
  /** The end of the promise chain that runs changes in arrival order. It never rejects. */
  private tail: Promise<void> = Promise.resolve();
  /** One refusal function per change that has not started. */
  private readonly waiting = new Set<(cause: Error) => void>();
  private closed = false;

  private constructor(
    private readonly store: TodoStore,
    private todos: readonly Todo[],
  ) {}

  static async open(store: TodoStore): Promise<TodoDomain> {
    return new TodoDomain(store, await store.load());
  }

  /** BR1.3: the in-memory list in stored order. Never waits for the change queue. */
  list(): readonly Todo[] {
    return this.todos;
  }

  /** BR1.1, BR1.2: adds a todo at the end of the list. */
  create(text: string, reportSaveFailure?: ReportSaveFailure): Promise<Outcome> {
    return this.enqueue((list) => {
      const check = normaliseText(text);
      if (!check.ok) {
        return { refused: { kind: "textInvalid", message: check.message } };
      }
      const todo: Todo = {
        id: randomUUID(),
        text: check.text,
        done: false,
        createdAt: new Date().toISOString(),
      };
      return { next: [...list, todo], outcome: { kind: "ok", todo } };
    }, reportSaveFailure);
  }

  /**
   * Runs a change when its turn comes and resolves once its list is saved. Rejects only if the
   * change function itself throws, which is a programming error; the queue carries on either way.
   */
  enqueue(change: Change, reportSaveFailure: ReportSaveFailure = () => {}): Promise<Outcome> {
    const fail = (cause: unknown): Outcome => {
      reportSaveFailure(cause);
      return { kind: "saveFailed", cause: cause instanceof Error ? cause.message : String(cause) };
    };
    if (this.closed) {
      return Promise.resolve(fail(new Error("shutting down")));
    }
    if (this.waiting.size >= MAX_WAITING_CHANGES) {
      return Promise.resolve(fail(new Error("busy")));
    }
    return new Promise((resolve, reject) => {
      const refuse = (cause: Error) => resolve(fail(cause));
      this.waiting.add(refuse);
      this.tail = this.tail.then(async () => {
        if (!this.waiting.delete(refuse)) {
          return; // Already refused by close().
        }
        await this.apply(change, fail).then(resolve, reject);
      });
    });
  }

  /**
   * NFR6.6: refuses every change that has not started and waits for the one in progress, up to
   * `graceMs`. Resolves false if that change was still running when the time was up.
   */
  async close(graceMs: number = CLOSE_GRACE_MS): Promise<boolean> {
    this.closed = true;
    const refusals = [...this.waiting];
    this.waiting.clear();
    for (const refuse of refusals) {
      refuse(new Error("shutting down"));
    }
    let timer: NodeJS.Timeout | undefined;
    const timeUp = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), graceMs);
    });
    const finished = await Promise.race([this.tail.then(() => true as const), timeUp]);
    clearTimeout(timer);
    return finished;
  }

  private async apply(change: Change, fail: (cause: unknown) => Outcome): Promise<Outcome> {
    const result = change([...this.todos]);
    if ("refused" in result) {
      return result.refused;
    }
    try {
      await this.store.save(result.next);
    } catch (error) {
      return fail(error);
    }
    this.todos = result.next;
    return result.outcome;
  }
}

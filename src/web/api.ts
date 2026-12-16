/** What the page uses of contract C1's Todo. The page is built apart from the service code. */
export type Todo = {
  id: string;
  text: string;
  done: boolean;
};

export const REQUEST_TIMEOUT_MS = 10_000;

/** Why a request didn't succeed. `userMessage` is set when the service refused what was sent. */
export class RequestFailure extends Error {
  override name = "RequestFailure";

  constructor(
    readonly reason: "timeout" | "refused" | "failed",
    readonly userMessage?: string,
    options?: ErrorOptions,
  ) {
    super(userMessage ?? `Request ${reason}`, options);
  }
}

export async function listTodos(): Promise<Todo[]> {
  const body = (await send("GET")) as { todos?: Todo[] } | null;
  if (!Array.isArray(body?.todos)) {
    throw new RequestFailure("failed");
  }
  return body.todos;
}

export async function createTodo(text: string): Promise<Todo> {
  return (await send("POST", { text })) as Todo;
}

/** Sends one request, with no automatic retry, and gives its parsed answer. */
async function send(method: string, body?: unknown): Promise<unknown> {
  const init: RequestInit = { method, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  let response: Response;
  let answer: unknown;
  try {
    response = await fetch("/api/todos", init);
    answer = await response.json();
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new RequestFailure(timedOut ? "timeout" : "failed", undefined, { cause: error });
  }
  if (response.ok) {
    return answer;
  }
  const message = (answer as { error?: { message?: string } } | null)?.error?.message;
  throw response.status < 500
    ? new RequestFailure("refused", message)
    : new RequestFailure("failed");
}

/** What the page uses of contract C1's Todo. The page is built apart from the service code. */
export type Todo = {
  id: string;
  text: string;
  done: boolean;
};

export const REQUEST_TIMEOUT_MS = 10_000;

const LIST_ADDRESS = "/api/todos";

/**
 * Why a request didn't succeed. After `timeout` or `lost` the service never answered, so the change
 * may or may not have been saved. `refused` and `failed` are answers: nothing was changed.
 */
export type FailureReason = "timeout" | "lost" | "refused" | "failed";

export class RequestFailure extends Error {
  override name = "RequestFailure";
  /** The service's error code, such as NOT_FOUND. */
  readonly code: string | undefined;
  /** Set when the service refused what was sent. */
  readonly userMessage: string | undefined;

  constructor(
    readonly reason: FailureReason,
    details: { code?: string | undefined; userMessage?: string | undefined } = {},
    options?: ErrorOptions,
  ) {
    super(details.userMessage ?? `Request ${reason}`, options);
    this.code = details.code;
    this.userMessage = details.userMessage;
  }
}

export async function listTodos(): Promise<Todo[]> {
  const body = (await send("GET", LIST_ADDRESS)) as { todos?: Todo[] } | null;
  if (!Array.isArray(body?.todos)) {
    throw new RequestFailure("failed");
  }
  return body.todos;
}

export async function createTodo(text: string): Promise<Todo> {
  return (await send("POST", LIST_ADDRESS, { text })) as Todo;
}

export async function completeTodo(id: string): Promise<Todo> {
  return (await send("POST", `${addressOf(id)}/complete`)) as Todo;
}

export async function editTodo(id: string, text: string): Promise<Todo> {
  return (await send("PATCH", addressOf(id), { text })) as Todo;
}

export async function deleteTodo(id: string): Promise<void> {
  await send("DELETE", addressOf(id));
}

/** Waits for a request and gives its answer or its failure, so the caller can handle both alike. */
export async function settle<T>(
  request: Promise<T>,
): Promise<{ answer: T; failure?: undefined } | { answer?: undefined; failure: RequestFailure }> {
  try {
    return { answer: await request };
  } catch (error) {
    const isKnown = error instanceof RequestFailure;
    return { failure: isKnown ? error : new RequestFailure("failed", {}, { cause: error }) };
  }
}

function addressOf(id: string): string {
  return `${LIST_ADDRESS}/${encodeURIComponent(id)}`;
}

/** Sends one request, with no automatic retry, and gives its parsed answer, if it has a body. */
async function send(method: string, address: string, body?: unknown): Promise<unknown> {
  const init: RequestInit = { method, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  let response: Response;
  let answer: unknown;
  try {
    response = await fetch(address, init);
    answer = response.status === 204 ? undefined : await response.json();
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new RequestFailure(timedOut ? "timeout" : "lost", {}, { cause: error });
  }
  if (response.ok) {
    return answer;
  }
  const error = (answer as { error?: { code?: string; message?: string } } | null)?.error;
  throw response.status < 500
    ? new RequestFailure("refused", { code: error?.code, userMessage: error?.message })
    : new RequestFailure("failed", { code: error?.code });
}

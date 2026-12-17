// Proves the service end to end (NFR6.5, NFR6.8): starts the built service on a temporary data file,
// adds four todos through the API, completes one, edits one and deletes one, stops the service,
// starts it again and checks that the whole list is the same. Run `npm run build` first. Exits 1 if
// anything is not as expected.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const MAIN = fileURLToPath(new URL("../dist/main.js", import.meta.url));
const STEP_LIMIT_MS = 10_000;

const folder = await mkdtemp(path.join(tmpdir(), "todo-restart-"));
const dataFile = path.join(folder, "todos.json");
const port = await findFreePort();
const origin = `http://127.0.0.1:${port}`;
let service;

try {
  await startService();
  const page = await fetch(`${origin}/`, withLimit());
  assert.equal(page.status, 200, "the page is served");
  assert.match(await page.text(), /Team Todos/, "the page is the todo page");
  const script = await fetch(`${origin}/main.js`, withLimit());
  assert.equal(script.status, 200, "the page's script is served");
  assert.deepEqual(await listTodos(), [], "a new data file starts with an empty list");

  const untouched = await createTodo(`Survives a restart ${Date.now()}`);
  const toComplete = await createTodo("To complete");
  const toEdit = await createTodo("To edit");
  const toDelete = await createTodo("To delete");
  const expected = [
    untouched,
    { ...toComplete, done: true },
    { ...toEdit, text: "Edited before the restart" },
  ];
  await changeTodo("POST", `${toComplete.id}/complete`, 200);
  await changeTodo("PATCH", toEdit.id, 200, { text: "Edited before the restart" });
  await changeTodo("DELETE", toDelete.id, 204);
  assert.deepEqual(await listTodos(), expected, "the changes are listed before the restart");
  await stopService();
  assert.deepEqual(await readdir(folder), ["todos.json"], "only the data file is left behind");

  await startService();
  assert.deepEqual(await listTodos(), expected, "the whole list is the same after the restart");
  await stopService();
  console.log(
    "Restart check passed: added, completed, edited and deleted todos are the same after a restart.",
  );
} catch (error) {
  console.error("Restart check failed:", error);
  process.exitCode = 1;
} finally {
  service?.kill("SIGKILL");
  await rm(folder, { recursive: true, force: true });
}

/** Starts the built service and waits for its startup log line. */
async function startService() {
  service = spawn(process.execPath, [MAIN], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), TODO_DATA_FILE: dataFile },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const output = [];
  const started = new Promise((resolve, reject) => {
    createInterface({ input: service.stdout }).on("line", (line) => {
      output.push(line);
      if (JSON.parse(line).event === "startup") {
        resolve();
      }
    });
    service.once("error", reject);
    service.once("exit", (code) => {
      reject(new Error(`The service exited with code ${code}:\n${output.join("\n")}`));
    });
  });
  await within(started, "the service to start");
}

async function stopService() {
  const exited = once(service, "exit");
  service.kill("SIGTERM");
  const [code] = await within(exited, "the service to stop");
  assert.equal(code, 0, "the service stops cleanly on SIGTERM");
}

async function listTodos() {
  const response = await fetch(`${origin}/api/todos`, withLimit());
  assert.equal(response.status, 200, "the list answers 200");
  return (await response.json()).todos;
}

async function createTodo(text) {
  const response = await fetch(`${origin}/api/todos`, {
    ...withLimit(),
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ text }),
  });
  assert.equal(response.status, 201, "the todo is created");
  const todo = await response.json();
  assert.equal(todo.text, text);
  return todo;
}

/** Completes, edits or deletes a todo, and checks the answer's status. */
async function changeTodo(method, idAndAction, status, body) {
  const response = await fetch(`${origin}/api/todos/${idAndAction}`, {
    ...withLimit(),
    method,
    headers: { "Content-Type": "application/json", Origin: origin },
    body: body && JSON.stringify(body),
  });
  assert.equal(response.status, status, `${method} answers ${status}`);
}

function withLimit() {
  return { signal: AbortSignal.timeout(STEP_LIMIT_MS) };
}

async function within(promise, what) {
  let timer;
  const timeUp = new Promise((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`Waited too long for ${what}`)), STEP_LIMIT_MS);
  });
  try {
    return await Promise.race([promise, timeUp]);
  } finally {
    clearTimeout(timer);
  }
}

/** Asks the system for a free port, then lets it go for the service to use. */
async function findFreePort() {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port: free } = probe.address();
  probe.close();
  await once(probe, "close");
  return free;
}

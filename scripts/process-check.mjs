// Checks how the built service starts and stops as a real process (NFR6.4, NFR6.6, NFR6.7): when it
// must refuse to start, and what SIGTERM does while a save is running. Run `npm run build` first.
// Exits 1 if anything is not as expected.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const MAIN = fileURLToPath(new URL("../dist/main.js", import.meta.url));
const SLOW_SAVE = new URL("./slow-save.mjs", import.meta.url).href;
const STEP_LIMIT_MS = 10_000;
/** What the service gives a save in progress before it exits anyway. */
const GRACE_MS = 5000;

const CHECKS = {
  "a bad PORT stops startup": badPort,
  "a port in use stops startup and leaves no lock": portInUse,
  "a corrupt data file stops startup and is left untouched": corruptFile,
  "a second copy on the same data file is refused": secondCopy,
  "SIGTERM finishes the save in progress and refuses the waiting change": stopDuringSave,
  "SIGTERM gives up on a save that takes longer than 5 seconds": stopDuringStuckSave,
};

/** Every service started by the current check, so that none outlives it. */
let services = [];

for (const [name, check] of Object.entries(CHECKS)) {
  const folder = await mkdtemp(path.join(tmpdir(), "todo-process-"));
  try {
    await check(path.join(folder, "todos.json"), folder);
    console.log(`ok      ${name}`);
  } catch (error) {
    console.error(`FAILED  ${name}\n`, error);
    process.exitCode = 1;
  } finally {
    for (const service of services) {
      service.process.kill("SIGKILL");
    }
    services = [];
    await rm(folder, { recursive: true, force: true });
  }
}
if (!process.exitCode) {
  console.log("Process check passed: the service refuses bad starts and stops cleanly.");
}

async function badPort(dataFile, folder) {
  const service = run({ dataFile, port: "http" });
  assert.match(await refusal(service), /PORT must be a whole number/);
  assert.deepEqual(await readdir(folder), [], "nothing is written");
}

async function portInUse(dataFile, folder) {
  const other = createServer().listen(0, "127.0.0.1");
  await once(other, "listening");
  try {
    const service = run({ dataFile, port: other.address().port });
    assert.match(await refusal(service), /EADDRINUSE/);
    assert.deepEqual(await readdir(folder), [], "the lock is released");
  } finally {
    other.close();
  }
}

async function corruptFile(dataFile, folder) {
  await writeFile(dataFile, '{"version":1,"todos":[');
  const service = run({ dataFile, port: await findFreePort() });
  const message = await refusal(service);
  assert.ok(message.includes(dataFile), "the message names the file");
  assert.equal(await readFile(dataFile, "utf8"), '{"version":1,"todos":[');
  assert.deepEqual(await readdir(folder), ["todos.json"], "the lock is released");
}

async function secondCopy(dataFile) {
  const first = run({ dataFile, port: await findFreePort() });
  await first.waitFor("startup");
  const lock = await readFile(`${dataFile}.lock`, "utf8");

  const second = run({ dataFile, port: await findFreePort() });
  assert.match(await refusal(second), /Another copy is using/);
  assert.equal(await readFile(`${dataFile}.lock`, "utf8"), lock, "the first copy keeps its lock");

  first.process.kill("SIGTERM");
  assert.equal(await first.exitCode(), 0);
}

async function stopDuringSave(dataFile, folder) {
  const port = await findFreePort();
  const service = run({ dataFile, port, slowSaveMs: 1500 });
  await service.waitFor("startup");

  const saving = create(port, "Being saved");
  await service.waitFor("test-save-started");
  const waiting = create(port, "Still waiting");
  await pause(300); // Long enough for the second request to join the queue.
  service.process.kill("SIGTERM");
  await service.waitFor("shutdown");

  const refused = await waiting;
  assert.equal(refused.status, 500);
  assert.equal(refused.body.error.code, "SAVE_FAILED");
  await assert.rejects(
    create(port, "Too late"),
    { code: "ECONNREFUSED" },
    "new connections are refused",
  );

  const saved = await saving;
  assert.equal(saved.status, 201, "the save in progress is finished and answered");
  assert.equal(await service.exitCode(), 0);
  assert.deepEqual(JSON.parse(await readFile(dataFile, "utf8")).todos, [saved.body]);
  assert.deepEqual(await readdir(folder), ["todos.json"], "no lock or temp file is left");
  assert.equal(service.find("shutdown").signal, "SIGTERM");
  const causes = service.lines.filter((line) => line.operation === "save");
  assert.deepEqual(
    causes.map((line) => line.cause.message),
    ["shutting down"],
  );
}

async function stopDuringStuckSave(dataFile) {
  const before = JSON.stringify({ version: 1, todos: [] });
  await writeFile(dataFile, before);
  const port = await findFreePort();
  const service = run({ dataFile, port, slowSaveMs: 60_000 });
  await service.waitFor("startup");

  const unanswered = assert.rejects(create(port, "Never saved"), "no success is reported");
  await service.waitFor("test-save-started");
  const stoppedAt = performance.now();
  service.process.kill("SIGTERM");
  assert.equal(await service.exitCode(), 0);
  const took = performance.now() - stoppedAt;

  assert.ok(took >= GRACE_MS - 100, `the save got its 5 seconds, not ${Math.round(took)} ms`);
  assert.ok(took < GRACE_MS + 2500, `the service then exits, but took ${Math.round(took)} ms`);
  await unanswered;
  assert.equal(await readFile(dataFile, "utf8"), before, "the old list is still in place");
}

/** Waits for a service that must not start: exit code 1, no startup line. Gives the logged cause. */
async function refusal(service) {
  assert.equal(await service.exitCode(), 1);
  assert.equal(service.find("startup"), undefined, "the service never reports that it started");
  return service.find("error").cause.message;
}

/** Starts the built service and collects its log lines. */
function run({ dataFile, port, slowSaveMs }) {
  const slow = slowSaveMs === undefined ? [] : ["--import", SLOW_SAVE];
  const child = spawn(process.execPath, [...slow, MAIN], {
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(port),
      TODO_DATA_FILE: dataFile,
      SLOW_SAVE_MS: String(slowSaveMs ?? 0),
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const lines = [];
  // "close" comes after the output has been read to its end, unlike "exit".
  const closed = once(child, "close").then(([code]) => code);
  createInterface({ input: child.stdout }).on("line", (line) => lines.push(JSON.parse(line)));

  const find = (event) => lines.find((line) => line.event === event);
  const service = {
    process: child,
    lines,
    find,
    exitCode: () => within(closed, "the service to exit"),
    async waitFor(event) {
      const giveUpAt = performance.now() + STEP_LIMIT_MS;
      while (!find(event)) {
        const ended = child.exitCode !== null || performance.now() > giveUpAt;
        assert.ok(!ended, `no "${event}" line. Log so far: ${JSON.stringify(lines)}`);
        await pause(10);
      }
    },
  };
  services.push(service);
  return service;
}

/** Adds a todo over a connection of its own; `fetch` would reuse one that is already open. */
function create(port, text) {
  const answer = new Promise((resolve, reject) => {
    const options = {
      host: "127.0.0.1",
      port,
      method: "POST",
      path: "/api/todos",
      headers: { "Content-Type": "application/json", Origin: `http://127.0.0.1:${port}` },
      agent: false,
      signal: AbortSignal.timeout(STEP_LIMIT_MS),
    };
    const req = request(options, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (body += chunk));
      res.on("error", reject);
      res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
    });
    req.on("error", reject);
    req.end(JSON.stringify({ text }));
  });
  // A check that fails early never awaits this; its own error is the one to report.
  answer.catch(() => {});
  return answer;
}

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
  const { port } = probe.address();
  probe.close();
  await once(probe, "close");
  return port;
}

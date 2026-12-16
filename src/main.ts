import { mkdir } from "node:fs/promises";
import type { Server } from "node:http";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { createApiServer } from "./api/server.js";
import { readConfig, type Config } from "./config.js";
import { TodoDomain } from "./domain/todoDomain.js";
import { logError, logRequest, logShutdown, logStartup } from "./log.js";
import { FileStore, removeStrayTempFiles } from "./storage/fileStore.js";
import { acquireLock, releaseLock } from "./storage/lock.js";

const PAGE_ROOT = fileURLToPath(new URL("./web", import.meta.url));
/** How long answers already being written get to reach their clients during a shutdown. */
const FLUSH_MS = 500;
const IDLE_CHECK_MS = 20;

/** The data file whose lock this process may hold; undefined until it tries to take it. */
let lockedDataFile: string | undefined;

function exit(code: number): never {
  if (lockedDataFile !== undefined) {
    // Only removes a lock that holds this process's own pid.
    releaseLock(lockedDataFile);
  }
  process.exit(code);
}

/** Last resort: the data file is never touched here, and saves are atomic, so exiting is safe. */
process.on("uncaughtException", (cause) => {
  logError({ operation: "uncaughtException", cause });
  exit(1);
});

async function start(config: Config): Promise<void> {
  const { host, port, dataFile } = config;
  await mkdir(path.dirname(dataFile), { recursive: true });

  lockedDataFile = dataFile;
  if ((await acquireLock(dataFile)).reclaimed) {
    logStartupOddity("took over the lock of a copy that is no longer running");
  }
  for (const name of await removeStrayTempFiles(dataFile)) {
    logStartupOddity(`removed ${name}, left by an interrupted save`);
  }

  const domain = await TodoDomain.open(new FileStore(dataFile));
  const server = createApiServer({
    todos: domain,
    pageRoot: PAGE_ROOT,
    log: { request: logRequest, error: logError },
  });
  await listen(server, host, port);
  server.on("error", (cause) => logError({ operation: "server", cause }));
  stopOnSignals(server, domain);
  logStartup({ host, port, dataFile, todoCount: domain.list().length });
}

function logStartupOddity(message: string): void {
  logError({ operation: "startup", cause: new Error(message) });
}

/** Rejects if the address can't be used; Node's message names the cause, host and port. */
function listen(server: Server, host: string, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.off("error", reject);
      resolve();
    });
  });
}

/** The first SIGINT or SIGTERM stops cleanly; a second one exits at once. */
function stopOnSignals(server: Server, domain: TodoDomain): void {
  let stopping = false;
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => {
      if (stopping) {
        exit(1);
      }
      stopping = true;
      logShutdown(signal);
      void stop(server, domain).then(() => exit(0));
    });
  }
}

/** NFR6.6: no new connections, the save in progress may finish, then pending answers go out. */
async function stop(server: Server, domain: TodoDomain): Promise<void> {
  const closed = new Promise((resolve) => server.close(resolve));
  if (!(await domain.close())) {
    logError({ operation: "shutdown", cause: new Error("a save was still running; exiting") });
  }
  const idleCheck = setInterval(() => server.closeIdleConnections(), IDLE_CHECK_MS);
  await Promise.race([closed, delay(FLUSH_MS)]);
  clearInterval(idleCheck);
  server.closeAllConnections();
}

try {
  await start(readConfig(process.env));
} catch (cause) {
  logError({ operation: "startup", cause });
  exit(1);
}

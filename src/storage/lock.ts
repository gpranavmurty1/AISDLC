import { readFileSync, unlinkSync } from "node:fs";
import { readFile, unlink, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { StartupError } from "./fileStore.js";

const MAX_ATTEMPTS = 3;
const UNREADABLE_PID_RETRY_MS = 100;

export type AcquiredLock = {
  /** True when a lock left behind by a process that is no longer running was taken over. */
  reclaimed: boolean;
};

export function lockPathFor(dataFile: string): string {
  return `${dataFile}.lock`;
}

/**
 * Makes this process the only one using the data file (NFR2.4). Throws StartupError when another
 * live process holds the lock, and leaves that lock alone.
 */
export async function acquireLock(dataFile: string): Promise<AcquiredLock> {
  const lockFile = lockPathFor(dataFile);
  let reclaimed = false;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    if (await tryCreate(lockFile)) {
      return { reclaimed };
    }
    if (await isHeldByLiveProcess(lockFile)) {
      break;
    }
    await unlink(lockFile).catch(ignoreMissing);
    reclaimed = true;
  }
  throw new StartupError(`Another copy is using ${dataFile} (lock file ${lockFile})`);
}

/** Removes the lock if this process owns it. Synchronous, so it also works in a last-gasp exit. */
export function releaseLock(dataFile: string): void {
  const lockFile = lockPathFor(dataFile);
  try {
    if (parsePid(readFileSync(lockFile, "utf8")) === process.pid) {
      unlinkSync(lockFile);
    }
  } catch (error) {
    ignoreMissing(error);
  }
}

async function tryCreate(lockFile: string): Promise<boolean> {
  try {
    await writeFile(lockFile, `${process.pid}\n`, { flag: "wx", mode: 0o600 });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      return false;
    }
    throw error;
  }
}

async function isHeldByLiveProcess(lockFile: string): Promise<boolean> {
  let pid = await readPid(lockFile);
  if (pid === undefined) {
    // Another copy may have created the file and not yet written its pid, so look once more.
    await delay(UNREADABLE_PID_RETRY_MS);
    pid = await readPid(lockFile);
  }
  // This process has not taken the lock yet, so its own pid in the file is a reused number.
  return pid !== undefined && pid !== process.pid && isAlive(pid);
}

async function readPid(lockFile: string): Promise<number | undefined> {
  try {
    return parsePid(await readFile(lockFile, "utf8"));
  } catch (error) {
    ignoreMissing(error);
    return undefined;
  }
}

function parsePid(content: string): number | undefined {
  const pid = /^\d+$/.test(content.trim()) ? Number(content.trim()) : 0;
  return Number.isSafeInteger(pid) && pid > 0 ? pid : undefined;
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM means the process exists but belongs to another user.
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function ignoreMissing(error: unknown): void {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
    throw error;
  }
}

import { randomBytes } from "node:crypto";
import { open, readFile, readdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { isValidTodoFile, type Todo, type TodoFile } from "../domain/todo.js";

/** A problem that must stop the service from starting; the message names the file and the cause. */
export class StartupError extends Error {
  override name = "StartupError";
}

const FILE_MODE = 0o600;
const TEMP_SUFFIX_PATTERN = /^\.tmp-[0-9a-f]{16}$/;

/** Loads and saves the whole todo list as one local JSON file. */
export class FileStore {
  constructor(private readonly dataFile: string) {}

  /** BR4.1, BR4.2: a missing file is an empty list; a bad file stops startup. Never writes. */
  async load(): Promise<Todo[]> {
    const bytes = await this.readIfPresent();
    if (bytes === undefined) {
      return [];
    }
    const content = this.parse(bytes);
    if (!isValidTodoFile(content)) {
      throw new StartupError(`The data file ${this.dataFile} is not a valid version 1 todo list`);
    }
    return content.todos;
  }

  /** BR4.3: temp file in the same folder, flushed, then renamed over the data file. */
  async save(todos: readonly Todo[]): Promise<void> {
    const content: TodoFile = { version: 1, todos: [...todos] };
    const tempFile = `${this.dataFile}.tmp-${randomBytes(8).toString("hex")}`;
    try {
      await writeAndFlush(tempFile, JSON.stringify(content));
      await rename(tempFile, this.dataFile);
    } catch (error) {
      // The save error is what matters. A temp file that can't be removed is cleaned at startup.
      await unlink(tempFile).catch(() => undefined);
      throw error;
    }
    await flushFolder(path.dirname(this.dataFile));
  }

  private async readIfPresent(): Promise<Buffer | undefined> {
    try {
      return await readFile(this.dataFile);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        return undefined;
      }
      throw new StartupError(`Can't read the data file ${this.dataFile}: ${code ?? "unknown"}`, {
        cause: error,
      });
    }
  }

  private parse(bytes: Buffer): unknown {
    try {
      return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      // The parser's own message quotes the file's content, which could put todo text in the log.
      throw new StartupError(`The data file ${this.dataFile} is not valid JSON`);
    }
  }
}

/** Deletes temp files left by an interrupted save and returns their names. */
export async function removeStrayTempFiles(dataFile: string): Promise<string[]> {
  const folder = path.dirname(dataFile);
  const base = path.basename(dataFile);
  const strays = (await readdir(folder)).filter(
    (name) => name.startsWith(base) && TEMP_SUFFIX_PATTERN.test(name.slice(base.length)),
  );
  for (const name of strays) {
    await unlink(path.join(folder, name));
  }
  return strays;
}

async function writeAndFlush(file: string, content: string): Promise<void> {
  const handle = await open(file, "wx", FILE_MODE);
  try {
    await handle.writeFile(content, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
}

/**
 * Best effort: some platforms can't flush a folder. The rename has already happened, so reporting
 * a failure here would tell the caller the old list is still in place when it isn't.
 */
async function flushFolder(folder: string): Promise<void> {
  try {
    const handle = await open(folder, "r");
    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  } catch {
    // Ignored on purpose, see above.
  }
}

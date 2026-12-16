// Test aid for process-check.mjs, loaded into the service with `node --import`. It makes every save
// take SLOW_SAVE_MS by delaying its rename, and reports when a save gets that far. The service
// itself has no setting for this.
import fsPromises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";

const delayMs = Number(process.env.SLOW_SAVE_MS);
const rename = fsPromises.rename;

fsPromises.rename = async (from, to) => {
  process.stdout.write(`${JSON.stringify({ event: "test-save-started" })}\n`);
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  await rename(from, to);
};
// Makes the replacement visible to modules that import `rename` by name.
syncBuiltinESMExports();

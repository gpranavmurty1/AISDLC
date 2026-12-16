import path from "node:path";

export type Config = {
  host: string;
  port: number;
  /** Absolute path of the JSON data file. */
  dataFile: string;
};

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_PORT = "3000";
const DEFAULT_DATA_FILE = "./data/todos.json";

/** BR5.1: reads the settings; a variable that is unset or empty gets its default. */
export function readConfig(env: Record<string, string | undefined>): Config {
  return {
    host: env["HOST"] || DEFAULT_HOST,
    port: parsePort(env["PORT"] || DEFAULT_PORT),
    dataFile: path.resolve(env["TODO_DATA_FILE"] || DEFAULT_DATA_FILE),
  };
}

function parsePort(value: string): number {
  const port = /^\d+$/.test(value) ? Number(value) : 0;
  if (port < 1 || port > 65_535) {
    throw new Error(`PORT must be a whole number from 1 to 65535, but it is "${value}"`);
  }
  return port;
}

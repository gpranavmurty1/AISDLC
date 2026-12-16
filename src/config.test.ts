import path from "node:path";
import { expect, test } from "vitest";
import { readConfig } from "./config.js";

test("uses the documented defaults when nothing is set, or set to nothing", () => {
  const defaults = {
    host: "127.0.0.1",
    port: 3000,
    dataFile: path.resolve("data", "todos.json"),
  };
  expect(readConfig({})).toEqual(defaults);
  expect(readConfig({ HOST: "", PORT: "", TODO_DATA_FILE: "" })).toEqual(defaults);
});

test("takes each setting from its variable and makes the file path absolute", () => {
  const env = { HOST: "0.0.0.0", PORT: "8080", TODO_DATA_FILE: "lists/team.json" };
  expect(readConfig(env)).toEqual({
    host: "0.0.0.0",
    port: 8080,
    dataFile: path.resolve("lists/team.json"),
  });
});

test.each(["1", "65535"])("accepts PORT %s", (value) => {
  expect(readConfig({ PORT: value }).port).toBe(Number(value));
});

test.each(["0", "65536", "-1", "80.5", "http", " ", "0x50"])("refuses PORT %j", (value) => {
  expect(() => readConfig({ PORT: value })).toThrow(/PORT must be a whole number from 1 to 65535/);
});

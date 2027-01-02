// Compiles the tests with tsc and runs them with the built-in node:test runner.
// "server-only" is a marker package that only Next.js provides, so the tests get an empty stand-in for it.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = (command, args, env = {}) =>
  spawnSync(command, args, { stdio: "inherit", env: { ...process.env, ...env }, shell: process.platform === "win32" });

rmSync(".test-build", { recursive: true, force: true });
if (run("npx", ["tsc", "-p", "tsconfig.test.json"]).status !== 0) process.exit(1);

mkdirSync(".test-build/node_modules/server-only", { recursive: true });
writeFileSync(".test-build/node_modules/server-only/index.js", "");

const dataDir = mkdtempSync(join(tmpdir(), "too-tury-test-"));
const files = readdirSync(".test-build/tests").filter((name) => name.endsWith(".test.js")).map((name) => join(".test-build", "tests", name));
const result = spawnSync(process.execPath, ["--test", ...files], {
  stdio: "inherit", env: { ...process.env, TOO_TURY_DATA_DIR: dataDir },
});
rmSync(dataDir, { recursive: true, force: true });
rmSync(".test-build", { recursive: true, force: true });
process.exit(result.status ?? 1);

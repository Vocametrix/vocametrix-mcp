// The Claude Desktop extension (manifest.json) and the MCP Registry entry
// (server.json) must announce the npm version; they drifted to 0.1.6 once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const pkg = read("package.json");

test("manifest.json and server.json carry the package version", () => {
  assert.equal(read("manifest.json").version, pkg.version);
  const server = read("server.json");
  assert.equal(server.version, pkg.version);
  for (const p of server.packages) assert.equal(p.version, pkg.version);
});

test("server.json is registered under the package's mcpName", () => {
  assert.equal(read("server.json").name, pkg.mcpName);
});

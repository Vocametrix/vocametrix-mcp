// Copies package.json's version into manifest.json (Claude Desktop extension)
// and server.json (MCP Registry). Runs from `npm version`, so a release bumps
// all three at once; tests/release-files.test.mjs fails if they drift.
import { readFileSync, writeFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
for (const file of ["manifest.json", "server.json"]) {
  const json = JSON.parse(readFileSync(file, "utf8"));
  json.version = version;
  for (const pkg of json.packages ?? []) pkg.version = version;
  writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}
console.log(`manifest.json and server.json set to ${version}`);

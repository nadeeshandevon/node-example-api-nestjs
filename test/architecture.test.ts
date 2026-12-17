import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { it } from "node:test";

const modules = ["customers", "products", "orders", "shared/auth"];
const moduleOf = (file: string) => modules.find((m) => file.startsWith(`${m}/`));

it("modules import each other only through index.ts", () => {
  const violations: string[] = [];
  for (const entry of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!entry.endsWith(".ts")) continue;
    const source = readFileSync(path.join("src", entry), "utf8");
    for (const [, spec] of source.matchAll(/(?:from|import\s*\(?)\s*["'](\.[^"']+)["']/g)) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(entry), spec));
      const owner = moduleOf(target);
      if (owner && owner !== moduleOf(entry) && target !== `${owner}/index.js`) {
        violations.push(`${entry} -> ${spec}`);
      }
    }
  }
  assert.deepEqual(violations, []);
});

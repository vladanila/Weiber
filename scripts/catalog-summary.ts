import { readFileSync, writeFileSync } from "node:fs";
import { CATEGORIES, TOOLS } from "../src/data/catalog";
import { FILE_WORKFLOWS } from "../src/data/workflows";

const workflows = Object.values(FILE_WORKFLOWS);
const sources = workflows.length;
const routes = workflows.reduce((sum, targets) => sum + targets.length, 0);
const summary = [
  "<!-- catalog-summary -->",
  `The catalog has **${TOOLS.length} tools** in **${CATEGORIES.length} categories**. **${sources} source tools** offer **${routes} file handoffs**.`,
  "",
  CATEGORIES.map((category) => {
    const count = TOOLS.filter((tool) => tool.categoryId === category.id).length;
    return `${category.name} (${count})`;
  }).join(" · "),
  "<!-- /catalog-summary -->",
].join("\n");

const memory = readFileSync("memory.md", "utf8");
const block = /<!-- catalog-summary -->[\s\S]*?<!-- \/catalog-summary -->/;
if (!block.test(memory)) throw new Error("Missing catalog summary markers in memory.md");
const updated = memory.replace(block, summary.replaceAll("\n", memory.includes("\r\n") ? "\r\n" : "\n"));
if (process.argv.includes("--check")) {
  if (updated !== memory) throw new Error("Catalog summary changed. Run npm run catalog and review memory.md.");
} else if (updated !== memory) {
  writeFileSync("memory.md", updated);
}
console.log(summary);

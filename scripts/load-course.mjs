// Loads assets/js/course-data.js and platform.js into a sandbox and returns the objects.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export function load() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of ["course-data.js", "platform.js"]) vm.runInContext(fs.readFileSync(path.join(root, "assets/js", f), "utf8"), ctx);
  return { C: ctx.window.COURSE, PL: ctx.window.PLATFORM, root };
}

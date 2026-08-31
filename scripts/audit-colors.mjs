// Palette audit: fails if any hex color outside the five allowed appears in
// compiled CSS (dist/), source files, or index.html.
// Allowed: #05080B #0B1117 #35F0A0 #12492F #FFB43D (+ 8-digit alpha variants
// of those same five).
import { readFileSync, existsSync } from "node:fs";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

const ALLOWED = new Set(["05080b", "0b1117", "35f0a0", "12492f", "ffb43d"]);
const HEX_RE = /#([0-9a-fA-F]{3,8})\b/g;

const SCAN_DIRS = ["src", "worker", "dist"];
const SCAN_FILES = ["index.html"];
const EXTS = new Set([".css", ".html", ".ts", ".tsx", ".js", ".svg", ".json"]);
// generated bundles worth scanning live under dist; skip sourcemaps
const SKIP_RE = /\.map$|node_modules/;

function* walk(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (SKIP_RE.test(full)) continue;
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (EXTS.has(path.extname(full))) yield full;
  }
}

const files = [...SCAN_FILES.filter(existsSync)];
for (const dir of SCAN_DIRS) files.push(...walk(dir));

const violations = [];
for (const file of files) {
  // `%23` is a URL-encoded `#`: colors inside data: URI SVGs (the cursors)
  // would otherwise slip past the audit entirely
  const text = readFileSync(file, "utf8").replaceAll("%23", "#");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    for (const m of line.matchAll(HEX_RE)) {
      const hex = m[1].toLowerCase();
      // zero-alpha hex (#0000, #00000000, #xxxxxx00) never paints — allow
      if (
        (hex.length === 4 && hex[3] === "0") ||
        (hex.length === 8 && hex.slice(6) === "00")
      )
        continue;
      const base = hex.length === 8 ? hex.slice(0, 6) : hex;
      if (hex.length >= 6 && ALLOWED.has(base)) continue;
      violations.push(`${file}:${i + 1}  #${m[1]}`);
    }
  });
}

if (violations.length > 0) {
  console.error("PALETTE VIOLATIONS:");
  for (const v of violations) console.error("  " + v);
  process.exit(1);
} else {
  console.log(`palette audit clean (${files.length} files scanned)`);
}

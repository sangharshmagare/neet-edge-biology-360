import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = readFileSync(resolve(process.cwd(), "../app.js"), "utf8");
const ARRAY_NAMES = ["RANKUP_REAL_PYQS", "EXTRA_VERIFIED_PYQS", "DIAGRAM_VERIFIED_PYQS"];

function extractArray(name) {
  const match = new RegExp("\\bconst\\s+" + name + "\\s*=").exec(source);
  if (!match) return [];
  const start = source.indexOf("[", match.index + match[0].length);
  if (start < 0) throw new Error(name + ": array literal not found");
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < source.length; i++) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "\`") { quote = char; continue; }
    if (char === "[") depth++;
    else if (char === "]") {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(source.slice(start, i + 1)); }
        catch (error) { throw new Error(name + ": records are not JSON-compatible: " + error.message); }
      }
    }
  }
  throw new Error(name + ": unterminated array literal");
}

const all = ARRAY_NAMES.flatMap(name => extractArray(name).map((q, index) => ({ ...q, __bank: name, __index: index })));
const issues = [], ids = new Map(), stems = new Map();
for (const q of all) {
  const label = q.id || q.__bank + "[" + q.__index + "]";
  for (const field of ["id", "cls", "chapter", "year", "question", "options", "correct", "explanation"]) {
    if (q[field] === undefined || q[field] === null || q[field] === "") issues.push({ severity: "error", code: "missing_field", id: label, field });
  }
  if (q.id && ids.has(q.id)) issues.push({ severity: "error", code: "duplicate_id", id: q.id, firstBank: ids.get(q.id), bank: q.__bank });
  else if (q.id) ids.set(q.id, q.__bank);
  const stem = String(q.question || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (stem && stems.has(stem)) issues.push({ severity: "warning", code: "duplicate_normalized_stem", id: label, duplicateOf: stems.get(stem) });
  else if (stem) stems.set(stem, label);
  if (q.options && typeof q.options === "object") {
    for (const option of ["A", "B", "C", "D"]) {
      if (typeof q.options[option] !== "string" || !q.options[option].trim()) issues.push({ severity: "error", code: "invalid_option", id: label, option });
    }
  }
  if (q.correct && !["A", "B", "C", "D"].includes(String(q.correct).toUpperCase())) issues.push({ severity: "error", code: "invalid_answer_key", id: label, answer: q.correct });
  if (q.year && (!Number.isInteger(Number(q.year)) || Number(q.year) < 1980 || Number(q.year) > 2100)) issues.push({ severity: "error", code: "invalid_year", id: label, year: q.year });
  if (q.examLabel && /cancelled/i.test(q.examLabel)) issues.push({ severity: "warning", code: "cancelled_paper", id: label, examLabel: q.examLabel });
  if (!q.source && !q.sourceUrl && !q.sourceReference && !q.sourcePage) issues.push({ severity: "warning", code: "missing_source_reference", id: label, bank: q.__bank });
}
const summary = {
  totalRecords: all.length,
  banks: Object.fromEntries(ARRAY_NAMES.map(name => [name, all.filter(q => q.__bank === name).length])),
  uniqueIds: ids.size,
  errors: issues.filter(x => x.severity === "error").length,
  warnings: issues.filter(x => x.severity === "warning").length,
  issueCodes: Object.fromEntries([...new Set(issues.map(x => x.code))].map(code => [code, issues.filter(x => x.code === code).length]))
};
console.log(JSON.stringify({ summary, issues }, null, 2));
if (summary.errors) process.exitCode = 1;

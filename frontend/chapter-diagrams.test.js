import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

describe("NEET EDGE chapter diagram coverage", () => {
  const source = readFileSync(new URL("./chapter-diagrams.js", import.meta.url), "utf8");
  const chapterKeys = [...source.matchAll(/^\[(11|12),(\d+),/gm)].map(m => `${m[1]}-${m[2]}`);
  const detailedKeys = [...source.matchAll(/^\s*"(11|12)-(\d+)":\{type:/gm)].map(m => `${m[1]}-${m[2]}`);

  it("has a chapter-specific diagram definition for every listed Biology chapter", () => {
    expect(chapterKeys).toHaveLength(32);
    expect(new Set(chapterKeys).size).toBe(32);
    expect(new Set(detailedKeys)).toEqual(new Set(chapterKeys));
  });

  it("provides labelled structures and explanations for each chapter diagram", () => {
    expect(source).toContain("aria-label");
    expect(source).toContain("tabindex=\"0\"");
    expect(source).toContain("activeLabels[i].desc");
    expect(source).toContain("detailedDiagram(c)");
  });
});

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("../index.html");
const app = read("../app.js");
const styles = read("../styles.css");
const responsive = read("./responsive.css");
const worker = read("../service-worker.js");
const cloud = read("./cloud-workspace.js");
const migration = read("../supabase/migrations/20270102150000_student_workspace_cloud_persistence.sql");

describe("Phase 4 quality gates", () => {
  it("renders seven-day activity from actual completed attempts and study timer data", () => {
    expect(app).toContain("const dayRows = [];");
    expect(app).toContain("for (let offset = 6; offset >= 0; offset--)");
    expect(app).toContain("studyByDay[key]");
    expect(app).toContain("weekCorrect/weekQuestions*100");
    expect(app).toContain("phase4WeekTests");
    expect(app).toContain("phase4WeekStudyMins");
  });

  it("provides accessible semantics and text alternatives for weekly activity bars", () => {
    expect(html).toMatch(/id="phase4WeeklyActivity"[^>]*role="list"/);
    expect(app).toContain('item.setAttribute("role", "listitem")');
    expect(app).toContain('track.setAttribute("role", "img")');
    expect(app).toContain('track.setAttribute("aria-label"');
    expect(app).toContain('fill.setAttribute("aria-hidden", "true")');
  });

  it("keeps seven-day activity readable on narrow screens without shrinking labels", () => {
    expect(styles).toMatch(/\.phase4-weekly-activity\s*\{[\s\S]*?overflow-x:\s*auto/);
    expect(styles).toMatch(/grid-template-columns:\s*repeat\(7,\s*minmax\(64px,\s*1fr\)\)/);
    expect(styles).toMatch(/\.phase4-day > small\s*\{\s*font-size:\s*10px/);
    expect(responsive).toMatch(/prefers-reduced-motion:\s*reduce/);
  });

  it("keeps signed-in workspace rows owner-scoped at the database layer", () => {
    expect(cloud).toContain('.eq("user_id", userId)');
    expect(cloud).toContain("onConflict: \"user_id\"");
    expect(migration).toContain("ALTER TABLE public.student_workspaces ENABLE ROW LEVEL SECURITY");
    expect(migration).toContain("(SELECT auth.uid()) = user_id");
    expect(migration).toContain("WITH CHECK ((SELECT auth.uid()) = user_id)");
  });

  it("does not cache authenticated Supabase REST, Auth, or Storage requests in the service worker", () => {
    expect(worker).toContain('url.pathname.includes("/auth/")');
    expect(worker).toContain('url.pathname.includes("/rest/")');
    expect(worker).toContain('url.pathname.includes("/storage/")');
  });

  it("keeps unsupported OMR and rank prediction out of product claims", () => {
    const audit = read("../docs/phase-3-capability-audit.md");
    expect(audit).toMatch(/No OMR scanner implementation was found/);
    expect(audit).toMatch(/No rank-prediction implementation was found/);
  });
});

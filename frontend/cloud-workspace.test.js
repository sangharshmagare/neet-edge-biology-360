import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const migration = readFileSync(new URL("../supabase/migrations/20270102150000_student_workspace_cloud_persistence.sql", import.meta.url), "utf8");
const client = readFileSync(new URL("./cloud-workspace.js", import.meta.url), "utf8");

describe("Cloud workspace persistence", () => {
  it("creates a private per-user workspace table with owner-only RLS", () => {
    expect(migration).toMatch(/CREATE TABLE IF NOT EXISTS public\.student_workspaces/);
    expect(migration).toMatch(/ENABLE ROW LEVEL SECURITY/);
    expect(migration).toMatch(/TO authenticated[\s\S]*?auth\.uid\(\)\) = user_id/);
    expect(migration).toMatch(/WITH CHECK \(\(SELECT auth\.uid\(\)\) = user_id\)/);
    expect(migration).toMatch(/REVOKE ALL ON TABLE public\.student_workspaces FROM anon, authenticated/);
  });

  it("loads and upserts only the signed-in student's workspace", () => {
    expect(client).toMatch(/\.eq\("user_id", userId\)/);
    expect(client).toMatch(/user_id: userId/);
    expect(client).toMatch(/onConflict: "user_id"/);
  });
});

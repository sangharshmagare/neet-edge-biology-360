import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../supabase/migrations/20270102143000_assign_unique_six_digit_student_ids.sql", import.meta.url),
  "utf8"
);

describe("Supabase student identity schema", () => {
  it("generates six-digit IDs on profile insert and explicit ID update", () => {
    expect(migration).toMatch(/BEFORE INSERT OR UPDATE OF student_id ON public\.profiles/);
    expect(migration).toMatch(/lpad\(\(floor\(random\(\) \* 1000000\)::integer\)::text, 6, '0'\)/);
  });

  it("enforces six-digit format and uniqueness without exposing ID generation", () => {
    expect(migration).toMatch(/student_id ~ '\^\[0-9\]\{6\}\$'/);
    expect(migration).toMatch(/CREATE UNIQUE INDEX IF NOT EXISTS profiles_student_id_unique/);
    expect(migration).toMatch(/REVOKE ALL ON FUNCTION public\.assign_student_id\(\) FROM PUBLIC, anon, authenticated/);
  });
});

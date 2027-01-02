import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const reader = readFileSync(new URL("./ncert-storage.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20270102104006_index_student_attempt_foreign_keys.sql", import.meta.url), "utf8");

describe("NCERT PDF reader race and storage regression guards", () => {
  it("tracks the selected chapter generation before starting an asynchronous PDF open", () => {
    expect(reader).toContain("selectionGeneration=0");
    expect(reader).toContain("const openingName=selectedName;");
    expect(reader).toContain("const openingGeneration=selectionGeneration;");
  });

  it("discards stale PDF loads when the student switches chapters or returns to the library", () => {
    expect(reader).toContain("if(openingGeneration!==selectionGeneration||openingName!==selectedName)return;");
    expect(reader).toContain("if(openingGeneration!==selectionGeneration||openingName!==selectedName){");
    expect(reader).toContain("selectionGeneration++;stopDocument();reader.classList.remove(\"is-open\")");
    expect(reader).toContain("if(openingGeneration!==selectionGeneration&&selectedName&&reader.classList.contains(\"is-open\"))openPdf();");
  });

  it("does not let an older cancelled page render delete a newer render task", () => {
    expect(reader).toContain("if(task&&tasks.get(number)===task)tasks.delete(number);");
  });

  it("indexes all student-attempt foreign-key columns flagged by Supabase", () => {
    expect(migration).toContain("question_attempts_test_attempt_id_idx");
    expect(migration).toContain("question_attempts_user_id_idx");
    expect(migration).toContain("test_attempts_user_id_idx");
  });
});

import { describe, it, expect, vi } from "vitest";
import { fetchAttempts, fetchMistakes, summarizeAttempts } from "./dashboard-data.js";

globalThis.NEET_EDGE_API_BASE = "http://localhost:8000/api";

describe("dashboard data", () => {
  it("summarizes saved attempts without sample values", () => {
    expect(summarizeAttempts([
      { correct: 8, incorrect: 2, score: 30 },
      { correct: 5, incorrect: 5, score: 15 }
    ])).toEqual({ tests: 2, questions: 20, accuracy: 65, best: 30 });
  });

  it("returns zero metrics for an empty history", () => {
    expect(summarizeAttempts([])).toEqual({ tests: 0, questions: 0, accuracy: 0, best: 0 });
  });

  it("loads and validates attempt and mistake arrays", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [{ id: 1 }] })
      .mockResolvedValueOnce({ ok: true, json: async () => [{ question_id: 2 }] });
    await expect(fetchAttempts(5, fetchImpl)).resolves.toEqual([{ id: 1 }]);
    await expect(fetchMistakes(5, fetchImpl)).resolves.toEqual([{ question_id: 2 }]);
  });

  it("rejects a failed API response", async () => {
    await expect(fetchAttempts(20, async () => ({ ok: false, status: 503 })))
      .rejects.toThrow("503");
  });
});

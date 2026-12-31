import { describe, it, expect, vi, beforeEach } from "vitest";
import { PyqSession } from "./pyq-engine.js";
const questions = [{ id: 7, question: "Q?", options: { A: "one", B: "two", C: "three", D: "four" } }];
describe("PyqSession", () => {
  beforeEach(() => { globalThis.fetch = vi.fn(); });
  it("loads questions without answer keys", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => questions });
    const session = new PyqSession({ apiBase: "http://localhost:8000/api" }); await session.load({ classLevel: 11 });
    expect(session.snapshot().current.id).toBe(7);
    expect(session.snapshot().current.correct_option).toBeUndefined();
  });
  it("records and clears an answer", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => questions });
    const session = new PyqSession({ apiBase: "http://localhost:8000/api" }); await session.load();
    session.select("b"); expect(session.snapshot().answers[7]).toBe("B");
    session.clearAnswer(); expect(session.snapshot().answered).toBe(0);
  });
  it("submits selected and unanswered questions", async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => questions });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ score: 4 }) });
    const session = new PyqSession({ apiBase: "http://localhost:8000/api" }); await session.load(); session.select("A");
    const result = await session.submit(); expect(result.score).toBe(4);
    expect(JSON.parse(fetch.mock.calls[1][1].body).answers).toHaveLength(1);
  });
});

/** NEET EDGE Biology PYQ session controller. */
export class PyqSession {
  constructor({ apiBase = (globalThis.NEET_EDGE_API_BASE || ((globalThis.location?.hostname === "localhost" || globalThis.location?.hostname === "127.0.0.1") ? "http://127.0.0.1:8000/api" : "")), onChange = () => {} } = {}) {
    this.apiBase = String(apiBase || "").replace(/\/$/, "");
    this.onChange = onChange;
    this.questions = []; this.answers = new Map(); this.index = 0;
    this.result = null; this.submitting = false;
  }
  emit() { this.onChange(this.snapshot()); }
  snapshot() {
    return { questions: this.questions, index: this.index,
      current: this.questions[this.index] ?? null,
      answers: Object.fromEntries(this.answers), answered: this.answers.size,
      total: this.questions.length, result: this.result, submitting: this.submitting };
  }
  async load({ classLevel, chapter, year, limit = 30 } = {}) {
    if (!this.apiBase) throw new Error("Live question API is not configured. The backend must be deployed and its URL added to NEET_EDGE_API_BASE.");
    const params = new URLSearchParams({ limit: String(Math.min(90, Math.max(1, limit))) });
    if (classLevel) params.set("class_level", String(classLevel));
    if (chapter) params.set("chapter", chapter);
    if (year) params.set("year", String(year));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let response;
    try { response = await fetch(this.apiBase + "/pyq?" + params, { signal: controller.signal }); }
    catch (error) { if (error.name === "AbortError") throw new Error("PYQ request timed out. Check backend availability and try again."); throw new Error("Cannot reach the PYQ server. The backend may not be deployed or the API URL may be incorrect."); }
    finally { clearTimeout(timeout); }
    if (!response.ok) throw new Error("Could not load PYQs (" + response.status + ")");
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Invalid question response from server");
    this.questions = rows; this.answers.clear(); this.index = 0; this.result = null;
    this.emit(); return this.snapshot();
  }
  select(option) {
    if (!this.questions.length || this.result) return;
    const key = String(option).toUpperCase();
    if (!["A", "B", "C", "D"].includes(key)) throw new Error("Choose A, B, C or D");
    this.answers.set(this.questions[this.index].id, key); this.emit();
  }
  clearAnswer() {
    if (!this.questions.length || this.result) return;
    this.answers.delete(this.questions[this.index].id); this.emit();
  }
  goTo(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.questions.length) return;
    this.index = index; this.emit();
  }
  next() { this.goTo(Math.min(this.index + 1, this.questions.length - 1)); }
  previous() { this.goTo(Math.max(this.index - 1, 0)); }
  async submit() {
    if (!this.apiBase) throw new Error("Live question API is not configured.");
    if (this.submitting) throw new Error("Submission already in progress");
    if (!this.questions.length) throw new Error("No questions loaded");
    this.submitting = true; this.emit();
    try {
      const answers = this.questions.map(q => ({ question_id: q.id, selected_option: this.answers.get(q.id) ?? null }));
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      let response;
      try { response = await fetch(this.apiBase + "/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }), signal: controller.signal
      }); } catch (error) { if (error.name === "AbortError") throw new Error("Submission timed out. Check your connection before retrying."); throw new Error("Cannot reach the submission server."); } finally { clearTimeout(timeout); }
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Submission failed (" + response.status + ")");
      this.result = payload; this.emit(); return payload;
    } finally { this.submitting = false; this.emit(); }
  }
}
export function startCountdown(seconds, onTick, onExpire) {
  let remaining = Math.max(0, Math.floor(seconds)), expired = false;
  onTick(remaining);
  const timer = setInterval(() => {
    if (remaining > 0) remaining -= 1;
    onTick(remaining);
    if (remaining === 0 && !expired) { expired = true; clearInterval(timer); onExpire(); }
  }, 1000);
  return () => clearInterval(timer);
}

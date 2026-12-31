const DEFAULT_LOCAL_API = "http://127.0.0.1:8000/api";

export function apiBase() {
  if (globalThis.NEET_EDGE_API_BASE) return String(globalThis.NEET_EDGE_API_BASE).replace(/\\/$/, "");
  const host = globalThis.location?.hostname;
  if (host === "localhost" || host === "127.0.0.1") return DEFAULT_LOCAL_API;
  throw new Error("Live backend is not configured. Deploy the API and set NEET_EDGE_API_BASE.");
}

async function getJson(path, fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(apiBase() + path);
  if (!response.ok) throw new Error("API request failed (" + response.status + ")");
  return response.json();
}

export async function fetchAttempts(limit = 20, fetchImpl = globalThis.fetch) {
  const rows = await getJson("/attempts?limit=" + encodeURIComponent(limit), fetchImpl);
  if (!Array.isArray(rows)) throw new Error("Invalid attempts response");
  return rows;
}

export async function fetchMistakes(limit = 100, fetchImpl = globalThis.fetch) {
  const rows = await getJson("/mistakes?limit=" + encodeURIComponent(limit), fetchImpl);
  if (!Array.isArray(rows)) throw new Error("Invalid mistakes response");
  return rows;
}

export function summarizeAttempts(rows) {
  const tests = rows.length;
  const questions = rows.reduce((sum, row) => sum + Number(row.correct || 0) + Number(row.incorrect || 0), 0);
  const accuracy = questions ? Math.round(rows.reduce((sum, row) => sum + Number(row.correct || 0), 0) / questions * 10000) / 100 : 0;
  const best = rows.reduce((value, row) => Math.max(value, Number(row.score || 0)), 0);
  return { tests, questions, accuracy, best };
}

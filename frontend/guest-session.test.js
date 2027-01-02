import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("./guest-session.js", import.meta.url), "utf8");

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get length() { return values.size; },
    key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); },
    snapshot() { return Object.fromEntries(values); }
  };
}

function boot({ search = "", local = {}, session = {} } = {}) {
  const localStorage = createStorage(local);
  const sessionStorage = createStorage(session);
  const listeners = {};
  const window = {
    addEventListener(name, callback) { listeners[name] = callback; }
  };
  runInNewContext(source, {
    window,
    location: { search },
    URLSearchParams,
    localStorage,
    sessionStorage,
    console
  });
  return { storage: window.NEET_EDGE_STORAGE, localStorage, sessionStorage, listeners };
}

describe("guest session storage isolation", () => {
  it("clears guest workspace and current login but preserves account records", () => {
    const app = boot({
      search: "?mode=guest",
      local: {
        neet_edge_ig_accounts_v3: "{\"student\":{\"password\":\"hash\"}}",
        neet_edge_ig_current_user_v3: "student",
        neet_edge_progress: "guest-progress",
        neet_edge_scores_u_student: "saved-account-score"
      }
    });

    expect(app.storage.isGuest()).toBe(true);
    expect(app.localStorage.getItem("neet_edge_ig_accounts_v3")).toContain("student");
    expect(app.localStorage.getItem("neet_edge_ig_current_user_v3")).toBeNull();
    expect(app.localStorage.getItem("neet_edge_progress")).toBeNull();
    expect(app.localStorage.getItem("neet_edge_scores_u_student")).toBe("saved-account-score");
  });

  it("keeps guest writes in memory and loses them after a fresh page load", () => {
    const first = boot({ search: "?mode=guest" });
    first.storage.setItem("neet_edge_progress", "temporary");
    expect(first.storage.getItem("neet_edge_progress")).toBe("temporary");
    expect(first.localStorage.getItem("neet_edge_progress")).toBeNull();

    const second = boot({
      session: { neet_edge_guest_workspace_v1: "1" }
    });
    expect(second.storage.isGuest()).toBe(true);
    expect(second.storage.getItem("neet_edge_progress")).toBeNull();
  });

  it("persists signed-in storage and leaves account data intact", () => {
    const app = boot({
      local: { neet_edge_ig_accounts_v3: "{\"student\":{}}" }
    });
    expect(app.storage.isGuest()).toBe(false);
    app.storage.setItem("neet_edge_progress", "saved");
    expect(app.localStorage.getItem("neet_edge_progress")).toBe("saved");
    expect(app.localStorage.getItem("neet_edge_ig_accounts_v3")).toContain("student");
  });

  it("re-clears guest workspace on pageshow without deleting account records", () => {
    const app = boot({
      search: "?mode=guest",
      local: {
        neet_edge_ig_accounts_v3: "{\"student\":{}}",
        neet_edge_progress: "old"
      }
    });
    app.localStorage.setItem("neet_edge_progress", "recreated");
    app.listeners.pageshow();
    expect(app.localStorage.getItem("neet_edge_progress")).toBeNull();
    expect(app.localStorage.getItem("neet_edge_ig_accounts_v3")).toContain("student");
    expect(app.sessionStorage.getItem("neet_edge_guest_workspace_v1")).toBe("1");
  });
});
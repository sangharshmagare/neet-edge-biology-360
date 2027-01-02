import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url), "utf8"));
const worker = readFileSync(new URL("../service-worker.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

describe("NEET EDGE Phase 3 offline PWA shell", () => {
  it("declares a standalone installable app scoped to the project path", () => {
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("./");
    expect(manifest.scope).toBe("./");
    expect(manifest.icons).toContainEqual(expect.objectContaining({ src: "./assets/pwa-icon.svg" }));
  });

  it("registers the service worker only in secure browser contexts", () => {
    expect(html).toContain('rel="manifest" href="./manifest.json"');
    expect(html).toContain('navigator.serviceWorker.register("./service-worker.js"');
    expect(html).toContain('location.protocol');
  });

  it("pre-caches the core app shell without making cloud requests cacheable", () => {
    for (const asset of ["./index.html", "./app.js", "./ncert-data.js", "./styles.css", "./frontend/ncert-storage.js"]) {
      expect(worker).toContain(asset);
    }
    expect(worker).toContain('url.origin !== self.location.origin');
    expect(worker).toMatch(/\/auth\//);
    expect(worker).toMatch(/\/rest\//);
    expect(worker).toMatch(/\/storage\//);
  });

  it("pre-caches local modules used by login and workspace flows", () => {
    expect(worker).toContain("./frontend/cloud-workspace.js");
    expect(worker).toContain("./frontend/supabase-client.js");
  });

  it("revalidates versioned asset URLs instead of serving stale cache entries", () => {
    expect(worker).toContain("const hasVersionQuery = Boolean(url.search)");
    expect(worker).toMatch(/if \(!hasVersionQuery && cached\) return cached/);
    expect(worker).toMatch(/cached \|\| \(await caches\.match\(request, \{ ignoreSearch: true \}\)\)/);
  });

  it("uses a network-first navigation fallback and cleans old app-shell caches", () => {
    expect(worker).toContain('request.mode === "navigate"');
    expect(worker).toContain('caches.match("./index.html")');
    expect(worker).toContain('self.skipWaiting()');
    expect(worker).toContain('self.clients.claim()');
  });
  it("retries signed-in cloud workspace sync after connectivity returns", () => {
    expect(app).toContain('window.addEventListener("online"');
    expect(app).toMatch(/if \(!cloudUserId \|\| !currentUsername \|\| !currentUsername\.startsWith\("sb_"\)\) return;/);
    expect(app).toContain("scheduleCloudWorkspaceSave();");
  });

});

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const responsive = readFileSync(new URL("./responsive.css", import.meta.url), "utf8");

describe("NEET EDGE Phase 1 app shell", () => {
  it("loads the responsive and guest-session layers before the main app", () => {
    expect(html).toMatch(/frontend\/responsive\.css\?v=/);
    expect(html.indexOf("frontend/guest-session.js")).toBeLessThan(html.indexOf("app.js?v="));
  });

  it("loads phone and tablet layout safeguards", () => {
    expect(responsive).toMatch(/@media\s*\(max-width:\s*760px\)/);
    expect(responsive).toMatch(/@media\s*\(max-width:\s*430px\)/);
    expect(responsive).toMatch(/touch-action:\s*manipulation/);
    expect(responsive).toMatch(/overflow-x:\s*auto/);
  });

  it("keeps Learning Hub navigation connected to the real page renderer", () => {
    expect(html).toMatch(/id="learning"/);
    expect(html).toMatch(/id="dashOpenLearning"/);
    expect(app).toMatch(/\$\("dashOpenLearning"\)\.addEventListener\("click",\s*\(\)\s*=>\s*go\("learning"\)\)/);
    expect(app).toMatch(/if\s*\(id\s*===\s*"learning"\)\s*\{[\s\S]{0,300}renderLearning\(\)/);
  });

  it("loads PBKDF2 before app startup and upgrades legacy local password hashes after login", () => {
    expect(html.indexOf("frontend/password-security.js")).toBeLessThan(html.indexOf("app.js?v="));
    expect(app).toMatch(/\$\("authForm"\)\.addEventListener\("submit",\s*async\s+e\s*=>/);
    expect(app).toMatch(/passwordSecurity\.hashPassword\(password\)/);
    expect(app).toMatch(/passwordSecurity\.verifyPassword\(password,\s*acct\.pwHash\)/);
    expect(app).toMatch(/Compatibility path for pre-cloud local accounts/);
  });

  it("does not ship a fake static chapter total", () => {
    expect(html).not.toMatch(/id="homeChapterTotal">\s*32/);
    expect(html).not.toMatch(/id="homeChapterTotalInline">\s*32/);
    expect(app).toMatch(/setText\("homeChapterTotal",\s*totalChapters\)/);
    expect(app).toMatch(/const totalChapters = CHAPTERS\.length/);
  });

  it("uses guest memory storage and account-scoped persistence in the app runtime", () => {
    expect(app).toMatch(/const guestDataStore = new Map\(\)/);
    expect(app).toMatch(/if\s*\(!currentUsername\)\s*\{\s*guestDataStore\.set\(key, serialized\);\s*return;\s*\}/);
    expect(app).toMatch(/localStorage\.setItem\(appStorageKey\(key\), serialized\)/);
    expect(app).toMatch(/_u_\$\{currentUsername\}/);
  });

  it("keeps explicit guest mode across refresh without restoring a cached Supabase session", () => {
    expect(html.indexOf("frontend/guest-session.js")).toBeLessThan(html.indexOf("app.js?v="));
    expect(app).not.toContain("sessionStorage.clear()");
    expect(app).toContain("if (window.NEET_EDGE_STORAGE?.isGuest?.()) return;");
    expect(app).toContain('sessionStorage.removeItem("neet_edge_guest_workspace_v1")');
    expect(app).toContain('url.searchParams.delete("mode")');
    expect(app).toMatch(/clearGuestModeFlag\(\);\s*currentUsername = cloudUsername/);
    expect(app).toMatch(/clearGuestModeFlag\(\);\s*currentUsername = username/);
  });

  it("uses Supabase Auth for email signup/login, Google OAuth, and phone OTP", () => {
    expect(html).toMatch(/id="authGoogleBtn"/);
    expect(html).toMatch(/id="authPhoneLoginToggle"/);
    expect(app).toMatch(/auth\.signInWithPassword\(\{ email, password \}\)/);
    expect(app).toMatch(/auth\.signUp\(\{/);
    expect(app).toMatch(/auth\.signInWithOtp\(\{ phone/);
    expect(app).toMatch(/auth\.verifyOtp\(\{ phone:/);
    expect(app).toMatch(/signInWithGoogle\(/);
  });

  it("restores Supabase sessions and syncs per-student data to cloud storage", () => {
    expect(app).toMatch(/restoreSupabaseSession\(\)/);
    expect(app).toMatch(/currentUsername = cloudUsername/);
    expect(app).toMatch(/scheduleCloudWorkspaceSave\(\)/);
    expect(app).toMatch(/readLocalWorkspace\(currentUsername\)/);
    expect(app).toMatch(/The old local data will not be deleted/);
  });


  it("supports email password recovery without exposing a service-role key", () => {
    expect(html).toMatch(/id="authForgotBtn"/);
    expect(app).toMatch(/resetPasswordForEmail\(email/);
    expect(app).toMatch(/auth\.updateUser\(\{ password \}\)/);
    expect(app).toMatch(/type=recovery/);
    expect(app).not.toMatch(/service_role|SUPABASE_SERVICE_ROLE_KEY/i);
  });


  it("does not request an undeployed optional 10k PYQ JSON file", () => {
    expect(app).toMatch(/const externalPyqUrl = window\.NEET_EDGE_EXTERNAL_PYQ_URL/);
    expect(app).toMatch(/if \(typeof externalPyqUrl !== "string" \|\| !externalPyqUrl\.trim\(\)\) return/);
    expect(app).not.toMatch(/fetch\("\.\/pyq-database-10000\.json"/);
  });

  it("builds Active Recall only from existing chapter-matched MCQ records", () => {
    expect(app).toContain("function buildActiveRecallCards(chapter)");
    expect(app).toContain("prompt: q.question");
    expect(app).toContain('answer: q.correct + ". " + q.options[q.correct]');
    expect(app).toContain('source: "Same existing NEET EDGE MCQ/DPP record"');
    expect(app).toContain("function renderActiveRecallPanel(container, chapter, analysis)");
    expect(app).toContain('learningSubTab === "recall"');
    expect(app).toContain("saveStore(KEYS.recall, recallMastered)");
  });

  it("syncs safe study records but excludes private API credentials", () => {
    expect(app).toMatch(/neet_edge_score_tracker_v1/);
    expect(app).toMatch(/neet_edge_daily30_v1/);
    expect(app).toMatch(/neet_edge_ai_user_notes_v1/);
    const syncKeys = app.match(/function cloudWorkspaceKeys\(\) \{[\s\S]*?\n  \}/)?.[0] || "";
    expect(syncKeys).not.toContain("neet_edge_gemini_api_key_v1");
  });

  it("loads the NCERT PDF reader and keeps the reader cache-busted", () => {
    expect(html).toContain("frontend/ncert-storage.js?v=20270102-pdf-reader-v23");
  });

  it("uses resilient PDF.js loading and secure Supabase Storage fallbacks", () => {
    const reader = readFileSync(new URL("./ncert-storage.js", import.meta.url), "utf8");
    expect(reader).toContain("pdfjs-dist@4.10.38");
    expect(reader).toContain("build/pdf.mjs");
    expect(reader).toContain("build/pdf.worker.mjs");
    expect(reader).toContain("GlobalWorkerOptions.workerSrc");
    expect(reader).toContain("bucket.createSignedUrl");
    expect(reader).toContain("bucket.download");
    expect(reader).toMatch(/getPublicUrl/);
    expect(reader.indexOf("bucket.download")).toBeLessThan(reader.indexOf("bucket.createSignedUrl"));
    expect(reader).toContain("ne-pdf-native-frame");
    expect(reader).toContain("Advanced reader fallback was used.");
    expect(reader).toMatch(/PDF open failed:/);
  });

});
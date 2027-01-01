// NEET EDGE 2027 | Guest-reset + authenticated persistence
// This migration is loaded before the application bundle.
(() => {
  "use strict";

  const GUEST_MARKER = "neet_edge_guest_workspace_v1";
  const AUTH_MARKER = "neet_edge_auth_workspace_v1";
  const LEGACY_GUEST_KEYS = [
    "neet_edge_ig_current_user_v3",
    "neet_edge_ig_accounts_v3"
  ];

  function isLegacyGuestKey(key) {
    if (!key) return false;
    if (LEGACY_GUEST_KEYS.includes(key)) return true;
    if (!key.startsWith("neet_edge_")) return false;
    return !/_u_[a-z0-9._-]+$/i.test(key);
  }

  function clearGuestWorkspace() {
    try {
      const remove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && isLegacyGuestKey(key)) remove.push(key);
      }
      remove.forEach(key => localStorage.removeItem(key));
      sessionStorage.clear();
    } catch (error) {
      console.warn("Guest workspace cleanup unavailable:", error);
    }
  }

  // When the user explicitly selects Guest mode, the app's legacy username
  // account must not be allowed to turn a guest session into a persistent one.
  const guestRequested = new URLSearchParams(location.search).get("mode") === "guest"
    || sessionStorage.getItem(GUEST_MARKER) === "1";

  if (guestRequested) {
    clearGuestWorkspace();
    sessionStorage.setItem(GUEST_MARKER, "1");
  }

  // Storage helpers used by the main app. In guest mode data is held only in
  // memory and is automatically discarded on refresh. Signed-in data stays
  // account-scoped; the main app continues to use its own authenticated keys.
  const guestMemory = new Map();
  window.NEET_EDGE_STORAGE = {
    isGuest: () => guestRequested,
    getItem(key) {
      if (guestRequested) return guestMemory.has(key) ? guestMemory.get(key) : null;
      try { return localStorage.getItem(key); } catch { return null; }
    },
    setItem(key, value) {
      if (guestRequested) guestMemory.set(key, String(value));
      else {
        try { localStorage.setItem(key, String(value)); } catch (error) {
          console.error("Could not persist signed-in data:", error);
        }
      }
    },
    removeItem(key) {
      if (guestRequested) guestMemory.delete(key);
      else {
        try { localStorage.removeItem(key); } catch {}
      }
    },
    clearGuest() {
      guestMemory.clear();
      clearGuestWorkspace();
    }
  };

  // If user chose guest mode, reset again on every navigation/reload.
  window.addEventListener("pageshow", () => {
    if (guestRequested) clearGuestWorkspace();
  });
})();
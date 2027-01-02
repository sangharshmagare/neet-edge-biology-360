// NEET EDGE 2027 | Guest-reset + authenticated persistence
// Loaded before the application bundle.
(() => {
  "use strict";

  const GUEST_MARKER = "neet_edge_guest_workspace_v1";
  const AUTH_ACCOUNTS_KEY = "neet_edge_ig_accounts_v3";
  const AUTH_CURRENT_USER_KEY = "neet_edge_ig_current_user_v3";

  function isGuestWorkspaceKey(key) {
    if (!key || key === AUTH_ACCOUNTS_KEY) return false;
    if (!key.startsWith("neet_edge_")) return false;
    // Keep records belonging to a named account. Guest workspace keys are
    // unscoped and must never survive a guest refresh.
    return !/_u_[a-z0-9._-]+$/i.test(key);
  }

  function clearGuestWorkspace() {
    try {
      const remove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (isGuestWorkspaceKey(key)) remove.push(key);
      }
      // A guest session must not inherit the previous local login, but account
      // records remain available when the student signs in again.
      if (localStorage.getItem(AUTH_CURRENT_USER_KEY) !== null) {
        remove.push(AUTH_CURRENT_USER_KEY);
      }
      remove.forEach(key => localStorage.removeItem(key));
      sessionStorage.clear();
    } catch (error) {
      console.warn("Guest workspace cleanup unavailable:", error);
    }
  }

  const guestRequested = new URLSearchParams(location.search).get("mode") === "guest"
    || sessionStorage.getItem(GUEST_MARKER) === "1";

  if (guestRequested) {
    clearGuestWorkspace();
    sessionStorage.setItem(GUEST_MARKER, "1");
  }

  // Guest data exists only in this page's memory. Signed-in data uses
  // localStorage and survives reloads. The main app keeps its account scope.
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
      if (guestRequested) clearGuestWorkspace();
    }
  };

  window.addEventListener("pageshow", () => {
    if (guestRequested) {
      clearGuestWorkspace();
      sessionStorage.setItem(GUEST_MARKER, "1");
    }
  });
})();
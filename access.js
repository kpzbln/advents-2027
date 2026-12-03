// This personal surprise remembers its entrance on this browser, just like progress.
(() => {
  const key = "advents-entrance-v1";
  function readStage(storageName) {
    try {
      const saved = globalThis[storageName].getItem(key);
      return saved === "welcome" || saved === "ready" ? saved : null;
    } catch { return null; }
  }
  const sessionStage = readStage("sessionStorage");
  let temporary = Boolean(sessionStage);
  let stage = sessionStage || readStage("localStorage") || "locked";

  function remember(next) {
    try {
      localStorage.setItem(key, next);
      temporary = false;
      try { sessionStorage.removeItem(key); } catch {}
    } catch {
      try {
        sessionStorage.setItem(key, next);
        temporary = true;
      } catch {
        // Do not navigate to a page that cannot remember the completed entrance.
        return false;
      }
    }
    stage = next;
    document.documentElement.dataset.accessStage = next;
    return true;
  }

  document.documentElement.dataset.accessStage = stage;
  globalThis.AdventAccess = Object.freeze({ stage: () => stage, temporary: () => temporary, remember });

  if (!document.documentElement.hasAttribute("data-entrance") && stage !== "ready") {
    document.documentElement.style.visibility = "hidden";
    document.title = "А";
    location.replace("./index.html");
  }
})();

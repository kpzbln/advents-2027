// This personal surprise remembers its entrance on this browser, just like progress.
(() => {
  const key = "advents-entrance-v1";
  let stage = "locked";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "welcome" || saved === "ready") stage = saved;
  } catch {}

  function remember(next) {
    stage = next;
    try { localStorage.setItem(key, next); } catch {}
    document.documentElement.dataset.accessStage = next;
  }

  document.documentElement.dataset.accessStage = stage;
  globalThis.AdventAccess = Object.freeze({ stage: () => stage, remember });

  if (!document.documentElement.hasAttribute("data-entrance") && stage !== "ready") {
    document.documentElement.style.visibility = "hidden";
    document.title = "А";
    location.replace("./index.html");
  }
})();

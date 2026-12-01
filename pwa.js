// Keep the fixed calendar scale on iOS while allowing one-finger scrolling.
for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
  document.addEventListener(type, (event) => event.preventDefault(), { passive: false });
}
document.addEventListener("touchmove", (event) => {
  if (event.touches.length > 1) event.preventDefault();
}, { passive: false });

if ("serviceWorker" in navigator) {
  let hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  let reloadPending = false;
  let registration;
  let requestedWorker;
  let lastCheck = Date.now();

  function applyUpdateWhenReady() {
    const busy = ["modal-open", "is-loading", "page-is-loading", "kinder-is-loading", "entrance-is-opening"]
      .some(name => document.body.classList.contains(name));
    if (busy || document.hidden || reloading) return;
    if (reloadPending) {
      reloading = true;
      window.location.reload();
      return;
    }
    const waiting = registration?.waiting;
    if (navigator.serviceWorker.controller && waiting && waiting !== requestedWorker) {
      requestedWorker = waiting;
      waiting.postMessage({ type: "ACTIVATE_UPDATE" });
    }
  }

  // Closing a dialog or finishing a loader is a safe time to apply a ready release.
  new MutationObserver(applyUpdateWhenReady).observe(document.body, {
    attributes: true, attributeFilter: ["class"],
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) reloadPending = true;
    hadController = true;
    applyUpdateWhenReady();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (registration && Date.now() - lastCheck > 60_000) {
      lastCheck = Date.now();
      registration.update().catch(() => {});
    }
    applyUpdateWhenReady();
  });
  window.addEventListener(
    "load",
    () => {
      navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" }).then((result) => {
        registration = result;
        const watchInstalling = () => {
          registration.installing?.addEventListener("statechange", () => {
            // The waiting reference is assigned after the worker finishes installing.
            window.setTimeout(applyUpdateWhenReady, 0);
          });
        };
        registration.addEventListener("updatefound", watchInstalling);
        watchInstalling();
        applyUpdateWhenReady();
      }).catch(() => {});
    },
    { once: true },
  );
}

document.addEventListener("pointerdown", () => {
  navigator.storage?.persist?.().catch(() => {});
}, { once: true });

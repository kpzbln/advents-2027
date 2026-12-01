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
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !reloading) {
      reloading = true;
      window.location.reload();
    }
    hadController = true;
  });
  window.addEventListener(
    "load",
    () => {
      navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" }).then((registration) => {
        let lastCheck = Date.now();
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden && Date.now() - lastCheck > 60_000) {
            lastCheck = Date.now();
            registration.update().catch(() => {});
          }
        });
      }).catch(() => {});
    },
    { once: true },
  );
}

document.addEventListener("pointerdown", () => {
  navigator.storage?.persist?.().catch(() => {});
}, { once: true });

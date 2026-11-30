/* The season is fixed; resource versions are generated from file contents. */
(() => {
  const seasonYear = 2026;
  globalThis.AdventAppConfig = Object.freeze({
    seasonYear,
    cacheName: `advents-${seasonYear + 1}`,
  });
})();

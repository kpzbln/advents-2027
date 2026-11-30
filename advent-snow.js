(() => {
  const snow = document.querySelector(".page-snow");
  if (!snow) return;

  const randomBetween = (min, max) => Math.random() * (max - min) + min;
  const randomizeSnowflake = (flake, initial = false) => {
    const duration = randomBetween(22, 38);
    const delay = initial ? -randomBetween(0, duration) : 0;
    flake.style.setProperty("--top", `${randomBetween(-5, 105).toFixed(1)}%`);
    flake.style.setProperty("--left", `${randomBetween(-5, 105)}%`);
    flake.style.setProperty("--size", `${randomBetween(2, 6).toFixed(1)}px`);
    flake.style.setProperty("--opacity", randomBetween(0.25, 0.78).toFixed(2));
    flake.style.setProperty("--duration", `${duration.toFixed(1)}s`);
    flake.style.setProperty("--delay", `${delay.toFixed(1)}s`);
    flake.style.setProperty("--drift-one", `${randomBetween(-34, 34).toFixed(0)}px`);
    flake.style.setProperty("--drift-two", `${randomBetween(-58, 58).toFixed(0)}px`);
    flake.style.setProperty("--drift-three", `${randomBetween(-40, 40).toFixed(0)}px`);
    flake.style.setProperty("--drift-four", `${randomBetween(-70, 70).toFixed(0)}px`);
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flakeCount = window.innerWidth < 600 ? 24 : 36;
  for (let index = 0; index < flakeCount; index += 1) {
    const flake = document.createElement("span");
    flake.className = "page-snowflake";
    randomizeSnowflake(flake, true);
    if (reducedMotion) {
      flake.classList.add("page-snowflake--static");
      flake.style.setProperty("--static-top", `${randomBetween(4, 96).toFixed(1)}%`);
    } else {
      flake.addEventListener("animationiteration", () => randomizeSnowflake(flake));
    }
    snow.append(flake);
  }
})();

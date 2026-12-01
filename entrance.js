(() => {
  const destinations = {
    "hello-kitty": "advent-hello-kitty.html",
    payot: "advent-payot.html",
    "kinder-mix": "advent-kinder.html",
  };
  const destination = () => destinations[location.hash.match(/^#calendar\/([a-z0-9-]+)$/i)?.[1].toLowerCase()] || "calendars.html";
  const form = document.querySelector("#access-form");
  const input = document.querySelector("#access-code");
  const error = document.querySelector("#access-error");
  const card = document.querySelector(".secret-card");
  let opening = false;

  if (AdventAccess.stage() === "ready") location.replace(destination());

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (opening) return;
    if (input.value.trim() !== "advents2027") {
      input.setAttribute("aria-invalid", "true");
      error.textContent = "Кажется, это другой ключик. Попробуй ещё раз ♥";
      input.focus();
      return;
    }
    opening = true;
    input.value = "";
    input.blur();
    error.textContent = "";
    form.inert = true;
    form.setAttribute("aria-busy", "true");
    document.body.classList.add("entrance-is-opening");
    card.classList.add("is-opening");
    // Await the actual CSS animations; reduced motion skips directly to the letter.
    await Promise.allSettled((card.getAnimations?.({ subtree: true }) || [])
      .map(animation => animation.finished));
    AdventAccess.remember("welcome");
    document.body.classList.remove("entrance-is-opening");
    window.scrollTo(0, 0);
    document.querySelector("#welcome-title").focus({ preventScroll: true });
  });
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    error.textContent = "";
  });
  document.querySelector("#begin-december").addEventListener("click", async event => {
    const button = event.currentTarget;
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = "Открываем декабрь…";
    document.body.classList.add("entrance-is-opening");
    // Warm the next screen while the letter stays visible. Never fade to an empty page.
    await PageResources.ready([
      "img/main-page/left-heart.webp", "img/main-page/right-heart.webp",
      "img/main-page/love-is-image.webp",
      "img/main-page/hello-kitty/background.webp", "img/main-page/hello-kitty/image.webp",
      "img/main-page/payot/background.webp", "img/main-page/payot/image.webp",
      "img/main-page/kinder-mix/background.webp", "img/main-page/kinder-mix/image.webp",
    ], document.fonts?.ready);
    try { sessionStorage.setItem("advents-from-welcome", "true"); } catch {}
    AdventAccess.remember("ready");
    // Keep the outgoing letter visible for the browser's page transition snapshot.
    document.documentElement.dataset.accessStage = "welcome";
    location.replace(destination());
  });
  window.addEventListener("hashchange", () => {
    if (AdventAccess.stage() === "ready") location.replace(destination());
  });
})();

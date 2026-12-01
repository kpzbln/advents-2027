// Short, one-off effects. Calendar code remains responsible for saving progress.
(() => {
  const opening = new WeakSet();
  const counts = new WeakMap();
  const highlighted = new WeakSet();
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate = (element, frames, options) => {
    if (!element?.animate || reduced()) return Promise.resolve();
    const animation = element.animate(frames, options);
    return animation.finished.catch(() => {}).then(() => animation.cancel());
  };

  function afterClose(overlay, callback) {
    if (!overlay?.classList.contains("is-open")) return callback();
    const observer = new MutationObserver(() => {
      if (overlay.classList.contains("is-open")) return;
      observer.disconnect();
      callback();
    });
    observer.observe(overlay, { attributes: true, attributeFilter: ["class"] });
  }

  async function unwrap(overlay, preview, reveal) {
    if (opening.has(overlay)) return;
    opening.add(overlay);
    let parcel;
    try {
      if (!reduced() && preview) {
        const original = preview.querySelector(".gift-confirmation-gift-box, .payot-modal-box");
        if (original) {
          // Keep the existing artwork and its number together throughout the reveal.
          preview.classList.add("is-unwrapping-original");
          await animate(preview, [
            { transform: "translateY(0) rotate(0)", opacity: 1 },
            { transform: "translateY(-2px) rotate(-6deg)", offset: 0.18 },
            { transform: "translateY(-2px) rotate(5deg)", offset: 0.36 },
            { transform: "translateY(0) rotate(0)", opacity: 1, offset: 0.65 },
            { transform: "translateY(-8px) scale(1.06)", opacity: 0 },
          ], { duration: 720, easing: "ease-in-out", fill: "both" });
        } else {
          parcel = document.createElement("span");
          parcel.className = "advent-parcel advent-parcel-opening";
          parcel.innerHTML = '<span class="advent-parcel-lid"></span>';
          parcel.setAttribute("aria-hidden", "true");
          preview.classList.add("is-unwrapping");
          preview.append(parcel);
          await Promise.all([
            animate(parcel, [
              { transform: "translate(-50%, -50%) rotate(0)", opacity: 1 },
              { transform: "translate(-50%, -50%) rotate(-6deg)", offset: 0.18 },
              { transform: "translate(-50%, -50%) rotate(5deg)", offset: 0.36 },
              { transform: "translate(-50%, -50%) rotate(0)", opacity: 1, offset: 0.65 },
              { transform: "translate(-50%, -44%) scale(0.94)", opacity: 0 },
            ], { duration: 720, easing: "ease-in-out", fill: "both" }),
            animate(parcel.firstElementChild, [
              { transform: "translateY(0) rotate(0)", opacity: 1 },
              { transform: "translateY(-42px) rotate(-16deg)", opacity: 0 },
            ], { duration: 360, delay: 270, easing: "ease-out", fill: "both" }),
          ]);
        }
      }
      // Escape or the backdrop may close the dialog during the effect.
      if (overlay.classList.contains("is-open")) reveal();
    } finally {
      parcel?.remove();
      preview?.classList.remove("is-unwrapping");
      preview?.classList.remove("is-unwrapping-original");
      opening.delete(overlay);
    }
  }

  function reveal(element) {
    animate(element, [{ opacity: 0, transform: "translateY(10px)" },
      { opacity: 1, transform: "translateY(0)" }], { duration: 360, easing: "ease-out" });
  }

  function progress(element, count, total, overlay) {
    const previous = counts.get(element);
    counts.set(element, count);
    element.replaceChildren(document.createTextNode("Открыто "));
    const digit = document.createElement("span");
    digit.className = "advent-progress-digit";
    digit.textContent = count;
    element.append(digit, document.createTextNode(` из ${total}`));
    if (previous !== undefined && count > previous) afterClose(overlay, () => reveal(element.querySelector(".advent-progress-digit")));
  }

  function shine(element) {
    if (!element || element.disabled || highlighted.has(element) || reduced()) return;
    highlighted.add(element);
    const position = element.style.position;
    const needsPosition = getComputedStyle(element).position === "static";
    if (needsPosition) element.style.position = "relative";
    element.classList.add("advent-shine-target");
    const light = document.createElement("span");
    light.className = "advent-shine";
    light.setAttribute("aria-hidden", "true");
    element.append(light);
    animate(light, [{ transform: "translateX(-160%) skewX(-20deg)" },
      { transform: "translateX(260%) skewX(-20deg)" }], { duration: 900, delay: 400, easing: "ease-in-out" })
      .then(() => {
        light.remove();
        element.classList.remove("advent-shine-target");
        if (needsPosition) element.style.position = position;
      });
  }

  function kinder(frame, game) {
    if (reduced()) return;
    if (game) {
      animate(frame, [{ boxShadow: "0 0 0 0 #e7c98b00" },
        { boxShadow: "0 0 24px 4px #e7c98b77", offset: 0.45 },
        { boxShadow: "0 0 0 0 #e7c98b00" }], { duration: 1000, easing: "ease-out" });
      return;
    }
    const stars = document.createElement("span");
    stars.className = "advent-sparkles";
    stars.setAttribute("aria-hidden", "true");
    frame.append(stars);
    Promise.all(Array.from({ length: 8 }, (_, index) => {
      const star = document.createElement("span");
      star.textContent = "✦";
      stars.append(star);
      const angle = index * Math.PI / 4;
      return animate(star, [
        { transform: "translate(-50%, -50%) scale(0.2)", opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * 92}px), calc(-50% + ${Math.sin(angle) * 85}px)) scale(0.6) rotate(60deg)`, opacity: 0 },
      ], { duration: 900, delay: index * 25, easing: "ease-out", fill: "both" });
    })).then(() => stars.remove());
  }

  function finale(overlay) {
    afterClose(overlay, () => {
      const celebration = document.createElement("div");
      celebration.className = "advent-finale";
      celebration.innerHTML = '<p role="status">Все сюрпризы открыты <span aria-hidden="true">♥</span></p>';
      document.body.append(celebration);
      const animations = [];
      if (!reduced()) for (let index = 0; index < 24; index++) {
        const bit = document.createElement("span");
        bit.className = "advent-finale-bit";
        bit.textContent = index % 3 === 0 ? "♥" : "❄";
        bit.setAttribute("aria-hidden", "true");
        bit.style.left = `${(index * 37) % 100}%`;
        celebration.append(bit);
        animations.push(animate(bit, [
          { transform: "translateY(-30px) rotate(0)", opacity: 0 },
          { opacity: 0.9, offset: 0.12 },
          { transform: `translate(${index % 2 ? 35 : -35}px, 95dvh) rotate(${index % 2 ? 90 : -90}deg)`, opacity: 0 },
        ], { duration: 2200 + index * 25, delay: index * 24, easing: "ease-in", fill: "both" }));
      }
      // A quiet readable message is kept even when motion is reduced.
      animations.push(new Promise(resolve => setTimeout(resolve, 3200)));
      Promise.all(animations).then(() => celebration.remove());
    });
  }

  globalThis.AdventEffects = Object.freeze({ unwrap, busy: overlay => opening.has(overlay),
    reveal, progress, shine, kinder, finale, afterClose });
})();

const calendarState = globalThis.AdventCalendar;
const loadingScreen = document.querySelector("#loading-screen");
const selectionPage = document.querySelector("#selection-page");
const calendarList = document.querySelector("#calendar-list");
const entryAnimationStorageKey = "advents-main-entry-animation-played-v1";
const criticalAssets = [
  "img/main-page/left-heart.webp", "img/main-page/right-heart.webp",
  "img/main-page/love-is-image.webp",
  "img/main-page/hello-kitty/background.webp", "img/main-page/hello-kitty/image.webp",
  "img/main-page/payot/background.webp", "img/main-page/payot/image.webp",
  "img/main-page/kinder-mix/background.webp", "img/main-page/kinder-mix/image.webp",
];
const calendars = [
  { id: "hello-kitty", name: "Hello Kitty & Friends", href: "advent-hello-kitty.html", artClass: "calendar-art--hello-kitty" },
  { id: "payot", name: "PAYOT", href: "advent-payot.html", artClass: "calendar-art--payot" },
  { id: "kinder-mix", name: "Kinder Mix", href: "advent-kinder.html", artClass: "calendar-art--kinder-mix" },
];
let selectionMarkup = "";
let entryAnimationPlayed = false;
let fromWelcome = false;
let refreshingCalendars = false;
const entryAnimations = [];
let pressedCard = null;
let calendarNavigationPending = false;
try {
  fromWelcome = sessionStorage.getItem("advents-from-welcome") === "true";
  sessionStorage.removeItem("advents-from-welcome");
  entryAnimationPlayed = !fromWelcome && sessionStorage.getItem(entryAnimationStorageKey) === "true";
} catch {
  // The animation still works when storage is unavailable.
}
const calendarControllers = new Map(calendars.map(calendar => [
  calendar.id,
  AdventCalendarController.create(calendar.id, { onRefresh: () => {
    if (!refreshingCalendars) renderSelection();
  } }),
]));

function cardState(calendar) {
  const controller = calendarControllers.get(calendar.id);
  const openedDays = controller.getOpenedDays();
  const status = controller.status();
  const progressLabel = `Открыто ${openedDays.size} из ${calendarState.totalDays(calendar.id)}`;
  return { status, progressLabel };
}

function cardMarkup(calendar) {
  const { status, progressLabel } = cardState(calendar);
  return `<li>
    <a class="calendar-card" href="${calendar.href}" data-calendar-id="${calendar.id}" aria-label="${calendar.name}. ${status.label}. ${progressLabel}">
      <span class="calendar-art ${calendar.artClass}" aria-hidden="true"></span>
      <span class="calendar-copy">
        <span class="calendar-status" data-state="${status.state}"><span>${status.label}</span></span>
        <span class="calendar-title">${calendar.name}</span>
        <span class="calendar-progress">
          <span class="calendar-divider" aria-hidden="true"></span>
          <span class="calendar-progress-label">${progressLabel}</span>
        </span>
      </span>
    </a>
  </li>`;
}

function renderSelection() {
  const markup = calendars.map(cardMarkup).join("");
  if (selectionMarkup === markup) return;
  if (calendarList.querySelectorAll(".calendar-card").length !== calendars.length) {
    calendarList.innerHTML = markup;
  } else {
    // Keep artwork, focus and layout intact when returning from a calendar.
    for (const calendar of calendars) {
      const card = calendarList.querySelector(`[data-calendar-id="${calendar.id}"]`);
      const { status, progressLabel } = cardState(calendar);
      const badge = card.querySelector(".calendar-status");
      badge.dataset.state = status.state;
      badge.querySelector("span").textContent = status.label;
      card.querySelector(".calendar-progress-label").textContent = progressLabel;
      card.setAttribute("aria-label", `${calendar.name}. ${status.label}. ${progressLabel}`);
    }
  }
  selectionMarkup = markup;
}

function redirectCalendarLink() {
  const match = window.location.hash.match(/^#calendar\/([a-z0-9-]+)$/i);
  const calendar = calendars.find(item => item.id === match?.[1].toLowerCase());
  if (!calendar) return false;
  window.location.replace(calendar.href);
  return true;
}

function playEntryAnimation() {
  if (entryAnimationPlayed) return;
  entryAnimationPlayed = true;
  try { sessionStorage.setItem(entryAnimationStorageKey, "true"); } catch {}
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof Element.prototype.animate !== "function") return;
  const targets = [
    selectionPage.querySelector(".site-header"),
    ...selectionPage.querySelectorAll(".calendar-card"),
    selectionPage.querySelector(".bottom-illustration"),
  ].filter(Boolean);
  targets.forEach((element, index) => {
    entryAnimations.push(element.animate([
      { opacity: 0, transform: "translateY(18px) scale(0.98)" },
      { opacity: 1, transform: "translateY(0) scale(1)" },
    ], { duration: fromWelcome ? 520 : 440, delay: index * (fromWelcome ? 90 : 52), easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "both" }));
  });
}

function clearEntryAnimation() {
  entryAnimations.splice(0).forEach(animation => animation.cancel());
}

function clearPressedCard() {
  pressedCard?.classList.remove("is-pressed");
  pressedCard = null;
}

async function revealApp() {
  const fonts = document.fonts ? Promise.allSettled([
    // The default font-loading sample only requests Latin, leaving Cyrillic free to swap later.
    document.fonts.load('700 16px "Nunito"', "Открыто из Hello Kitty PAYOT Kinder 0123456789"),
    document.fonts.load('800 38px "Nunito"', "Адвенты Hello Kitty PAYOT Kinder"),
  ]) : undefined;
  await PageResources.ready(criticalAssets, fonts);
  playEntryAnimation();
  document.body.classList.remove("is-loading");
  document.body.classList.add("is-ready");
  loadingScreen.setAttribute("aria-hidden", "true");
  loadingScreen.hidden = true;
}

function refreshCalendars() {
  refreshingCalendars = true;
  try {
    calendarControllers.forEach(controller => controller.refresh());
  } finally {
    refreshingCalendars = false;
  }
  renderSelection();
}
window.addEventListener("hashchange", redirectCalendarLink);
window.addEventListener("pagehide", () => {
  calendarNavigationPending = false;
  clearPressedCard();
  clearEntryAnimation();
});
window.addEventListener("pageshow", event => {
  calendarNavigationPending = false;
  clearPressedCard();
  if (event.persisted) clearEntryAnimation();
  refreshCalendars();
});
calendarList.addEventListener("click", event => {
  const card = event.target.closest(".calendar-card");
  if (!card || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (calendarNavigationPending) return;
  calendarNavigationPending = true;
  clearPressedCard();
  clearEntryAnimation();
  // A click is a completed tap, unlike pointerdown, which may begin a swipe.
  pressedCard = card;
  card.classList.add("is-pressed");
  if (event.detail > 0) card.blur();
  // Paint the confirmation once before leaving, without a timed navigation delay.
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    if (calendarNavigationPending) window.location.assign(card.href);
  }));
});
window.addEventListener("storage", event => {
  if (calendarState.isProgressKey(event.key)) refreshCalendars();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearPressedCard();
  if (!document.hidden) refreshCalendars();
});
if (!redirectCalendarLink()) {
  renderSelection();
  calendarControllers.forEach(controller => controller.start());
  revealApp();
}

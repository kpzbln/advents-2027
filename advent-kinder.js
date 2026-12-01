const calendarState = globalThis.AdventCalendar;
const calendarController = AdventCalendarController.create("kinder-mix", {
  onRefresh: () => refreshCalendar(true),
});
const calendarData = globalThis.AdventCalendarData.kinder;
const TOTAL_DAYS = calendarState.totalDays("kinder-mix");
const pageLoader = document.querySelector(".kinder-loader");
const progressText = document.querySelector(".kinder-progress");
const currentDateText = document.querySelector("#kinder-current-date");
const nextUnlockText = document.querySelector("#kinder-next-unlock");
const focusKicker = document.querySelector("#kinder-focus-kicker");
const focusTitle = document.querySelector("#kinder-focus-title");
const focusStatus = document.querySelector("#kinder-focus-status");
const focusNumber = document.querySelector("#kinder-focus-number");
const focusAction = document.querySelector("#kinder-focus-action");
const dayGrid = document.querySelector("#kinder-day-grid");
const pageAssetUrls = [
  "img/advent-kinder/winter-calendar-hero.webp",
  ...Object.values(calendarData.products).map((product) => product.image),
  ...Object.values(calendarData.days).filter((day) => day.type === "game")
    .map((day) => `img/advent-kinder/qr/${day.qr}`),
];

const modal = document.querySelector(".kinder-modal");
const modalContent = document.querySelector(".kinder-modal-content");
const modalClose = document.querySelector(".kinder-modal-close");
const modalConfirmation = document.querySelector(".kinder-confirmation");
const modalResult = document.querySelector(".kinder-result");
const modalKicker = document.querySelector("#kinder-modal-kicker");
const modalTitle = document.querySelector("#kinder-modal-title");
const modalDescription = document.querySelector("#kinder-modal-description");
const modalConfirm = document.querySelector(".kinder-modal-confirm");
const modalCancel = document.querySelector(".kinder-modal-cancel");
const modalImage = document.querySelector("#kinder-modal-image");
const modalQr = document.querySelector("#kinder-modal-qr");
const modalCategory = document.querySelector("#kinder-modal-category");
const modalResultTitle = document.querySelector("#kinder-modal-result-title");
const modalResultDescription = document.querySelector("#kinder-modal-result-description");
const modalLink = document.querySelector("#kinder-modal-link");
const modalCloseResult = document.querySelector(".kinder-modal-close-result");
const dialog = ModalDialog.create({ overlay: modal, dialog: modalContent, initialFocus: modalClose });

let openedDays = calendarController.getOpenedDays();
let activeDay = null;
let activeData = null;

const dateFormatter = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
const dateLabel = (day) => `${day} декабря`;

function getDayData(day) {
  return calendarData.days[day];
}

function getDayLabel(day, now = new Date()) {
  const unlock = calendarState.unlockDate("kinder-mix", day);
  return calendarState.unlockLabel(unlock, now);
}

function refreshProgress() {
  if (globalThis.AdventEffects) AdventEffects.progress(progressText, openedDays.size, TOTAL_DAYS, modal);
  else progressText.textContent = `Открыто ${openedDays.size} из ${TOTAL_DAYS}`;
  currentDateText.textContent = dateFormatter.format(new Date());
  nextUnlockText.textContent = openedDays.size >= TOTAL_DAYS
    ? "Всё открыто"
    : calendarState.unlockLabel(calendarController.nextUnlock(), new Date());
  refreshFocus();
}

function refreshFocus() {
  if (!focusTitle || !focusAction) return;
  const candidate = Array.from({ length: TOTAL_DAYS }, (_, index) => index + 1)
    .find((day) => !openedDays.has(day));
  if (!candidate) {
    focusKicker.textContent = "Календарь завершён";
    focusTitle.textContent = "Все 31 сюрприз открыт";
    focusStatus.textContent = "Ты прошла весь Kinder-декабрь.";
    focusNumber.textContent = "31";
    focusAction.disabled = true;
    focusAction.textContent = "Все окошки открыты";
    return;
  }
  const data = getDayData(candidate);
  const available = calendarController.isDayAvailable(candidate);
  focusKicker.textContent = available ? "Доступно сейчас" : "Ближайшее открытие";
  focusTitle.textContent = `${data.type === "game" ? "Игра" : "Подарок"} за ${dateLabel(candidate)}`;
  focusStatus.textContent = available ? "Можно открыть прямо сейчас." : getDayLabel(candidate);
  focusNumber.textContent = String(candidate).padStart(2, "0");
  focusAction.disabled = !available;
  focusAction.textContent = available
    ? data.type === "game" ? "Открыть игру" : "Открыть подарок"
    : `Откроется ${dateLabel(candidate)}`;
}
function dayMarkup(day) {
  const data = getDayData(day);
  const opened = openedDays.has(day);
  const available = calendarController.isDayAvailable(day);
  const kind = data.type;
  const product = kind === "gift" ? calendarData.products[data.product] : null;
  const stateLabel = opened ? "Открыто" : "Можно открыть";
  const title = opened ? product?.title || data.title : "Сюрприз внутри";
  const art = opened && product
    ? `<img src="${product.image}" alt="" loading="lazy" decoding="async" />`
    : opened
      ? '<span class="kinder-game-star">✦</span>'
      : `<span class="kinder-closed-door">${String(day).padStart(2, "0")}</span>`;
  return `<button class="kinder-day" type="button" data-day="${day}" data-kind="${kind}" data-opened="${opened}" ${available ? "" : "disabled"} aria-haspopup="dialog" aria-label="${dateLabel(day)}, ${stateLabel.toLowerCase()}">
    <span class="kinder-day-date">${dateLabel(day)}</span>
    <span class="kinder-day-art" aria-hidden="true">${art}</span>
    <span class="kinder-day-title">${title}</span>
    <span class="kinder-day-state">${stateLabel}</span>
  </button>`;
}

function renderDays() {
  const visibleDays = Array.from({ length: TOTAL_DAYS }, (_, index) => index + 1)
    .filter((day) => calendarController.isDayAvailable(day)).reverse();
  dayGrid.innerHTML = visibleDays.length
    ? visibleDays.map(dayMarkup).join("")
    : '<p class="kinder-empty-state">Здесь будут собираться твои сладкие подарки и игры.<span>Первое окошко откроется 1 декабря в 06:00.</span></p>';
  dayGrid.querySelectorAll(".kinder-day").forEach((button) => {
    button.addEventListener("click", () => openDay(Number(button.dataset.day), button));
  });
}

function showConfirmation(day, data, trigger) {
  activeDay = day;
  activeData = data;
  modalConfirmation.hidden = false;
  modalResult.hidden = true;
  modalKicker.textContent = data.type === "game" ? "Игровой день" : "Сладкий подарок";
  modalTitle.textContent = data.type === "game" ? `Игра за ${dateLabel(day)}` : `Открыть подарок за ${dateLabel(day)}?`;
  modalDescription.textContent = data.type === "game"
    ? data.description
    : `Подарок за ${dateLabel(day)} уже ждёт тебя.`;
  modalContent.setAttribute("aria-labelledby", "kinder-modal-title");
  modalContent.setAttribute("aria-describedby", "kinder-modal-description");
  dialog.open(trigger);
}

function showResult(day, data) {
  modalConfirmation.hidden = true;
  modalResult.hidden = false;
  const product = data.type === "gift" ? calendarData.products[data.product] : null;
  modalCategory.textContent = data.type === "game" ? "QR-игра Kinder" : `${product.category} · ${product.quantity}`;
  modalResultTitle.textContent = data.type === "game" ? data.title : product.title;
  modalResultDescription.textContent = data.type === "game"
    ? data.description
    : `Подарок за ${dateLabel(day)}. ${product.description}`;
  modalImage.hidden = data.type !== "gift";
  modalQr.hidden = data.type !== "game";
  modalLink.hidden = data.type !== "game";
  if (data.type === "gift") {
    modalImage.src = product.image;
    modalImage.alt = `${product.title}, ${product.category}`;
  } else {
    modalQr.src = `img/advent-kinder/qr/${data.qr}`;
    modalLink.href = data.url;
  }
  modalContent.setAttribute("aria-labelledby", "kinder-modal-result-title");
  modalContent.setAttribute("aria-describedby", "kinder-modal-result-description");
}

function openDay(day, trigger) {
  if (globalThis.AdventEffects?.busy(modal)) return;
  if (!calendarController.isDayAvailable(day)) return;
  const data = getDayData(day);
  if (!data) return;
  if (openedDays.has(day)) {
    activeDay = day;
    activeData = data;
    showResult(day, data);
    dialog.open(trigger);
    return;
  }
  showConfirmation(day, data, trigger);
}

function revealDay() {
  if (!activeDay || !activeData || openedDays.has(activeDay) || globalThis.AdventEffects?.busy(modal)) return;
  const day = activeDay;
  const data = activeData;
  openedDays = calendarController.save(new Set([...openedDays, activeDay]));
  refreshProgress();
  renderDays();
  const reveal = () => {
    showResult(day, data);
    dialog.focusInitial();
    if (globalThis.AdventEffects) {
      AdventEffects.reveal(modalResult);
      AdventEffects.kinder(document.querySelector(".kinder-result-art"), data.type === "game");
    }
  };
  if (globalThis.AdventEffects) {
    AdventEffects.unwrap(modal, document.querySelector(".kinder-opening-preview"), reveal);
    if (openedDays.size === TOTAL_DAYS) AdventEffects.finale(modal);
  } else reveal();
}

function refreshCalendar(fromController = false) {
  openedDays = fromController ? calendarController.getOpenedDays() : calendarController.refresh();
  refreshProgress();
  renderDays();
}

modalConfirm.addEventListener("click", revealDay);
modalCancel.addEventListener("click", () => dialog.close());
modalClose.addEventListener("click", () => dialog.close());
modalCloseResult.addEventListener("click", () => dialog.close());
focusAction.addEventListener("click", () => {
  const day = Number(focusNumber.textContent);
  if (day && calendarController.isDayAvailable(day)) openDay(day, focusAction);
});
window.addEventListener("storage", (event) => {
  if (calendarState.isProgressKey(event.key)) refreshCalendar();
});
window.addEventListener("pageshow", () => {
  refreshCalendar();
  // Run after history navigation, including a page restored from the back/forward cache.
  requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshCalendar();
});

refreshProgress();
renderDays();
calendarController.start();

PageResources.ready(pageAssetUrls).then(() => {
  document.body.classList.remove("kinder-is-loading");
  globalThis.AdventEffects?.shine(focusAction);
  pageLoader.classList.add("is-hidden");
  window.setTimeout(() => pageLoader.remove(), 360);
});

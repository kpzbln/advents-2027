const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

class Element {
  constructor() {
    this.dataset = {};
    this.events = {};
    this.style = { setProperty() {} };
    this.classes = new Set();
    this.parentElement = null;
    this.isConnected = true;
    this.classList = {
      add: (name) => this.classes.add(name),
      remove: (name) => this.classes.delete(name),
      contains: (name) => this.classes.has(name),
    };
  }
  addEventListener(type, callback) { this.events[type] = callback; }
  setAttribute(name, value) { this[name] = value; }
  set innerHTML(value) {
    this.markup = value;
    this.cards = [...value.matchAll(/<button\b[\s\S]*?<\/button>/g)]
      .filter(([html]) => html.includes('class="payot-gift-card"'))
      .map(([html]) => {
        const card = new Element();
        for (const [, name, content] of html.matchAll(/data-([a-z]+)="([^"]+)"/g)) {
          card.dataset[name] = content;
        }
        card.disabled = /\sdisabled\s/.test(html);
        card.state = new Element();
        card.state.markup = html.match(/class="payot-gift-state"[^>]*>([\s\S]*?)<\/button>/)?.[1];
        return card;
      });
  }
  get innerHTML() { return this.markup; }
  querySelector(selector) { return selector === ".payot-gift-state" ? this.state : null; }
  querySelectorAll(selector) { return selector === ".payot-gift-card" ? this.cards || [] : []; }
  remove() {}
  focus() {}
  closest() { return this.hidden || this.inert ? this : null; }
  getClientRects() { return this.hidden ? [] : [{}]; }
}

function page(script, storage, initialTime) {
  const now = { value: initialTime };
  class PageDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now.value])); }
    static now() { return now.value.getTime(); }
  }
  const elements = new Map();
  const events = {};
  const intervals = [];
  const delays = [];
  const document = {
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve() },
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, new Element());
      return elements.get(selector);
    },
    body: new Element(), referrer: "", addEventListener() {},
  };
  const context = vm.createContext({
    Date: PageDate, Intl, URL, document, Element, setTimeout, clearTimeout,
    getComputedStyle: () => ({ visibility: "visible" }),
    Image: class { set src(value) { this.onload?.(); } },
    sessionStorage: { getItem: () => "true" },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    window: {
      location: { hash: "", origin: "https://example.test", replace() {} },
      history: { length: 1 },
      setTimeout: (fn, delay) => { intervals.push(fn); delays.push(delay); return intervals.length; },
      clearTimeout: () => {},
      setInterval: (fn) => intervals.push(fn),
      addEventListener: (type, fn) => { events[type] = fn; },
      requestAnimationFrame: (fn) => fn(), matchMedia: () => ({ matches: true }),
    },
  });
  for (const file of ["app-config.js", "calendar-state.js", "calendar-controller.js", "calendar-data.js", "page-resources.js", "modal-dialog.js", script]) {
    vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
  }
  return { context, elements, events, now, intervals, delays };
}

test("opening a PAYOT gift updates the same progress on the landing page and in preview", () => {
  const storage = new Map([["advent-opened-payot", "[1,2,3,4]"]]);
  const time = new Date(2026, 11, 5, 6);
  const landing = page("main-page.js", storage, time);
  const payot = page("advent-payot.js", storage, time);
  assert.match(landing.elements.get("#calendar-list").innerHTML, /Открыто 4 из 24/);
  const action = payot.elements.get("#payot-focus-action");
  action.events.click();
  payot.elements.get(".payot-gift-modal-confirm").events.click();
  assert.equal(payot.elements.get(".calendar-progress-text").textContent, "Открыто 5 из 24");
  assert.equal(payot.elements.get("#payot-gift-grid").cards[0].dataset.day, "5");
  assert.equal(payot.elements.get("#payot-gift-grid").cards[0].dataset.opened, "true");
  assert.equal(payot.elements.get("#payot-focus-panel").dataset.opened, "false");
  landing.events.storage({ key: "advent-opened-payot" });
  assert.match(landing.elements.get("#calendar-list").innerHTML, /Открыто 5 из 24/);
});

test("PAYOT and landing change availability at 06:00 without a reload", () => {
  const storage = new Map([["advent-opened-payot", "[]"]]);
  const time = new Date(2026, 11, 1, 5, 59, 59);
  const landing = page("main-page.js", storage, time);
  const payot = page("advent-payot.js", storage, time);
  assert.match(landing.elements.get("#calendar-list").innerHTML, /Сегодня в 06:00/);
  assert.equal(vm.runInContext("isGiftAvailable(1)", payot.context), false);
  assert.equal(payot.elements.get("#payot-gift-grid").cards.length, 0);
  assert.equal(payot.elements.get("#payot-focus-action").disabled, true);
  landing.now.value = payot.now.value = new Date(2026, 11, 1, 6);
  landing.intervals.slice().forEach((refresh) => refresh());
  payot.intervals[0]();
  assert.match(landing.elements.get("#calendar-list").innerHTML, /Можно открыть 1/);
  assert.equal(vm.runInContext("isGiftAvailable(1)", payot.context), true);
  assert.equal(vm.runInContext("isGiftAvailable(2)", payot.context), false);
  assert.equal(payot.elements.get("#payot-focus-action").disabled, false);
  const cards = payot.elements.get("#payot-gift-grid").cards;
  assert.equal(cards.length, 1);
  assert.equal(cards[0].dataset.day, "1");
  assert.equal(cards[0].dataset.opened, "false");
  assert.equal(cards[0].disabled, false);
});

test("PAYOT preview opens today's gift and changes to view product after opening", () => {
  const payot = page("advent-payot.js", new Map([["advent-opened-payot", "[1,2,3,4]"]]), new Date(2026, 11, 5, 6));
  const action = payot.elements.get("#payot-focus-action");
  const title = payot.elements.get("#payot-focus-title");
  assert.equal(title.textContent, "Подарок за 5 декабря");
  assert.notEqual(action.textContent, "");
  assert.equal(action.disabled, false);
  action.events.click();
  assert.equal(payot.elements.get(".payot-gift-confirmation").hidden, false);
  assert.equal(title.textContent, "Подарок за 5 декабря");
  payot.elements.get(".payot-gift-modal-confirm").events.click();
  assert.match(title.textContent, /6 .*/);
  assert.equal(action.disabled, true);
  assert.equal(payot.elements.get("#payot-gift-grid").cards[0].dataset.day, "5");
  payot.elements.get(".payot-gift-modal-close").events.click();
  action.events.click();
  assert.equal(payot.elements.get(".payot-gift-confirmation").hidden, true);
  assert.equal(payot.elements.get(".payot-gift-result").hidden, false);
});

test("midnight updates the displayed date and tomorrow label without unlocking before 06:00", () => {
  const storage = new Map([["advent-opened-payot", "[1]"]]);
  const time = new Date(2026, 11, 1, 23, 59, 59);
  const landing = page("main-page.js", storage, time);
  const payot = page("advent-payot.js", storage, time);
  assert.equal(payot.delays[0], 1050);
  assert.equal(payot.elements.get("#next-unlock-text").textContent, "Завтра в 06:00");
  landing.now.value = payot.now.value = new Date(2026, 11, 2, 0, 0, 1);
  landing.intervals.slice().forEach(callback => callback());
  payot.intervals[0]();
  assert.equal(payot.elements.get("#current-date-text").textContent, "2 декабря");
  assert.equal(payot.elements.get("#next-unlock-text").textContent, "Сегодня в 06:00");
  assert.match(landing.elements.get("#calendar-list").innerHTML, /Сегодня в 06:00/);
  assert.equal(vm.runInContext("isGiftAvailable(2)", payot.context), false);
});

test("PAYOT lists opened and available gifts newest first and hides future gifts", () => {
  const payot = page("advent-payot.js", new Map([["advent-opened-payot", "[1,2,3,4]"]]), new Date(2026, 11, 19, 6));
  const cards = payot.elements.get("#payot-gift-grid").cards;
  assert.match(cards[0].state.innerHTML, /Доступно/);
  assert.match(cards.at(-1).state.innerHTML, /Открыто/);
  assert.deepEqual(cards.map((card) => card.dataset.day), Array.from({ length: 19 }, (_, index) => String(19 - index)));
  assert.equal(payot.elements.get("#payot-focus-panel").dataset.day, "5");
  const early = page("advent-payot.js", new Map([["advent-opened-payot", "[]"]]), new Date(2026, 11, 1, 5));
  assert.equal(early.elements.get("#payot-focus-action").disabled, true);
  assert.equal(early.elements.get("#payot-focus-action").textContent, "Откроется 1 декабря");
  assert.equal(early.elements.get("#payot-focus-title").textContent, "Подарок за 1 декабря");
});

test("PAYOT image error shows a placeholder and the next gift resets it", () => {
  const payot = page("advent-payot.js", new Map([["advent-opened-payot", "[1,2,3,4]"]]), new Date(2026, 11, 19, 6));
  const image = payot.elements.get("#payot-modal-image");
  const placeholder = payot.elements.get("#payot-modal-image-placeholder");
  const cards = payot.elements.get("#payot-gift-grid").cards;
  cards[0].events.click();
  image.events.error();
  assert.equal(image.hidden, true);
  assert.equal(placeholder.hidden, false);
  payot.elements.get(".payot-gift-modal-close").events.click();
  cards[1].events.click();
  assert.equal(image.hidden, false);
  assert.equal(placeholder.hidden, true);
});

test("PAYOT shows completion on load and immediately after opening the last gift", () => {
  const all = Array.from({ length: 24 }, (_, index) => index + 1);
  const completed = page("advent-payot.js", new Map([["advent-opened-payot", JSON.stringify(all)]]), new Date(2026, 11, 31, 12));
  assert.equal(completed.elements.get("#payot-focus-panel").dataset.complete, "true");
  assert.equal(completed.elements.get("#payot-focus-title").textContent, "Все 24 средства открыты");
  assert.equal(completed.elements.get("#payot-focus-action").disabled, true);
  assert.equal(completed.elements.get("#payot-focus-panel").dataset.day, "");
  const last = page("advent-payot.js", new Map([["advent-opened-payot", JSON.stringify(all.slice(0, -1))]]), new Date(2026, 11, 24, 6));
  assert.equal(last.elements.get("#payot-focus-panel").dataset.complete, "false");
  last.elements.get("#payot-focus-action").events.click();
  last.elements.get(".payot-gift-modal-confirm").events.click();
  assert.equal(last.elements.get("#payot-focus-kicker").textContent, "Календарь завершён");
  assert.equal(last.elements.get("#payot-focus-action").textContent, "Все окошки открыты");
  assert.equal(last.elements.get("#payot-focus-action").disabled, true);
  assert.equal(last.elements.get(".calendar-progress-text").textContent, "Открыто 24 из 24");
});

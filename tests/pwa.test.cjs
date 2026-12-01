const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

async function fixture({ controller = true, classes = [] } = {}) {
  const windowEvents = {}, documentEvents = {}, workerEvents = {}, registrationEvents = {};
  const classNames = new Set(classes);
  const messages = [];
  let reloads = 0, mutation;
  const registration = {
    waiting: { postMessage: message => messages.push(message.type) },
    installing: null,
    addEventListener: (type, fn) => { registrationEvents[type] = fn; },
    update: async () => {},
  };
  const document = {
    hidden: false,
    body: { classList: { contains: name => classNames.has(name) } },
    addEventListener: (type, fn) => { documentEvents[type] = fn; },
  };
  const serviceWorker = {
    controller: controller ? {} : null,
    addEventListener: (type, fn) => { workerEvents[type] = fn; },
    register: async () => registration,
  };
  const context = vm.createContext({
    Date, document, navigator: { serviceWorker },
    MutationObserver: class { constructor(fn) { mutation = fn; } observe() {} },
    window: {
      location: { reload: () => { reloads++; } },
      addEventListener: (type, fn) => { windowEvents[type] = fn; },
      setTimeout: fn => fn(),
    },
  });
  vm.runInContext(fs.readFileSync("pwa.js", "utf8"), context);
  windowEvents.load();
  await Promise.resolve();
  return { messages, registration, registrationEvents, workerEvents, documentEvents, document, serviceWorker,
    reloads: () => reloads,
    setClasses: (...values) => { classNames.clear(); values.forEach(value => classNames.add(value)); mutation(); },
  };
}

test("a ready PWA update waits for the gift dialog to close, then reloads once", async () => {
  const f = await fixture({ classes: ["modal-open"] });
  assert.deepEqual(f.messages, []);
  f.setClasses();
  assert.deepEqual(f.messages, ["ACTIVATE_UPDATE"]);
  f.workerEvents.controllerchange();
  f.workerEvents.controllerchange();
  assert.equal(f.reloads(), 1);
});

test("another tab activating an update does not interrupt an open gift", async () => {
  const f = await fixture({ classes: ["modal-open"] });
  f.workerEvents.controllerchange();
  assert.equal(f.reloads(), 0);
  f.setClasses();
  assert.equal(f.reloads(), 1);
});

test("an update waits while the secret envelope is unsealing", async () => {
  const f = await fixture({ classes: ["entrance-is-opening"] });
  assert.deepEqual(f.messages, []);
  f.setClasses();
  assert.deepEqual(f.messages, ["ACTIVATE_UPDATE"]);
});

test("updates wait for loaders and background pages, and first installation does not reload", async () => {
  const f = await fixture({ classes: ["kinder-is-loading"] });
  f.document.hidden = true;
  f.setClasses();
  assert.deepEqual(f.messages, []);
  f.document.hidden = false;
  f.documentEvents.visibilitychange();
  assert.deepEqual(f.messages, ["ACTIVATE_UPDATE"]);
  const first = await fixture({ controller: false });
  first.serviceWorker.controller = {};
  first.workerEvents.controllerchange();
  assert.equal(first.reloads(), 0);
});

test("a newly installed waiting worker is activated when the page is idle", async () => {
  const f = await fixture();
  f.registration.waiting = null;
  let stateChange;
  f.registration.installing = { addEventListener: (_, fn) => { stateChange = fn; } };
  f.registrationEvents.updatefound();
  f.registration.waiting = { postMessage: message => f.messages.push(message.type) };
  stateChange();
  assert.equal(f.messages.length, 2);
});

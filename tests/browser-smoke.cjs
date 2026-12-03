const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { spawn } = require("node:child_process");
const test = require("node:test");
const { chromium } = require("playwright-core");

const root = path.resolve(__dirname, "..");
const port = 4174;
const baseUrl = `http://127.0.0.1:${port}`;
const browserCandidates = [
  process.env.BROWSER_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);
const browserPath = browserCandidates.find((candidate) => fs.existsSync(candidate));

function waitForServer() {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + 10000;
    const check = () => {
      const request = http.get(`${baseUrl}/`, (response) => {
        response.resume();
        if (response.statusCode === 200) resolve();
        else retry();
      });
      request.on("error", retry);
    };
    const retry = () => {
      if (Date.now() >= deadline) reject(new Error("Local dev server did not start"));
      else setTimeout(check, 100);
    };
    check();
  });
}

if (!browserPath) {
  test("browser smoke tests require Edge or Chrome", { skip: "Set BROWSER_PATH to a Chromium browser executable" }, () => {});
} else {
  let server;
  let browser;

  test.before(async () => {
    server = spawn(process.execPath, ["scripts/dev-server.cjs"], {
      cwd: root,
      env: { ...process.env, PORT: String(port) },
      stdio: "ignore",
    });
    await waitForServer();
    browser = await chromium.launch({ executablePath: browserPath, headless: true });
  });

  test.after(async () => {
    await browser?.close();
    server?.kill();
  });

  async function newPage(fixedDate = [2026, 10, 26, 12, 0, 0], authorized = true, options = {}) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...options });
    await page.addInitScript(({ dateParts, authorized }) => {
      if (authorized) localStorage.setItem("advents-entrance-v1", "ready");
      const NativeDate = Date;
      const fixedTime = new NativeDate(...dateParts).getTime();
      class FixedDate extends NativeDate {
        constructor(...args) {
          super(...(args.length ? args : [fixedTime]));
        }

        static now() {
          return fixedTime;
        }
      }
      globalThis.Date = FixedDate;
    }, { dateParts: fixedDate, authorized });
    return page;
  }

  test("landing page exposes all three calendar cards", async () => {
    const page = await newPage();
    await page.goto(`${baseUrl}/index.html`, { waitUntil: "domcontentloaded" });
    await page.locator("#calendar-list").waitFor();
    assert.equal(await page.title(), "А");
    const kinder = page.locator('[data-calendar-id="kinder-mix"]');
    assert.equal(await kinder.evaluate((element) => element.tagName), "A");
    assert.equal(await kinder.getAttribute("href"), "advent-kinder.html");
    assert.match(await kinder.textContent(), /Открыто 0 из 31/);
    await page.close();
  });

  test("mobile history return clears pressed cards and entry effects while updating progress", async () => {
    const page = await newPage([2026, 11, 1, 12, 0, 0], true, { hasTouch: true, isMobile: true });
    try {
      await page.goto(`${baseUrl}/calendars.html`);
      await page.locator("body:not(.is-loading)").waitFor();
      const card = page.locator('[data-calendar-id="payot"]');
      const normalStyle = await card.evaluate(element => {
        const style = getComputedStyle(element);
        return { background: style.backgroundColor, shadow: style.boxShadow };
      });
      await card.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, button: 0 });
      assert.equal(await card.evaluate(element => element.classList.contains('is-pressed')), false);
      await card.dispatchEvent('pointercancel', { pointerType: 'touch', isPrimary: true });
      assert.equal(await card.evaluate(element => element.classList.contains('is-pressed')), false);
      await card.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, button: 0 });
      await card.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true, button: 0 });
      assert.equal(await card.evaluate(element => element.classList.contains('is-pressed')), false);
      const touch = await page.context().newCDPSession(page);
      const box = await card.boundingBox();
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      for (let step = 1; step <= 6; step++) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x, y: point.y + step * 12 }] });
        assert.equal(await card.evaluate(element => element.classList.contains('is-pressed')), false);
      }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await touch.detach();
      assert.equal(page.url(), `${baseUrl}/calendars.html`);
      await page.evaluate(() => document.querySelector('#calendar-list').addEventListener('click', event => {
        const card = event.target.closest('.calendar-card');
        sessionStorage.setItem('test-tap-feedback', JSON.stringify({
          active: card.classList.contains('is-pressed'),
          background: getComputedStyle(card, '::after').backgroundColor,
        }));
      }));
      await card.tap();
      await page.waitForURL(`${baseUrl}/advent-payot.html`);
      assert.deepEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem('test-tap-feedback'))), { active: true, background: 'rgba(0, 0, 0, 0.14)' });
      await page.locator('#payot-focus-action').tap();
      await page.locator('.payot-gift-modal-confirm').tap();
      await page.locator('.payot-gift-result').waitFor();
      await page.locator('.payot-gift-modal-close').tap();
      await page.goBack();
      await page.locator("body:not(.is-loading)").waitFor();
      assert.match(await card.textContent(), /Открыто 1 из 24/);
      const returned = await card.evaluate(element => {
        const style = getComputedStyle(element);
        return {
          background: style.backgroundColor, shadow: style.boxShadow,
          transform: style.transform, animations: element.getAnimations().length,
          focused: document.activeElement === element,
        };
      });
      assert.deepEqual(returned, { ...normalStyle, transform: 'none', animations: 0, focused: false });
      assert.equal(await page.evaluate(() => document.getAnimations().some(animation => animation.effect?.pseudoElement?.includes('view-transition'))), false);
    } finally { await page.close(); }
  });

  test("persisted pageshow keeps existing artwork and removes suspended entrance animations", async () => {
    const page = await newPage([2026, 11, 1, 12, 0, 0]);
    try {
      await page.goto(`${baseUrl}/calendars.html`);
      await page.locator("body:not(.is-loading)").waitFor();
      const restored = await page.evaluate(() => {
        const card = document.querySelector('[data-calendar-id="payot"]');
        card.focus();
        document.querySelectorAll('.calendar-card').forEach(element => element.getAnimations().forEach(animation => animation.pause()));
        localStorage.setItem('advent-opened-payot', '[1]');
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        return {
          sameCard: card === document.querySelector('[data-calendar-id="payot"]'),
          focused: document.activeElement === card,
          progress: card.querySelector('.calendar-progress-label').textContent,
          transform: getComputedStyle(card).transform,
          animations: card.getAnimations().length,
        };
      });
      assert.deepEqual(restored, { sameCard: true, focused: true, progress: 'Открыто 1 из 24', transform: 'none', animations: 0 });
    } finally { await page.close(); }
  });

  test("calendar entrance keeps its slide and stays visible after appearing, including after a slow Cyrillic font", async () => {
    const page = await newPage(undefined, true, { hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    try {
      await page.route('**/fonts/nunito-cyrillic.woff2', async route => {
        await new Promise(resolve => setTimeout(resolve, 900));
        await route.continue();
      });
      await page.addInitScript(() => {
        window.entranceFrames = [];
        document.addEventListener('DOMContentLoaded', () => {
          let start;
          const sample = now => {
            if (!document.body.classList.contains('is-loading')) {
              start ??= now;
              window.entranceFrames.push({
                fontReady: document.fonts.check('800 38px "Nunito"', 'Адвенты'),
                elements: [...document.querySelectorAll('.site-header, .calendar-card, .bottom-illustration')].map(element => {
                  const rect = element.getBoundingClientRect();
                  const style = getComputedStyle(element);
                  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, opacity: Number(style.opacity), transform: style.transform, visibility: style.visibility };
                }),
              });
            }
            if (start === undefined || now - start < 1300) requestAnimationFrame(sample);
            else window.entranceSampled = true;
          };
          requestAnimationFrame(sample);
        });
      });
      await page.goto(`${baseUrl}/calendars.html`);
      await page.waitForFunction(() => window.entranceSampled);
      const frames = await page.evaluate(() => window.entranceFrames);
      assert.ok(frames.length > 10);
      assert.ok(frames.every(frame => frame.fontReady), 'Cyrillic must be ready before revealing the page');
      for (let index = 0; index < frames[0].elements.length; index++) {
        const samples = frames.map(frame => frame.elements[index]);
        assert.ok(samples.some(sample => sample.opacity > 0 && sample.opacity < 1), `Element ${index} must still fade in`);
        assert.equal(samples.at(-1).opacity, 1);
        assert.ok(samples.some(sample => sample.y > samples.at(-1).y + 1), `Element ${index} must keep its original slide`);
        for (let frame = 1; frame < samples.length; frame++) {
          assert.ok(samples[frame].opacity >= samples[frame - 1].opacity - 0.01, `Element ${index} became transparent again`);
          assert.equal(samples[frame].visibility, 'visible');
        }
        const settled = samples.slice(-10);
        for (const axis of ['x', 'y', 'width', 'height']) {
          const values = settled.map(sample => sample[axis]);
          assert.ok(Math.max(...values) - Math.min(...values) < 0.5, `Element ${index} changed ${axis} after the entrance finished`);
        }
      }
    } finally { await page.close(); }
  });

  test("old calendar links redirect to standalone pages without changing progress", async () => {
    const page = await newPage([2026, 11, 31, 12, 0, 0]);
    try {
      for (const [id, file] of [["hello-kitty", "advent-hello-kitty.html"], ["payot", "advent-payot.html"], ["kinder-mix", "advent-kinder.html"]]) {
        await page.goto(`${baseUrl}/index.html#calendar/${id}`);
        await page.waitForURL(`${baseUrl}/${file}`);
        assert.match(await page.locator(".calendar-progress-text, .kinder-progress").textContent(), /Открыто 0 из/);
      }
      await page.goto(`${baseUrl}/index.html`);
      assert.equal(await page.locator("#calendar-page, #day-grid, #toast").count(), 0);
      await page.evaluate(() => { location.hash = "calendar/payot"; });
      await page.waitForURL(`${baseUrl}/advent-payot.html`);
      assert.equal(await page.locator(".calendar-progress-text").textContent(), "Открыто 0 из 24");
    } finally { await page.close(); }
  });

  test("secret entrance reveals the letter only after the code, then remembers the completed welcome", async () => {
    const page = await newPage(undefined, false);
    try {
      await page.goto(`${baseUrl}/index.html`);
      assert.equal(await page.title(), "А");
      assert.equal(await page.locator("#access-page").isVisible(), true);
      assert.equal(await page.locator("#welcome-page").isVisible(), false);
      assert.equal(await page.locator(".calendar-card").count(), 0);
      const manifest = await (await page.request.get(`${baseUrl}/manifest.webmanifest`)).json();
      assert.equal(manifest.name, "А");
      assert.equal(manifest.short_name, "А");
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
      await page.context().setOffline(true);
      await page.locator("#access-code").fill("wrong");
      await page.locator('#access-form button').click();
      assert.equal(await page.locator("#access-code").getAttribute("aria-invalid"), "true");
      assert.equal(await page.locator("#welcome-page").isVisible(), false);
      await page.locator("#access-code").fill("advents2027");
      await page.locator('#access-form button').click();
      assert.equal(await page.locator(".secret-card").evaluate(element => element.classList.contains("is-opening")), true);
      assert.equal(await page.locator("#access-form").evaluate(element => element.inert), true);
      assert.equal(await page.locator("#welcome-page").isVisible(), false);
      await page.locator("#access-form").evaluate(form => form.requestSubmit());
      await page.locator("#welcome-page").waitFor();
      assert.equal(await page.locator("#access-page").isVisible(), false);
      assert.equal(await page.locator("#access-code").inputValue(), "");
      await page.reload();
      await page.locator("#welcome-page").waitFor();
      await page.locator("#begin-december").click();
      await page.waitForURL(`${baseUrl}/calendars.html`);
      await page.locator(".calendar-card").first().waitFor();
      await page.goto(`${baseUrl}/index.html`);
      await page.waitForURL(`${baseUrl}/calendars.html`);
      assert.equal(await page.evaluate(() => localStorage.getItem("advents-entrance-v1")), "ready");
    } finally { await page.close(); }
  });

  test("blocked localStorage uses the tab session for entrance and progress across navigation and reload", async () => {
    const page = await newPage([2026, 11, 1, 12], false, { reducedMotion: "reduce" });
    await page.addInitScript(() => {
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === localStorage) throw new DOMException("Blocked", "QuotaExceededError");
        return setItem.call(this, key, value);
      };
    });
    try {
      await page.goto(`${baseUrl}/index.html`);
      await page.locator("#access-code").fill("advents2027");
      await page.locator("#access-form button").click();
      await page.locator("#welcome-page").waitFor();
      assert.match(await page.locator(".letter-postscript").textContent(), /только в этой вкладке/);
      await page.locator("#begin-december").click();
      await page.waitForURL(`${baseUrl}/calendars.html`);
      await page.locator('[data-calendar-id="payot"]').click();
      await page.locator("#payot-focus-action").click();
      await page.locator(".payot-gift-modal-confirm").click();
      await page.locator(".payot-gift-result").waitFor();
      await page.goto(`${baseUrl}/calendars.html`);
      assert.match(await page.locator('[data-calendar-id="payot"]').textContent(), /Открыто 1 из 24/);
      await page.reload();
      assert.match(await page.locator('[data-calendar-id="payot"]').textContent(), /Открыто 1 из 24/);
      assert.equal(await page.evaluate(() => localStorage.getItem("advents-entrance-v1")), null);
      assert.equal(await page.evaluate(() => sessionStorage.getItem("advents-entrance-v1")), "ready");
    } finally { await page.close(); }
  });

  test("blocking both browser stores shows a recoverable entrance error instead of redirecting", async () => {
    const page = await newPage(undefined, false, { reducedMotion: "reduce" });
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException("Blocked", "QuotaExceededError"); };
      window.allowTestStorage = () => { Storage.prototype.setItem = original; };
    });
    try {
      await page.goto(`${baseUrl}/index.html`);
      await page.locator("#access-code").fill("advents2027");
      await page.locator("#access-form button").click();
      await page.waitForFunction(() => document.querySelector("#access-error").textContent.includes("хранение данных"));
      assert.equal(await page.locator("#welcome-page").isVisible(), false);
      assert.equal(await page.locator("#access-form").evaluate(form => form.inert), false);
      await page.evaluate(() => window.allowTestStorage());
      await page.locator("#access-code").fill("advents2027");
      await page.locator("#access-form button").click();
      await page.locator("#welcome-page").waitFor();
    } finally { await page.close(); }
  });

  test("storage becoming unavailable after the letter keeps the start button usable", async () => {
    const page = await newPage(undefined, false, { reducedMotion: "reduce" });
    try {
      await page.goto(`${baseUrl}/index.html`);
      await page.locator("#access-code").fill("advents2027");
      await page.locator("#access-form button").click();
      await page.locator("#welcome-page").waitFor();
      await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error("blocked"); }; });
      await page.locator("#begin-december").click();
      await page.waitForFunction(() => document.querySelector(".letter-postscript").textContent.includes("хранение данных"));
      assert.equal(await page.locator("#begin-december").isEnabled(), true);
      assert.equal(await page.locator("#welcome-page").isVisible(), true);
      assert.equal(page.url(), `${baseUrl}/index.html`);
    } finally { await page.close(); }
  });

  test("direct calendar links return to the secret entrance until the letter is completed", async () => {
    const page = await newPage(undefined, false);
    try {
      for (const file of ["calendars.html", "advent-hello-kitty.html", "advent-payot.html", "advent-kinder.html"]) {
        await page.goto(`${baseUrl}/${file}`);
        await page.waitForURL(`${baseUrl}/index.html`);
        await page.locator("#access-form").waitFor();
      }
      await page.goto(`${baseUrl}/index.html#calendar/kinder-mix`);
      await page.locator("#access-code").fill("advents2027");
      await page.locator('#access-form button').click();
      await page.locator("#welcome-page").waitFor();
      await page.goto(`${baseUrl}/advent-payot.html`);
      await page.waitForURL(`${baseUrl}/index.html`);
      await page.locator("#welcome-page").waitFor();
      await page.locator("#begin-december").click();
      await page.waitForURL(`${baseUrl}/calendars.html`);
    } finally { await page.close(); }
  });

  test("the letter fits the iPhone canvas with regular text, and reduced motion skips unsealing", async () => {
    const page = await newPage(undefined, false);
    try {
      await page.setViewportSize({ width: 393, height: 852 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`${baseUrl}/index.html`);
      await page.locator("#access-code").fill("advents2027");
      await page.locator('#access-form button').click();
      await page.locator("#welcome-page").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const letter = await page.evaluate(() => {
        const copy = document.querySelector(".letter-copy");
        const style = getComputedStyle(copy);
        const button = document.querySelector("#begin-december").getBoundingClientRect();
        return {
          fontSize: style.fontSize, weight: style.fontWeight,
          localFont: document.fonts.check('400 16px "Nunito Letter"'),
          bottom: button.bottom, height: innerHeight,
          overflow: document.documentElement.scrollWidth > innerWidth,
          animating: document.querySelector(".secret-card").getAnimations({ subtree: true }).length,
        };
      });
      assert.equal(letter.fontSize, "16px");
      assert.equal(letter.weight, "400");
      assert.equal(letter.localFont, true);
      assert.ok(letter.bottom < letter.height - 24);
      assert.equal(letter.overflow, false);
      assert.equal(letter.animating, 0);
    } finally { await page.close(); }
  });

  test("Hello Kitty uses the shared progress wording and daily lock state", async () => {
    const page = await newPage();
    await page.goto(`${baseUrl}/advent-hello-kitty.html`, { waitUntil: "domcontentloaded" });
    await page.locator(".calendar-progress-text").waitFor();
    assert.equal(await page.title(), "Hello Kitty — Адвенты");
    assert.equal(await page.locator(".calendar-progress-text").textContent(), "Открыто 0 из 24");
    assert.equal(await page.locator(".calendar-door-locked").count(), 24);
    assert.equal(await page.locator(".next-unlock-text").textContent(), "1 декабря в 06:00");
    await page.close();
  });

  test("Hello Kitty does not block the first screen on gift images", async () => {
    const page = await newPage();
    await page.route("**/img/advent-hello-kitty/gifts/24.webp", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.abort().catch(() => {});
    });
    await page.goto(`${baseUrl}/advent-hello-kitty.html`, { waitUntil: "domcontentloaded" });
    await page.locator("body:not(.page-is-loading)").waitFor({ timeout: 2000 });
    await page.unroute("**/img/advent-hello-kitty/gifts/24.webp");
    await page.close();
  });

  test("Hello Kitty artwork stays stationary during first entry and reload", async () => {
    const page = await newPage();
    try {
      await page.addInitScript(() => {
        window.artworkFrames = [];
        document.addEventListener('DOMContentLoaded', () => {
          const end = performance.now() + 1000;
          const sample = () => {
            if (!document.body.classList.contains('page-is-loading')) {
              window.artworkFrames.push(['.calendar-progress', '.calendar-board', '.page-footer'].map(selector => {
                const element = document.querySelector(selector);
                return { y: element.getBoundingClientRect().y, transform: getComputedStyle(element).transform };
              }));
            }
            if (performance.now() < end) requestAnimationFrame(sample);
            else window.artworkSampled = true;
          };
          requestAnimationFrame(sample);
        });
      });
      for (let visit = 0; visit < 2; visit++) {
        if (visit) await page.reload();
        else await page.goto(`${baseUrl}/advent-hello-kitty.html`);
        await page.waitForFunction(() => window.artworkSampled);
        const frames = await page.evaluate(() => window.artworkFrames);
        assert.ok(frames.length > 10);
        for (let index = 0; index < 3; index++) {
          const coordinates = frames.map(frame => frame[index].y);
          assert.ok(Math.max(...coordinates) - Math.min(...coordinates) < 0.5, `Artwork ${index} moved on visit ${visit}`);
          assert.ok(frames.every(frame => frame[index].transform === 'none'));
        }
      }
    } finally { await page.close(); }
  });

  test("opened Hello Kitty doors show a numbered color gift badge", async () => {
    const page = await newPage([2026, 11, 1, 6, 0, 0]);
    await page.goto(`${baseUrl}/advent-hello-kitty.html`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-day="1"]').click();
    await page.locator(".gift-modal-confirm").click();
    const badge = page.locator('.calendar-door-opened[data-day="1"] .gift-opened-badge');
    assert.equal(await badge.textContent(), "1");
    assert.match(await badge.getAttribute("class"), /is-red/);
    await page.close();
  });

  test("Kinder Mix opens as a 31-day calendar", async () => {
    const page = await newPage();
    await page.goto(`${baseUrl}/advent-kinder.html`, { waitUntil: "domcontentloaded" });
    await page.locator(".kinder-progress").waitFor();
    assert.equal(await page.title(), "Kinder Mix — Адвенты");
    assert.equal(await page.locator(".kinder-progress").textContent(), "Открыто 0 из 31");
    assert.equal(await page.locator(".kinder-day").count(), 0);
    assert.equal(await page.locator(".kinder-empty-state").count(), 1);
    assert.equal(await page.locator("#kinder-next-unlock").textContent(), "1 декабря в 06:00");
    await page.close();
  });

  test("Kinder lists available days newest first and only reveals images after opening", async () => {
    const page = await newPage([2026, 11, 5, 6, 0, 0]);
    try {
      await page.goto(`${baseUrl}/advent-kinder.html`);
      await page.locator("body:not(.kinder-is-loading)").waitFor();
      assert.deepEqual(await page.locator(".kinder-day").evaluateAll((cards) => cards.map((card) => Number(card.dataset.day))), [5, 4, 3, 2, 1]);
      assert.equal(await page.locator(".kinder-focus-panel img, .kinder-day img").count(), 0);
      assert.equal(await page.locator("#kinder-focus-title").textContent(), "Подарок за 1 декабря");
      await page.locator('.kinder-day[data-day="1"]').click();
      await page.locator(".kinder-modal-confirm").click();
      await page.locator(".kinder-modal-close-result").click();
      await page.locator(".kinder-modal").waitFor({ state: "hidden" });
      assert.equal(await page.locator('.kinder-day[data-day="1"] img').count(), 1);
      assert.equal(await page.locator('.kinder-day[data-opened="false"] img').count(), 0);
      assert.equal(await page.locator("#kinder-focus-title").textContent(), "Подарок за 2 декабря");
      await page.reload();
      assert.equal(await page.locator('.kinder-day[data-day="1"]').getAttribute("data-opened"), "true");
      assert.equal(await page.locator(".kinder-progress").textContent(), "Открыто 1 из 31");
    } finally { await page.close(); }
  });

  test("Kinder Mix opens a sweet gift and a QR game", async () => {
    const page = await newPage([2026, 11, 5, 6, 0, 0]);
    await page.goto(`${baseUrl}/advent-kinder.html`, { waitUntil: "domcontentloaded" });
    await page.locator('.kinder-day[data-day="1"]').click();
    await page.locator(".kinder-modal-confirm").click();
    await page.locator(".kinder-result").waitFor();
    assert.equal(await page.locator("#kinder-modal-result-title").textContent(), "Kinder Mini Eggs");
    assert.equal(await page.locator(".kinder-progress").textContent(), "Открыто 1 из 31");
    await page.locator(".kinder-modal-close-result").click();
    await page.locator('.kinder-day[data-day="5"]').click();
    await page.locator(".kinder-modal-confirm").click();
    await page.locator("#kinder-modal-qr").waitFor({ state: "visible" });
    assert.equal(await page.locator("#kinder-modal-qr").isHidden(), false);
    assert.match(await page.locator("#kinder-modal-link").getAttribute("href"), /214nao/);
    await page.close();
  });

  test("PAYOT exposes its release metadata and daily progress", async () => {
    const page = await newPage();
    await page.goto(`${baseUrl}/advent-payot.html`, { waitUntil: "domcontentloaded" });
    await page.locator(".calendar-progress-text").waitFor();
    assert.equal(await page.title(), "PAYOT — Адвенты");
    assert.equal(await page.locator(".calendar-progress-text").textContent(), "Открыто 0 из 24");
    assert.equal(await page.locator("meta[property='og:title']").getAttribute("content"), "PAYOT — Адвенты");
    await page.close();
  });

  test("every Kinder sweet reveals one item in a consistent image frame", async () => {
    const page = await newPage([2026, 11, 31, 6, 0, 0]);
    try {
      await page.goto(`${baseUrl}/advent-kinder.html`);
      await page.locator("body:not(.kinder-is-loading)").waitFor();
      const days = await page.evaluate(() => {
        const seen = new Set();
        return Object.entries(AdventCalendarData.kinder.days).filter(([, day]) => {
          if (day.type !== "gift" || seen.has(day.product)) return false;
          seen.add(day.product);
          return true;
        }).map(([day]) => day);
      });
      const frameHeights = [];
      for (const day of days) {
        await page.locator(`.kinder-day[data-day="${day}"]`).click();
        await page.locator(".kinder-modal-confirm").click();
        await page.locator(".kinder-result").waitFor({ state: "visible" });
        assert.match(await page.locator("#kinder-modal-category").textContent(), /· 1 шт\.$/);
        assert.ok((await page.locator("#kinder-modal-result-description").textContent()).length > 40);
        await page.waitForFunction(() => document.querySelector("#kinder-modal-image").naturalWidth > 0);
        frameHeights.push(Number((await page.locator(".kinder-result-art").boundingBox()).height.toFixed(2)));
        await page.locator(".kinder-modal-close-result").click();
        await page.locator(".kinder-modal").waitFor({ state: "hidden" });
      }
      assert.equal(days.length, 6);
      assert.equal(new Set(frameHeights).size, 1);
    } finally { await page.close(); }
  });

  test("Kinder keeps navigation fixed and uses the same canvas and header dimensions as PAYOT", async () => {
    const page = await newPage();
    try {
      await page.goto(`${baseUrl}/advent-payot.html`);
      const payot = await page.locator(".payot-status-bar").boundingBox();
      const payotButton = await page.locator(".calendar-home-link").boundingBox();
      await page.goto(`${baseUrl}/advent-kinder.html`);
      await page.locator("body:not(.kinder-is-loading)").waitFor();
      assert.equal(await page.locator(".kinder-box-section").count(), 0);
      const header = page.locator(".kinder-status-bar");
      const button = header.locator("a");
      assert.equal((await header.boundingBox()).height, payot.height);
      assert.equal((await button.boundingBox()).height, payotButton.height);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      assert.equal((await header.boundingBox()).y, 0);
      const canvas = await page.evaluate(() => ({
        root: getComputedStyle(document.documentElement).backgroundColor,
        body: getComputedStyle(document.body).backgroundColor,
        header: getComputedStyle(document.querySelector(".kinder-status-bar")).backgroundColor,
        pseudoPosition: getComputedStyle(document.body, "::before").position,
        overflow: document.documentElement.scrollWidth > innerWidth,
      }));
      assert.equal(canvas.root, canvas.body);
      assert.equal(canvas.root, canvas.header);
      assert.equal(canvas.pseudoPosition, "fixed");
      assert.equal(canvas.overflow, false);
      await button.click();
      await page.waitForURL("**/calendars.html");
    } finally { await page.close(); }
  });

  for (const [file, loadingClass] of [["advent-kinder.html", "kinder-is-loading"], ["advent-payot.html", "page-is-loading"]]) {
  test(`${file} starts at the top after reload and history navigation, preserving scroll while in use`, async () => {
    const page = await newPage([2026, 11, 24, 6, 0, 0]);
    const assertTop = async () => {
      await page.locator(`body:not(.${loadingClass})`).waitFor();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => scrollY), 0);
    };
    const scrollDown = async () => {
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      assert.ok(await page.evaluate(() => scrollY > 100));
    };
    try {
      await page.goto(`${baseUrl}/${file}`);
      await assertTop();
      await scrollDown();
      await page.reload();
      await assertTop();
      await scrollDown();
      const position = await page.evaluate(() => scrollY);
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      assert.equal(await page.evaluate(() => scrollY), position);
      await page.goto(`${baseUrl}/index.html`);
      await page.goBack();
      await assertTop();
    } finally { await page.close(); }
  });
  }

  test("completed PAYOT replaces the focus gift with completion and still lets every opened product be viewed", async () => {
    const page = await newPage([2026, 11, 31, 12, 0, 0]);
    try {
      await page.addInitScript(() => localStorage.setItem("advent-opened-payot", JSON.stringify(Array.from({ length: 24 }, (_, index) => index + 1))));
      await page.goto(`${baseUrl}/advent-payot.html`);
      await page.locator("body:not(.page-is-loading)").waitFor();
      assert.equal(await page.locator("#payot-focus-title").textContent(), "Все 24 средства открыты");
      assert.equal(await page.locator("#payot-focus-action").isDisabled(), true);
      assert.equal(await page.locator(".payot-focus-complete-mark").isVisible(), true);
      assert.equal(await page.locator("#payot-focus-box").isVisible(), false);
      assert.equal(await page.locator("#payot-focus-product").isVisible(), false);
      assert.equal(await page.locator(".payot-gift-card").count(), 24);
      await page.locator('.payot-gift-card[data-day="1"]').click();
      await page.locator(".payot-gift-result").waitFor();
      assert.ok((await page.locator("#payot-modal-title").textContent()).length > 0);
    } finally { await page.close(); }
  });

  test("all advent pages block zoom gestures while allowing single-finger scrolling", async () => {
    const page = await newPage();
    try {
      for (const file of ["index.html", "advent-payot.html", "advent-hello-kitty.html", "advent-kinder.html"]) {
        await page.goto(`${baseUrl}/${file}`);
        const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
        assert.match(viewport, /maximum-scale=1/);
        assert.match(viewport, /user-scalable=no/);
        const gestures = await page.evaluate(() => {
          const fire = (type, touches) => {
            const event = new Event(type, { bubbles: true, cancelable: true });
            if (touches) Object.defineProperty(event, "touches", { value: Array(touches).fill({}) });
            document.dispatchEvent(event);
            return event.defaultPrevented;
          };
          return {
            action: getComputedStyle(document.documentElement).touchAction,
            pinch: fire("gesturestart"), change: fire("gesturechange"),
            multi: fire("touchmove", 2), single: fire("touchmove", 1),
          };
        });
        assert.deepEqual(gestures, { action: "pan-x pan-y", pinch: true, change: true, multi: true, single: false }, file);
      }
    } finally { await page.close(); }
  });

  const effectCalendars = [
    { file: "advent-payot.html", overlay: ".payot-gift-modal", trigger: '#payot-focus-action', confirm: '.payot-gift-modal-confirm', close: '.payot-gift-modal-close', result: '.payot-gift-result', key: 'advent-opened-payot', total: 24 },
    { file: "advent-hello-kitty.html", overlay: ".gift-modal", trigger: '[data-day="1"]', confirm: '.gift-modal-confirm', close: '.gift-modal-close', result: '.gift-result', key: 'hello-kitty-opened-gifts', total: 24 },
    { file: "advent-kinder.html", overlay: ".kinder-modal", trigger: '#kinder-focus-action', confirm: '.kinder-modal-confirm', close: '.kinder-modal-close', result: '.kinder-result', key: 'advent-opened-kinder-mix-v2', total: 31 },
  ];

  test("unpacking saves once, delays the reveal, and survives closing during the animation in every calendar", async () => {
    for (const calendar of effectCalendars) {
      const page = await newPage([2026, 11, 31, 12, 0, 0]);
      try {
        await page.goto(`${baseUrl}/${calendar.file}`);
        await page.locator(calendar.trigger).click();
        const originalPreview = calendar.file.includes('hello') ? '.gift-confirmation-preview' : calendar.file.includes('payot') ? '.payot-modal-box-frame' : null;
        const originalMarkup = originalPreview ? await page.locator(originalPreview).innerHTML() : null;
        await page.locator(calendar.confirm).click();
        if (originalPreview) {
          assert.equal(await page.locator(originalPreview).innerHTML(), originalMarkup, calendar.file);
          assert.equal(await page.locator('.is-unwrapping-original').count(), 1, calendar.file);
          assert.equal(await page.locator('.advent-parcel-opening').count(), 0, calendar.file);
        } else assert.equal(await page.locator('.advent-parcel-opening').count(), 1, calendar.file);
        assert.equal(await page.locator(calendar.result).isVisible(), false, calendar.file);
        await page.locator(calendar.confirm).evaluate(button => { button.click(); button.click(); });
        assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), calendar.key), [1]);
        await page.keyboard.press('Escape');
        await page.waitForFunction(selector => !AdventEffects.busy(document.querySelector(selector)), calendar.overlay);
        assert.equal(await page.locator(calendar.overlay).getAttribute('aria-hidden'), 'true');
        assert.equal(await page.locator('.advent-parcel-opening').count(), 0);
        assert.equal(await page.locator('.is-unwrapping-original').count(), 0);
        const openedTrigger = calendar.file.includes('hello') ? '[data-day="1"]' : calendar.file.includes('payot') ? '.payot-gift-card[data-day="1"]' : '.kinder-day[data-day="1"]';
        await page.locator(openedTrigger).click();
        await page.locator(calendar.result).waitFor();
        assert.equal(await page.locator('.advent-parcel-opening').count(), 0);
        assert.equal(await page.locator('.advent-finale').count(), 0);
      } finally { await page.close(); }
    }
  });

  test("PAYOT animates the received card and count after closing; Kinder adds stars or QR glow", async () => {
    const page = await newPage([2026, 11, 5, 6, 0, 0]);
    try {
      await page.goto(`${baseUrl}/advent-payot.html`);
      await page.locator('#payot-focus-action').click();
      await page.locator('.payot-gift-modal-confirm').click();
      await page.locator('.payot-gift-result').waitFor();
      await page.locator('.payot-gift-modal-close').click();
      const animated = await page.evaluate(() => ({
        card: document.querySelector('.payot-gift-card[data-day="1"]').getAnimations().length > 0,
        number: document.querySelector('.advent-progress-digit').getAnimations().length > 0,
      }));
      assert.deepEqual(animated, { card: true, number: true });
      await page.goto(`${baseUrl}/advent-kinder.html`);
      await page.locator('.kinder-day[data-day="1"]').click();
      await page.locator('.kinder-modal-confirm').click();
      await page.locator('.kinder-result').waitFor();
      assert.equal(await page.locator('.advent-sparkles > span').count(), 8);
      await page.locator('.kinder-modal-close').click();
      await page.locator('.kinder-day[data-day="5"]').click();
      await page.locator('.kinder-modal-confirm').click();
      await page.locator('#kinder-modal-qr').waitFor();
      assert.ok(await page.locator('.kinder-result-art').evaluate(element => element.getAnimations().length > 0));
    } finally { await page.close(); }
  });

  test("the last new gift celebrates only after closing, and viewing it again does not repeat the finale", async () => {
    for (const calendar of effectCalendars) {
      const page = await newPage([2026, 11, 31, 12, 0, 0]);
      try {
        await page.addInitScript(({ key, total }) => localStorage.setItem(key, JSON.stringify(Array.from({ length: total - 1 }, (_, index) => index + 1))), calendar);
        await page.goto(`${baseUrl}/${calendar.file}`);
        const trigger = calendar.file.includes('hello') ? `[data-day="${calendar.total}"]` : calendar.trigger;
        await page.locator(trigger).click();
        await page.locator(calendar.confirm).click();
        await page.locator(calendar.result).waitFor();
        assert.equal(await page.locator('.advent-finale').count(), 0);
        await page.locator(calendar.close).click();
        await page.locator('.advent-finale').waitFor();
        assert.equal(await page.locator('.advent-finale-bit').count(), 24);
        assert.equal(await page.locator('.advent-finale').evaluate(element => getComputedStyle(element).pointerEvents), 'none');
        await page.locator('.advent-finale').waitFor({ state: 'detached' });
        const last = calendar.file.includes('hello') ? trigger : calendar.file.includes('payot') ? `.payot-gift-card[data-day="${calendar.total}"]` : `.kinder-day[data-day="${calendar.total}"]`;
        await page.locator(last).click();
        await page.locator(calendar.result).waitFor();
        await page.locator(calendar.close).click();
        assert.equal(await page.locator('.advent-finale').count(), 0);
      } finally { await page.close(); }
    }
  });

  test("the available gift shines once without moving Hello Kitty doors", async () => {
    const page = await newPage([2026, 11, 1, 6, 0, 0]);
    try {
      await page.goto(`${baseUrl}/advent-hello-kitty.html`);
      await page.locator('.advent-shine').waitFor();
      const geometry = await page.locator('[data-day="1"]').evaluate(element => {
        const measure = () => {
          const box = element.getBoundingClientRect();
          return [box.x, box.y, box.width, box.height].map(value => Number(value.toFixed(2)));
        };
        const active = measure();
        element.classList.remove('advent-shine-target');
        const withoutHighlight = measure();
        element.classList.add('advent-shine-target');
        return { active, withoutHighlight };
      });
      assert.deepEqual(geometry.active, geometry.withoutHighlight);
      await page.locator('.advent-shine').waitFor({ state: 'detached' });
      await page.locator('[data-day="1"]').evaluate(element => AdventEffects.shine(element));
      assert.equal(await page.locator('.advent-shine').count(), 0);
      assert.equal(await page.locator('.advent-shine-target').count(), 0);
    } finally { await page.close(); }
  });

  test("coming from the letter restarts the staggered calendar entrance even after a previous visit", async () => {
    const page = await newPage(undefined, false);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${baseUrl}/index.html`);
      await page.locator('#access-code').fill('advents2027');
      await page.locator('#access-form button').click();
      await page.locator('#welcome-page').waitFor();
      await page.evaluate(() => sessionStorage.setItem('advents-main-entry-animation-played-v1', 'true'));
      await page.addInitScript(() => {
        window.rootTransitions = [];
        window.addEventListener('pagereveal', event => {
          window.rootTransitions.push(Boolean(event.viewTransition));
        });
      });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.locator('#begin-december').click();
      await page.waitForURL('**/calendars.html');
      await page.waitForFunction(() => document.querySelectorAll('.calendar-card').length === 3 && !document.body.classList.contains('is-loading'));
      assert.equal(await page.evaluate(() => sessionStorage.getItem('advents-from-welcome')), null);
      const entrance = await page.locator('.calendar-card').evaluateAll(cards => cards.map(card => card.getAnimations().map(animation => animation.effect.getTiming())));
      assert.ok(entrance.every(animations => animations.some(timing => timing.duration === 520)));
      assert.equal(await page.evaluate(() => window.rootTransitions.some(Boolean)), false, 'A root snapshot must not hide the live entrance');
      await page.waitForFunction(() => [...document.querySelectorAll('.calendar-card')].every(card => card.getAnimations().every(animation => animation.playState === 'finished')));
      const visible = await page.locator('.calendar-card').evaluateAll(cards => cards.every(card => getComputedStyle(card).opacity === '1' && getComputedStyle(card).visibility === 'visible'));
      assert.equal(visible, true);
    } finally { await page.close(); }
  });

  test("reduced motion reveals gifts immediately without decorative particles", async () => {
    const page = await newPage([2026, 11, 31, 12, 0, 0]);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${baseUrl}/advent-kinder.html`);
      await page.locator('#kinder-focus-action').click();
      await page.locator('.kinder-modal-confirm').click();
      await page.locator('.kinder-result').waitFor();
      assert.equal(await page.locator('.advent-parcel-opening, .advent-sparkles, .advent-shine').count(), 0);
    } finally { await page.close(); }
  });

  test("installed release opens every calendar and its images offline, preserving progress", async () => {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 } });
    await context.addInitScript(() => localStorage.setItem("advents-entrance-v1", "ready"));
    const page = await context.newPage();
    try {
      await page.goto(baseUrl);
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
      const cached = await page.evaluate(async () => {
        const cache = await caches.open((await caches.keys()).find((key) => key.startsWith("advents-")));
        return (await cache.keys()).length;
      });
      assert.ok(cached > 120, `Expected the complete release, got ${cached} assets`);
      await page.evaluate(() => localStorage.setItem("hello-kitty-opened-gifts", "[1]"));
      await context.setOffline(true);
      for (const file of ["index.html", "advent-payot.html", "advent-hello-kitty.html", "advent-kinder.html"]) {
        const response = await page.goto(`${baseUrl}/${file}`, { waitUntil: "networkidle" });
        assert.equal(response.status(), 200, file);
        assert.equal(response.fromServiceWorker(), true, file);
        assert.equal(await page.evaluate(() => localStorage.getItem("hello-kitty-opened-gifts")), "[1]");
        if (file === "advent-hello-kitty.html") assert.equal(await page.locator(".calendar-progress-text").textContent(), "Открыто 1 из 24");
        assert.equal(await page.evaluate(() => [...document.images].filter((image) => image.currentSrc && !image.loading.includes("lazy") && (!image.complete || !image.naturalWidth)).length), 0, file);
      }
      const gifts = await page.evaluate(async () => {
        const urls = ["img/advent-payot/gifts/PAYOT_01_box_front_illustration.webp", "fonts/nunito-cyrillic.woff2", "advent-snow.js"];
        return Promise.all(urls.map(async (url) => ({ url, ok: (await fetch(url)).ok })));
      });
      for (const asset of gifts) assert.ok(asset.ok, asset.url);
    } finally {
      await context.close();
    }
  });
}

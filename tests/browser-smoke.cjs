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

  async function newPage(fixedDate = [2026, 10, 26, 12, 0, 0]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.addInitScript(({ dateParts }) => {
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
    }, { dateParts: fixedDate });
    return page;
  }

  test("landing page exposes all three calendar cards", async () => {
    const page = await newPage();
    await page.goto(`${baseUrl}/index.html`, { waitUntil: "domcontentloaded" });
    await page.locator("#calendar-list").waitFor();
    assert.equal(await page.title(), "Адвенты — уютный декабрь");
    const kinder = page.locator('[data-calendar-id="kinder-mix"]');
    assert.equal(await kinder.evaluate((element) => element.tagName), "A");
    assert.equal(await kinder.getAttribute("href"), "advent-kinder.html");
    assert.match(await kinder.textContent(), /Открыто 0 из 31/);
    await page.close();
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
        frameHeights.push((await page.locator(".kinder-result-art").boundingBox()).height);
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
      await page.waitForURL("**/index.html");
    } finally { await page.close(); }
  });

  test("Kinder starts at the top after reload and history navigation, preserving scroll while in use", async () => {
    const page = await newPage([2026, 11, 5, 6, 0, 0]);
    const assertTop = async () => {
      await page.locator("body:not(.kinder-is-loading)").waitFor();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => scrollY), 0);
    };
    const scrollDown = async () => {
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      assert.ok(await page.evaluate(() => scrollY > 100));
    };
    try {
      await page.goto(`${baseUrl}/advent-kinder.html`);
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

  test("installed release opens every calendar and its images offline, preserving progress", async () => {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 } });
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

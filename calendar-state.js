/* Shared progress and local-time unlock rules for every calendar page. */
(() => {
  const TOTAL_DAYS = 24;
  const DEFAULT_TOTAL_DAYS = TOTAL_DAYS;
  const SEASON_YEAR = globalThis.AdventAppConfig?.seasonYear ?? 2026;
  const configs = {
    "hello-kitty": {
      storageKey: "hello-kitty-opened-gifts",
      year: SEASON_YEAR,
      unlockHour: 6,
    },
    payot: {
      storageKey: "advent-opened-payot",
      year: SEASON_YEAR,
      unlockHour: 6,
    },
    "kinder-mix": {
      storageKey: "advent-opened-kinder-mix-v2",
      year: SEASON_YEAR,
      unlockHour: 6,
      totalDays: 31,
    },
  };
  const memory = new Map();
  const unsaved = new Set();
  const totalDays = (id) => configs[id]?.totalDays ?? DEFAULT_TOTAL_DAYS;
  const normalize = (id, days) => [...new Set(days.map(Number).filter(
    (day) => Number.isInteger(day) && day >= 1 && day <= totalDays(id),
  ))].sort((a, b) => a - b);

  function readStored(id, key) {
    // A session fallback can be newer than the last successful persistent write.
    for (const storageName of ["sessionStorage", "localStorage"]) {
      try {
        const value = JSON.parse(globalThis[storageName].getItem(key) || "null");
        if (Array.isArray(value)) return normalize(id, value);
      } catch {}
    }
    return null;
  }

  function saveOpenedDays(id, days) {
    const config = configs[id];
    const normalized = normalize(id, [...days]);
    memory.set(id, normalized);
    try {
      localStorage.setItem(config.storageKey, JSON.stringify(normalized));
      unsaved.delete(id);
      try { sessionStorage.removeItem(config.storageKey); } catch {}
    } catch {
      try {
        sessionStorage.setItem(config.storageKey, JSON.stringify(normalized));
        unsaved.delete(id);
      } catch {
        unsaved.add(id);
        // Keep this page usable even when both browser stores are unavailable.
      }
    }
    return new Set(normalized);
  }

  function loadOpenedDays(id) {
    const config = configs[id];
    if (memory.has(id)) return new Set(memory.get(id));
    const stored = readStored(id, config.storageKey);
    if (stored !== null) {
      memory.set(id, stored);
      return new Set(stored);
    }
    return saveOpenedDays(id, []);
  }

  function unlockDate(id, day) {
    const config = configs[id];
    return new Date(config.year, 11, day, config.unlockHour, 0, 0, 0);
  }

  function isDayAvailable(id, day, opened = loadOpenedDays(id), now = new Date()) {
    if (!Number.isInteger(day) || day < 1 || day > totalDays(id)) return false;
    return opened.has(day) || now >= unlockDate(id, day);
  }

  function nextUnlock(id, opened = loadOpenedDays(id), now = new Date()) {
    for (let day = 1; day <= totalDays(id); day += 1) {
      const date = unlockDate(id, day);
      if (!opened.has(day) && date > now) return date;
    }
    return null;
  }

  function unlockLabel(date, now = new Date()) {
    if (!date) return "Все дни доступны";
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayLabel = date.toDateString() === now.toDateString()
      ? "Сегодня"
      : date.toDateString() === tomorrow.toDateString()
        ? "Завтра"
        : new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(date);
    const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    return `${dayLabel} в ${time}`;
  }

  function status(id, opened = loadOpenedDays(id), now = new Date()) {
    if (opened.size >= totalDays(id)) return { state: "complete", label: "Всё открыто" };
    let count = 0;
    for (let day = 1; day <= totalDays(id); day += 1) {
      if (!opened.has(day) && isDayAvailable(id, day, opened, now)) count += 1;
    }
    return count > 0
      ? { state: "available", label: `Можно открыть ${count}` }
      : { state: "waiting", label: unlockLabel(nextUnlock(id, opened, now), now) };
  }

  function focusDay(id, opened = loadOpenedDays(id), now = new Date()) {
    const config = configs[id];
    if (now.getFullYear() === config.year && now.getMonth() === 11 && now.getDate() <= totalDays(id)) {
      return now.getDate();
    }
    const unopened = Array.from({ length: totalDays(id) }, (_, index) => index + 1)
      .filter((day) => !opened.has(day));
    return unopened.find((day) => isDayAvailable(id, day, opened, now)) ?? unopened[0] ?? totalDays(id);
  }

  function isProgressKey(key) {
    return key === null || Object.values(configs).some((config) => config.storageKey === key);
  }

  globalThis.AdventCalendar = Object.freeze({
    TOTAL_DAYS, totalDays, configs, loadOpenedDays, saveOpenedDays, unlockDate, isDayAvailable,
    nextUnlock, unlockLabel, status, focusDay, isProgressKey,
    invalidate: () => {
      for (const id of memory.keys()) {
        if (!unsaved.has(id)) memory.delete(id);
      }
    },
  });
})();

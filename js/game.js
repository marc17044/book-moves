// The game layer: XP, ranks, day streaks, and the little celebrations.
const KEY = "bookmoves:stats:v1";

export const RANKS = [
  { seals: 0, name: "Visitor" },
  { seals: 1, name: "Reader" },
  { seals: 5, name: "Apprentice" },
  { seals: 15, name: "Scholar" },
  { seals: 40, name: "Archivist" },
  { seals: 100, name: "Librarian" },
  { seals: 250, name: "Keeper of the Library" },
  { seals: 500, name: "Curator" },
  { seals: 1000, name: "Grandmaster of the Library" },
];

export const XP = { move: 2, clean: 10, firstSeal: 25 };
const LEVEL_XP = 250;

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function write(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* no storage */ }
}

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);

export function stats() {
  const s = { xp: 0, days: 0, lastDay: null, bestCombo: 0, ...read() };
  if (s.lastDay && s.lastDay !== today() && s.lastDay !== yesterday()) s.days = 0; // streak broken
  return s;
}

export function addXp(n) {
  const s = stats();
  s.xp += n;
  write(s);
  return s;
}

// Call when a line is finished: keeps the day streak going.
export function practisedToday() {
  const s = stats();
  let newDay = false;
  if (s.lastDay !== today()) {
    s.days = s.lastDay === yesterday() ? s.days + 1 : 1;
    s.lastDay = today();
    newDay = true;
  }
  write(s);
  return { ...s, newDay };
}

export function noteCombo(n) {
  const s = stats();
  if (n > s.bestCombo) { s.bestCombo = n; write(s); return true; }
  return false;
}

export function level(xp) {
  return { level: Math.floor(xp / LEVEL_XP) + 1, into: xp % LEVEL_XP, need: LEVEL_XP };
}

export function rankFor(seals) {
  let r = RANKS[0], next = null;
  for (const k of RANKS) {
    if (seals >= k.seals) r = k;
    else { next = k; break; }
  }
  return { ...r, next };
}

export function totalSeals() {
  try {
    const all = JSON.parse(localStorage.getItem("bookmoves:progress:v2")) || {};
    return Object.values(all).reduce((n, book) => n + Object.values(book).filter((p) => p.clean >= 1).length, 0);
  } catch { return 0; }
}

// ---- celebrations ----
export function toast(html, kind = "", icon = "") {
  // On book pages, messages go in their own space under the board, so they never cover a piece.
  let shelf = document.querySelector(".toast-dock") || document.querySelector(".toasts");
  if (!shelf) {
    shelf = document.createElement("div");
    shelf.className = "toasts";
    shelf.setAttribute("aria-live", "polite");
    document.body.appendChild(shelf);
  }
  const t = document.createElement("div");
  t.className = `toast ${kind}`;
  t.innerHTML = (icon ? `<img src="${icon}" alt="">` : "") + `<span>${html}</span>`;
  shelf.appendChild(t);
  setTimeout(() => t.classList.add("out"), 3400);
  setTimeout(() => t.remove(), 4000);
}

export function floatText(anchor, text, kind = "") {
  if (!anchor) return;
  const r = anchor.getBoundingClientRect();
  const f = document.createElement("span");
  f.className = `floater ${kind}`;
  f.textContent = text;
  f.style.left = `${r.left + r.width / 2}px`;
  f.style.top = `${r.top + window.scrollY}px`;
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1200);
}

export function pulse(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // restart the animation
  el.classList.add(cls);
}

// Streak tiers: the counter heats up as you keep getting moves right.
export const TIERS = [
  { at: 0, name: "", label: "" },
  { at: 3, name: "warm", label: "Warming up" },
  { at: 6, name: "fire", label: "On fire" },
  { at: 10, name: "blaze", label: "Blazing" },
  { at: 16, name: "inferno", label: "Unstoppable" },
];
export function tierFor(combo) {
  let t = 0;
  TIERS.forEach((k, i) => { if (combo >= k.at) t = i; });
  return t;
}

// Where to pick up next time.
const LAST = "bookmoves:last";
export function saveLast(data) {
  try { localStorage.setItem(LAST, JSON.stringify({ ...data, at: Date.now() })); } catch { /* no storage */ }
}
export function loadLast() {
  try { return JSON.parse(localStorage.getItem(LAST)); } catch { return null; }
}

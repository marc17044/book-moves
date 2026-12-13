import { Chess } from "../vendor/chess.js";
import { COURSES, loadLines, mainBooks, counterFor, crestUrl } from "./openings.js?v=9";
import { makeBoard, learnedCount, esc } from "./shared.js?v=9";
import { stats, level, rankFor, totalSeals, loadLast } from "./game.js?v=9";

// ---- now and then, the library greets you by name ----
if (Math.random() < 0.34) {
  const returning = stats().xp > 0;
  document.getElementById("hero-title").textContent = returning
    ? "Welcome back to the Mandt Library."
    : "Welcome to the Mandt Library of chess openings.";
}

// ---- library card ----
function renderCard() {
  const s = stats();
  const seals = totalSeals();
  const r = rankFor(seals);
  const lv = level(s.xp);
  document.getElementById("rank").textContent = r.name;
  document.getElementById("stat-seals").textContent = seals;
  document.getElementById("stat-days").textContent = s.days;
  document.getElementById("stat-level").textContent = lv.level;
  document.getElementById("xp-fill").style.width = `${(lv.into / lv.need) * 100}%`;
  document.getElementById("xp-text").textContent = `${lv.into} / ${lv.need} XP to level ${lv.level + 1}`;
  document.getElementById("rank-next").textContent = r.next
    ? `${r.next.seals - seals} more seal${r.next.seals - seals === 1 ? "" : "s"} to become ${/^[AEIOU]/.test(r.next.name) ? "an" : "a"} ${r.next.name}.`
    : "You hold the highest rank in the library.";
  const last = loadLast();
  const btn = document.getElementById("continue");
  if (last && COURSES.some((c) => c.id === last.id)) {
    btn.href = `course.html?id=${encodeURIComponent(last.id)}&line=${last.line}&mode=${last.mode === "train" ? "train" : "learn"}`;
    btn.textContent = `Continue: ${last.name}`;
    btn.title = last.title || "";
  }
}
renderCard();

// ---- shelf ----
const books = document.getElementById("books");
let filter = "all";

function render() {
  // A book stays on the shelf if either it or its attached counter book is for the chosen colour.
  const list = mainBooks().filter((c) => filter === "all" || c.color === filter || counterFor(c.id)?.color === filter);
  books.innerHTML = list
    .map((c, i) => {
      const k = counterFor(c.id);
      return `
    <article class="book ${c.color}" style="--i:${i}">
      <a class="cover" href="course.html?id=${c.id}" aria-label="Open ${esc(c.name)}">
        <span class="ribbon" aria-hidden="true"></span>
        <span class="frontis">
          <img class="crest" src="${crestUrl(c)}" alt="">
          <span class="mini-board" data-id="${c.id}"></span>
        </span>
        <span class="title ${c.name.length > 18 ? "long" : ""}">${esc(c.name)}</span>
        <span class="plate">
          <span class="side">For ${c.color === "white" ? "White" : "Black"}, ${esc(c.firstMove)}</span>
          <span class="tally" data-tally="${c.id}">100 lines</span>
          <span class="meter" aria-hidden="true"><i data-meter="${c.id}"></i></span>
        </span>
      </a>
      ${k ? `
      <a class="companion ${k.color} ${filter !== "all" && k.color === filter ? "match" : ""}" href="course.html?id=${k.id}">
        <span class="companion-kicker">Counter book</span>
        <span class="companion-title">${esc(k.name)}</span>
        <span class="companion-side">For ${k.color === "white" ? "White" : "Black"}, ${esc(k.firstMove)}</span>
        <span class="tally" data-tally="${k.id}">100 lines</span>
        <span class="meter" aria-hidden="true"><i data-meter="${k.id}"></i></span>
      </a>` : ""}
      <p class="blurb">${esc(c.summary)}</p>
      <p class="book-links"><a class="btn small" href="course.html?id=${c.id}">Read</a> <a class="btn small primary" href="course.html?id=${c.id}&mode=train">Recite</a></p>
    </article>`;
    })
    .join("");

  books.querySelectorAll(".mini-board").forEach(async (el) => {
    const c = COURSES.find((x) => x.id === el.dataset.id);
    const lines = await loadLines(c).catch(() => null);
    const g = new Chess();
    if (lines) lines[0].moves.slice(0, c.previewPlies).forEach((m) => g.move(m.san));
    makeBoard(el, { fen: g.fen(), orientation: c.color, interactive: false, animation: 0 });
  });
  // progress for every book on the shelf, main and counter
  list.flatMap((c) => [c, counterFor(c.id)]).filter(Boolean).forEach(async (c) => {
    const lines = await loadLines(c).catch(() => null);
    if (!lines) return;
    const n = learnedCount(c.id);
    const tally = books.querySelector(`[data-tally="${c.id}"]`);
    if (tally) tally.textContent = n ? `${n} of ${lines.length} sealed` : `${lines.length} lines`;
    const meter = books.querySelector(`[data-meter="${c.id}"]`);
    if (meter) meter.style.width = `${(n / lines.length) * 100}%`;
    if (!c.counterOf) books.querySelector(`[data-tally="${c.id}"]`)?.closest(".book")?.style.setProperty("--progress", n / lines.length);
  });
}

document.querySelector(".shelf-filter").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  filter = b.dataset.color;
  document.querySelectorAll(".shelf-filter button").forEach((x) => x.classList.toggle("active", x === b));
  render();
});
render();

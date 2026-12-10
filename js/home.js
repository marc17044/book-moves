import { Chess } from "../vendor/chess.js";
import { COURSES, loadLines } from "./openings.js";
import { makeBoard, learnedCount, esc } from "./shared.js";

const books = document.getElementById("books");
let filter = "all";

function render() {
  const list = COURSES.filter((c) => filter === "all" || c.color === filter);
  books.innerHTML = list
    .map(
      (c) => `
    <article class="book ${c.color}" data-id="${c.id}">
      <a class="cover" href="course.html?id=${c.id}" aria-label="Open ${esc(c.name)}">
        <span class="ribbon" aria-hidden="true"></span>
        <span class="frontis">
          <img class="asset crest" src="assets/crest-${c.id}.png" alt="" onerror="this.remove()">
          <span class="mini-board" data-id="${c.id}"></span>
        </span>
        <span class="title">${esc(c.name)}</span>
        <span class="side">For ${c.color === "white" ? "White" : "Black"}, ${esc(c.firstMove)}</span>
        <span class="tally" data-tally="${c.id}">&nbsp;</span>
      </a>
      <p class="blurb">${esc(c.summary)}</p>
      <p class="book-links"><a href="course.html?id=${c.id}">Read</a> <a href="course.html?id=${c.id}&mode=train">Recite</a></p>
    </article>`
    )
    .join("");

  books.querySelectorAll(".mini-board").forEach(async (el) => {
    const c = COURSES.find((x) => x.id === el.dataset.id);
    const lines = await loadLines(c).catch(() => null);
    const g = new Chess();
    if (lines) lines[0].moves.slice(0, c.previewPlies).forEach((m) => g.move(m.san));
    makeBoard(el, { fen: g.fen(), orientation: c.color, interactive: false, animation: 0 });
    const tally = books.querySelector(`[data-tally="${c.id}"]`);
    if (lines && tally) {
      const n = learnedCount(c.id);
      tally.textContent = n ? `${n} of ${lines.length} lines sealed` : `${lines.length} lines`;
      el.closest(".book").style.setProperty("--progress", n / lines.length);
    }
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

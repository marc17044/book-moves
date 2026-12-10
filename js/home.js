import { Chess } from "../vendor/chess.js";
import { COURSES, parsePgn } from "./openings.js";
import { makeBoard, courseProgress, esc } from "./shared.js";

function fenAfter(course, plies) {
  const g = new Chess();
  parsePgn(course.lines[0].pgn).slice(0, plies).forEach((m) => g.move(m.san));
  return g.fen();
}

// Hero board
const italian = COURSES.find((c) => c.id === "italian");
makeBoard(document.getElementById("hero-board"), {
  fen: fenAfter(italian, 5),
  interactive: false,
});

const grid = document.getElementById("course-grid");
const search = document.getElementById("search");
const noResults = document.getElementById("no-results");
let colorFilter = "all";

function render() {
  const q = search.value.trim().toLowerCase();
  const list = COURSES.filter(
    (c) =>
      (colorFilter === "all" || c.color === colorFilter) &&
      (!q || `${c.name} ${c.summary} ${c.firstMove} ${c.style}`.toLowerCase().includes(q))
  );
  grid.innerHTML = list
    .map((c) => {
      const p = courseProgress(c);
      return `
      <article class="card">
        <div class="card-board" data-id="${c.id}"></div>
        <div class="card-body">
          <div class="tags">
            <span class="tag ${c.color}">${c.color === "white" ? "White" : "Black"}</span>
            <span class="tag">${esc(c.firstMove)}</span>
            <span class="tag">${esc(c.style)}</span>
          </div>
          <h3>${esc(c.name)}</h3>
          <p>${esc(c.summary)}</p>
          <div class="progress" aria-label="${p.learned} of ${p.total} lines learned">
            <div class="bar"><i style="width:${p.pct}%"></i></div>
            <span>${p.learned}/${p.total} lines learned</span>
          </div>
          <div class="card-actions">
            <a class="btn primary" href="course.html?id=${c.id}">Start learning</a>
            <a class="btn ghost" href="course.html?id=${c.id}&mode=train">Train</a>
          </div>
        </div>
      </article>`;
    })
    .join("");
  noResults.hidden = list.length > 0;
  grid.querySelectorAll(".card-board").forEach((el) => {
    const c = COURSES.find((x) => x.id === el.dataset.id);
    makeBoard(el, { fen: fenAfter(c, c.previewPlies), orientation: c.color, interactive: false, animation: 0 });
  });
}

document.getElementById("color-filter").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  colorFilter = b.dataset.color;
  document.querySelectorAll("#color-filter button").forEach((x) => x.classList.toggle("active", x === b));
  render();
});
search.addEventListener("input", render);
render();

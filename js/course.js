import { Chess } from "../vendor/chess.js";
import { getCourse, loadLines, ROMAN } from "./openings.js?v=6";
import {
  makeBoard, COLOR, INPUT_EVENT_TYPE, MARKER_TYPE, ARROW_TYPE,
  isLearned, recordRun, resetCourse, esc, moveLabel, movesText, learnedCount,
} from "./shared.js?v=6";
import { addXp, practisedToday, noteCombo, stats, toast, floatText, pulse, XP, rankFor, totalSeals } from "./game.js?v=6";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const course = getCourse(params.get("id"));
if (!course) {
  $("course").hidden = true;
  $("not-found").hidden = false;
  throw new Error("Unknown course");
}

document.title = `${course.name} | Book Moves`;
$("course-name").textContent = course.name;
$("course-sub").textContent = `For ${course.color === "white" ? "White" : "Black"}, ${course.firstMove}. ${course.summary}`;
$("course-intro").textContent = course.intro;
$("crest").src = `assets/crest-${course.id}.png?v=6`;

const userColor = course.color === "white" ? "w" : "b";
const board = makeBoard($("board"), { orientation: course.color });

let lines = [];
let chapters = []; // [{name, lines:[index]}]

const state = {
  mode: params.get("mode") === "train" ? "train" : "learn",
  lineIdx: 0,
  ply: 0,
  game: new Chess(),
  mistakes: 0,
  missesThisMove: 0,
  busy: false,
  orientation: course.color,
  combo: 0,
};

function renderHud() {
  $("combo").querySelector("b").textContent = state.combo;
  $("combo").classList.toggle("hot", state.combo >= 5);
  $("xp-chip").querySelector("b").textContent = stats().xp;
}

// ---------- data ----------
function prepare(data) {
  lines = data;
  const byName = new Map();
  lines.forEach((l, i) => {
    if (!byName.has(l.chapter)) byName.set(l.chapter, []);
    byName.get(l.chapter).push(i);
    // Where this line first differs from every earlier line: that's what makes it "this line".
    let split = 0;
    for (let j = 0; j < i; j++) {
      let k = 0;
      while (k < l.moves.length && lines[j].moves[k]?.san === l.moves[k].san) k++;
      split = Math.max(split, k);
    }
    l.split = Math.min(split, l.moves.length - 1);
    // "Advance Variation, Short Variation" -> "Short Variation"; the chapter already says "Advance".
    const parts = l.name.split(", ");
    l.title = parts.length > 1 ? parts.slice(1).join(", ") : l.name;
  });
  chapters = [...byName].map(([name, idx]) => ({ name, lines: idx }));
  // Where several lines in a chapter share a name, name them by the moves that set them apart.
  for (const ch of chapters) {
    const count = {};
    ch.lines.forEach((i) => (count[lines[i].title] = (count[lines[i].title] || 0) + 1));
    ch.lines.forEach((i) => {
      const l = lines[i];
      l.byMoves = count[l.title] > 1;
      l.span = 3;
      l.label = l.byMoves ? movesText(l.moves, l.split, Math.min(l.split + 3, l.moves.length)) : l.title;
    });
    for (let round = 0; round < 6; round++) {
      const seen = {};
      ch.lines.forEach((i) => (seen[lines[i].label] = (seen[lines[i].label] || 0) + 1));
      const dup = ch.lines.filter((i) => lines[i].byMoves && seen[lines[i].label] > 1);
      if (!dup.length) break;
      dup.forEach((i) => {
        const l = lines[i];
        l.span += 2;
        l.label = movesText(l.moves, l.split, Math.min(l.split + l.span, l.moves.length));
      });
    }
  }
}

const line = () => lines[state.lineIdx];
const chapterOf = (i) => chapters.findIndex((c) => c.lines.includes(i));

// ---------- contents ----------
function renderContents() {
  const q = $("filter").value.trim().toLowerCase();
  const n = learnedCount(course.id);
  $("tally").textContent = `${n} of ${lines.length} lines sealed, in ${chapters.length} chapters`;
  $("book-meter").style.width = `${(n / lines.length) * 100}%`;
  $("chapters").innerHTML = chapters
    .map((ch, ci) => {
      const items = ch.lines.filter((i) => {
        if (!q) return true;
        const l = lines[i];
        return `${l.chapter} ${l.name} ${movesText(l.moves, 0)}`.toLowerCase().includes(q);
      });
      if (!items.length) return "";
      const sealed = ch.lines.filter((i) => isLearned(course.id, lines[i])).length;
      return `
      <section class="chapter">
        <h3><span class="numeral">${ROMAN[ci] || ci + 1}.</span> ${esc(ch.name)} <span class="ch-count">${sealed}/${ch.lines.length}</span></h3>
        <ol>${items
          .map((i) => {
            const l = lines[i];
            const done = isLearned(course.id, l);
            return `<li><button class="entry ${i === state.lineIdx ? "current" : ""} ${done ? "sealed" : ""}" data-i="${i}">
              <span class="entry-title ${l.byMoves ? "by-moves" : ""}">${esc(l.byMoves ? l.label : l.title)}</span>
              <span class="leader" aria-hidden="true"></span>
              <span class="entry-moves">${l.byMoves ? `${Math.ceil(l.moves.length / 2)} moves` : esc(movesText(l.moves, l.split, Math.min(l.split + 3, l.moves.length)))}</span>
              <span class="mark" aria-label="${done ? "sealed" : "not sealed yet"}">${done ? "" : ""}</span>
            </button></li>`;
          })
          .join("")}</ol>
      </section>`;
    })
    .join("") || `<p class="empty">No line matches “${esc(q)}”. Try an opening name or a move such as Nxd5.</p>`;
}

function renderHeader() {
  const l = line();
  const ci = chapterOf(state.lineIdx);
  $("chapter-label").textContent = `Chapter ${ROMAN[ci] || ci + 1}: ${chapters[ci].name}`;
  $("line-name").textContent = l.title;
  const upto = Math.min(l.moves.length, Math.max(l.split + 2, 8));
  $("line-moves").textContent = movesText(l.moves, 0, upto) + (upto < l.moves.length ? " …" : "");
  $("seal-big") && ($("seal-big").hidden = !isLearned(course.id, l));
}

function renderMoves() {
  const shown = state.mode === "learn" ? line().moves.length : state.ply;
  const items = [];
  for (let i = 0; i < shown; i++) {
    const m = line().moves[i];
    items.push(
      `<li><button class="mv ${i === state.ply - 1 ? "current" : ""} ${i >= state.ply ? "future" : ""}" data-ply="${i + 1}" ${state.mode === "train" ? "disabled" : ""}>${moveLabel(i, m.san)}</button></li>`
    );
  }
  if (state.mode === "train" && state.ply < line().moves.length) {
    const n = Math.floor(state.ply / 2) + 1;
    items.push(`<li><span class="mv placeholder">${state.ply % 2 === 0 ? `${n}.?` : `${n}…?`}</span></li>`);
  }
  $("moves").innerHTML = items.join("");
}

function setNote(ply) {
  const m = line().moves[ply - 1];
  if (!m) {
    $("note").innerHTML = state.mode === "learn" ? `<p class="hint-text">Press the forward button, or the right arrow key, to play the first move.</p>` : "";
    return;
  }
  $("note").innerHTML = `<p><b>${esc(moveLabel(ply - 1, m.san))}</b> ${esc(m.note || "")}</p>`;
}

function clearAnnotations() {
  board.removeArrows();
  board.removeMarkers();
}
function markLastMove(g) {
  const h = g.history({ verbose: true });
  const last = h[h.length - 1];
  if (last) {
    board.addMarker(MARKER_TYPE.square, last.from);
    board.addMarker(MARKER_TYPE.square, last.to);
  }
}
function gameAt(ply) {
  const g = new Chess();
  line().moves.slice(0, ply).forEach((m) => g.move(m.san));
  return g;
}

// ---------- read ----------
async function showLearn(ply, animate = true) {
  const p = Math.max(0, Math.min(ply, line().moves.length));
  state.ply = p;
  const g = gameAt(p);
  state.game = g;
  clearAnnotations();
  await board.setPosition(g.fen(), animate);
  if (state.ply !== p || state.mode !== "learn") return; // a newer step took over while animating
  markLastMove(g);
  const next = line().moves[p];
  if (next) {
    const mv = new Chess(g.fen()).move(next.san);
    board.addArrow(mv.color === userColor ? ARROW_TYPE.success : ARROW_TYPE.secondary, mv.from, mv.to);
  }
  setNote(state.ply);
  setStatus(
    state.ply === line().moves.length
      ? "End of the line. Switch to Recite to play it from memory."
      : next && g.turn() === userColor
        ? "Your move. The green arrow shows it."
        : "Your opponent's move. The grey arrow shows what to expect."
  );
  renderMoves();
}

// ---------- recite ----------
function startTrain() {
  state.combo = 0;
  renderHud();
  state.game = new Chess();
  state.ply = 0;
  state.mistakes = 0;
  state.missesThisMove = 0;
  $("after-train").hidden = true;
  clearAnnotations();
  board.setPosition(state.game.fen(), false);
  setNote(0);
  continueTrain();
}

async function playOpponent() {
  const m = line().moves[state.ply];
  state.busy = true;
  board.disableMoveInput();
  await wait(420);
  state.game.move(m.san);
  state.ply++;
  clearAnnotations();
  await board.setPosition(state.game.fen(), true);
  markLastMove(state.game);
  setNote(state.ply);
  state.busy = false;
  continueTrain();
}

function continueTrain() {
  renderMoves();
  if (state.ply >= line().moves.length) return finishTrain();
  if (state.game.turn() !== userColor) {
    setStatus("Your opponent is moving…");
    return playOpponent();
  }
  state.missesThisMove = 0;
  setStatus(state.ply < 2 ? "Your move. Play the first move of this line." : "Your move. What does the book play here?");
  board.enableMoveInput(onMoveInput, userColor === "w" ? COLOR.white : COLOR.black);
}

function onMoveInput(event) {
  if (state.busy) return false;
  if (event.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
  const expected = line().moves[state.ply];
  let mv;
  try {
    mv = new Chess(state.game.fen()).move({ from: event.squareFrom, to: event.squareTo, promotion: "q" });
  } catch {
    return false;
  }
  if (mv.san === expected.san) {
    state.game.move(mv.san);
    state.ply++;
    clearAnnotations();
    board.disableMoveInput();
    const firstTry = state.missesThisMove === 0;
    if (firstTry) {
      state.combo++;
      addXp(XP.move);
      floatText($("board"), `+${XP.move} XP`, "good");
      if (state.combo > 0 && state.combo % 10 === 0) toast(`<b>${state.combo} in a row!</b> Your memory is on fire.`, "gold");
    }
    renderHud();
    pulse($("combo"), "bump");
    pulse(document.querySelector(".board-wrap"), "flash-good");
    setStatus(["Correct.", "That's the book move.", "Right.", "Yes, exactly."][state.ply % 4], "good");
    setTimeout(async () => {
      await board.setPosition(state.game.fen(), false);
      markLastMove(state.game);
      setNote(state.ply);
      continueTrain();
    });
    return true;
  }
  state.mistakes++;
  state.missesThisMove++;
  if (state.combo >= 3) floatText($("combo"), "Streak lost", "bad");
  state.combo = 0;
  renderHud();
  pulse(document.querySelector(".board-wrap"), "shake");
  if (state.missesThisMove >= 2) {
    showHint();
    setStatus(`${mv.san} is not the book move. Play the move the arrow shows.`, "bad");
  } else {
    setStatus(`${mv.san} is not the book move. Try again.`, "bad");
  }
  return false;
}

function showHint() {
  const expected = line().moves[state.ply];
  if (!expected || state.game.turn() !== userColor) return;
  const mv = new Chess(state.game.fen()).move(expected.san);
  board.removeArrows();
  board.addArrow(ARROW_TYPE.warning, mv.from, mv.to);
}

function finishTrain() {
  board.disableMoveInput();
  const wasSealed = isLearned(course.id, line());
  const sealsBefore = totalSeals();
  const ci = chapterOf(state.lineIdx);
  const chapterDoneBefore = chapters[ci].lines.every((i) => isLearned(course.id, lines[i]));
  const p = recordRun(course.id, line(), state.mistakes);
  const day = practisedToday();
  if (noteCombo(state.combo) && state.combo >= 6) setTimeout(() => toast(`New best streak: <b>${state.combo}</b> correct moves in a row.`), 400);
  if (day.newDay && day.days >= 2) setTimeout(() => toast(`Day streak: <b>${day.days} days</b> in a row in the library.`), 600);
  if (state.mistakes === 0) {
    const gain = XP.clean + (wasSealed ? 0 : XP.firstSeal);
    addXp(gain);
    floatText($("status"), `+${gain} XP`, "gold");
    setStatus(p.clean > 1 ? `Recited without a mistake, ${p.clean} times in a row.` : "Recited without a mistake. This line is now sealed.", "good");
    if (!wasSealed) {
      stampSeal();
      const after = totalSeals();
      const r0 = rankFor(sealsBefore), r1 = rankFor(after);
      if (r1.name !== r0.name) setTimeout(() => toast(`New rank: <b>${r1.name}</b>`, "gold", "assets/laurel.png?v=6"), 900);
      if (!chapterDoneBefore && chapters[ci].lines.every((i) => isLearned(course.id, lines[i])))
        setTimeout(() => toast(`Chapter sealed: <b>${chapters[ci].name}</b>`, "gold", "assets/medal.png?v=6"), 1500);
      if (lines.every((l) => isLearned(course.id, l)))
        setTimeout(() => toast(`You have sealed the whole <b>${course.name}</b> book.`, "gold", "assets/laurel.png?v=6"), 2200);
    }
    renderHud();
  } else {
    setStatus(`Finished with ${state.mistakes} mistake${state.mistakes > 1 ? "s" : ""}. Recite it once more without a mistake to seal it.`, "bad");
  }
  $("after-train").hidden = false;
  renderHeader();
  renderContents();
}

function stampSeal() {
  const seal = $("seal-big");
  if (!seal) return;
  seal.hidden = false;
  pulse(seal, "stamp");
}

function nextUnsealed() {
  for (let k = 1; k <= lines.length; k++) {
    const i = (state.lineIdx + k) % lines.length;
    if (!isLearned(course.id, lines[i])) return i;
  }
  return (state.lineIdx + 1) % lines.length;
}

// ---------- switching ----------
function setStatus(text, tone = "") {
  $("status").textContent = text;
  $("status").className = `status ${tone}`;
}

function updateUrl() {
  const u = new URL(location.href);
  u.searchParams.set("mode", state.mode);
  u.searchParams.set("line", state.lineIdx + 1);
  history.replaceState(null, "", u);
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll("#mode-switch button").forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on);
  });
  $("read-controls").hidden = mode !== "learn";
  $("hud").hidden = mode !== "train";
  $("train-controls").hidden = mode !== "train";
  $("after-train").hidden = true;
  board.disableMoveInput();
  if (mode === "train" && state.orientation !== course.color) flip();
  updateUrl();
  renderHeader();
  if (mode === "learn") showLearn(0, false);
  else startTrain();
}

function setLine(i, scroll = true) {
  state.lineIdx = i;
  pulse($("leaf"), "turn");
  renderContents();
  setMode(state.mode);
  if (scroll && window.innerWidth < 900) document.querySelector(".spread").scrollIntoView({ behavior: "smooth" });
}

function flip() {
  state.orientation = state.orientation === "white" ? "black" : "white";
  board.setOrientation(state.orientation === "white" ? COLOR.white : COLOR.black);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- events ----------
$("first").onclick = () => showLearn(0);
$("prev").onclick = () => showLearn(state.ply - 1);
$("next").onclick = () => showLearn(state.ply + 1);
$("last").onclick = () => showLearn(line().moves.length);
$("flip").onclick = flip;
$("hint").onclick = () => {
  if (state.mode !== "train" || state.ply >= line().moves.length) return;
  if (state.missesThisMove < 2) state.mistakes++;
  state.missesThisMove = 2;
  showHint();
  setStatus("Play the move the arrow shows.");
};
$("restart").onclick = startTrain;
$("again").onclick = startTrain;
$("next-line").onclick = () => setLine(nextUnsealed());
$("filter").addEventListener("input", renderContents);
$("reset-progress").onclick = () => {
  if (confirm(`Clear all your seals in ${course.name}?`)) {
    resetCourse(course.id);
    renderContents();
    renderHeader();
  }
};
$("mode-switch").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b && b.dataset.mode !== state.mode) setMode(b.dataset.mode);
});
$("chapters").addEventListener("click", (e) => {
  const b = e.target.closest(".entry");
  if (b) setLine(+b.dataset.i);
});
$("moves").addEventListener("click", (e) => {
  const b = e.target.closest(".mv[data-ply]");
  if (b && state.mode === "learn") showLearn(+b.dataset.ply);
});
document.addEventListener("keydown", (e) => {
  if (state.mode !== "learn" || e.target.matches("input, textarea")) return;
  if (e.key === "ArrowRight") { showLearn(state.ply + 1); e.preventDefault(); }
  if (e.key === "ArrowLeft") { showLearn(state.ply - 1); e.preventDefault(); }
  if (e.key === "Home") showLearn(0);
  if (e.key === "End") showLearn(line().moves.length);
});

// ---------- start ----------
loadLines(course)
  .then((data) => {
    prepare(data);
    const want = parseInt(params.get("line") || "0", 10) - 1;
    const start = want >= 0 && want < lines.length ? want : state.mode === "train" ? Math.max(0, lines.findIndex((l) => !isLearned(course.id, l))) : 0;
    setLine(start, false);
  })
  .catch((err) => {
    setStatus(`${err.message}. Check your connection and reload the page.`, "bad");
  });

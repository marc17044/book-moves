import { Chess } from "../vendor/chess.js";
import { getCourse, parsePgn } from "./openings.js";
import {
  makeBoard, COLOR, INPUT_EVENT_TYPE, MARKER_TYPE, ARROW_TYPE,
  isLearned, recordRun, resetCourse, esc, moveLabel,
} from "./shared.js";

const params = new URLSearchParams(location.search);
const course = getCourse(params.get("id"));

if (!course) {
  document.getElementById("course").hidden = true;
  document.getElementById("not-found").hidden = false;
  throw new Error("Unknown course");
}

document.title = `${course.name} · Book Moves`;
const $ = (id) => document.getElementById(id);
$("course-name").textContent = course.name;
$("course-intro").textContent = course.intro;
$("course-tags").innerHTML = `
  <span class="tag ${course.color}">${course.color === "white" ? "For White" : "For Black"}</span>
  <span class="tag">${esc(course.firstMove)}</span>
  <span class="tag">${esc(course.level)}</span>`;

const lines = course.lines.map((l) => ({ name: l.name, moves: parsePgn(l.pgn) }));
const userColor = course.color === "white" ? "w" : "b";

const state = {
  mode: params.get("mode") === "train" ? "train" : "learn",
  lineIdx: Math.min(Math.max(parseInt(params.get("line") || "1", 10) - 1, 0), lines.length - 1),
  ply: 0, // learn: number of moves shown; train: number of moves played
  game: new Chess(),
  mistakes: 0,
  missesThisMove: 0,
  busy: false,
  orientation: course.color,
};

const board = makeBoard($("board"), { orientation: course.color });

// ---------- rendering ----------
function line() {
  return lines[state.lineIdx];
}

function fenAt(ply) {
  const g = new Chess();
  line().moves.slice(0, ply).forEach((m) => g.move(m.san));
  return g;
}

function renderLines() {
  $("line-count").textContent = `(${lines.filter((_, i) => isLearned(course.id, i)).length}/${lines.length} learned)`;
  $("lines").innerHTML = lines
    .map(
      (l, i) => `
      <li>
        <button class="line-btn ${i === state.lineIdx ? "current" : ""}" data-i="${i}">
          <span class="check ${isLearned(course.id, i) ? "done" : ""}" aria-hidden="true">${isLearned(course.id, i) ? "✓" : i + 1}</span>
          <span class="line-name">${esc(l.name)}</span>
          <span class="muted">${Math.ceil(l.moves.length / 2)} moves</span>
        </button>
      </li>`
    )
    .join("");
}

function renderMoves() {
  const shown = state.mode === "learn" ? line().moves.length : state.ply;
  const items = [];
  line().moves.forEach((m, i) => {
    if (i >= shown) return;
    const current = i === state.ply - 1;
    items.push(
      `<li><button class="mv ${current ? "current" : ""} ${i % 2 ? "b" : "w"} ${i >= state.ply ? "future" : ""}" data-ply="${i + 1}" ${state.mode === "train" ? "disabled" : ""}>${moveLabel(i, m.san)}</button></li>`
    );
  });
  if (state.mode === "train" && state.ply < line().moves.length) {
    items.push(`<li><span class="mv placeholder">${state.ply % 2 === 0 ? Math.floor(state.ply / 2) + 1 + ". ?" : Math.floor(state.ply / 2) + 1 + "… ?"}</span></li>`);
  }
  $("moves").innerHTML = items.join("");
  const cur = $("moves").querySelector(".current");
  if (cur) cur.scrollIntoView({ block: "nearest" });
}

function setNote(ply) {
  const m = line().moves[ply - 1];
  if (!m) {
    $("note").innerHTML = state.mode === "learn"
      ? `<p class="muted">Press ▶ or the → key to play the first move.</p>`
      : "";
    return;
  }
  $("note").innerHTML = m.note
    ? `<p><strong>${esc(moveLabel(ply - 1, m.san))}</strong> ${esc(m.note)}</p>`
    : `<p><strong>${esc(moveLabel(ply - 1, m.san))}</strong></p>`;
}

function clearAnnotations() {
  board.removeArrows();
  board.removeMarkers();
}

function markLastMove(g) {
  const hist = g.history({ verbose: true });
  const last = hist[hist.length - 1];
  if (last) {
    board.addMarker(MARKER_TYPE.square, last.from);
    board.addMarker(MARKER_TYPE.square, last.to);
  }
}

// ---------- learn mode ----------
async function showLearn(ply, animate = true) {
  state.ply = Math.max(0, Math.min(ply, line().moves.length));
  const g = fenAt(state.ply);
  state.game = g;
  clearAnnotations();
  await board.setPosition(g.fen(), animate);
  markLastMove(g);
  const next = line().moves[state.ply];
  if (next) {
    const probe = new Chess(g.fen());
    const mv = probe.move(next.san);
    const mine = mv.color === userColor;
    board.addArrow(mine ? ARROW_TYPE.success : ARROW_TYPE.secondary, mv.from, mv.to);
  }
  setNote(state.ply);
  const total = line().moves.length;
  $("status").textContent =
    state.ply === total
      ? "End of the line. Switch to Train to test yourself."
      : next && new Chess(g.fen()).turn() === userColor
        ? "Your move: the green arrow shows it."
        : "Opponent's move: the grey arrow shows the reply to expect.";
  renderMoves();
}

// ---------- train mode ----------
function startTrain() {
  state.game = new Chess();
  state.ply = 0;
  state.mistakes = 0;
  state.missesThisMove = 0;
  $("after-train").hidden = true;
  clearAnnotations();
  board.setPosition(state.game.fen(), false);
  setNote(0);
  renderMoves();
  continueTrain();
}

async function playOpponent() {
  const m = line().moves[state.ply];
  state.busy = true;
  board.disableMoveInput();
  await wait(450);
  state.game.move(m.san);
  state.ply++;
  clearAnnotations();
  await board.setPosition(state.game.fen(), true);
  markLastMove(state.game);
  state.busy = false;
  continueTrain();
}

function continueTrain() {
  renderMoves();
  if (state.ply >= line().moves.length) return finishTrain();
  if (state.game.turn() !== userColor) {
    $("status").textContent = "Opponent is thinking…";
    return playOpponent();
  }
  state.missesThisMove = 0;
  $("status").textContent = state.ply < 2 ? "Your move. Play the first move of the line." : "Your move. What does the line play here?";
  board.enableMoveInput(onMoveInput, userColor === "w" ? COLOR.white : COLOR.black);
}

function onMoveInput(event) {
  if (state.busy) return false;
  if (event.type === INPUT_EVENT_TYPE.moveInputStarted) return true;
  if (event.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
  const expected = line().moves[state.ply];
  const probe = new Chess(state.game.fen());
  let mv;
  try {
    mv = probe.move({ from: event.squareFrom, to: event.squareTo, promotion: "q" });
  } catch {
    return false; // illegal move: piece snaps back
  }
  if (mv.san === expected.san) {
    state.game.move(mv.san);
    state.ply++;
    clearAnnotations();
    board.disableMoveInput();
    $("status").textContent = "Correct!";
    $("status").className = "status good";
    setTimeout(async () => {
      await board.setPosition(state.game.fen(), false);
      markLastMove(state.game);
      setNote(state.ply);
      setTimeout(() => ($("status").className = "status"), 700);
      continueTrain();
    });
    return true;
  }
  state.mistakes++;
  state.missesThisMove++;
  $("status").className = "status bad";
  $("status").textContent =
    state.missesThisMove >= 2
      ? `${mv.san} isn't the move in this line. Follow the arrow.`
      : `${mv.san} isn't the move in this line. Try again.`;
  if (state.missesThisMove >= 2) showHint();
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
  const p = recordRun(course.id, state.lineIdx, state.mistakes);
  $("status").className = "status good";
  $("status").textContent =
    state.mistakes === 0
      ? `Perfect! No mistakes. This line is learned${p.clean > 1 ? ` (${p.clean} clean runs in a row)` : ""}.`
      : `Line complete with ${state.mistakes} mistake${state.mistakes > 1 ? "s" : ""}. Play it once more without mistakes to mark it learned.`;
  $("after-train").hidden = false;
  renderLines();
}

function nextLineIndex() {
  // Prefer the next line that isn't learned yet.
  for (let k = 1; k <= lines.length; k++) {
    const i = (state.lineIdx + k) % lines.length;
    if (!isLearned(course.id, i)) return i;
  }
  return (state.lineIdx + 1) % lines.length;
}

// ---------- mode & line switching ----------
function updateUrl() {
  const u = new URL(location.href);
  u.searchParams.set("mode", state.mode);
  u.searchParams.set("line", state.lineIdx + 1);
  history.replaceState(null, "", u);
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll("#mode-switch button").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
    b.setAttribute("aria-selected", b.dataset.mode === mode);
  });
  $("learn-controls").hidden = mode !== "learn";
  $("train-controls").hidden = mode !== "train";
  $("after-train").hidden = true;
  $("status").className = "status";
  board.disableMoveInput();
  if (state.orientation !== course.color && mode === "train") flip();
  updateUrl();
  if (mode === "learn") showLearn(0, false);
  else startTrain();
}

function setLine(i) {
  state.lineIdx = i;
  $("line-name").textContent = line().name;
  renderLines();
  setMode(state.mode);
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
  if (state.ply < line().moves.length) {
    if (state.missesThisMove < 2) state.mistakes++;
    state.missesThisMove = 2;
    showHint();
    $("status").textContent = "Hint shown. Play the arrow move.";
  }
};
$("restart").onclick = startTrain;
$("again").onclick = startTrain;
$("next-line").onclick = () => setLine(nextLineIndex());
$("reset-progress").onclick = () => {
  if (confirm(`Reset your progress for ${course.name}?`)) {
    resetCourse(course.id);
    renderLines();
  }
};
$("mode-switch").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b && b.dataset.mode !== state.mode) setMode(b.dataset.mode);
});
$("lines").addEventListener("click", (e) => {
  const b = e.target.closest(".line-btn");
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

setLine(state.lineIdx);

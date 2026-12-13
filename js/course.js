import { Chess } from "../vendor/chess.js";
import { getCourse, loadLines, ROMAN, counterFor, crestUrl } from "./openings.js?v=9";
import {
  makeBoard, COLOR, INPUT_EVENT_TYPE, MARKER_TYPE, ARROW_TYPE,
  isLearned, recordRun, resetCourse, esc, moveLabel, movesText, learnedCount,
} from "./shared.js?v=9";
import {
  addXp, practisedToday, noteCombo, stats, toast, floatText, pulse, XP, rankFor, totalSeals,
  TIERS, tierFor, saveLast,
} from "./game.js?v=9";
import { sfx, isMuted, setMuted } from "./sound.js?v=9";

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
$("crest").src = crestUrl(course.counterOf ? getCourse(course.counterOf) : course);
{
  // link a main book and its counter book to each other
  const sib = course.counterOf ? getCourse(course.counterOf) : counterFor(course.id);
  if (sib) {
    $("sibling").hidden = false;
    $("sibling").innerHTML = course.counterOf
      ? `This is the counter book to <a href="course.html?id=${sib.id}">${esc(sib.name)}</a>: it teaches how to beat that opening from the other side.`
      : `Facing this opening from the other side? Open the counter book: <a href="course.html?id=${sib.id}">${esc(sib.name)}</a> (for ${sib.color === "white" ? "White" : "Black"}).`;
  }
}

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
  tier: 0,
  autoplay: null,
  token: 0, // bumps on every line/mode change so stale timers do nothing
  phase: "mine", // Recite: "mine" (your move), "opponent" (premove window), "done"
  premove: null, // {from, to, san} queued while your opponent moves
};

// Input stays switched on for the whole of Recite; the phase decides what a move means.
function ensureInput() {
  if (!board.isMoveInputEnabled()) board.enableMoveInput(onInput, userColor === "w" ? COLOR.white : COLOR.black);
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
  $("seal-big").hidden = !isLearned(course.id, l);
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
    $("note").innerHTML = state.mode === "learn"
      ? `<p class="hint-text">Press the forward button or the right arrow key to play the first move, or play it yourself on the board.</p>`
      : "";
    return;
  }
  $("note").innerHTML = `<p><b>${esc(moveLabel(ply - 1, m.san))}</b> ${esc(m.note || "")}</p>`;
}

function setStatus(text) {
  $("status").textContent = text;
}

// ---------- the feedback badge on the board ----------
// It stays until you start your next move, so you always have time to read it.
function verdict(text, tone = "good") {
  const v = $("verdict");
  v.textContent = text;
  v.className = `verdict ${tone}`;
  v.hidden = false;
  pulse(v, "show");
}
function clearVerdict() {
  $("verdict").hidden = true;
}

// ---------- streak heat ----------
function renderHud() {
  const c = $("combo");
  c.querySelector("b").textContent = state.combo;
  c.querySelector(".combo-label").textContent = state.tier ? TIERS[state.tier].label : "Streak";
  $("xp-chip").querySelector("b").textContent = stats().xp;
  document.body.dataset.tier = TIERS[state.tier].name || "none";
}

function setCombo(n) {
  const before = state.tier;
  state.combo = n;
  state.tier = tierFor(n);
  renderHud();
  if (state.tier > before) {
    sfx.tier(state.tier);
    pulse($("combo"), "ignite");
    if (state.tier >= 2) toast(`<b>${TIERS[state.tier].label}!</b> ${n} correct moves in a row.`, "fire");
  }
}

function embers(count) {
  const box = $("embers");
  for (let i = 0; i < count; i++) {
    const e = document.createElement("i");
    e.style.left = `${5 + Math.random() * 90}%`;
    e.style.animationDelay = `${Math.random() * 0.35}s`;
    e.style.setProperty("--drift", `${(Math.random() - 0.5) * 60}px`);
    e.style.setProperty("--size", `${4 + Math.random() * 6}px`);
    box.appendChild(e);
    setTimeout(() => e.remove(), 1700);
  }
}

// ---------- board helpers ----------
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
function showDots(square) {
  board.removeLegalMovesMarkers();
  const moves = state.game.moves({ square, verbose: true });
  board.addLegalMovesMarkers(moves);
}
function clearDots() {
  board.removeLegalMovesMarkers();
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
  setNote(p);
  const atEnd = p === line().moves.length;
  setStatus(
    atEnd
      ? "End of the line. Now try it from memory."
      : g.turn() === userColor
        ? "Your move. Play the green arrow on the board, or press forward."
        : "Your opponent's move. The grey arrow shows what to expect."
  );
  $("after-read").hidden = !atEnd;
  if (atEnd) stopAutoplay();
  renderMoves();
}

function learnMove(mv) {
  const expected = line().moves[state.ply];
  if (!expected) return false;
  if (mv.san === expected.san) {
    sfx.correct(0);
    verdict(["That's the book move.", "Exactly right.", "Correct.", "Well played."][state.ply % 4], "good");
    const target = state.ply + 1;
    setTimeout(() => showLearn(target, false));
    return true;
  }
  sfx.wrong();
  verdict(`In this line the book plays ${expected.san}.`, "bad");
  pulse($("board-wrap"), "shake");
  return false;
}

function toggleAutoplay() {
  if (state.autoplay) return stopAutoplay();
  if (state.ply >= line().moves.length) showLearn(0, false);
  const btn = $("autoplay");
  btn.querySelector("use").setAttribute("href", "#i-pause");
  btn.setAttribute("aria-label", "Pause");
  btn.classList.add("on");
  const token = state.token;
  state.autoplay = setInterval(() => {
    if (token !== state.token || state.ply >= line().moves.length) return stopAutoplay();
    (state.game.turn() === userColor ? sfx.move : sfx.opponent)();
    showLearn(state.ply + 1);
  }, 1400);
}
function stopAutoplay() {
  if (!state.autoplay) return;
  clearInterval(state.autoplay);
  state.autoplay = null;
  const btn = $("autoplay");
  btn.querySelector("use").setAttribute("href", "#i-play");
  btn.setAttribute("aria-label", "Play through the line");
  btn.classList.remove("on");
}

// ---------- recite ----------
function startTrain() {
  state.token++;
  setCombo(0);
  state.game = new Chess();
  state.ply = 0;
  state.mistakes = 0;
  state.missesThisMove = 0;
  state.busy = false;
  state.premove = null;
  state.phase = "mine";
  $("after-train").hidden = true;
  clearAnnotations();
  clearVerdict();
  board.setPosition(state.game.fen(), false);
  setNote(0);
  continueTrain();
}

async function playOpponent() {
  const token = state.token;
  const m = line().moves[state.ply];
  state.phase = "opponent";
  ensureInput(); // you can premove while your opponent thinks
  await wait(state.premove ? 250 : 650);
  if (token !== state.token) return;
  state.game.move(m.san);
  state.ply++;
  clearAnnotations();
  sfx.opponent();
  await board.setPosition(state.game.fen(), true);
  if (token !== state.token) return;
  markLastMove(state.game);
  setNote(state.ply);
  if (state.ply >= line().moves.length) return continueTrain();
  state.phase = "mine";
  state.missesThisMove = 0;
  if (state.premove) return runPremove();
  continueTrain();
}

// A premove is checked against the position as if it were already your turn.
function queuePremove(from, to) {
  const parts = state.game.fen().split(" ");
  parts[1] = userColor; // pretend it is your turn
  parts[3] = "-";
  let mv;
  try {
    mv = new Chess(parts.join(" ")).move({ from, to, promotion: "q" });
  } catch {
    return false;
  }
  state.premove = { from, to, san: mv.san };
  board.removeMarkers(MARKER_TYPE.frame);
  board.addMarker(MARKER_TYPE.frame, from);
  board.addMarker(MARKER_TYPE.frame, to);
  verdict(`Premove: ${mv.san}. It plays as soon as your opponent moves.`, "info");
  sfx.move();
  return false; // the piece waits on its square until the premove runs
}

function runPremove() {
  const pm = state.premove;
  state.premove = null;
  board.removeMarkers(MARKER_TYPE.frame);
  let mv;
  try {
    mv = new Chess(state.game.fen()).move({ from: pm.from, to: pm.to, promotion: "q" });
  } catch {
    verdict(`Premove ${pm.san} was cancelled: it isn't legal after your opponent's move.`, "info");
    return continueTrain();
  }
  ensureInput();
  if (!trainMove(mv, true)) continueTrain();
}

function continueTrain() {
  renderMoves();
  if (state.ply >= line().moves.length) return finishTrain();
  if (state.game.turn() !== userColor) {
    state.missesThisMove = 0;
    setStatus("Your opponent is moving…");
    return playOpponent();
  }
  state.phase = "mine";
  setStatus(state.ply < 2 ? "Your move. Play the first move of this line." : "Your move. What does the book play here?");
  ensureInput();
}

const PRAISE = ["Correct.", "Yes, exactly.", "That's the book move.", "Right.", "Spot on.", "Perfect."];

function trainMove(mv, animate = false) {
  const expected = line().moves[state.ply];
  if (mv.san === expected.san) {
    state.game.move(mv.san);
    state.ply++;
    clearAnnotations();
    state.phase = "opponent"; // from now on, a move you make is a premove
    const firstTry = state.missesThisMove === 0;
    if (firstTry) {
      setCombo(state.combo + 1);
      addXp(XP.move);
      floatText($("xp-chip"), `+${XP.move} XP`, "good");
      if (state.tier >= 2) embers(state.tier * 6);
    }
    renderHud();
    sfx.correct(state.combo);
    pulse($("combo"), "bump");
    pulse($("board-wrap"), "flash-good");
    setStatus("Your opponent is replying…");
    const heat = state.tier >= 1 ? ` ${state.combo} in a row.` : "";
    verdict(firstTry ? PRAISE[state.ply % PRAISE.length] + heat : "That's it. Keep going.", state.tier >= 2 ? "fire" : "good");
    const token = state.token;
    setTimeout(async () => {
      if (token !== state.token) return;
      await board.setPosition(state.game.fen(), animate);
      markLastMove(state.game);
      setNote(state.ply);
      continueTrain();
    });
    return true;
  }
  state.mistakes++;
  state.missesThisMove++;
  if (state.combo >= 3) floatText($("combo"), "Streak lost", "bad");
  setCombo(0);
  sfx.wrong();
  pulse($("board-wrap"), "shake");
  if (state.missesThisMove >= 2) {
    showHint();
    verdict(`${mv.san} isn't the book move. Play the arrow.`, "bad");
  } else {
    verdict(`${mv.san} isn't the book move. Try again.`, "bad");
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
  state.phase = "done";
  state.premove = null;
  board.disableMoveInput();
  const wasSealed = isLearned(course.id, line());
  const sealsBefore = totalSeals();
  const ci = chapterOf(state.lineIdx);
  const chapterDoneBefore = chapters[ci].lines.every((i) => isLearned(course.id, lines[i]));
  const p = recordRun(course.id, line(), state.mistakes);
  const day = practisedToday();
  if (noteCombo(state.combo) && state.combo >= 6) setTimeout(() => toast(`New best streak: <b>${state.combo}</b> correct moves in a row.`), 500);
  if (day.newDay && day.days >= 2) setTimeout(() => toast(`Day streak: <b>${day.days} days</b> in a row in the library.`), 700);
  if (state.mistakes === 0) {
    const gain = XP.clean + (wasSealed ? 0 : XP.firstSeal);
    addXp(gain);
    floatText($("status"), `+${gain} XP`, "gold");
    setStatus(p.clean > 1 ? `Recited without a mistake, ${p.clean} times in a row.` : "Recited without a mistake. This line is now sealed.");
    verdict(wasSealed ? "Line complete. No mistakes." : "Sealed! No mistakes.", "gold");
    if (!wasSealed) {
      stampSeal();
      sfx.seal();
      const r0 = rankFor(sealsBefore), r1 = rankFor(totalSeals());
      if (r1.name !== r0.name) setTimeout(() => toast(`New rank: <b>${r1.name}</b>`, "gold", "assets/laurel.png?v=9"), 900);
      if (!chapterDoneBefore && chapters[ci].lines.every((i) => isLearned(course.id, lines[i])))
        setTimeout(() => toast(`Chapter sealed: <b>${chapters[ci].name}</b>`, "gold", "assets/medal.png?v=9"), 1500);
      if (lines.every((l) => isLearned(course.id, l)))
        setTimeout(() => toast(`You have sealed the whole <b>${course.name}</b> book.`, "gold", "assets/laurel.png?v=9"), 2200);
    }
  } else {
    setStatus(`Finished with ${state.mistakes} mistake${state.mistakes > 1 ? "s" : ""}. Recite it once more without a mistake to seal it.`);
    verdict("Line complete. Try it once more without a mistake.", "bad");
  }
  renderHud();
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

// ---------- one input handler for both modes ----------
function onInput(event) {
  const premoving = state.mode === "train" && state.phase === "opponent";
  if (state.mode === "train" && state.phase === "done") return false;
  if (state.mode === "learn" && state.busy) return false;
  if (event.type === INPUT_EVENT_TYPE.moveInputStarted) {
    if (premoving) return true; // picking up a piece for a premove: no dots, it isn't your turn yet
    if (state.mode === "learn") {
      stopAutoplay();
      if (state.ply >= line().moves.length) return false;
      if (state.game.turn() !== userColor) {
        verdict("Press forward to see your opponent's reply.", "info");
        return false;
      }
    }
    clearVerdict();
    showDots(event.squareFrom);
    return true;
  }
  if (event.type === INPUT_EVENT_TYPE.moveInputCanceled) {
    clearDots();
    return true;
  }
  if (event.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
  clearDots();
  if (premoving) return queuePremove(event.squareFrom, event.squareTo);
  let mv;
  try {
    mv = new Chess(state.game.fen()).move({ from: event.squareFrom, to: event.squareTo, promotion: "q" });
  } catch {
    return false; // not a legal move: the piece goes back
  }
  return state.mode === "learn" ? learnMove(mv) : trainMove(mv);
}

// ---------- switching ----------
function updateUrl() {
  const u = new URL(location.href);
  u.searchParams.set("mode", state.mode);
  u.searchParams.set("line", state.lineIdx + 1);
  history.replaceState(null, "", u);
  saveLast({ id: course.id, line: state.lineIdx + 1, mode: state.mode, name: course.name, title: line().title });
}

function setMode(mode) {
  state.mode = mode;
  state.token++;
  stopAutoplay();
  document.querySelectorAll("#mode-switch button").forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on);
  });
  $("read-controls").hidden = mode !== "learn";
  $("train-controls").hidden = mode !== "train";
  document.querySelector(".hud").classList.toggle("dim", mode !== "train");
  $("after-train").hidden = true;
  $("after-read").hidden = true;
  clearVerdict();
  board.disableMoveInput();
  if (mode === "train" && state.orientation !== course.color) flip();
  updateUrl();
  renderHeader();
  if (mode === "learn") {
    setCombo(0);
    state.busy = false;
    state.premove = null;
    showLearn(0, false);
    ensureInput();
  } else {
    startTrain();
  }
}

function setLine(i, scroll = true) {
  state.lineIdx = i;
  pulse($("leaf"), "turn");
  renderContents();
  setMode(state.mode);
  const top = document.querySelector(".spread").getBoundingClientRect().top;
  if (scroll && (top < -40 || top > window.innerHeight * 0.6)) document.querySelector(".spread").scrollIntoView({ behavior: "smooth" });
}

function flip() {
  state.orientation = state.orientation === "white" ? "black" : "white";
  board.setOrientation(state.orientation === "white" ? COLOR.white : COLOR.black);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function renderSound() {
  const m = isMuted();
  $("sound").querySelector("use").setAttribute("href", m ? "#i-mute" : "#i-sound");
  $("sound").setAttribute("aria-label", m ? "Sound off" : "Sound on");
}

// ---------- events ----------
const step = (fn) => () => { stopAutoplay(); clearVerdict(); fn(); };
$("first").onclick = step(() => showLearn(0));
$("prev").onclick = step(() => showLearn(state.ply - 1));
$("next").onclick = step(() => { if (state.ply < line().moves.length) (state.game.turn() === userColor ? sfx.move : sfx.opponent)(); showLearn(state.ply + 1); });
$("last").onclick = step(() => showLearn(line().moves.length));
$("flip").onclick = flip;
$("autoplay").onclick = () => { clearVerdict(); toggleAutoplay(); };
$("sound").onclick = () => { setMuted(!isMuted()); renderSound(); if (!isMuted()) sfx.correct(0); };
$("hint").onclick = () => {
  if (state.mode !== "train" || state.ply >= line().moves.length || state.phase !== "mine") return;
  if (state.missesThisMove < 2) { state.mistakes++; setCombo(0); }
  state.missesThisMove = 2;
  showHint();
  verdict("Play the move the arrow shows.", "info");
};
$("restart").onclick = startTrain;
$("again").onclick = startTrain;
$("go-recite").onclick = () => setMode("train");
$("read-next").onclick = () => setLine((state.lineIdx + 1) % lines.length);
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
  if (b && state.mode === "learn") { stopAutoplay(); clearVerdict(); showLearn(+b.dataset.ply); }
});
document.addEventListener("keydown", (e) => {
  if (state.mode !== "learn" || e.target.matches("input, textarea")) return;
  if (e.key === "ArrowRight") { $("next").click(); e.preventDefault(); }
  if (e.key === "ArrowLeft") { $("prev").click(); e.preventDefault(); }
  if (e.key === "Home") $("first").click();
  if (e.key === "End") $("last").click();
  if (e.key === " ") { $("autoplay").click(); e.preventDefault(); }
});

// ---------- start ----------
renderSound();
loadLines(course)
  .then((data) => {
    prepare(data);
    const want = parseInt(params.get("line") || "0", 10) - 1;
    const start = want >= 0 && want < lines.length ? want : state.mode === "train" ? Math.max(0, lines.findIndex((l) => !isLearned(course.id, l))) : 0;
    setLine(start, false);
  })
  .catch((err) => {
    setStatus(`${err.message}. Check your connection and reload the page.`);
  });

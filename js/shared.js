// Shared helpers: board creation and progress saved in the browser.
import { Chessboard, COLOR, FEN, INPUT_EVENT_TYPE } from "../vendor/cm-chessboard/Chessboard.js";
import { Markers, MARKER_TYPE } from "../vendor/cm-chessboard/extensions/markers/Markers.js";
import { Arrows, ARROW_TYPE } from "../vendor/cm-chessboard/extensions/arrows/Arrows.js";

export { COLOR, FEN, INPUT_EVENT_TYPE, MARKER_TYPE, ARROW_TYPE };

const ASSETS = new URL("../vendor/cm-chessboard-assets/", import.meta.url).href;

export function makeBoard(el, { fen = FEN.start, orientation = "white", interactive = true, animation = 250 } = {}) {
  const extensions = [];
  if (interactive) {
    extensions.push({ class: Markers, props: { autoMarkers: MARKER_TYPE.square } });
    extensions.push({ class: Arrows });
  }
  return new Chessboard(el, {
    position: fen,
    orientation: orientation === "black" ? COLOR.black : COLOR.white,
    assetsUrl: ASSETS,
    style: {
      cssClass: "library", showCoordinates: interactive, animationDuration: animation,
      // Vector pieces (Wikimedia "Cburnett" set). Tested under Chrome's auto dark mode: black stays black.
      pieces: { file: "pieces/standard.svg?v=6", tileSize: 40 },
    },
    extensions,
  });
}

// ---- Progress (localStorage) ----
// Lines are stored by their move sequence, so progress survives books being reordered.
const KEY = "bookmoves:progress:v2";

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function writeAll(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage unavailable */ }
}

export const lineKey = (line) => line.moves.map((m) => m.san).join(" ");

export function lineProgress(courseId, line) {
  return readAll()[courseId]?.[lineKey(line)] || { clean: 0, tries: 0 };
}

export function recordRun(courseId, line, mistakes) {
  const all = readAll();
  all[courseId] ??= {};
  const k = lineKey(line);
  const p = all[courseId][k] || { clean: 0, tries: 0 };
  p.tries += 1;
  p.clean = mistakes === 0 ? p.clean + 1 : 0;
  p.last = Date.now();
  all[courseId][k] = p;
  writeAll(all);
  return p;
}

export const isLearned = (courseId, line) => lineProgress(courseId, line).clean >= 1;

export function learnedCount(courseId) {
  return Object.values(readAll()[courseId] || {}).filter((p) => p.clean >= 1).length;
}

export function resetCourse(courseId) {
  const all = readAll();
  delete all[courseId];
  writeAll(all);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function moveLabel(index, san) {
  const n = Math.floor(index / 2) + 1;
  return index % 2 === 0 ? `${n}.${san}` : `${n}…${san}`;
}

// "7.Re1 Be6 8.Nbd2" style text for a slice of a line.
export function movesText(moves, from, to = moves.length) {
  let s = "";
  for (let i = from; i < to; i++) {
    const n = Math.floor(i / 2) + 1;
    if (i % 2 === 0) s += `${n}.${moves[i].san} `;
    else s += (i === from ? `${n}…` : "") + `${moves[i].san} `;
  }
  return s.trim();
}

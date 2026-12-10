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
      cssClass: "bookmoves",
      showCoordinates: interactive,
      animationDuration: animation,
    },
    extensions,
  });
}

// ---- Progress (localStorage) ----
const KEY = "bookmoves:progress:v1";

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
function writeAll(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable: progress just won't be saved */
  }
}

export function lineProgress(courseId, lineIdx) {
  return readAll()[courseId]?.[lineIdx] || { clean: 0, tries: 0 };
}

export function recordRun(courseId, lineIdx, mistakes) {
  const all = readAll();
  all[courseId] ??= {};
  const p = all[courseId][lineIdx] || { clean: 0, tries: 0 };
  p.tries += 1;
  p.clean = mistakes === 0 ? p.clean + 1 : 0;
  p.last = Date.now();
  all[courseId][lineIdx] = p;
  writeAll(all);
  return p;
}

// A line counts as "learned" after one run without mistakes.
export function isLearned(courseId, lineIdx) {
  return lineProgress(courseId, lineIdx).clean >= 1;
}

export function courseProgress(course) {
  const learned = course.lines.filter((_, i) => isLearned(course.id, i)).length;
  return { learned, total: course.lines.length, pct: Math.round((learned / course.lines.length) * 100) };
}

export function resetCourse(courseId) {
  const all = readAll();
  delete all[courseId];
  writeAll(all);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Nicer move text: "O-O" stays, pieces stay as letters.
export function moveLabel(index, san) {
  const n = Math.floor(index / 2) + 1;
  return index % 2 === 0 ? `${n}. ${san}` : `${n}… ${san}`;
}

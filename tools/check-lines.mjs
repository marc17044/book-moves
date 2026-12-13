// Checks every line in data/*.json: all moves legal, no duplicate lines,
// and every line ends on the learner's own move.
// Run from the site folder:  node tools/check-lines.mjs
import { readFileSync } from "node:fs";
import { Chess } from "../vendor/chess.js";

const COURSES = {
  italian: "w", london: "w", "caro-kann": "b", qgd: "b", sicilian: "b",
  "counter-italian": "b", "counter-london": "b", "counter-caro-kann": "w", "counter-qgd": "w", "counter-sicilian": "w",
};
let errors = 0;
for (const [id, color] of Object.entries(COURSES)) {
  const lines = JSON.parse(readFileSync(new URL(`../data/${id}.json`, import.meta.url)));
  const seen = new Set();
  lines.forEach((line, i) => {
    const g = new Chess();
    for (const [k, m] of line.moves.entries()) {
      try { g.move(m.san); } catch { console.log(`ILLEGAL ${id} line ${i + 1} ply ${k + 1}: ${m.san}`); errors++; return; }
    }
    const key = line.moves.map((m) => m.san).join(" ");
    if (seen.has(key)) { console.log(`DUPLICATE ${id} line ${i + 1}`); errors++; }
    seen.add(key);
    if (g.turn() === color) { console.log(`ENDS ON OPPONENT'S MOVE ${id} line ${i + 1}`); errors++; }
  });
  console.log(`${id}: ${lines.length} lines checked`);
}
process.exit(errors ? 1 : 0);

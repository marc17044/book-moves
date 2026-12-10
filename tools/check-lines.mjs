// Checks that every move in js/openings.js is legal, and that each line ends on the learner's move.
import { Chess } from "../vendor/chess.js";
import { COURSES, parsePgn } from "../js/openings.js";
let errors = 0;
for (const c of COURSES) {
  c.lines.forEach((line, i) => {
    const g = new Chess();
    const moves = parsePgn(line.pgn);
    for (const [k, mv] of moves.entries()) {
      try { g.move(mv.san); } catch { console.log(`ILLEGAL ${c.id} #${i+1} "${line.name}" ply ${k+1}: ${mv.san}`); errors++; return; }
    }
    const lastIsWhite = moves.length % 2 === 1;
    if ((c.color === "white") !== lastIsWhite) { console.log(`ENDS ON OPPONENT ${c.id} #${i+1}`); errors++; }
    console.log(`ok ${c.id} #${i+1} ${moves.length} plies  ${g.fen()}`);
  });
}
process.exit(errors ? 1 : 0);

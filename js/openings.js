// Book Moves: opening courses.
// Each line is written in simple PGN: move numbers are optional and
// {curly braces} hold a note about the move just before them.
// To add a course, add an object to this list. Run `node tools/check-lines.mjs`
// afterwards to make sure every move is legal.

export const COURSES = [
  {
    id: "italian",
    previewPlies: 5,
    name: "Italian Game",
    color: "white",
    firstMove: "1.e4",
    style: "classical",
    level: "Beginner",
    summary:
      "Bring the bishop to c4, aim at f7 and build a strong centre with c3 and d3. Calm plans, natural moves and plenty of chances to attack.",
    intro:
      "The Italian Game starts 1.e4 e5 2.Nf3 Nc6 3.Bc4. Your bishop points straight at f7, the weakest square near Black's king. In most lines you play c3 and d3, castle, and slowly prepare d4 or a kingside attack. You will also learn what to do when Black plays 3...Nf6 (the Two Knights) or one of the common sidelines.",
    lines: [
      {
        name: "Giuoco Pianissimo: the slow build-up",
        pgn: `1.e4 {Take the centre and open lines for your queen and bishop.} e5 2.Nf3 {Develop with an attack on the e5 pawn.} Nc6 3.Bc4 {The Italian bishop: it aims at f7, next to Black's king.} Bc5 4.c3 {Prepares d4 one day and gives the bishop on c4 a retreat to b3 or c2.} Nf6 5.d3 {Protect e4 calmly. This is the modern "Pianissimo" (very quiet) set-up.} d6 6.O-O {King to safety before anything else.} a6 7.a4 {Stop ...b5, which would chase your bishop.} O-O 8.Re1 {The rook supports e4 and gets ready for d4 later.} Ba7 9.h3 {Take g4 away from Black's bishop and knight.} h6 10.Nbd2 {The knight heads for f1 and then g3, near Black's king. A typical plan is Nf1-g3 followed by d4.}`,
      },
      {
        name: "Giuoco Pianissimo: Black breaks with ...d5",
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 O-O 6.O-O d5 {Black tries to free the position right away.} 7.exd5 {Take, and open the e-file.} Nxd5 8.Re1 {Put the rook opposite the e5 pawn. Black has to spend time defending it, and your next moves are a4, Nbd2 and h3.}`,
      },
      {
        name: "Two Knights: 4.Ng5 main line",
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 {The Two Knights Defence. Black counterattacks your e4 pawn.} 4.Ng5 {Two pieces now hit f7. Black must react.} d5 {The only good way to block the bishop.} 5.exd5 Na5 {The best move: Black chases your bishop instead of recapturing.} 6.Bb5+ {Check, and keep the extra pawn.} c6 7.dxc6 bxc6 8.Be2 {Back to safety. You are a pawn up; Black has fast development for it.} h6 9.Nf3 e4 10.Ne5 {The knight lands on a strong central square.} Bd6 11.d4 {Support the knight. Remember that Black can take en passant with ...exd3; then recapture with the knight.}`,
      },
      {
        name: "Two Knights: punishing 5...Nxd5",
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 {A natural move, but a mistake: the knight on d5 is loose.} 6.d4 {Open the centre while Black's king is still stuck there. This is safer and stronger than the famous 6.Nxf7.} exd4 7.O-O {Castle first and bring the rook to e1 next.} Be7 8.Nxf7 {Now the sacrifice works.} Kxf7 9.Qf3+ {Attack the king and the knight on d5 together.} Ke6 10.Nc3 {Bring another attacker. If ...dxc3, then Re1+ and the attack is crushing.}`,
      },
      {
        name: "Two Knights: the Traxler (4...Bc5)",
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 Bc5 {The wild Traxler: Black ignores f7 and attacks f2.} 5.Bxf7+ {The safe answer. Take the pawn with check and keep things under control.} Ke7 6.Bd5 {The bishop stays active in the centre and blocks Black's play.} Rf8 7.O-O {Castle so that ...Nxe4 or ...Bxf2+ tricks no longer work.} d6 8.Nf3 {The knight's job on g5 is done, so bring it back to the centre. You are a pawn up and Black's king can no longer castle.}`,
      },
      {
        name: "Hungarian Defence (3...Be7)",
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Be7 {A very solid, passive move.} 4.d4 {Black is not fighting for the centre, so take it.} exd4 5.Nxd4 Nf6 6.Nc3 {Defend e4 and develop.} O-O 7.O-O d6 8.h3 {A useful waiting move. You have more space and an easy game.}`,
      },
      {
        name: "Blackburne Shilling trap (3...Nd4)",
        pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 {A trap! If you grab e5 with 4.Nxe5, Black plays ...Qg5 and attacks both your knight and g2.} 4.Nxd4 {Simple and good: swap the knight off.} exd4 5.O-O {Castle first. If Black now plays ...Bc5, there is a trick: Bxf7+ Kxf7 and Qh5+ wins the loose bishop on c5.} Nf6 6.Re1 {Pressure on the e-file and protection for e4.} d6 7.c3 {Break up Black's pawn on d4. You have the better centre and Black has wasted time.}`,
      },
    ],
  },
  {
    id: "london",
    previewPlies: 3,
    name: "London System",
    color: "white",
    firstMove: "1.d4",
    style: "solid",
    level: "Beginner",
    summary:
      "The same set-up against almost anything: d4, Bf4, e3, Nf3, c3. Very little theory and a solid position every game.",
    intro:
      "The London System is a set-up more than a sequence of moves. You play d4 and Bf4 early, then e3, Nf3, c3, Nbd2 and Bd3. Because the plan hardly changes, it is quick to learn. These lines show the set-up against Black's most common replies and the few moments where you need to be careful.",
    lines: [
      {
        name: "Main set-up against ...d5, ...Nf6 and ...e6",
        pgn: `1.d4 d5 2.Bf4 {Get the dark-squared bishop out before playing e3.} Nf6 3.e3 {Support d4 and open the way for the other bishop.} e6 4.Nf3 Bd6 {Black offers to swap bishops.} 5.Bg3 {Keep your good bishop. If Black takes on g3, recapture with the h-pawn and use the open h-file.} O-O 6.Nbd2 c5 7.c3 {The London pyramid: pawns on c3, d4 and e3 are very hard to break.} Nc6 8.Bd3 {Aim at h7. Next come O-O, Qe2 and often Ne5.}`,
      },
      {
        name: "Against ...c5 and ...Qb6",
        pgn: `1.d4 d5 2.Bf4 c5 {Black hits d4 straight away.} 3.e3 Nc6 4.c3 {Keep the pyramid strong.} Qb6 {Black attacks b2, the pawn your bishop left behind.} 5.Qb3 {Meet queen with queen. If Black swaps, you take back towards the centre with axb3.} c4 {Black chases your queen.} 6.Qc2 {The queen is safe on c2 and supports e4 later.} Nf6 7.Nd2 {Get ready for e4 to attack the pawn chain.}`,
      },
      {
        name: "Against the King's Indian set-up",
        pgn: `1.d4 Nf6 2.Bf4 g6 {Black plans a fianchetto with the bishop on g7.} 3.e3 Bg7 4.Nf3 O-O 5.Be2 {Against ...g6, the bishop is better on e2 than d3, where it would just hit the solid g6 pawn.} d6 6.h3 {Give your Bf4 a retreat on h2 if Black plays ...Nh5 or ...e5.} Nbd7 7.O-O {A calm, comfortable position. Plan c4 or Nc3 and e4 later.}`,
      },
      {
        name: "Against the mirror (...Bf5)",
        pgn: `1.d4 d5 2.Bf4 Bf5 {Black copies you.} 3.e3 e6 4.Bd3 {Offer to swap Black's good bishop.} Bxd3 5.Qxd3 {Your queen comes out with tempo and controls the light squares.} Nf6 6.Nf3 Bd6 7.Nbd2 {Develop and prepare e4 or c4 to open the position.}`,
      },
      {
        name: "Against 1...Nf6 and 2...c5",
        pgn: `1.d4 Nf6 2.Bf4 c5 {Black attacks d4 straight away.} 3.d5 {Push past. Your pawn on d5 gains space and cramps Black's knights.} Qb6 {Black attacks b2.} 4.Nc3 {Develop and ignore the threat.} Qxb2 5.Bd2 {The queen is in danger of being trapped with Rb1, so it has to go back.} Qb6 6.e4 {You have given a pawn for a big lead in development and a huge centre.}`,
      },
    ],
  },
  {
    id: "caro-kann",
    previewPlies: 4,
    name: "Caro-Kann Defence",
    color: "black",
    firstMove: "vs 1.e4",
    style: "solid",
    level: "Beginner",
    summary:
      "Answer 1.e4 with 1...c6 and 2...d5. A rock-solid pawn structure, a bishop that gets out early, and clear plans in every line.",
    intro:
      "The Caro-Kann starts 1.e4 c6 2.d4 d5. You challenge White's e4 pawn right away, and unlike the French Defence, your light-squared bishop can get outside the pawn chain to f5 or g4. These lines cover the Classical, Advance, Exchange, Panov and Two Knights variations.",
    lines: [
      {
        name: "Classical: 3.Nc3 dxe4 4.Nxe4 Bf5",
        pgn: `1.e4 c6 {Prepare ...d5 so you can recapture with the c-pawn.} 2.d4 d5 {Challenge the e4 pawn.} 3.Nc3 dxe4 4.Nxe4 Bf5 {The Classical: the bishop gets out before you play ...e6.} 5.Ng3 Bg6 6.h4 {White wants to trap or weaken your bishop.} h6 {Give the bishop the h7 square.} 7.Nf3 Nd7 {Stop Ne5, which would attack the bishop on g6.} 8.h5 Bh7 9.Bd3 Bxd3 {Swap off White's most dangerous attacker.} 10.Qxd3 e6 {Solid and safe. Plan ...Ngf6, ...Be7 or ...Bd6, then castle.}`,
      },
      {
        name: "Advance: 3.e5 Bf5",
        pgn: `1.e4 c6 2.d4 d5 3.e5 {White grabs space.} Bf5 {Develop the bishop before locking it in with ...e6.} 4.Nf3 e6 5.Be2 c5 {Hit the base of White's chain on d4. This is the key idea in every Advance line.} 6.Be3 cxd4 7.Nxd4 Ne7 {Develop and challenge the knight with ...Nbc6 next. Your bishop on f5 is well placed.}`,
      },
      {
        name: "Exchange: 3.exd5 cxd5 4.Bd3",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 {White wants to stop your bishop from coming to f5.} Nc6 5.c3 Nf6 6.Bf4 Bg4 {Develop the bishop on the other diagonal instead.} 7.Qb3 {Attack b7.} Qd7 {Simple: defend and connect. Plan ...e6, ...Bd6 and play on the queenside with ...b5.} 8.Nd2 e6 {A comfortable position with an easy plan.}`,
      },
      {
        name: "Panov Attack: 4.c4",
        pgn: `1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 {The Panov: White plays for an isolated d-pawn.} Nf6 5.Nc3 e6 6.Nf3 Be7 7.cxd5 Nxd5 {Put a knight on d5, the square in front of White's isolated pawn.} 8.Bd3 Nc6 9.O-O O-O {Solid. Your plan is to blockade d5, swap pieces and later attack the isolated pawn.}`,
      },
      {
        name: "Two Knights: 2.Nc3 and 3.Nf3",
        pgn: `1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 {Pin the knight that defends e5 and d4.} 4.h3 Bxf3 {Give up the bishop to keep a perfect pawn structure.} 5.Qxf3 e6 6.d4 Nf6 {A solid position. Follow up with ...Nbd7, ...Be7 or ...Bb4, and castle.}`,
      },
    ],
  },
  {
    id: "qgd",
    previewPlies: 4,
    name: "Queen's Gambit Declined",
    color: "black",
    firstMove: "vs 1.d4",
    style: "solid",
    level: "Beginner",
    summary:
      "Meet 1.d4 with ...d5 and ...e6. A strong centre, safe development and the same plan against nearly every White set-up.",
    intro:
      "The Queen's Gambit Declined (QGD) has been trusted by world champions for over a hundred years. You hold the centre with pawns on d5 and e6, develop with ...Nf6, ...Be7 and ...O-O, and free your game later with ...c5 or ...dxc4. These lines include the main line, the Exchange, the Catalan and the London.",
    lines: [
      {
        name: "Main line: 4.Bg5 and the Tartakower",
        pgn: `1.d4 d5 2.c4 {The Queen's Gambit.} e6 {Decline the gambit and keep a pawn on d5.} 3.Nc3 Nf6 4.Bg5 {Pin your knight.} Be7 {Break the pin.} 5.e3 O-O 6.Nf3 h6 {Ask the bishop a question.} 7.Bh4 b6 {The Tartakower: the light-squared bishop goes to b7, its best square in this structure.}`,
      },
      {
        name: "Exchange Variation: 4.cxd5",
        pgn: `1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 {Your light-squared bishop is now free.} 5.Bg5 c6 {Support d5 so you never have to worry about it.} 6.e3 Be7 7.Bd3 Nbd7 8.Qc2 O-O {Solid. Plan ...Re8, ...Nf8 and ...Ng6, then fight on the kingside.}`,
      },
      {
        name: "3.Nf3 and the 5.Bf4 line",
        pgn: `1.d4 d5 2.c4 e6 3.Nf3 Nf6 4.Nc3 Be7 5.Bf4 O-O 6.e3 c5 {Strike at the centre right away. This is the most active answer to Bf4.}`,
      },
      {
        name: "Catalan: 3.g3",
        pgn: `1.d4 d5 2.c4 e6 3.g3 {The Catalan: White's bishop will sit on g2.} Nf6 4.Bg2 Be7 5.Nf3 O-O 6.O-O dxc4 {Take the pawn. Follow up with ...a6 and ...b5 to keep it, or ...c5 to free your game.}`,
      },
      {
        name: "Against the London System",
        pgn: `1.d4 d5 2.Bf4 Nf6 3.e3 c5 {Hit d4 before White settles in.} 4.c3 Nc6 5.Nd2 e6 6.Ngf3 Bd6 {Challenge White's best bishop. Swapping it makes your position very comfortable.}`,
      },
    ],
  },
];

// Short guide shown on the home page.
export const FIRST_OPENINGS = {
  white: ["italian", "london"],
  black: ["caro-kann", "qgd"],
};

// Parse a simple PGN string into [{san, note}] moves.
export function parsePgn(pgn) {
  const moves = [];
  const re = /\{([^}]*)\}|([^\s{}]+)/g;
  let m;
  while ((m = re.exec(pgn))) {
    if (m[1] !== undefined) {
      if (moves.length) moves[moves.length - 1].note = m[1].trim();
      continue;
    }
    let tok = m[2].replace(/^\d+\.+/, "");
    if (!tok || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) continue;
    moves.push({ san: tok, note: "" });
  }
  return moves;
}

export function getCourse(id) {
  return COURSES.find((c) => c.id === id);
}

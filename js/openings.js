// Book Moves: the books on the shelf.
// The lines for each book live in data/<id>.json (built by tools/build_lines.py).

export const COURSES = [
  {
    id: "italian",
    name: "Italian Game",
    short: "Italian",
    color: "white",
    firstMove: "1.e4",
    previewPlies: 5,
    summary:
      "Bishop to c4, aimed at f7. Build the centre with c3 and d3, castle, then choose your moment for d4 or a kingside attack.",
    intro:
      "The Italian Game begins 1.e4 e5 2.Nf3 Nc6 3.Bc4. The bishop points at f7, the weakest square near Black's king. This book covers the Giuoco Piano and Pianissimo, the Two Knights Defence with 4.Ng5 (including the Traxler and the Fried Liver ideas), and every common sideline and trap Black can try. Its last chapter shows what to do when Black answers 1.e4 with the Sicilian, 1...c5: play 2.c3 and build your centre the Italian way.",
  },
  {
    id: "london",
    name: "London System",
    short: "London",
    color: "white",
    firstMove: "1.d4",
    previewPlies: 3,
    summary:
      "One set-up against almost anything: d4, Bf4, e3, Nf3, c3. Little theory, a solid position, and clear plans every game.",
    intro:
      "The London System is a set-up more than a sequence of moves: d4 and Bf4 early, then e3, Nf3, c3, Nbd2 and Bd3. This book shows that set-up against ...d5, ...Nf6, the King's Indian, the Dutch, early ...c5 and ...Qb6, and the offbeat replies you will meet online.",
  },
  {
    id: "caro-kann",
    name: "Caro-Kann Defence",
    short: "Caro-Kann",
    color: "black",
    firstMove: "against 1.e4",
    previewPlies: 4,
    summary:
      "Meet 1.e4 with 1...c6 and 2...d5. A sound pawn structure, a bishop that gets out early, and clear plans in every line.",
    intro:
      "The Caro-Kann begins 1.e4 c6 2.d4 d5. You challenge e4 at once, and your light-squared bishop gets outside the pawn chain to f5 or g4. This book covers the Classical, Advance, Exchange, Panov and Two Knights, plus White's gambits and early sidelines.",
  },
  {
    id: "qgd",
    name: "Queen's Gambit Declined",
    short: "Q.G. Declined",
    color: "black",
    firstMove: "against 1.d4",
    previewPlies: 4,
    summary:
      "Meet 1.d4 with ...d5 and ...e6. A strong centre, safe development, and the same plan against nearly every White set-up.",
    intro:
      "The Queen's Gambit Declined has been trusted by world champions for over a century. Hold the centre with pawns on d5 and e6, develop with ...Nf6, ...Be7 and ...O-O, then free your game with ...c5 or ...dxc4. This book also covers the Catalan, the London, the Colle and White's other 1.d4 systems.",
  },
  {
    id: "sicilian",
    crest: "logo", // until a Sicilian crest is drawn: save it as assets/crest-sicilian.png and delete this line
    name: "Sicilian Defence",
    short: "Sicilian",
    color: "black",
    firstMove: "against 1.e4",
    previewPlies: 8,
    summary:
      "Answer 1.e4 with 1...c5 and fight for the win. The Accelerated Dragon: a bishop on g7, quick castling and the ...d5 break.",
    intro:
      "The Sicilian is the most popular and most combative answer to 1.e4. This book uses the Accelerated Dragon: 1...c5, 2...Nc6 and ...g6 with the bishop on g7. You learn the main lines with Nc3 and Bc4, the Maroczy Bind with c4, and what to do against White's anti-Sicilians: the Alapin 2.c3, the Rossolimo 3.Bb5, the Smith-Morra Gambit and the Closed and Grand Prix set-ups.",
  },

  // ---- counter books: each one teaches how to beat a main book's opening from the other side ----
  {
    id: "counter-italian",
    counterOf: "italian",
    name: "Against the Italian",
    short: "vs Italian",
    color: "black",
    firstMove: "against 3.Bc4",
    previewPlies: 6,
    summary: "Meet the Italian with 3...Bc5: mirror White's bishop, hit e4, and know the Evans Gambit and early d4.",
    intro:
      "When your opponent plays the Italian Game against you, answer 3.Bc4 with 3...Bc5. Your bishop aims at f2 just as White's aims at f7. This book covers the slow Giuoco Pianissimo with c3 and d3, the sharper c3 and d4 lines, the Evans Gambit 4.b4, and White's early tries like 4.d4 and 4.Nc3.",
  },
  {
    id: "counter-london",
    counterOf: "london",
    name: "Against the London",
    short: "vs London",
    color: "black",
    firstMove: "against 2.Bf4",
    previewPlies: 4,
    summary: "Hit the London early with ...c5 and ...Qb6. The bishop left b2 undefended, and Black gets active play at once.",
    intro:
      "The London System is solid, but it gives Black a clear target. After 1.d4 d5 2.Bf4, strike with 2...c5, develop with ...Nc6 and ...Nf6, and bring the queen to b6 to pressure b2. This book shows the plans and the traps for both sides.",
  },
  {
    id: "counter-caro-kann",
    counterOf: "caro-kann",
    name: "Against the Caro-Kann",
    short: "vs Caro-Kann",
    color: "white",
    firstMove: "3.e5",
    previewPlies: 5,
    summary: "Grab space with the Advance Variation, 3.e5. Simple development with Nf3 and Be2, then squeeze.",
    intro:
      "Against the Caro-Kann, play the Advance Variation: 1.e4 c6 2.d4 d5 3.e5. You gain space and Black's pieces have less room. This book uses the calm Short System with Nf3, Be2 and castling, and shows what to do against 3...Bf5, 3...c5 and Black's other third moves.",
  },
  {
    id: "counter-qgd",
    counterOf: "qgd",
    name: "Against the QGD",
    short: "vs QGD",
    color: "white",
    firstMove: "4.cxd5",
    previewPlies: 4,
    summary: "The Exchange Variation and the minority attack: fix Black's pawns, then push b4 and b5. Clear plans, little theory.",
    intro:
      "Against the Queen's Gambit Declined, take on d5 with the Exchange Variation. Black's pawns get fixed in the Carlsbad structure, and you have a simple, strong plan: the minority attack, pushing your a- and b-pawns to break up Black's queenside. This book also covers Black's other third moves.",
  },
  {
    id: "counter-sicilian",
    counterOf: "sicilian",
    name: "Against the Sicilian",
    short: "vs Sicilian",
    color: "white",
    firstMove: "2.c3",
    previewPlies: 3,
    summary: "The Alapin, 2.c3: prepare d4 and build a full centre. Avoid the huge Open Sicilian theory and keep the game in your hands.",
    intro:
      "Against the Sicilian, play the Alapin: 1.e4 c5 2.c3. You prepare d4 and aim for a full pawn centre, and you skip the mountain of Open Sicilian theory. This book covers 2...d5, 2...Nf6 and every other common reply. If you play the Italian Game, this is also your answer when Black replies 1...c5.",
  },
];

export const crestUrl = (c) => `assets/${c.crest || `crest-${c.counterOf || c.id}`}.png?v=9`;
export const mainBooks = () => COURSES.filter((c) => !c.counterOf);
export const counterFor = (id) => COURSES.find((c) => c.counterOf === id);

export function getCourse(id) {
  return COURSES.find((c) => c.id === id);
}

const cache = {};
export async function loadLines(course) {
  if (!cache[course.id]) {
    const url = new URL(`../data/${course.id}.json?v=9`, import.meta.url);
    cache[course.id] = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${course.name} (${r.status})`);
      return r.json();
    });
  }
  return cache[course.id];
}

export const ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI","XXII","XXIII","XXIV","XXV","XXVI","XXVII","XXVIII","XXIX","XXX"];

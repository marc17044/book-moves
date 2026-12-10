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
      "The Italian Game begins 1.e4 e5 2.Nf3 Nc6 3.Bc4. The bishop points at f7, the weakest square near Black's king. This book covers the Giuoco Piano and Pianissimo, the Two Knights Defence with 4.Ng5 (including the Traxler and the Fried Liver ideas), and every common sideline and trap Black can try.",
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
];

export function getCourse(id) {
  return COURSES.find((c) => c.id === id);
}

const cache = {};
export async function loadLines(course) {
  if (!cache[course.id]) {
    const url = new URL(`../data/${course.id}.json?v=7`, import.meta.url);
    cache[course.id] = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`Could not load ${course.name} (${r.status})`);
      return r.json();
    });
  }
  return cache[course.id];
}

export const ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI","XXII","XXIII","XXIV","XXV","XXVI","XXVII","XXVIII","XXIX","XXX"];

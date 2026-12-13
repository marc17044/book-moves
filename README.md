# Book Moves

A library of chess openings, learned one line at a time. Each opening is a book on a shelf: read the lines with their notes, then recite them from memory on the board. A line you play without a mistake gets the library's seal.

**Live site:** https://marc17044.github.io/book-moves/

## The books

Every main book has a counter book attached, which teaches how to beat that opening from the other side.

| Book | For | Lines | Counter book | For | Lines |
| --- | --- | --- | --- | --- | --- |
| Italian Game (with a chapter on meeting the Sicilian with 2.c3) | White, 1.e4 | 116 | Against the Italian (3...Bc5) | Black | 100 |
| London System | White, 1.d4 | 100 | Against the London (2...c5 and ...Qb6) | Black | 100 |
| Caro-Kann Defence | Black vs 1.e4 | 100 | Against the Caro-Kann (Advance, 3.e5) | White | 100 |
| Queen's Gambit Declined | Black vs 1.d4 | 100 | Against the QGD (Exchange Variation) | White | 100 |
| Sicilian Defence (Accelerated Dragon) | Black vs 1.e4 | 93 | Against the Sicilian (Alapin, 2.c3) | White | 100 |

Each book is split into chapters (for example *Two Knights: 4.Ng5 d5* or *Tarrasch main line: 7...Be7*), and every move has a note.

## How it works

- **Read:** step through a line with the buttons or the arrow keys. A green arrow shows your next move, a grey arrow your opponent's.
- **Recite:** the board plays your opponent. You play your moves from memory. A wrong move bounces back; after two misses the book shows the move.
- **Premoves:** in Recite, you can play your next move while your opponent is still replying; it runs the moment their move lands.
- **Seals and ranks:** a line counts as learned after one run with no mistakes. Correct moves earn XP, streaks and seals raise your rank from Visitor to Grandmaster of the Library. Progress is saved in your browser (no account needed).

## Where the lines come from

- The 22 core lines and their notes were written by hand.
- Your opponent's replies follow the named variations in the [Lichess chess-openings list](https://github.com/lichess-org/chess-openings) (CC0), which covers the lines real players reach.
- Your own moves come from the hand-written lines, then the opening's usual system moves (for example Bf4, e3, c3 in the London), and otherwise from Stockfish 19. Every line was checked by Stockfish, and none ends in a position that is bad for you.
- `node tools/check-lines.mjs` checks that every move in `data/*.json` is legal and that every line ends on your move.

## Adding pictures

The site has slots for 25 themed pictures: crests, wax seals, a lamp, textures and so on. It looks complete without them.

1. Give `assets/asset-grid-prompt.json` to an AI image generator. It asks for one square image with a 5 × 5 grid of pictures on white.
2. Save the result, then run:
   ```
   pip install pillow numpy scipy
   python tools/slice_assets.py path/to/grid.png
   ```
   This cuts the grid into `assets/logo.png`, `assets/crest-italian.png`, `assets/seal-learned.png` and the rest, and removes the white backgrounds.
3. Commit the `assets` folder and push.

## Running locally

It's a static site with no build step. Serve the folder with any web server:

```
python -m http.server 8000
```

then open http://localhost:8000. Opening `index.html` straight from disk won't work, because browsers block JavaScript modules and data files on `file://`.

## Credits

- Board: [cm-chessboard](https://github.com/shaack/cm-chessboard) (MIT)
- Chess rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause)
- Pieces: Wikimedia Commons chess pieces (CC BY-SA 3.0), via cm-chessboard
- Opening names: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0)
- Fonts: IM Fell English and Alegreya Sans (SIL Open Font License), via Google Fonts

# Book Moves

A free website for learning chess openings for White and Black. Pick an opening, step through its main lines with a short explanation for every key move, then drill them on the board until the moves come automatically.

**Live site:** https://YOUR-USERNAME.github.io/book-moves/

## Openings

| Opening | For | Lines |
| --- | --- | --- |
| Italian Game | White (1.e4) | 7 |
| London System | White (1.d4) | 5 |
| Caro-Kann Defence | Black vs 1.e4 | 5 |
| Queen's Gambit Declined | Black vs 1.d4 | 5 |

## How it works

- **Learn:** step through each line with the arrow keys or buttons. Arrows show the next move and a note explains the idea.
- **Train:** the board plays your opponent's moves and you find yours. A wrong move bounces back; after two misses you get a hint.
- **Progress:** a line counts as learned after one run without mistakes. Progress is saved in your browser (no account).

## Adding an opening

1. Open `js/openings.js` and add a new course object to `COURSES`, following the existing ones.
2. Write each line in simple PGN, with notes in `{curly braces}` after the move they explain.
3. Check every move is legal: `node tools/check-lines.mjs`

## Running locally

It's a static site with no build step. Serve the folder with any web server, for example:

```
python -m http.server 8000
```

then open http://localhost:8000. (Opening `index.html` directly from disk won't work, because browsers block JavaScript modules on `file://`.)

## Credits

- Board: [cm-chessboard](https://github.com/shaack/cm-chessboard) (MIT)
- Chess rules: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause)
- Pieces: Wikimedia Commons chess pieces (CC BY-SA 3.0), via cm-chessboard

# Line generator

These scripts built the 100 lines in each book. You only need them to add or rebuild lines.

Requirements: Python 3, `pip install chess`, a Stockfish binary, and the Lichess opening list:

```
git clone https://github.com/lichess-org/chess-openings eco
```

Run from this folder:

```
set STOCKFISH=C:\path\to\stockfish.exe      (Windows; on Mac/Linux: export STOCKFISH=/path/to/stockfish)
python build_lines.py italian 100           # writes out-italian.json (takes about 15 minutes)
python trim_lines.py                         # cuts back any line that ends badly for you
python chapters.py italian                   # sorts into chapters, writes ../../data/italian.json
python renote.py                             # rewrites the automatic notes (all books, or name some)
python append_sicilian.py                    # refreshes the Italian book's Sicilian chapter
node ../check-lines.mjs                      # checks every move is legal (run from the site folder)
```

- `hand.json` holds the hand-written lines and notes. Their moves and notes always win.
- The chapter outline for each book is the `CHAPTERS` list at the top of `chapters.py`.
- `trim_lines.py` works on every `out-<id>.json` it finds in this folder.

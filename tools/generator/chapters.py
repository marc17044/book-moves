"""Sort generated lines into hand-named chapters (by move prefix) and write site/data/<id>.json."""
import chess, chess.pgn, csv, glob, io, json, sys

ECO_NAME = {}
for f in sorted(glob.glob("eco/?.tsv")):
    for row in csv.DictReader(open(f), delimiter="\t"):
        g = chess.pgn.read_game(io.StringIO(row["pgn"]))
        b = g.board()
        for mv in g.mainline_moves():
            b.push(mv)
        k = b.epd()
        if k not in ECO_NAME or len(row["name"]) < len(ECO_NAME[k]):
            ECO_NAME[k] = row["name"]

# (chapter name, [move prefixes]) in book order. A line goes to the chapter with the longest matching prefix.
CHAPTERS = {
    "italian": [
        ("Pianissimo with ...d6: Black castles", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O"]),
        ("Pianissimo with ...d6: ...a6 first", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6"]),
        ("Pianissimo with ...d6: ...h6, ...a5 and ...Bb6", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6"]),
        ("Giuoco Pianissimo: Black castles early", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 O-O"]),
        ("Giuoco Pianissimo: ...a6 and ...Ba7", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 a6"]),
        ("Giuoco Pianissimo: other fifth moves", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6"]),
        ("Giuoco Piano: 4...Qe7", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Qe7"]),
        ("Giuoco Piano: 4...d6", ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3 d6"]),
        ("Giuoco Piano: other fourth moves", ["e4 e5 Nf3 Nc6 Bc4 Bc5"]),
        ("Two Knights: 4.Ng5 d5", ["e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5"]),
        ("Two Knights: the Traxler, 4...Bc5", ["e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5"]),
        ("Two Knights: other fourth moves", ["e4 e5 Nf3 Nc6 Bc4 Nf6"]),
        ("Hungarian Defence: 3...Be7", ["e4 e5 Nf3 Nc6 Bc4 Be7"]),
        ("Blackburne Shilling Gambit: 3...Nd4", ["e4 e5 Nf3 Nc6 Bc4 Nd4"]),
        ("Other third moves", ["e4 e5 Nf3 Nc6 Bc4"]),
    ],
    "london": [
        ("Against 1...d5 and ...Nf6", ["d4 d5 Bf4 Nf6"]),
        ("Against 1...d5 and ...c5", ["d4 d5 Bf4 c5"]),
        ("Against the mirror: 2...Bf5", ["d4 d5 Bf4 Bf5"]),
        ("Against 1...d5: other second moves", ["d4 d5"]),
        ("Against 1...Nf6 and ...e6", ["d4 Nf6 Bf4 e6"]),
        ("Against 1...Nf6 and ...d5", ["d4 Nf6 Bf4 d5"]),
        ("Against 1...Nf6, ...c5 and ...d5", ["d4 Nf6 Bf4 c5 e3 d5"]),
        ("Against 1...Nf6, ...c5 and ...g6", ["d4 Nf6 Bf4 c5 e3 g6"]),
        ("Against 1...Nf6 and ...c5: other tries", ["d4 Nf6 Bf4 c5"]),
        ("King's Indian set-up: Black plays ...d6", ["d4 Nf6 Bf4 g6 e3 Bg7 Nf3 d6"]),
        ("King's Indian set-up: Black castles first", ["d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O"]),
        ("King's Indian set-up: other tries", ["d4 Nf6 Bf4 g6", "d4 g6"]),
        ("Against 1...Nf6: other second moves", ["d4 Nf6"]),
        ("Against the Dutch: 1...f5", ["d4 f5"]),
        ("Against the Benoni: 1...c5", ["d4 c5"]),
        ("Against 1...e6 and 1...d6", ["d4 e6", "d4 d6"]),
        ("Rare first moves", ["d4"]),
    ],
    "caro-kann": [
        ("Classical: 3.Nc3 dxe4", ["e4 c6 d4 d5 Nc3"]),
        ("Classical: 3.Nd2 dxe4", ["e4 c6 d4 d5 Nd2"]),
        ("Advance Variation: 3.e5", ["e4 c6 d4 d5 e5"]),
        ("Panov Attack: 3.exd5 and 4.c4", ["e4 c6 d4 d5 exd5 cxd5 c4"]),
        ("Exchange Variation: 3.exd5", ["e4 c6 d4 d5 exd5"]),
        ("Fantasy Variation: 3.f3", ["e4 c6 d4 d5 f3"]),
        ("Third-move sidelines", ["e4 c6 d4 d5"]),
        ("Two Knights: 2.Nc3 and 3.Nf3", ["e4 c6 Nc3 d5 Nf3"]),
        ("2.Nc3 sidelines", ["e4 c6 Nc3"]),
        ("King's Indian set-ups: 2.Nf3 and 2.d3", ["e4 c6 Nf3", "e4 c6 d3"]),
        ("Accelerated Panov: 2.c4", ["e4 c6 c4"]),
        ("Rare second moves", ["e4 c6"]),
    ],
    "qgd": [
        ("Main line: 4.Bg5", ["d4 d5 c4 e6 Nc3 Nf6 Bg5"]),
        ("Exchange Variation: 4.cxd5", ["d4 d5 c4 e6 Nc3 Nf6 cxd5"]),
        ("3.Nf3 and 4.Nc3", ["d4 d5 c4 e6 Nc3 Nf6 Nf3", "d4 d5 c4 e6 Nf3 Nf6 Nc3"]),
        ("The Bf4 line: 4.Bf4", ["d4 d5 c4 e6 Nc3 Nf6 Bf4"]),
        ("Catalan: g3 and Bg2", ["d4 d5 c4 e6 g3", "d4 d5 c4 e6 Nf3 Nf6 g3"]),
        ("Other third and fourth moves", ["d4 d5 c4 e6"]),
        ("Against the London and Colle: 2.Nf3 or 2.Bf4", ["d4 d5 Nf3", "d4 d5 Bf4"]),
        ("Blackmar-Diemer Gambit: 2.e4", ["d4 d5 e4"]),
        ("Veresov and Jobava: 2.Nc3", ["d4 d5 Nc3"]),
        ("Rare second moves", ["d4 d5"]),
    ],
}
FAMILIES = ["Italian Game", "Queen's Pawn Game", "Indian Defense", "Caro-Kann Defense", "Queen's Gambit Declined", "London System"]

cid = sys.argv[1]
src = sys.argv[2] if len(sys.argv) > 2 else f"out-{cid}.json"
lines = json.load(open(src))
chap = CHAPTERS[cid]


def clean(name):
    for fam in FAMILIES:
        if name.startswith(fam + ": "):
            return name[len(fam) + 2:]
    return name


def deepest_name(moves):
    b = chess.Board()
    best = None
    for m in moves:
        b.push_san(m["san"])
        best = ECO_NAME.get(b.epd(), best)
    return clean(best) if best else None


PIECE = {chess.PAWN: "pawn", chess.KNIGHT: "knight", chess.BISHOP: "bishop", chess.ROOK: "rook", chess.QUEEN: "queen", chess.KING: "king"}
ME = chess.WHITE if cid in ("italian", "london") else chess.BLACK
KEEP_OUT = {"h3": "g4", "a3": "b4", "h6": "g5", "a6": "b5"}


def quiet_note(b, mv):
    """A plain description for moves the generator left without a note."""
    me = b.turn == ME
    who = "You" if me else ("White" if b.turn == chess.WHITE else "Black")
    s = "" if me else "s"
    p = b.piece_at(mv.from_square)
    sq = chess.square_name(mv.to_square)
    f = chess.square_file(mv.to_square)
    san = b.san(mv)
    b2 = b.copy(); b2.push(mv)
    if p.piece_type == chess.ROOK:
        own = any(b.piece_at(chess.square(f, r)) == chess.Piece(chess.PAWN, b.turn) for r in range(8))
        opp = any(b.piece_at(chess.square(f, r)) == chess.Piece(chess.PAWN, not b.turn) for r in range(8))
        kind = "the open " if not own and not opp else "the half-open " if not own else "the "
        return f"{who} bring{s} the rook to {kind}{'abcdefgh'[f]}-file."
    if p.piece_type == chess.PAWN:
        if san in KEEP_OUT:
            return f"{who} play{s} {san}, keeping enemy pieces off {KEEP_OUT[san]}."
        guarded = [chess.square_name(t) for t in b2.attacks(mv.to_square) if b2.piece_at(t) and b2.piece_at(t).color == b.turn]
        if guarded:
            return f"{who} play{s} {san}, supporting the piece on {guarded[0]}." if b2.piece_at(chess.parse_square(guarded[0])).piece_type != chess.PAWN else f"{who} play{s} {san}, protecting the pawn on {guarded[0]}."
        if san in ("e3", "e6", "d3", "d6", "c3", "c6"):
            return f"{who} play{s} {san}: a solid pawn move that opens a path for the bishop and supports the centre."
        return f"{who} play{s} {san}, gaining space on the {'abcdefgh'[f]}-file."
    if p.piece_type == chess.QUEEN:
        return f"{who} bring{s} the queen to {sq}."
    if p.piece_type == chess.KING:
        return f"{who} move{s} the king to {sq}."
    return f"{who} move{s} the {PIECE[p.piece_type]} to {sq}."


import re
def fill_notes(moves):
    b = chess.Board()
    prev_capture = False
    for m in moves:
        mv = b.parse_san(m["san"])
        if not prev_capture and re.search(r"recaptures? on", m.get("note", "")):
            cap = b.piece_at(mv.to_square)
            name = PIECE[cap.piece_type] if cap else "pawn"
            m["note"] = re.sub(r"(You|White|Black) recapture(s?) on ([a-h][1-8])", lambda g: f"{g.group(1)} take{g.group(2)} the {name} on {g.group(3)}", m["note"])
        prev_capture = b.is_capture(mv)
        if not m.get("note", "").strip():
            m["note"] = quiet_note(b, mv)
        elif m["note"].strip().startswith(("The position is", "You are", "You have", "Your opponent is", "This is a sharp")):
            m["note"] = quiet_note(b, mv) + " " + m["note"].strip()
        b.push(mv)
    return moves


for l in lines:
    fill_notes(l["moves"])

buckets = {name: [] for name, _ in chap}
for l in lines:
    seq = " ".join(m["san"] for m in l["moves"]) + " "
    best = None
    for name, prefixes in chap:
        for p in prefixes:
            if seq.startswith(p + " ") and (best is None or len(p) > best[1]):
                best = (name, len(p))
    if best is None:
        raise SystemExit(f"no chapter for {seq}")
    buckets[best[0]].append(l)

out = []
print(cid)
for name, _ in chap:
    ls = buckets[name]
    if not ls:
        continue
    print(f"  {len(ls):3d}  {name}")
    for l in ls:
        out.append({"chapter": name, "name": deepest_name(l["moves"]) or "Main line", "moves": l["moves"], "eval": l["eval"]})

json.dump(out, open(f"../../data/{cid}.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(f"  = {len(out)} lines")

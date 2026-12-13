"""Rewrite the auto-generated notes in site/data/*.json with clearer, board-based descriptions.
Hand-written notes (from hand.json) are kept exactly."""
import chess, chess.pgn, csv, glob, io, json, re

PIECE = {chess.PAWN: "pawn", chess.KNIGHT: "knight", chess.BISHOP: "bishop", chess.ROOK: "rook", chess.QUEEN: "queen", chess.KING: "king"}
VAL = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 100}
CENTRE = {chess.D4, chess.E4, chess.D5, chess.E5}
WIDE_CENTRE = {chess.parse_square(s) for s in "c3 d3 e3 f3 c4 d4 e4 f4 c5 d5 e5 f5 c6 d6 e6 f6".split()}
ME = {"italian": chess.WHITE, "london": chess.WHITE, "caro-kann": chess.BLACK, "qgd": chess.BLACK, "sicilian": chess.BLACK,
      "counter-italian": chess.BLACK, "counter-london": chess.BLACK, "counter-caro-kann": chess.WHITE, "counter-qgd": chess.WHITE, "counter-sicilian": chess.WHITE}
ENDINGS = ("You are winning.", "You have a clear advantage.", "You are slightly better.",
           "The position is roughly equal and full of play.",
           "Your opponent is slightly better here, but the position is solid and playable.",
           "This is a sharp position: know these moves well.")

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

hand = json.load(open("hand.json"))
HAND = {}
for cid, ls in hand.items():
    for ln in ls:
        b = chess.Board()
        for m in ln["moves"]:
            mv = b.parse_san(m["san"])
            if m.get("note"):
                HAND[(cid, b.epd(), mv.uci())] = m["note"]
            b.push(mv)


def sq(s):
    return chess.square_name(s)


def side_word(f):
    return "queenside" if f <= 2 else "kingside" if f >= 5 else "centre"


def describe(b, mv, prev, me_color):
    me = b.turn == me_color
    who = "You" if me else ("White" if b.turn == chess.WHITE else "Black")
    s = "" if me else "s"
    p = b.piece_at(mv.from_square)
    to = mv.to_square
    name = PIECE[p.piece_type]
    b2 = b.copy(); b2.push(mv)
    them = not b.turn
    enemy_king = b2.king(them)
    fwd = 1 if b.turn == chess.WHITE else -1
    dr = (chess.square_rank(to) - chess.square_rank(mv.from_square)) * fwd

    if b.is_castling(mv):
        wing = "kingside" if chess.square_file(to) == 6 else "queenside"
        return f"{who} castle{s} {wing}: the king is safe and the rook comes towards the centre."

    parts = []
    if b.is_capture(mv):
        cap = b.piece_at(to) or chess.Piece(chess.PAWN, them)
        if prev is not None and b.is_capture(prev) if False else False:
            pass
        recapture = prev is not None and prev.to_square == to and b.move_stack and True
        # was the previous move itself a capture on this square?
        bb = b.copy(); last = bb.pop() if bb.move_stack else None
        if last is not None and last.to_square == to and bb.is_capture(last):
            parts.append(f"{who} recapture{s} on {sq(to)}, keeping the material level")
        else:
            defended = bool(b2.attackers(them, to))
            if not defended:
                parts.append(f"{who} win{s} the {PIECE[cap.piece_type]} on {sq(to)}")
            elif VAL[cap.piece_type] > VAL[p.piece_type]:
                parts.append(f"{who} take{s} the {PIECE[cap.piece_type]} on {sq(to)} with the {name}, a good trade")
            elif cap.piece_type == p.piece_type:
                parts.append(f"{who} trade{s} {name}s on {sq(to)}")
            elif VAL[cap.piece_type] == VAL[p.piece_type]:
                parts.append(f"{who} give{s} the {name} for the {PIECE[cap.piece_type]} on {sq(to)}")
            else:
                parts.append(f"{who} take{s} on {sq(to)}")
    elif p.piece_type == chess.PAWN:
        san = b.san(mv)
        keep = {"h3": "g4", "a3": "b4", "h6": "g5", "a6": "b5"}.get(san)
        hit = [t for t in b2.attacks(to) if b2.piece_at(t) and b2.piece_at(t).color == them and b2.piece_at(t).piece_type != chess.PAWN]
        guards = [t for t in b2.attacks(to) if b2.piece_at(t) and b2.piece_at(t).color == b.turn and b2.piece_at(t).piece_type != chess.PAWN]
        if hit:
            t = hit[0]
            parts.append(f"{who} push{'' if me else 'es'} the pawn to {sq(to)}, attacking the {PIECE[b2.piece_at(t).piece_type]} on {sq(t)}")
        elif to in CENTRE:
            parts.append(f"{who} put{s} a pawn on {sq(to)}, claiming the centre")
        elif keep:
            luft = ", and the king gets an escape square" if san[0] == "h" else ""
            parts.append(f"{who} play{s} {san}: enemy pieces can't use {keep}{luft}")
        elif guards:
            t = guards[0]
            parts.append(f"{who} play{s} {san}, protecting the {PIECE[b2.piece_at(t).piece_type]} on {sq(t)}")
        elif san in ("c3", "c6", "d3", "d6", "e3", "e6"):
            opened = "bishop" if san[0] in "de" else "queen"
            parts.append(f"{who} play{s} {san}: a solid pawn move that supports the centre and opens a path for the {opened}")
        elif abs(chess.square_rank(to) - chess.square_rank(mv.from_square)) == 2 or dr > 0:
            parts.append(f"{who} play{s} {san}, gaining space on the {side_word(chess.square_file(to))}")
        else:
            parts.append(f"{who} play{s} {san}")
    else:
        from_back = chess.square_rank(mv.from_square) == (0 if b.turn == chess.WHITE else 7)
        if p.piece_type in (chess.KNIGHT, chess.BISHOP) and from_back:
            verb = f"develop{s} the {name} to {sq(to)}"
        elif dr < 0:
            verb = f"retreat{s} the {name} to {sq(to)}"
        elif p.piece_type == chess.ROOK:
            f = chess.square_file(to)
            own = any(b.piece_at(chess.square(f, r)) == chess.Piece(chess.PAWN, b.turn) for r in range(8))
            opp = any(b.piece_at(chess.square(f, r)) == chess.Piece(chess.PAWN, them) for r in range(8))
            kind = "the open" if not own and not opp else "the half-open" if not own else "the"
            verb = f"bring{s} the rook to {kind} {'abcdefgh'[f]}-file"
        elif p.piece_type == chess.QUEEN:
            verb = f"bring{s} the queen to {sq(to)}"
        elif p.piece_type == chess.KING:
            verb = f"move{s} the king to {sq(to)}"
        else:
            verb = f"move{s} the {name} to {sq(to)}"
        parts.append(f"{who} {verb}")
        # what the piece now does
        if p.piece_type == chess.KNIGHT and to in WIDE_CENTRE and dr >= 0 and not from_back:
            parts.append("where it controls central squares")
        if p.piece_type == chess.BISHOP:
            targets = [t for t in b2.attacks(to) if t in (chess.F2, chess.F7) and b2.piece_at(t) and b2.piece_at(t).color == them]
            if targets:
                parts.append(f"aiming at {sq(targets[0])}, the weak square next to the king")
            elif enemy_king is not None and any(chess.square_distance(t, enemy_king) <= 1 for t in b2.attacks(to)):
                parts.append("pointing at the enemy king")

    # threats created (non-captures): more valuable or undefended enemy pieces
    if not b.is_capture(mv) and p.piece_type != chess.PAWN:
        th = []
        for t in b2.attacks(to):
            q = b2.piece_at(t)
            if q and q.color == them and q.piece_type != chess.KING:
                if VAL[q.piece_type] > VAL[p.piece_type] or not b2.attackers(them, t):
                    th.append(f"the {PIECE[q.piece_type]} on {sq(t)}")
        if th:
            parts.append("attacking " + " and ".join(th[:2]))
    if b2.is_check():
        parts.append("with check")
    text = parts[0] + ("" if len(parts) == 1 else ", " + ", ".join(parts[1:])) + "."
    return text[0].upper() + text[1:]


import os, sys
for cid in (sys.argv[1:] or list(ME)):
    path = f"../../data/{cid}.json"
    if not os.path.exists(path):
        continue
    lines = json.load(open(path))
    changed = 0
    for ln in lines:
        b = chess.Board()
        last_name = None
        prev = None
        for i, m in enumerate(ln["moves"]):
            mv = b.parse_san(m["san"])
            key = (cid, b.epd(), mv.uci())
            b2 = b.copy(); b2.push(mv)
            nm = ECO_NAME.get(b2.epd())
            old = m["note"]
            if key in HAND:
                new = HAND[key]
            else:
                new = describe(b, mv, prev, ME[cid])
                if nm and nm != last_name:
                    new = f"This is the {nm}. " + new
                if "This punishes the last move." in old:
                    new = "This punishes your opponent's mistake. " + new
                if "This is a mistake; look for the reply that punishes it." in old:
                    new += " This is a mistake: look for the reply that punishes it."
            if i == len(ln["moves"]) - 1:
                for e in ENDINGS:
                    if e in old and e not in new:
                        new = new + " " + e
            if nm:
                last_name = nm
            if new != old:
                changed += 1
            m["note"] = new
            prev = mv
            b.push(mv)
    json.dump(lines, open(path, "w"), separators=(",", ":"), ensure_ascii=False)
    print(cid, "notes rewritten:", changed)

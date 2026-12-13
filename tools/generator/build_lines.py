import os
"""Build ~100-line repertoires.

Opponent replies come from Lichess's chess-openings list of named variations (CC0),
our own moves from hand-written lines first, then preferred "system" moves when the
engine agrees, else Stockfish's choice. Leaves are extended with engine play.
"""
import chess, chess.engine, chess.pgn, csv, glob, heapq, io, json, sys, itertools
from collections import defaultdict

DEPTH = 14
TARGET = int(sys.argv[2]) if len(sys.argv) > 2 else 100
MIN_PLY = 16          # lines shorter than this get extended
MAX_PLY = 30
EXPAND_MAX_PLY = 24   # don't branch deeper than this

COURSES = {
    "italian": dict(color=chess.WHITE, root="e4 e5 Nf3 Nc6 Bc4",
                    prefer="c3 d3 O-O Re1 h3 Nbd2 Bb3 Nf1 Ng3 Bc2 Bg5 Nxd4 Be3", tol=20),
    "london": dict(color=chess.WHITE, root="d4",
                   prefer="Bf4 e3 Nf3 c3 Nbd2 Bd3 h3 O-O Bg3 Ngf3 Nd2 Be2 Qc2 Ne5 Bh2", tol=55),
    "caro-kann": dict(color=chess.BLACK, root="e4 c6",
                      prefer="d5 Bf5 e6 Nd7 Ngf6 c5 Nf6 Bg4 Bg6 Be7 Bd6 O-O Nc6 dxe4 Qb6 Qc7 Ne7 h6 cxd5"),
    "qgd": dict(color=chess.BLACK, root="d4 d5",
                prefer="e6 Nf6 Be7 O-O Nbd7 c6 c5 h6 b6 Bb7 dxc4 Bd6 exd5 Nc6 a6 Re8 Nf8"),
    "counter-italian": dict(color=chess.BLACK, root="e4 e5 Nf3 Nc6 Bc4 Bc5",
                            prefer="Nf6 d6 a6 Ba7 O-O h6 Be6 Re8 Bb6 Ne7 Bxb4 Ba5", tol=25),
    "counter-london": dict(color=chess.BLACK, root="d4 d5 Bf4 c5",
                           prefer="Nc6 Nf6 Qb6 e6 c4 Bf5 Bd6 cxd4 Be7 O-O", tol=25),
    "counter-caro-kann": dict(color=chess.WHITE, root="e4 c6 d4 d5 e5",
                              prefer="Nf3 Be2 O-O c3 Be3 Nbd2 c4 Nxd4 dxc5 Bd3", tol=25,
                              bias={"e4 c6 d4 d5 e5|Bf5": 7.0, "e4 c6 d4 d5 e5|c5": 0.25},
                              engine_branch=3, engine_tol=60),
    "counter-qgd": dict(color=chess.WHITE, root="d4 d5 c4 e6",
                        prefer="Nc3 cxd5 Bg5 e3 Bd3 Qc2 Nf3 O-O Rab1 b4 Nge2", tol=25),
    "sicilian": dict(color=chess.BLACK, root="e4 c5",
                     prefer="Nc6 g6 Bg7 cxd4 Nf6 d6 O-O Nxd4 Bd7 a5 Qa5 Rc8", tol=45),
    "counter-sicilian": dict(color=chess.WHITE, root="e4 c5 c3",
                             prefer="d4 Nf3 Be2 Bd3 O-O cxd4 Be3 Nc3 Bc4 exd5 e5", tol=30),
}

cid = sys.argv[1]
cfg = COURSES[cid]
ME = cfg["color"]
PREFER = cfg["prefer"].split()
PTOL = cfg.get("tol", 20)

def key(b):
    return b.epd()

# ---------- ECO index ----------
children = defaultdict(lambda: defaultdict(int))  # key -> uci -> count of named lines through it
name_at = {}
for f in sorted(glob.glob("eco/?.tsv")):
    for row in csv.DictReader(open(f), delimiter="\t"):
        g = chess.pgn.read_game(io.StringIO(row["pgn"]))
        b = g.board()
        for mv in g.mainline_moves():
            children[key(b)][mv.uci()] += 1
            b.push(mv)
        k = key(b)
        if k not in name_at or len(row["name"]) < len(name_at[k]):
            name_at[k] = row["name"]

# ---------- hand-written lines ----------
hand = json.load(open("hand.json"))[cid]
hand_my = {}       # key -> uci (our repertoire choice)
hand_opp = defaultdict(set)
hand_note = {}     # (key, uci) -> note
for ln in hand:
    b = chess.Board()
    for m in ln["moves"]:
        mv = b.parse_san(m["san"])
        k = key(b)
        if b.turn == ME:
            hand_my[k] = mv.uci()
        else:
            hand_opp[k].add(mv.uci())
        if m.get("note"):
            hand_note[(k, mv.uci())] = m["note"]
        b.push(mv)

# ---------- engine ----------
eng = chess.engine.SimpleEngine.popen_uci([os.environ.get("STOCKFISH", "stockfish")])
cache = {}
def analyse(b):
    k = b.fen()
    if k not in cache:
        r = eng.analyse(b, chess.engine.Limit(depth=DEPTH), multipv=4)
        cache[k] = [(x["pv"][0], x["score"].pov(b.turn).score(mate_score=10000)) for x in r if "pv" in x]
    return cache[k]

def my_move(b, opp_blundered=False):
    k = key(b)
    if k in hand_my:
        return chess.Move.from_uci(hand_my[k])
    cands = analyse(b)
    best = cands[0][1]
    tol = 15 if opp_blundered else 35
    ok = [(m, s) for m, s in cands if s >= best - tol]
    eco = children.get(k, {})
    # preferred system moves, then book moves, then engine best
    if not opp_blundered:
        wide = [(m, s) for m, s in cands if s >= best - PTOL]
        pref = [(PREFER.index(b.san(m)), m) for m, s in wide if b.san(m) in PREFER]
        if pref:
            return min(pref, key=lambda t: t[0])[1]
    book = sorted([(eco.get(m.uci(), 0), s, m) for m, s in ok if eco.get(m.uci(), 0) > 0], key=lambda t: (-t[0], -t[1]))
    if book:
        return book[0][2]
    return cands[0][0]

# optional per-course weighting of an opponent's move at a given position: "moves|san": factor
BIAS = {}
for path, f in cfg.get("bias", {}).items():
    seq, san = path.split("|")
    bb = chess.Board()
    for t in seq.split():
        bb.push_san(t)
    BIAS[(key(bb), bb.parse_san(san).uci())] = f

def opp_candidates(b):
    k = key(b)
    eco = children.get(k, {})
    c = {u: n + 0.5 for u, n in eco.items()}
    for u in hand_opp.get(k, ()):
        c[u] = c.get(u, 0) + 8
    for u in list(c):
        c[u] *= BIAS.get((k, u), 1.0)
    if not c:  # out of book: the engine's most sensible moves
        an = analyse(b)
        best = an[0][1]
        nb, tol = cfg.get("engine_branch", 2), cfg.get("engine_tol", 40)
        for i, (m, s) in enumerate(an[:nb]):
            if s >= best - tol:
                c[m.uci()] = [0.6, 0.25, 0.15][i] if i < 3 else 0.1
    items = sorted(c.items(), key=lambda t: -t[1])[:5]
    tot = sum(v for _, v in items)
    return [(chess.Move.from_uci(u), v / tot) for u, v in items]

# ---------- best-first expansion ----------
root = chess.Board()
root_moves = []
for s in cfg["root"].split():
    mv = root.parse_san(s); root_moves.append(mv); root.push(mv)
if root.turn == ME:
    mv = my_move(root); root_moves.append(mv); root.push(mv)

counter = itertools.count()
# leaf: (neg weight, tie, moves list) -- position has opponent to move
leaves = [(-1.0, next(counter), list(root_moves))]
final = []
while leaves and len(leaves) + len(final) < TARGET:
    w, _, moves = heapq.heappop(leaves)
    b = chess.Board()
    for m in moves: b.push(m)
    if len(moves) >= EXPAND_MAX_PLY or b.is_game_over():
        final.append((w, moves)); continue
    cands = opp_candidates(b)
    added = 0
    for om, share in cands:
        if len(leaves) + len(final) + added >= TARGET + 1 and added > 0:
            break
        b2 = b.copy(); before = analyse(b2)[0][1]
        b2.push(om)
        if b2.is_game_over():
            continue
        after = -analyse(b2)[0][1]  # from opponent's pov
        blunder = before - after >= 120
        um = my_move(b2, blunder)
        heapq.heappush(leaves, (w * share, next(counter), moves + [om, um]))
        added += 1
    sys.stderr.write(f"\r{cid}: {len(leaves)+len(final)} lines, depth {len(moves)}   ")
final += [(w, m) for w, m, *_ in [(l[0], l[2]) for l in leaves]]

# ---------- extend short lines ----------
def extend(moves):
    b = chess.Board()
    for m in moves: b.push(m)
    in_book_until = len(moves)
    while (len(moves) < MIN_PLY or b.turn == ME or key(b) in children) and len(moves) < MAX_PLY and not b.is_game_over():
        if b.turn == ME:
            m = my_move(b)
        else:
            eco = children.get(key(b), {})
            m = chess.Move.from_uci(max(eco, key=eco.get)) if eco else analyse(b)[0][0]
        moves = moves + [m]; b.push(m)
    if b.turn != ME and len(moves) and chess.Board().is_valid():
        pass
    # must end on our move
    if b.turn == ME:
        m = my_move(b); moves = moves + [m]
    return moves

lines = [extend(m) for _, m in sorted(final, key=lambda t: t[0])]

# ---------- notes ----------
PIECE = {chess.PAWN: "pawn", chess.KNIGHT: "knight", chess.BISHOP: "bishop", chess.ROOK: "rook", chess.QUEEN: "queen", chess.KING: "king"}
VAL = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 100}
SIDE = {chess.WHITE: "White", chess.BLACK: "Black"}

def auto_note(b, mv, prev_move, last_name, is_me, opp_blundered, my_mistake_next):
    parts = []
    k_after = None
    piece = b.piece_at(mv.from_square)
    san = b.san(mv)
    who = "You" if is_me else SIDE[b.turn]
    sq = chess.square_name(mv.to_square)
    if b.is_castling(mv):
        parts.append(f"{who} castle{'' if is_me else 's'}: the king is safe and the rook joins the game")
    elif b.is_capture(mv):
        cap = b.piece_at(mv.to_square)
        capname = PIECE[cap.piece_type] if cap else "pawn"
        if prev_move is not None and prev_move.to_square == mv.to_square:
            parts.append(f"{who} recapture{'' if is_me else 's'} on {sq}")
        else:
            parts.append(f"{who} take{'' if is_me else 's'} the {capname} on {sq}")
    elif piece.piece_type in (chess.KNIGHT, chess.BISHOP) and chess.square_rank(mv.from_square) in (0, 7):
        parts.append(f"{who} develop{'' if is_me else 's'} the {PIECE[piece.piece_type]} to {sq}")
    elif piece.piece_type == chess.PAWN and sq in ("d4", "e4", "d5", "e5", "c4", "c5", "f4", "f5"):
        parts.append(f"{who} claim{'' if is_me else 's'} space in the centre with the {sq[0]}-pawn")
    b2 = b.copy(); b2.push(mv)
    # threats made by the moved piece
    threats = []
    for t in b2.attacks(mv.to_square):
        p = b2.piece_at(t)
        if p and p.color != piece.color and p.piece_type != chess.KING:
            defended = bool(b2.attackers(p.color, t))
            if VAL[p.piece_type] > VAL[piece.piece_type] or not defended:
                threats.append(f"the {PIECE[p.piece_type]} on {chess.square_name(t)}")
    if b2.is_check():
        parts.append("with check" if parts else f"{who} give{'' if is_me else 's'} check")
    elif threats:
        parts.append(("attacking " if parts else f"{who} attack{'' if is_me else 's'} ") + " and ".join(threats[:2]))
    text = ""
    if parts:
        text = parts[0] + ((", " + ", ".join(parts[1:])) if len(parts) > 1 else "") + "."
        text = text[0].upper() + text[1:]
    name = name_at.get(key(b2))
    if name and name != last_name:
        text = (f"This is the {name}. " + text).strip()
    if opp_blundered and is_me:
        text = ("This punishes the last move. " + text).strip()
    if not is_me and my_mistake_next:
        text = (text + " This is a mistake; look for the reply that punishes it.").strip()
    return text, (name or last_name)

def describe_eval(cp):
    # cp from our pov
    if cp is None: return ""
    if cp >= 300: return "You are winning."
    if cp >= 120: return "You have a clear advantage."
    if cp >= 40: return "You are slightly better."
    if cp > -40: return "The position is roughly equal and full of play."
    if cp > -120: return "Your opponent is slightly better here, but the position is solid and playable."
    return "This is a sharp position: know these moves well."

out = []
for moves in lines:
    b = chess.Board()
    seq = []
    last_name = None
    prev = None
    deepest = None
    for i, mv in enumerate(moves):
        is_me = b.turn == ME
        k = key(b)
        opp_blunder_flag = False
        my_flag = False
        if not is_me:
            before = analyse(b)[0][1]
            b3 = b.copy(); b3.push(mv)
            after = -analyse(b3)[0][1] if not b3.is_game_over() else before
            my_flag = before - after >= 120
        else:
            opp_blunder_flag = seq and seq[-1].get("_blunder", False)
        if (k, mv.uci()) in hand_note:
            note = hand_note[(k, mv.uci())]
            b2 = b.copy(); b2.push(mv)
            nm = name_at.get(key(b2))
            if nm: last_name = nm
        else:
            note, last_name = auto_note(b, mv, prev, last_name, is_me, opp_blunder_flag, my_flag)
        if last_name: deepest = last_name
        entry = {"san": b.san(mv), "note": note}
        if my_flag: entry["_blunder"] = True
        seq.append(entry)
        prev = mv
        b.push(mv)
    endtxt = describe_eval(-analyse(b)[0][1] if not b.is_game_over() else 0)
    seq[-1]["note"] = (seq[-1]["note"] + " " + endtxt).strip()
    for e in seq:
        e.pop("_blunder", None)
    fam, _, var = (deepest or "").partition(":")
    chapter = var.split(",")[0].strip() or fam.strip() or "Main lines"
    out.append({"chapter": chapter, "name": (var.strip() or fam.strip() or "Main line"), "moves": seq,
                "eval": -analyse(b)[0][1] if not b.is_game_over() else 0})

# order: by chapter (popularity of first appearance), keep order of weight inside
order = []
for ln in out:
    if ln["chapter"] not in order: order.append(ln["chapter"])
out.sort(key=lambda l: order.index(l["chapter"]))
json.dump(out, open(f"out-{cid}.json", "w"), indent=0)
eng.quit()
print(f"\n{cid}: {len(out)} lines, chapters: {order}", file=sys.stderr)

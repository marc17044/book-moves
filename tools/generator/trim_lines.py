import os
import json, chess, chess.engine, sys
eng = chess.engine.SimpleEngine.popen_uci([os.environ.get("STOCKFISH", "stockfish")])
for cid, me in [("london", chess.WHITE), ("caro-kann", chess.BLACK), ("qgd", chess.BLACK), ("italian", chess.WHITE), ("sicilian", chess.BLACK),
                ("counter-italian", chess.BLACK), ("counter-london", chess.BLACK), ("counter-caro-kann", chess.WHITE), ("counter-qgd", chess.WHITE), ("counter-sicilian", chess.WHITE)]:
    L = json.load(open(f"out-{cid}.json")); seen = {" ".join(m["san"] for m in l["moves"]) for l in L}; out = []
    for l in L:
        if l["eval"] >= -60:
            out.append(l); continue
        b = chess.Board(); best = None
        for i, m in enumerate(l["moves"]):
            b.push_san(m["san"])
            if b.turn != me and i >= 9:  # just after our move
                sc = eng.analyse(b, chess.engine.Limit(depth=16))["score"].pov(me).score(mate_score=10000)
                if sc >= -35: best = (i + 1, sc)
        if best:
            nm = l["moves"][:best[0]]; key = " ".join(m["san"] for m in nm)
            if key not in seen:
                nm[-1]["note"] = nm[-1]["note"].split(" The position")[0].split(" Your opponent is")[0] + " The position is roughly equal and full of play."
                out.append(dict(l, moves=nm, eval=best[1])); seen.add(key)
                print(cid, "trimmed to", key, best[1]); continue
        print(cid, "dropped", " ".join(m["san"] for m in l["moves"]))
    json.dump(out, open(f"out-{cid}.json", "w"))
eng.quit()

"""Give the Italian book a chapter for when Black answers 1.e4 with the Sicilian (1...c5).
It borrows lines from the Against the Sicilian book (the Alapin, 2.c3). Safe to run again."""
import json
CH = "If Black plays the Sicilian: 2.c3"
ital = json.load(open("../../data/italian.json"))
ital = [l for l in ital if l["chapter"] != CH]
sic = json.load(open("../../data/counter-sicilian.json"))
picked, per = [], {}
for l in sic:
    per.setdefault(l["chapter"], []).append(l)
for ch, ls in per.items():
    take = 2 if len(ls) >= 10 else 1
    picked += ls[:take]
first = picked[0]["moves"]
first[2]["note"] = ("Black has answered 1.e4 with the Sicilian, so the Italian is off the table. "
                    "Play 2.c3, the Alapin: it prepares d4 and builds the same kind of centre you aim for in the Italian. "
                    + first[2]["note"])
for l in picked:
    name = l["chapter"]
    ital.append({"chapter": CH, "name": name, "moves": l["moves"], "eval": l.get("eval", 0)})
json.dump(ital, open("../../data/italian.json", "w"), separators=(",", ":"), ensure_ascii=False)
print("Italian book:", len(ital), "lines,", len(picked), "in the Sicilian chapter")

"""Update data/tree-deck.json from the 'Online deck' tab of the working spreadsheet.

Claude reads the tab (A1:Q53) and saves what it read as JSON: {"rows": {"1": [...headers], "2": [...], ...}},
the shape the Sheets reader returns, or a CSV export of the tab. Then:

    python3 scripts/sync_deck_sheet.py online-deck.json      (or online-deck.csv)

Cards are matched by 'Link name' (the slug), which never changes. The script checks the families,
months and close feelings, refuses anything it can't read, and prints what changed. Pictures, suits
and values are not edited from the sheet.
"""
import csv, json, sys

DECK = "data/tree-deck.json"
MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split()
COLS = {"Feeling": "emotion", "Short definition (on the card)": "short", "Longer definition (card details)": "brief",
        "Source": "source", "Card sentence": "sentence", "Tree": "tree", "Latin": "latin", "Native status": "status",
        "Recorded in Crystal Palace Park": "count", "When to look": "moment"}

def load(path):
    if path.endswith(".csv"):
        return list(csv.reader(open(path, encoding="utf-8")))
    rows = json.load(open(path, encoding="utf-8"))["rows"]
    return [rows[k] for k in sorted(rows, key=int)]

def text(v, sheet_read=True):
    """A Sheets read marks text that starts with an apostrophe by adding one more ("''Being moved'"),
    so one leading apostrophe is dropped from a read, never from a CSV."""
    if v is None: return ""
    if isinstance(v, dict): v = v.get("value", v.get("number", v.get("markdown", "")))
    if isinstance(v, float) and v.is_integer(): v = int(v)
    v = str(v).strip()
    return v[1:] if sheet_read and v.startswith("'") else v

def main(path):
    rows = load(path)
    fromread = not path.endswith(".csv")
    t = lambda v: text(v, fromread)
    head = [t(h) for h in rows[0]]
    D = json.load(open(DECK, encoding="utf-8"))
    cards = {c["slug"]: c for c in D["cards"]}
    fams = {f["name"].lower(): f["id"] for f in D["families"]}
    errors, changes, seen = [], [], set()
    sheet = [dict(zip(head, [t(v) for v in r] + [""] * (len(head) - len(r)))) for r in rows[1:] if any(t(v) for v in r)]
    by_name = {r["Feeling"].lower(): r["Link name"] for r in sheet}
    for r in sheet:
        slug = r["Link name"]
        c = cards.get(slug)
        if not c:
            errors.append(f"'{slug}': no card with this link name (don't change the Link name column)"); continue
        seen.add(slug)
        new = {}
        for col, key in COLS.items():
            v = r.get(col, "")
            if not v: errors.append(f"{slug}: '{col}' is empty"); continue
            new[key] = int(v) if key == "count" and v.isdigit() else v
        ms = [m.strip().lower()[:3] for m in r.get("Months in season", "").split(",") if m.strip()]
        if not ms or any(m not in MONTHS for m in ms): errors.append(f"{slug}: months '{r.get('Months in season')}' not understood")
        else: new["months"] = sorted({MONTHS.index(m) + 1 for m in ms})
        f = fams.get(r.get("Family", "").lower())
        if not f: errors.append(f"{slug}: family '{r.get('Family')}' is not one of {', '.join(x['name'] for x in D['families'])}")
        else: new["family"] = f
        near = [n.strip() for n in r.get("Close feelings", "").split(",") if n.strip()]
        bad = [n for n in near if n.lower() not in by_name or by_name[n.lower()] == slug]
        if bad or not near: errors.append(f"{slug}: close feelings not found: {', '.join(bad) or '(none given)'}")
        else: new["near"] = [by_name[n.lower()] for n in near]
        for k, v in new.items():
            if c.get(k) != v:
                changes.append(f"{c['emotion']} · {k}: {c.get(k)!r} → {v!r}"); c[k] = v
    missing = set(cards) - seen
    if missing: errors.append("rows missing for: " + ", ".join(sorted(missing)))
    if errors:
        print("Not saved. Fix these first:\n  " + "\n  ".join(errors)); sys.exit(1)
    json.dump(D, open(DECK, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(changes)} change(s):\n  " + "\n  ".join(changes) if changes else "No changes.")

if __name__ == "__main__":
    main(sys.argv[1])

"""Build the compact STEM degree check JSON from the official DHS list text and NCES CIP 2020 CSV.

Usage: python3 -I web/scripts/build-stem-data.py <stem2024.txt> <CIPCode2020.csv> web/src/features/stem/data/<file>.json
Inputs: the text of https://www.ice.gov/doclib/sevis/pdf/stemList2024.pdf and the CIP 2020 CSV from
https://nces.ed.gov/ipeds/cipcode/ . Rerun when DHS publishes a new list edition.
"""

import csv
import json
import re
import sys

dhs_txt, cip_csv, out_path = sys.argv[1:4]

ROW = re.compile(r"^\s*(\d{2})\s+(\d{2}\.\d{4})\b")
dhs = {}
for line in open(dhs_txt, encoding="utf-8"):
    m = ROW.match(line)
    if m:
        series, code = m.groups()
        assert code.startswith(series + "."), (series, code)
        dhs[code] = series
print("dhs rows", len(dhs))

rows = list(csv.DictReader(open(cip_csv, encoding="utf-8-sig")))
cip = {}
retired = {}
for r in rows:
    code = r["CIPCode"].strip('="')
    if len(code) != 7:
        continue
    title = " ".join(r["CIPTitle"].split()).rstrip(".").strip()
    if r["Action"] in ("Moved to", "Deleted"):
        retired[code] = title
    else:
        cip[code] = title
print("cip 2020 six digit codes", len(cip))

missing = sorted(set(dhs) - set(cip))
retired_on_list = {c: retired[c] for c in missing if c in retired}
print("dhs codes retired in cip 2020", sorted(retired_on_list))
print("dhs codes with no six digit cip entry", sorted(c for c in missing if c not in retired))

PRIMARY = {"14", "26", "27", "40"}
primary_codes = {c for c in cip if c[:2] in PRIMARY}
print("primary series codes in cip", len(primary_codes), "listed explicitly in dhs pdf", len(primary_codes & set(dhs)))

stem = set(dhs) | primary_codes
out_rows = []
every = {**cip, **retired_on_list}
for code in sorted(every):
    title = every[code]
    # Typographic quotes and dashes in the official titles become plain ASCII.
    for a, b in (("\u2019", "'"), ("\u2018", "'"), ("\u201c", '"'), ("\u201d", '"'), ("\u2013", "-"), ("\u2014", "-")):
        title = title.replace(a, b)
    assert all(ord(ch) < 128 for ch in title), (code, title)
    if code in retired_on_list:
        out_rows.append([code, title, 2])
    elif code in stem:
        out_rows.append([code, title, 1])
    else:
        out_rows.append([code, title])

families = {}
for r in rows:
    code = r["CIPCode"].strip('="')
    if len(code) == 2 and r["Action"] not in ("Moved to", "Deleted"):
        families[code] = " ".join(r["CIPTitle"].split()).rstrip(".").strip()
used = sorted({c[:2] for c in every})
assert all(f in families for f in used), [f for f in used if f not in families]

data = {
    "meta": {
        "stemSource": "DHS STEM Designated Degree Program List",
        "stemEdition": "2024-07-22",
        "stemUrl": "https://www.ice.gov/doclib/sevis/pdf/stemList2024.pdf",
        "cipSource": "NCES Classification of Instructional Programs (CIP 2020)",
        "cipEdition": "2020",
        "cipUrl": "https://nces.ed.gov/ipeds/cipcode/",
        "primarySeries": sorted(PRIMARY),
        "stemCount": len(stem & set(every)),
    },
    "families": {f: families[f] for f in used},
    "rows": out_rows,
}
with open(out_path, "w", encoding="ascii") as f:
    json.dump(data, f, separators=(",", ":"))
print("stem flagged", len(stem & set(every)), "rows", len(out_rows))

"""Build the compact STEM degree check JSON from the official DHS list text and NCES CIP 2020 CSV.

Usage:
    python3 -I web/scripts/build-stem-data.py <stem2024.txt> <CIPCode2020.csv> <out.json>
where <out.json> is web/src/features/stem/data/<file>.json.
Inputs: the text of https://www.ice.gov/doclib/sevis/pdf/stemList2024.pdf and the CIP 2020 CSV from
https://nces.ed.gov/ipeds/cipcode/ . Rerun when DHS publishes a new list edition.
"""

import csv
import json
import re
import sys

ROW = re.compile(r"^\s*(\d{2})\s+(\d{2}\.\d{4})\b")
PRIMARY = {"14", "26", "27", "40"}
# Typographic quotes and dashes in the official titles become plain ASCII.
ASCII_SWAPS = (
    ("\u2019", "'"),
    ("\u2018", "'"),
    ("\u201c", '"'),
    ("\u201d", '"'),
    ("\u2013", "-"),
    ("\u2014", "-"),
)


def read_dhs(path: str) -> dict[str, str]:
    dhs: dict[str, str] = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            m = ROW.match(line)
            if m:
                series, code = m.groups()
                if not code.startswith(series + "."):
                    raise ValueError(f"DHS row series {series} does not match code {code}")
                dhs[code] = series
    return dhs


def clean_title(raw: str) -> str:
    return " ".join(raw.split()).rstrip(".").strip()


def ascii_title(code: str, title: str) -> str:
    for a, b in ASCII_SWAPS:
        title = title.replace(a, b)
    if not all(ord(ch) < 128 for ch in title):
        raise ValueError(f"non-ASCII title for {code}: {title!r}")
    return title


def main(dhs_txt: str, cip_csv: str, out_path: str) -> None:
    dhs = read_dhs(dhs_txt)
    print("dhs rows", len(dhs))

    with open(cip_csv, encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    cip: dict[str, str] = {}
    retired: dict[str, str] = {}
    for r in rows:
        code = r["CIPCode"].strip('="')
        if len(code) != 7:
            continue
        title = clean_title(r["CIPTitle"])
        if r["Action"] in ("Moved to", "Deleted"):
            retired[code] = title
        else:
            cip[code] = title
    print("cip 2020 six digit codes", len(cip))

    missing = sorted(set(dhs) - set(cip))
    retired_on_list = {c: retired[c] for c in missing if c in retired}
    print("dhs codes retired in cip 2020", sorted(retired_on_list))
    print("dhs codes with no six digit cip entry", sorted(c for c in missing if c not in retired))

    primary_codes = {c for c in cip if c[:2] in PRIMARY}
    print(
        "primary series codes in cip",
        len(primary_codes),
        "listed explicitly in dhs pdf",
        len(primary_codes & set(dhs)),
    )

    stem = set(dhs) | primary_codes
    out_rows: list[list[str | int]] = []
    every = {**cip, **retired_on_list}
    for code in sorted(every):
        title = ascii_title(code, every[code])
        if code in retired_on_list:
            out_rows.append([code, title, 2])
        elif code in stem:
            out_rows.append([code, title, 1])
        else:
            out_rows.append([code, title])

    families: dict[str, str] = {}
    for r in rows:
        code = r["CIPCode"].strip('="')
        if len(code) == 2 and r["Action"] not in ("Moved to", "Deleted"):
            families[code] = clean_title(r["CIPTitle"])
    used = sorted({c[:2] for c in every})
    unknown = [f for f in used if f not in families]
    if unknown:
        raise ValueError(f"CIP families with no two digit title: {unknown}")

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


if __name__ == "__main__":
    main(*sys.argv[1:4])

#!/usr/bin/env python3
"""
utils/inspect_json.py
─────────────────────
Quick sanity-check on the generated JSON files.
Prints record counts, field names, sample rows, and status breakdowns.

Usage
-----
  python3 utils/inspect_json.py                    # checks all three files
  python3 utils/inspect_json.py --file data/map_data.json
"""

import json
import argparse
from pathlib import Path
from collections import Counter


def load(path: Path) -> list | dict:
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def inspect(path: Path) -> None:
    if not path.exists():
        print(f"  ✗  {path} not found — run csv_to_json.py first\n")
        return

    data = load(path)
    size_kb = path.stat().st_size / 1024

    print(f"\n{'─'*60}")
    print(f"  FILE:    {path}")
    print(f"  SIZE:    {size_kb:.1f} KB")
    print(f"  RECORDS: {len(data):,}")

    if not data:
        print("  (empty)")
        return

    sample = data[0]
    print(f"  FIELDS ({len(sample)}):")
    for k, v in sample.items():
        print(f"    {k:<35} {repr(v)[:60]}")

    # Status breakdown if available
    for key in ("status", "status_clean"):
        if key in sample:
            counts = Counter(r.get(key) for r in data)
            print(f"\n  STATUS BREAKDOWN ({key}):")
            for status, n in sorted(counts.items(), key=lambda x: -x[1]):
                bar = "█" * min(n // 10, 40)
                print(f"    {(status or 'None'):<25} {n:>5}  {bar}")
            break

    # Coordinate coverage for map_data
    if "lat" in sample and "lng" in sample:
        valid = [r for r in data if r["lat"] is not None and r["lng"] is not None]
        lats  = [r["lat"] for r in valid]
        lngs  = [r["lng"] for r in valid]
        print(f"\n  COORDINATE RANGE:")
        print(f"    lat  {min(lats):.3f} → {max(lats):.3f}")
        print(f"    lng  {min(lngs):.3f} → {max(lngs):.3f}")
        print(f"    valid coords: {len(valid):,} / {len(data):,}")


def main():
    parser = argparse.ArgumentParser(description="Inspect generated JSON files")
    parser.add_argument("--file", default=None,
                        help="Inspect a single file (default: all three)")
    args = parser.parse_args()

    if args.file:
        inspect(Path(args.file))
    else:
        for p in [
            Path("data/map_data.json"),
            Path("data/data_centers_clean.json"),
            Path("data/datacenter_info.json"),
        ]:
            inspect(p)

    print(f"\n{'─'*60}\n")


if __name__ == "__main__":
    main()

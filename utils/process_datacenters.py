#!/usr/bin/env python3
"""
utils/process_datacenters.py
─────────────────────────────
Processes the raw FracTracker Data Centers CSV download into
a clean JSON file for the dashboard.

Input
-----
  Data_Centers_Database_-_FracTracker_Data_Centers.csv
  (downloaded directly from FracTracker Alliance)

Output
------
  data/datacenters.json   — 1 record per facility, all 44 columns
                            with numeric casting and status normalization

Usage
-----
  python3 utils/process_datacenters.py

  # Custom paths:
  python3 utils/process_datacenters.py \
      --input  path/to/FracTracker_Data_Centers.csv \
      --output data/datacenters.json
"""

import csv
import json
import argparse
from pathlib import Path

# Columns to cast to numbers
NUMERIC = {
    'lat', 'long', 'mw', 'facility_size_sqft',
    'property_size_acres', 'number_of_buildings',
    'number_of_generators', 'zip',
}

# Normalize raw status values to clean labels
STATUS_MAP = {
    'Approved/Permitted/Under construction': 'Under Construction',
    'Operating':   'Operating',
    'Proposed':    'Proposed',
    'Cancelled':   'Cancelled',
    'Suspended':   'Suspended',
    'Expanding':   'Expanding',
}


def clean(val):
    if val is None: return None
    s = str(val).strip()
    return s if s else None


def cast_num(val):
    v = (clean(val) or '').replace(',', '').replace('>', '').replace('<', '').strip()
    if not v: return None
    try:
        f = float(v)
        return int(f) if f == int(f) else f
    except ValueError:
        return None


def process(input_path, output_path):
    print(f'\n-- Reading {input_path} --')

    with open(input_path, newline='', encoding='utf-8-sig') as fh:
        raw = list(csv.DictReader(fh))

    print(f'  Rows: {len(raw):,}')
    print(f'  Columns: {len(raw[0])}')

    records = []
    for r in raw:
        rec = {}
        for k, v in r.items():
            k = k.strip()
            rec[k] = cast_num(v) if k in NUMERIC else clean(v)

        # rename long -> lng for JS convention
        if 'long' in rec:
            rec['lng'] = rec.pop('long')

        # add normalized status
        rec['status_clean'] = STATUS_MAP.get(clean(r.get('status', '')) or '', clean(r.get('status', '')) or '')

        records.append(rec)

    # Status breakdown
    from collections import Counter
    statuses = Counter(r['status_clean'] for r in records)
    print('\n  Status breakdown:')
    for s, n in statuses.most_common():
        print(f'    {n:4}  {s}')

    # Write
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as fh:
        json.dump(records, fh, indent=2, ensure_ascii=False)

    kb = output_path.stat().st_size / 1024
    print(f'\n-- Done: {output_path} ({len(records):,} records, {kb:.1f} KB) --\n')


def main():
    p = argparse.ArgumentParser(description='Process FracTracker CSV to JSON')
    p.add_argument('--input',  default='data/Data_Centers_Database_-_FracTracker_Data_Centers.csv')
    p.add_argument('--output', default='data/datacenters.json')
    args = p.parse_args()
    process(Path(args.input), Path(args.output))


if __name__ == '__main__':
    main()

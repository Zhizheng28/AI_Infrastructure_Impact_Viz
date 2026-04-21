#!/usr/bin/env python3
"""
utils/process_drought.py
────────────────────────
Processes the US Drought Monitor weekly CSV into a clean
state-level JSON for the dashboard.

The raw file has one row per state per week (~8,200 rows).
This script computes annual averages per state AND keeps the
full weekly time series so you can show trends later.

Input
-----
  dm_export_20230101_20260101.csv   (weekly, all states, 2023-2026)

Output
------
  data/drought.json — per state:
    - annual averages for 2023, 2024, 2025
    - overall average across full date range
    - full weekly time series

Drought categories (D0-D4)
--------------------------
  D0  Abnormally Dry        — not full drought, watch condition
  D1  Moderate Drought
  D2  Severe Drought
  D3  Extreme Drought
  D4  Exceptional Drought   — worst category

Each value = % of state area in that category or worse
(these are cumulative — D1 means D1+D2+D3+D4 combined)

Usage
-----
  # From project root:
  python3 utils/process_drought.py

  # Custom paths:
  python3 utils/process_drought.py \
      --input  path/to/dm_export.csv \
      --output data/drought.json
"""

import csv
import json
import argparse
from pathlib import Path
from collections import defaultdict


DROUGHT_COLS = ['None', 'D0', 'D1', 'D2', 'D3', 'D4']


def safe_float(val):
    try:
        return float(val)
    except (ValueError, TypeError):
        return None


def classify(d1_pct):
    """Simple severity label based on % area in D1+ drought."""
    if d1_pct is None:      return 'No Data'
    if d1_pct < 10:         return 'None/Minimal'
    if d1_pct < 25:         return 'Moderate'
    if d1_pct < 50:         return 'Severe'
    if d1_pct < 75:         return 'Extreme'
    return                          'Exceptional'


def process(input_path, output_path):
    print(f'\n-- Reading {input_path} --')

    # {state: {year: {col: [weekly values]}}}
    by_state_year = defaultdict(lambda: defaultdict(lambda: defaultdict(list)))

    # {state: [weekly rows]} for time series
    weekly_by_state = defaultdict(list)

    row_count = 0
    with open(input_path, newline='', encoding='utf-8') as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            row_count += 1
            state = row.get('StateAbbreviation', '').strip()
            if not state or state == 'PR':   # skip Puerto Rico
                continue

            date_str = row.get('ValidStart', row.get('MapDate', ''))
            year = str(date_str)[:4]

            # Accumulate by year
            for col in DROUGHT_COLS:
                val = safe_float(row.get(col))
                if val is not None:
                    by_state_year[state][year][col].append(val)

            # Weekly time series (keep it light — just D0, D1, D2, D3, D4)
            weekly_by_state[state].append({
                'date': row.get('ValidStart', ''),
                'D0':   safe_float(row.get('D0')),
                'D1':   safe_float(row.get('D1')),
                'D2':   safe_float(row.get('D2')),
                'D3':   safe_float(row.get('D3')),
                'D4':   safe_float(row.get('D4')),
            })

    print(f'  Rows read:    {row_count:,}')
    print(f'  States found: {len(by_state_year)}')

    # ── Aggregate ─────────────────────────────────────────────────────────────
    print('\n-- Aggregating --')
    results = []

    for state in sorted(by_state_year.keys()):
        record = {'state': state, 'annual': {}, 'weekly': []}

        # Annual averages per year
        all_d1 = []
        for year in sorted(by_state_year[state].keys()):
            year_data = by_state_year[state][year]
            avg = {}
            for col in DROUGHT_COLS:
                vals = year_data.get(col, [])
                avg[col] = round(sum(vals) / len(vals), 2) if vals else None
            record['annual'][year] = avg
            if avg.get('D1') is not None:
                all_d1.append(avg['D1'])

        # Overall average across all years
        overall = {}
        for col in DROUGHT_COLS:
            all_vals = []
            for year_data in by_state_year[state].values():
                all_vals.extend(year_data.get(col, []))
            overall[col] = round(sum(all_vals) / len(all_vals), 2) if all_vals else None

        record['avg_d0']       = overall.get('D0')
        record['avg_d1']       = overall.get('D1')
        record['avg_d2']       = overall.get('D2')
        record['avg_d3']       = overall.get('D3')
        record['avg_d4']       = overall.get('D4')
        record['severity']     = classify(overall.get('D1'))

        # Weekly time series sorted oldest first
        record['weekly'] = sorted(
            weekly_by_state[state],
            key=lambda r: r['date']
        )

        results.append(record)
        print(f'  {state}  avg_D1={record["avg_d1"]:5.1f}%  severity={record["severity"]}')

    # ── Write output ──────────────────────────────────────────────────────────
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as fh:
        json.dump(results, fh, indent=2, ensure_ascii=False)

    kb = output_path.stat().st_size / 1024
    print(f'\n-- Done: {output_path} ({len(results)} states, {kb:.1f} KB) --\n')


def main():
    p = argparse.ArgumentParser(description='Process US Drought Monitor CSV to state JSON')
    p.add_argument('--input',  default='data/dm_export.csv',
                   help='Path to the raw drought monitor CSV')
    p.add_argument('--output', default='data/drought.json',
                   help='Output JSON path')
    args = p.parse_args()
    process(Path(args.input), Path(args.output))


if __name__ == '__main__':
    main()

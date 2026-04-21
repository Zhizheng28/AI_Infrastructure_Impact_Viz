#!/usr/bin/env python3
"""
utils/process_aqueduct.py
─────────────────────────
Processes the WRI Aqueduct 4.0 baseline annual CSV into a clean
state-level JSON for the dashboard.

The raw file is watershed-level (~3,400 rows for USA).
This script aggregates to state level using area-weighted averages
so larger watersheds carry more weight than tiny ones.

Input
-----
  Aqueduct40_baseline_annual_y2023m07d05.csv   (193 MB, global)

Output
------
  data/water_stress.json   — 51 state records, all key indicators

Usage
-----
  # From project root:
  python3 utils/process_aqueduct.py

  # Custom input path:
  python3 utils/process_aqueduct.py --input path/to/Aqueduct40_baseline_annual.csv

Columns in output
-----------------
  state           — state abbreviation (TX, CA, etc.)
  state_name      — full state name
  bws_score       — baseline water stress 0-5 (MAIN indicator)
  bws_cat         — Low / Low-Medium / Medium-High / High / Extremely High
  bws_label       — human readable range label
  drr_score       — drought risk score 0-5
  drr_cat         — drought risk category
  drr_label       — drought risk label
  gtd_score       — groundwater table decline score 0-5
  gtd_cat         — groundwater decline category
  rfr_score       — riverine flood risk score 0-5
  rfr_cat         — flood risk category
  iav_score       — interannual variability score 0-5
  iav_cat         — variability category
  sev_score       — seasonal variability score 0-5
  sev_cat         — seasonal variability category

Notes
-----
  - Values of -9999 in the raw data mean "no data" — treated as null
  - Area-weighted average: each watershed contributes proportionally
    to its area_km2 so big watersheds don't get swamped by tiny ones
  - Only rows where gid_0 == 'USA' are processed
"""

import csv
import json
import argparse
from pathlib import Path
from collections import defaultdict


# ── State name → abbreviation lookup ──────────────────────────────────────────
STATE_ABBR = {
    'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR',
    'California': 'CA', 'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE',
    'District of Columbia': 'DC', 'Florida': 'FL', 'Georgia': 'GA', 'Hawaii': 'HI',
    'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA',
    'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME',
    'Maryland': 'MD', 'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN',
    'Mississippi': 'MS', 'Missouri': 'MO', 'Montana': 'MT', 'Nebraska': 'NE',
    'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM',
    'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH',
    'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA', 'Rhode Island': 'RI',
    'South Carolina': 'SC', 'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX',
    'Utah': 'UT', 'Vermont': 'VT', 'Virginia': 'VA', 'Washington': 'WA',
    'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY',
}

# ── Indicators to aggregate ────────────────────────────────────────────────────
# Each entry: (score_col, cat_col, label_col, output_prefix)
INDICATORS = [
    ('bws_score', 'bws_cat', 'bws_label', 'bws'),   # baseline water stress
    ('drr_score', 'drr_cat', 'drr_label', 'drr'),   # drought risk
    ('gtd_score', 'gtd_cat', 'gtd_label', 'gtd'),   # groundwater table decline
    ('rfr_score', 'rfr_cat', 'rfr_label', 'rfr'),   # riverine flood risk
    ('iav_score', 'iav_cat', 'iav_label', 'iav'),   # interannual variability
    ('sev_score', 'sev_cat', 'sev_label', 'sev'),   # seasonal variability
]

NO_DATA = -9999  # WRI sentinel value for missing data


def safe_float(val):
    """Convert to float, return None for blanks and -9999 sentinel."""
    try:
        f = float(val)
        return None if f <= NO_DATA else f
    except (ValueError, TypeError):
        return None


def score_to_cat_label(score, prefix):
    """
    Derive a human-readable category and label from a 0-5 score.
    Mirrors WRI Aqueduct scoring thresholds.
    """
    if score is None:
        return None, None
    if prefix == 'bws':
        if score < 1:   return 'Low',           'Low (<10%)'
        if score < 2:   return 'Low-Medium',     'Low-Medium (10-20%)'
        if score < 3:   return 'Medium-High',    'Medium-High (20-40%)'
        if score < 4:   return 'High',           'High (40-80%)'
        return           'Extremely High',        'Extremely High (>80%)'
    if prefix == 'drr':
        if score < 1:   return 'Low',            'Low (<0.2)'
        if score < 2:   return 'Low-Medium',     'Low-Medium (0.2-0.4)'
        if score < 3:   return 'Medium',         'Medium (0.4-0.6)'
        if score < 4:   return 'Medium-High',    'Medium-High (0.6-0.8)'
        return           'High',                 'High (>0.8)'
    # Generic 0-5 scale for other indicators
    if score < 1:   return 'Very Low',  'Very Low'
    if score < 2:   return 'Low',       'Low'
    if score < 3:   return 'Medium',    'Medium'
    if score < 4:   return 'High',      'High'
    return           'Very High',       'Very High'


def area_weighted_average(values_areas):
    """
    Compute area-weighted average from list of (value, area) tuples.
    Skips pairs where value is None.
    """
    total_weight = 0
    total_value  = 0
    for val, area in values_areas:
        if val is not None and area is not None:
            total_weight += area
            total_value  += val * area
    if total_weight == 0:
        return None
    return round(total_value / total_weight, 4)


def process(input_path, output_path):
    print(f'\n-- Reading {input_path} --')

    # Accumulate (score, area) pairs per state per indicator
    # Structure: {state_name: {indicator: [(score, area), ...]}}
    state_data = defaultdict(lambda: defaultdict(list))

    row_count = 0
    usa_count = 0

    with open(input_path, newline='', encoding='utf-8') as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            row_count += 1
            if row.get('gid_0') != 'USA':
                continue
            usa_count += 1

            state_name = row.get('name_1', '').strip()
            if not state_name or state_name not in STATE_ABBR:
                continue

            area = safe_float(row.get('area_km2'))

            for score_col, cat_col, label_col, prefix in INDICATORS:
                score = safe_float(row.get(score_col))
                state_data[state_name][prefix].append((score, area))

    print(f'  Total rows: {row_count:,}')
    print(f'  USA rows:   {usa_count:,}')
    print(f'  States found: {len(state_data)}')

    # ── Aggregate to state level ───────────────────────────────────────────────
    print('\n-- Aggregating to state level --')
    results = []

    for state_name in sorted(state_data.keys()):
        abbr  = STATE_ABBR[state_name]
        state = {'state': abbr, 'state_name': state_name}

        for _, _, _, prefix in INDICATORS:
            pairs = state_data[state_name][prefix]
            score = area_weighted_average(pairs)
            cat, label = score_to_cat_label(score, prefix)

            state[f'{prefix}_score'] = score
            state[f'{prefix}_cat']   = cat
            state[f'{prefix}_label'] = label

        results.append(state)
        print(f'  {abbr} {state_name:<25} bws={state["bws_score"]}  drr={state["drr_score"]}')

    # ── Write output ───────────────────────────────────────────────────────────
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as fh:
        json.dump(results, fh, indent=2, ensure_ascii=False)

    kb = output_path.stat().st_size / 1024
    print(f'\n-- Done: {output_path} ({len(results)} states, {kb:.1f} KB) --\n')


def main():
    p = argparse.ArgumentParser(description='Process WRI Aqueduct CSV to state-level JSON')
    p.add_argument(
        '--input',
        default='data/Aqueduct40_baseline_annual_y2023m07d05.csv',
        help='Path to the raw Aqueduct CSV file'
    )
    p.add_argument(
        '--output',
        default='data/water_stress.json',
        help='Output JSON path'
    )
    args = p.parse_args()
    process(Path(args.input), Path(args.output))


if __name__ == '__main__':
    main()

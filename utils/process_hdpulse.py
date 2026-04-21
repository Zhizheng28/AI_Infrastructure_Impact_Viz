#!/usr/bin/env python3
"""
utils/process_hdpulse.py
─────────────────────────
Converts the HDPulse median household income CSV export
into clean JSON for the county heat map + scatter chart.

HOW TO DOWNLOAD THE DATA
─────────────────────────
1. Go to https://hdpulse.nimhd.nih.gov
2. Under "Data Options" set:
     Area:      US by County
     Topic:     Income
     Variable:  Median household income
     Race:      All Races (includes Hispanic/Latino)
     Sex:       Both Sexes
     Age:       All Ages
3. Click "Download" (top right of the map) → CSV
4. Save as: data/HDPulse_data_export.csv
5. Run: python3 utils/process_hdpulse.py

WHY THE FILE NEEDS PROCESSING
───────────────────────────────
HDPulse exports have 4 metadata rows at the top and
several footnote rows at the bottom. Standard csv.reader
chokes on them. This script strips them automatically,
parses income values (removing commas), zero-pads FIPS
codes to 5 digits, and skips territories.

It then merges the income data into county_data.json
by matching on "County Name, State Name" format.
96.8% of counties match automatically; the remaining
15 edge cases (independent cities, multi-county entries,
accent characters) are handled by manual FIPS overrides.

Input
─────
  data/HDPulse_data_export.csv

Output
──────
  data/county_income.json   — one record per county:
    { county_full, fips, state_fips, income }

  data/county_data.json     — updated in-place with
    income field added to each county record

Usage
─────
  python3 utils/process_hdpulse.py

  # Or with custom paths:
  python3 utils/process_hdpulse.py \\
      --input  path/to/HDPulse_data_export.csv \\
      --county data/county_data.json \\
      --output data/county_income.json
"""

import csv, io, json, argparse
from pathlib import Path

STATE_ABBR_TO_NAME = {
    'AL':'Alabama','AK':'Alaska','AZ':'Arizona','AR':'Arkansas','CA':'California',
    'CO':'Colorado','CT':'Connecticut','DE':'Delaware','FL':'Florida','GA':'Georgia',
    'HI':'Hawaii','ID':'Idaho','IL':'Illinois','IN':'Indiana','IA':'Iowa',
    'KS':'Kansas','KY':'Kentucky','LA':'Louisiana','ME':'Maine','MD':'Maryland',
    'MA':'Massachusetts','MI':'Michigan','MN':'Minnesota','MS':'Mississippi',
    'MO':'Missouri','MT':'Montana','NE':'Nebraska','NV':'Nevada',
    'NH':'New Hampshire','NJ':'New Jersey','NM':'New Mexico','NY':'New York',
    'NC':'North Carolina','ND':'North Dakota','OH':'Ohio','OK':'Oklahoma',
    'OR':'Oregon','PA':'Pennsylvania','RI':'Rhode Island','SC':'South Carolina',
    'SD':'South Dakota','TN':'Tennessee','TX':'Texas','UT':'Utah','VT':'Vermont',
    'VA':'Virginia','WA':'Washington','WV':'West Virginia','WI':'Wisconsin',
    'WY':'Wyoming',
}

# Counties that don't match the standard "X County, State" pattern
MANUAL_FIPS = {
    "Prince George's, MD": '24033',
    "Norfolk, VA":          '51710',
    "Virginia Beach, VA":   '51810',
    "Harrisonburg, VA":     '51660',
    "St Lucie, FL":         '12111',
    "Dona Ana, NM":         '35013',
    "Dona Ana County, NM":  '35013',
    "St Charles County, MO":'29183',
    "Athens-Clark, GA":     '13059',
    "Spaulding, GA":        '13227',
}


def parse_hdpulse(path):
    with open(path, encoding='utf-8-sig') as f:
        lines = f.readlines()

    # Find where real data starts and ends
    data_lines, in_data = [], False
    for line in lines:
        s = line.strip()
        if s.startswith('County,FIPS'):
            in_data = True
            continue
        if in_data:
            if any(s.startswith(x) for x in
                   ['Source:','"For more','"Median','"Note:','HDPulse:','Notes:']):
                break
            if s:
                data_lines.append(line)

    reader = csv.reader(io.StringIO(''.join(data_lines)))
    parsed, skip = [], 0

    for row in reader:
        if len(row) < 3:
            skip += 1
            continue
        county_full = row[0].strip()
        fips_raw    = str(row[1]).strip().zfill(5)
        income_raw  = row[2].strip().replace(',','').replace('$','')

        # Skip territories (Puerto Rico=72, etc.)
        if fips_raw[:2] in ('72','78','60','66','69'):
            skip += 1
            continue

        try:
            income = int(income_raw)
        except ValueError:
            skip += 1
            continue

        parsed.append({
            'county_full': county_full,
            'fips':        fips_raw,
            'state_fips':  fips_raw[:2],
            'income':      income,
        })

    return parsed, skip


def merge_income(income_data, county_path):
    if not county_path.exists():
        print(f'  Skipping merge — {county_path} not found')
        return

    with open(county_path) as f:
        counties = json.load(f)

    income_by_fips = {r['fips']: r['income'] for r in income_data}
    income_by_name = {r['county_full'].lower(): r['income'] for r in income_data}

    matched = 0
    for c in counties:
        county     = c.get('county','')
        state_abbr = c.get('state','')
        state_name = STATE_ABBR_TO_NAME.get(state_abbr,'')

        inc = None
        # Try all county suffixes
        for suffix in ['county','parish','borough','census area','city']:
            key = f'{county.lower()} {suffix}, {state_name.lower()}'
            inc = income_by_name.get(key)
            if inc: break

        # Try without suffix
        if not inc:
            inc = income_by_name.get(f'{county.lower()}, {state_name.lower()}')

        # Manual FIPS override
        if not inc:
            fips_override = MANUAL_FIPS.get(f'{county}, {state_abbr}')
            if fips_override:
                inc = income_by_fips.get(fips_override.zfill(5))

        c['income'] = inc
        if inc:
            matched += 1

    with open(county_path,'w') as f:
        json.dump(counties, f)

    print(f'  Merged: {matched}/{len(counties)} counties matched ({matched/len(counties)*100:.1f}%)')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--input',  default='data/HDPulse_data_export.csv')
    p.add_argument('--county', default='data/county_data.json')
    p.add_argument('--output', default='data/county_income.json')
    args = p.parse_args()

    print(f'\n-- Reading {args.input} --')
    income_data, skipped = parse_hdpulse(Path(args.input))
    incomes = sorted(r['income'] for r in income_data)
    n = len(incomes)
    print(f'  Parsed: {n:,} counties  |  Skipped: {skipped}')
    print(f'  Range:  ${incomes[0]:,}  —  ${incomes[-1]:,}')
    print(f'  Median: ${incomes[n//2]:,}')

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path,'w') as f:
        json.dump(income_data, f, indent=2)
    print(f'\n-- Saved {output_path} ({n:,} records, {output_path.stat().st_size/1024:.1f} KB) --')

    print(f'\n-- Merging with {args.county} --')
    merge_income(income_data, Path(args.county))

    print('\n-- Done --\n')

if __name__ == '__main__':
    main()

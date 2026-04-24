# America's Data Center Explosion
**Zhizheng Wang · Sijia Ren**  
---

## Project Description

This is an interactive data journalism project that maps 1,440 data center facilities across the United States and investigates three questions: where are they being built, who is building them, and what happens to the communities that end up hosting them.

The project sits between author-driven and reader-driven storytelling. The scrollytelling structure guides readers through a narrative arc, but at every stage the reader can explore the data themselves by hovering over facilities, zooming into the scatter plot, switching states on the heat map, and reading the source links on each story card. The goal is not to tell readers what to think, but to give them the tools to see what the data actually shows and form their own judgment.

The full implementation is in `index.html`.  
Live site: **https://zhizheng28.github.io/AI_Infrastructure_Impact_Viz/**

---

## Project Story

The project follows a deliberate narrative sequence:

**The scale of the build-out.** 529 data centers are already operating across the United States. 119 more are under construction. 649 more have been proposed. If built as planned, the number of facilities in the country would nearly double. This is not a future story. It is happening now.

**Where they are being built.** Data centers cluster near major metropolitan corridors where power infrastructure, fiber networks, and land are available at scale. Virginia, which sits adjacent to Washington D.C. and has some of the densest existing fiber in the country, holds 31% of all facilities in the dataset. The pattern reflects proximity to large population centers and existing grid capacity, not simply available land.

**Who is building them.** This is not a distributed industry. Amazon, Microsoft, and Google together account for the majority of named-operator facilities. All three have proposed pipelines significantly larger than their current operating footprints. Amazon has nearly twice as much planned capacity as it currently operates. Meta has 8 facilities simultaneously under construction, more than any other company in the dataset. The build-out is being driven by a small number of large technology companies racing to secure infrastructure ahead of AI demand.

**What kinds of communities are being chosen.** At the national level, counties with data centers average $76,804 in median household income, which is $10,741 above the US county median. That suggests the industry favors prosperous places. But select any state on the heat map and compare the density panel to the income panel side by side. The counties with the most data centers are almost never the highest-income counties in that state. Within wealthy regions, facilities land in the more affordable counties, not the richest ones. Counties where only proposed facilities exist average $76,341 in median income, compared to $79,771 for operating-dominant counties. That $3,430 gap widens as the pipeline extends further.

**How communities are responding.** 171 facilities have documented community opposition. In most cases, the project moves forward regardless. Eight of the nine story cards follow the same arc. One, Adairsville, Georgia, ended differently: sustained opposition led the developer to withdraw the application entirely.

**What the data cannot tell us.** 98% of water use data is absent from the public record. 95% of power source data is missing. The detailed versions exist in commercial datasets priced out of reach for journalists and communities. The absence of data is itself a finding.

---

## Project Structure

```
├── index.html                  # All page content, narrative text, and structure
├── css/style.css               # Design system and layout
├── js/
│   ├── data.js                 # 1,440 facility records
│   ├── map.js                  # Scrollytelling dot map
│   ├── pages.js                # State rankings, state map, company narratives
│   ├── county_map.js           # Scatter plot and county heat maps
│   └── state_facilities.js     # Per-state facility lookup
├── data/
│   ├── county_data.json        # 467 counties with facility counts and income
│   ├── county_income.json      # 3,140 US counties with median income
│   ├── water_stress.json       # WRI Aqueduct water stress scores (future work)
│   └── drought.json            # US Drought Monitor averages (future work)
├── utils/
│   ├── csv_to_json.py
│   ├── process_hdpulse.py
│   ├── process_aqueduct.py
│   ├── process_drought.py
│   ├── process_datacenters.py
│   └── inspect_json.py
├── data_centers_eda.ipynb      # Full exploratory data analysis
└── data_centers_clean.csv      # Cleaned facility dataset
```

---

## Tools Used

- **Frontend:** HTML, CSS, JavaScript, D3.js v7, TopoJSON
- **Data processing:** Python, pandas, matplotlib, numpy
- All interactive charts are built directly in D3 with no wrapper libraries.

---

## Exploratory Data Analysis

All exploratory work is in `data_centers_eda.ipynb`. The notebook covers column audits, status distributions, state and county concentration, operator analysis, capacity distribution, community opposition rates, income quartile analysis, and data gap documentation. The EDA determined which findings were strong enough to present in the final piece and which needed caveats.

---

## Environmental Impact — Future Work

Water stress and drought data were collected and processed but not included in the final implementation. The problem is that arid western states such as Arizona, Nevada, and Texas score high on water stress by default simply because they are desert. This makes it impossible to isolate the marginal impact of data centers from baseline aridity at the state level. The processed files (`water_stress.json`, `drought.json`) and scripts (`process_aqueduct.py`, `process_drought.py`) remain in the repo for future work. Facility-specific water use data from EPA eGRID or EIA Form 861 would be needed to do this analysis properly.

---

## How to Run Locally

```bash
git clone https://github.com/Zhizheng28/AI_Infrastructure_Impact_Viz.git
cd AI_Infrastructure_Impact_Viz
python3 -m http.server 8000
```
Open `http://localhost:8000`. No build step or dependencies required.

---

## Data Sources

| Data | Source |
|------|--------|
| Facility data | FracTracker Alliance — fractracker.org/data/data-centers/ |
| Income data | HDPulse / NIMHD — hdpulse.nimhd.nih.gov |
| Water stress | WRI Aqueduct 4.0 — wri.org/data/aqueduct-water-risk-atlas |
| Drought | US Drought Monitor — droughtmonitor.unl.edu |
| County boundaries | US Census Bureau via us-atlas@3 |

*Data reflects conditions as of early 2026. All figures are drawn from the sources listed above.*

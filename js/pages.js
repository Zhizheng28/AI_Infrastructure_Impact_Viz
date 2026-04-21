// pages.js
// Interactive rankings + zoomable state dot map for page 3.
// Depends on: D3 v7, TopoJSON, state_facilities.js
// ============================================================

// ── STATE RANKINGS DATA ───────────────────────────────────────
const STATES = [
  { s:'VA', total:452, op:214, con:11, pro:215 },
  { s:'GA', total:175, op:87,  con:11, pro:69  },
  { s:'TX', total:169, op:64,  con:28, pro:75  },
  { s:'PA', total:94,  op:45,  con:1,  pro:41  },
  { s:'OH', total:52,  op:16,  con:4,  pro:28  },
  { s:'IN', total:36,  op:7,   con:4,  pro:14  },
  { s:'NY', total:32,  op:16,  con:1,  pro:12  },
  { s:'IL', total:31,  op:4,   con:7,  pro:16  },
  { s:'AZ', total:28,  op:9,   con:8,  pro:9   },
  { s:'NC', total:26,  op:6,   con:1,  pro:15  },
  { s:'CA', total:24,  op:9,   con:3,  pro:11  },
  { s:'MI', total:23,  op:2,   con:3,  pro:11  },
  { s:'MO', total:21,  op:4,   con:2,  pro:14  },
  { s:'IA', total:19,  op:6,   con:4,  pro:9   },
  { s:'OR', total:19,  op:12,  con:1,  pro:5   },
];

// State abbreviation → full name
const STATE_NAMES = {
  VA:'Virginia', GA:'Georgia', TX:'Texas', PA:'Pennsylvania', OH:'Ohio',
  IN:'Indiana', NY:'New York', IL:'Illinois', AZ:'Arizona', NC:'North Carolina',
  CA:'California', MI:'Michigan', MO:'Missouri', IA:'Iowa', OR:'Oregon',
  WA:'Washington', NJ:'New Jersey', WI:'Wisconsin', MD:'Maryland', NV:'Nevada',
  KY:'Kentucky', OK:'Oklahoma', MN:'Minnesota', TN:'Tennessee', NE:'Nebraska',
  NM:'New Mexico', SC:'South Carolina', WV:'West Virginia', CO:'Colorado',
  LA:'Louisiana', MS:'Mississippi', AL:'Alabama', AR:'Arkansas', FL:'Florida',
  MT:'Montana', ND:'North Dakota', WY:'Wyoming', KS:'Kansas', UT:'Utah',
  SD:'South Dakota', MA:'Massachusetts', CT:'Connecticut', ME:'Maine',
  NH:'New Hampshire', DE:'Delaware', RI:'Rhode Island', HI:'Hawaii',
  AK:'Alaska', ID:'Idaho',
};

// Status dot colors
const STATUS_COLOR = {
  'Operating':          '#3d7a5e',
  'Expanding':          '#3d7a5e',
  'Under Construction': '#c08b3a',
  'Proposed':           '#4a6fa5',
  'Suspended':          '#9098a0',
  'Cancelled':          '#c8cbd0',
};

// Major landmark cities per state — geographic reference only
const MAJOR_CITIES = {
  VA: [{city:'Richmond',lat:37.541,lng:-77.434,dx:6,dy:-10},{city:'Norfolk',lat:36.851,lng:-76.286,dx:6,dy:-10}],
  GA: [{city:'Atlanta',lat:33.749,lng:-84.388,dx:-8,dy:-8},{city:'Savannah',lat:32.081,lng:-81.099,dx:7,dy:6},{city:'Augusta',lat:33.471,lng:-81.975,dx:7,dy:-8}],
  TX: [{city:'Houston',lat:29.760,lng:-95.370,dx:7,dy:6},{city:'Dallas',lat:32.783,lng:-96.800,dx:7,dy:-8},{city:'Austin',lat:30.267,lng:-97.743,dx:-8,dy:-8},{city:'San Antonio',lat:29.424,lng:-98.494,dx:-8,dy:8}],
  PA: [{city:'Philadelphia',lat:39.953,lng:-75.165,dx:7,dy:6},{city:'Pittsburgh',lat:40.441,lng:-79.996,dx:-8,dy:-8},{city:'Allentown',lat:40.608,lng:-75.491,dx:7,dy:-8}],
  OH: [{city:'Columbus',lat:39.961,lng:-82.999},{city:'Cleveland',lat:41.500,lng:-81.694},{city:'Cincinnati',lat:39.103,lng:-84.512}],
  IN: [{city:'Indianapolis',lat:39.768,lng:-86.158},{city:'Fort Wayne',lat:41.130,lng:-85.129},{city:'South Bend',lat:41.676,lng:-86.252}],
  NY: [{city:'New York',lat:40.713,lng:-74.006},{city:'Buffalo',lat:42.887,lng:-78.879},{city:'Albany',lat:42.652,lng:-73.757}],
  IL: [{city:'Chicago',lat:41.878,lng:-87.630},{city:'Springfield',lat:39.798,lng:-89.654},{city:'Rockford',lat:42.271,lng:-89.094}],
  AZ: [{city:'Phoenix',lat:33.448,lng:-112.074},{city:'Tucson',lat:32.222,lng:-110.926},{city:'Scottsdale',lat:33.494,lng:-111.926}],
  NC: [{city:'Charlotte',lat:35.228,lng:-80.843},{city:'Raleigh',lat:35.780,lng:-78.639},{city:'Durham',lat:35.994,lng:-78.899}],
  CA: [{city:'Los Angeles',lat:34.052,lng:-118.244},{city:'San Francisco',lat:37.775,lng:-122.419},{city:'San Jose',lat:37.339,lng:-121.895},{city:'Sacramento',lat:38.582,lng:-121.494}],
  MI: [{city:'Detroit',lat:42.332,lng:-83.047},{city:'Grand Rapids',lat:42.963,lng:-85.668},{city:'Lansing',lat:42.732,lng:-84.556}],
  MO: [{city:'Kansas City',lat:39.099,lng:-94.579},{city:'St. Louis',lat:38.627,lng:-90.198},{city:'Springfield',lat:37.215,lng:-93.298}],
  IA: [{city:'Des Moines',lat:41.586,lng:-93.625},{city:'Cedar Rapids',lat:41.978,lng:-91.665}],
  OR: [{city:'Portland',lat:45.523,lng:-122.676},{city:'Salem',lat:44.942,lng:-123.034},{city:'Eugene',lat:44.052,lng:-123.087}],
  WA: [{city:'Seattle',lat:47.606,lng:-122.332},{city:'Spokane',lat:47.658,lng:-117.426},{city:'Tacoma',lat:47.253,lng:-122.444}],
  NJ: [{city:'Newark',lat:40.736,lng:-74.172},{city:'Jersey City',lat:40.717,lng:-74.043},{city:'Trenton',lat:40.218,lng:-74.756}],
  WI: [{city:'Milwaukee',lat:43.039,lng:-87.907},{city:'Madison',lat:43.073,lng:-89.401},{city:'Green Bay',lat:44.519,lng:-88.020}],
  MD: [{city:'Baltimore',lat:39.290,lng:-76.612},{city:'Annapolis',lat:38.972,lng:-76.501},{city:'Rockville',lat:39.084,lng:-77.153}],
  NV: [{city:'Las Vegas',lat:36.175,lng:-115.137},{city:'Reno',lat:39.529,lng:-119.813}],
  KY: [{city:'Louisville',lat:38.253,lng:-85.759},{city:'Lexington',lat:38.040,lng:-84.504}],
  OK: [{city:'Oklahoma City',lat:35.468,lng:-97.517},{city:'Tulsa',lat:36.154,lng:-95.993}],
  MN: [{city:'Minneapolis',lat:44.980,lng:-93.265},{city:'St. Paul',lat:44.954,lng:-93.090},{city:'Rochester',lat:44.022,lng:-92.470}],
  TN: [{city:'Nashville',lat:36.166,lng:-86.784},{city:'Memphis',lat:35.149,lng:-90.052},{city:'Knoxville',lat:35.961,lng:-83.921}],
  NE: [{city:'Omaha',lat:41.257,lng:-95.995},{city:'Lincoln',lat:40.814,lng:-96.703}],
  NM: [{city:'Albuquerque',lat:35.085,lng:-106.651},{city:'Santa Fe',lat:35.687,lng:-105.938}],
  SC: [{city:'Columbia',lat:34.000,lng:-81.035},{city:'Charleston',lat:32.777,lng:-79.931},{city:'Greenville',lat:34.852,lng:-82.394}],
  WV: [{city:'Charleston',lat:38.349,lng:-81.633},{city:'Huntington',lat:38.419,lng:-82.445}],
  CO: [{city:'Denver',lat:39.739,lng:-104.984},{city:'Colorado Springs',lat:38.834,lng:-104.822},{city:'Boulder',lat:40.015,lng:-105.270}],
  LA: [{city:'New Orleans',lat:29.951,lng:-90.072},{city:'Baton Rouge',lat:30.451,lng:-91.154},{city:'Shreveport',lat:32.526,lng:-93.751}],
  MS: [{city:'Jackson',lat:32.299,lng:-90.185},{city:'Gulfport',lat:30.367,lng:-89.093}],
  AL: [{city:'Birmingham',lat:33.521,lng:-86.812},{city:'Montgomery',lat:32.361,lng:-86.279},{city:'Huntsville',lat:34.730,lng:-86.586}],
  AR: [{city:'Little Rock',lat:34.746,lng:-92.290},{city:'Fort Smith',lat:35.385,lng:-94.398}],
  FL: [{city:'Miami',lat:25.775,lng:-80.208},{city:'Orlando',lat:28.538,lng:-81.381},{city:'Tampa',lat:27.951,lng:-82.457},{city:'Jacksonville',lat:30.332,lng:-81.656}],
  MT: [{city:'Billings',lat:45.783,lng:-108.501},{city:'Missoula',lat:46.872,lng:-113.994}],
  ND: [{city:'Fargo',lat:46.878,lng:-96.788},{city:'Bismarck',lat:46.809,lng:-100.784}],
  WY: [{city:'Cheyenne',lat:41.140,lng:-104.820},{city:'Casper',lat:42.867,lng:-106.313}],
  KS: [{city:'Wichita',lat:37.692,lng:-97.330},{city:'Kansas City',lat:39.115,lng:-94.627}],
  UT: [{city:'Salt Lake City',lat:40.761,lng:-111.891},{city:'Provo',lat:40.233,lng:-111.659}],
  SD: [{city:'Sioux Falls',lat:43.549,lng:-96.700},{city:'Rapid City',lat:44.081,lng:-103.231}],
  MA: [{city:'Boston',lat:42.361,lng:-71.057},{city:'Worcester',lat:42.262,lng:-71.803}],
  CT: [{city:'Hartford',lat:41.764,lng:-72.682},{city:'New Haven',lat:41.308,lng:-72.928}],
  ME: [{city:'Portland',lat:43.658,lng:-70.257},{city:'Bangor',lat:44.801,lng:-68.778}],
  NH: [{city:'Manchester',lat:42.996,lng:-71.454},{city:'Concord',lat:43.207,lng:-71.538}],
  DE: [{city:'Wilmington',lat:39.745,lng:-75.547},{city:'Dover',lat:39.158,lng:-75.524}],
  HI: [{city:'Honolulu',lat:21.307,lng:-157.858},{city:'Hilo',lat:19.730,lng:-155.090}],
  AK: [{city:'Anchorage',lat:61.218,lng:-149.900},{city:'Fairbanks',lat:64.837,lng:-147.716}],
  ID: [{city:'Boise',lat:43.615,lng:-116.202},{city:'Nampa',lat:43.541,lng:-116.564}],
};

// ── ACTIVE STATE ──────────────────────────────────────────────
let activeTab    = 'total';
let activeState  = 'VA';
let activeFilter = 'all';

// ── MAP GLOBALS ───────────────────────────────────────────────
const MAP_W = 520, MAP_H = 340;
let topoUS     = null;
let mapSvg     = null;
let mapProj    = null;
let mapPath    = null;
let dotGroup   = null;
let labelGroup = null;
let stateGroup = null;

// ── INIT MAP ──────────────────────────────────────────────────
function initMap() {
  const container = document.getElementById('state-map-container');
  if (!container || mapSvg) return;

  mapSvg = d3.select(container)
    .append('svg')
    .attr('viewBox', `0 0 ${MAP_W} ${MAP_H}`)
    .attr('width', '100%')
    .style('display', 'block');

  mapSvg.append('rect')
    .attr('width', MAP_W).attr('height', MAP_H)
    .attr('fill', 'var(--bg, #f0f0ee)');

  mapProj = d3.geoAlbersUsa().scale(680).translate([MAP_W / 2, MAP_H / 2]);
  mapPath = d3.geoPath().projection(mapProj);

  stateGroup = mapSvg.append('g').attr('class', 'map-states');
  dotGroup   = mapSvg.append('g').attr('class', 'map-dots');
  labelGroup = mapSvg.append('g').attr('class', 'map-labels');

  d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json')
    .then(us => {
      topoUS = us;

      // Draw all state outlines — visibility controlled in zoomToState
      stateGroup.selectAll('.bg-state')
        .data(topojson.feature(us, us.objects.states).features)
        .join('path')
        .attr('class', 'bg-state')
        .attr('d', mapPath)
        .attr('fill', 'none')
        .attr('stroke', 'none');

      drawStateMap(activeState);
    })
    .catch(() => drawStateMap(activeState));
}

// ── DRAW STATE MAP ────────────────────────────────────────────
function drawStateMap(stateAbbr) {
  activeState = stateAbbr;

  // Update header stats
  const hdr = document.getElementById('map-state-header');
  if (hdr) {
    const all   = STATE_FACILITIES[stateAbbr] || [];
    const op    = all.filter(f => f.status === 'Operating' || f.status === 'Expanding').length;
    const con   = all.filter(f => f.status === 'Under Construction').length;
    const pro   = all.filter(f => f.status === 'Proposed').length;
    const name  = STATE_NAMES[stateAbbr] || stateAbbr;
    hdr.innerHTML = `
      <div style="font-family:'Bitter',serif;font-size:20px;color:#1a1a1a;margin-bottom:4px">${name}</div>
      <div style="display:flex;gap:12px;font-size:12px;font-style:italic">
        <span style="color:#3d7a5e">${op} operating</span>
        <span style="color:#c08b3a">${con} building</span>
        <span style="color:#4a6fa5">${pro} proposed</span>
        <span style="color:#9098a0">${all.length} total</span>
      </div>`;
  }

  if (!mapSvg || !mapProj) return;

  // Apply status filter
  let facs = STATE_FACILITIES[stateAbbr] || [];
  if (activeFilter === 'operating')    facs = facs.filter(f => f.status === 'Operating' || f.status === 'Expanding');
  if (activeFilter === 'construction') facs = facs.filter(f => f.status === 'Under Construction');
  if (activeFilter === 'proposed')     facs = facs.filter(f => f.status === 'Proposed');

  // Zoom + redraw outline for selected state only
  zoomToState(stateAbbr, facs);

  // ── DOTS ────────────────────────────────────────────────────
  // FIX: attach event listeners BEFORE transition to prevent D3 eating them
  const dots = dotGroup.selectAll('circle')
    .data(facs, d => d.name + d.lat + d.lng);

  dots.exit().transition().duration(200).attr('r', 0).remove();

  const allDots = dots.enter().append('circle')
    .attr('cx', d => { const p = mapProj([d.lng, d.lat]); return p ? p[0] : -999; })
    .attr('cy', d => { const p = mapProj([d.lng, d.lat]); return p ? p[1] : -999; })
    .attr('r', 0)
    .attr('opacity', 0)
    .merge(dots)
    .attr('cx', d => { const p = mapProj([d.lng, d.lat]); return p ? p[0] : -999; })
    .attr('cy', d => { const p = mapProj([d.lng, d.lat]); return p ? p[1] : -999; })
    .attr('fill',   d => STATUS_COLOR[d.status] || '#9098a0')
    .attr('stroke', 'rgba(255,255,255,0.4)')
    .attr('stroke-width', 0.8)
    .style('cursor', 'pointer')
    .on('mouseover', showTooltip)   // attach BEFORE transition
    .on('mouseout',  hideTooltip);

  // transition separately so listeners survive
  allDots.transition().duration(350)
    .attr('r', d => d.status === 'Under Construction' ? 6 : 5)
    .attr('opacity', 0.9);

  // ── CITY LABELS (major landmarks only) ───────────────────────
  const cityList = MAJOR_CITIES[stateAbbr] || [];

  const labels = labelGroup.selectAll('text')
    .data(cityList, d => d.city);

  labels.exit().remove();

  // Draw background rect first (for each label), then text on top
  // Use 'g' elements so each label is rect+text together
  const labelGs = labelGroup.selectAll('g.city-label')
    .data(cityList, d => d.city);

  labelGs.exit().remove();

  const lgEnter = labelGs.enter().append('g').attr('class', 'city-label');
  lgEnter.append('rect').attr('class','city-label-bg');
  lgEnter.append('text').attr('class','city-label-txt');

  const lgAll = lgEnter.merge(labelGs);

  lgAll.select('text.city-label-txt')
    .attr('x', d => { const p = mapProj([d.lng, d.lat]); return p ? p[0] + (d.dx||7) : -999; })
    .attr('y', d => { const p = mapProj([d.lng, d.lat]); return p ? p[1] + (d.dy||4) : -999; })
    .text(d => d.city)
    .attr('font-size', '10px')
    .attr('font-family', "'Bitter', serif")
    .attr('font-style', 'italic')
    .attr('font-weight', '600')
    .attr('fill', '#1a1a1a')
    .attr('pointer-events', 'none');

  // After text is placed, size the background rect to fit
  lgAll.each(function(d) {
    const p = mapProj([d.lng, d.lat]);
    if (!p) return;
    const txtEl = this.querySelector('text');
    if (!txtEl) return;
    try {
      const bb = txtEl.getBBox();
      d3.select(this).select('rect.city-label-bg')
        .attr('x', bb.x - 3)
        .attr('y', bb.y - 2)
        .attr('width',  bb.width  + 6)
        .attr('height', bb.height + 4)
        .attr('rx', 2)
        .attr('fill', 'rgba(238,236,230,0.88)')
        .attr('stroke', 'rgba(26,26,26,0.12)')
        .attr('stroke-width', 0.5)
        .attr('pointer-events', 'none');
    } catch(e) {}
  });

  // Always raise label group above dots
  labelGroup.raise();

} // end drawStateMap

// ── ZOOM TO SELECTED STATE ONLY ───────────────────────────────
function zoomToState(stateAbbr, facs) {
  if (!mapProj || !topoUS) return;

  const stateName = STATE_NAMES[stateAbbr] || '';
  const states    = topojson.feature(topoUS, topoUS.objects.states);
  const feat      = states.features.find(f =>
    (f.properties.name || '').toLowerCase() === stateName.toLowerCase()
  );

  // Fit the projection to just this state
  const fitProj = d3.geoAlbersUsa();
  if (feat) {
    fitProj.fitExtent([[24, 24], [MAP_W - 24, MAP_H - 24]], feat);
  } else if (facs.length > 0) {
    // Fallback: fit to dot bounding box
    const lats = facs.map(f => f.lat);
    const lngs = facs.map(f => f.lng);
    const bbox = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [Math.min(...lngs)-0.5, Math.min(...lats)-0.5],
          [Math.max(...lngs)+0.5, Math.min(...lats)-0.5],
          [Math.max(...lngs)+0.5, Math.max(...lats)+0.5],
          [Math.min(...lngs)-0.5, Math.max(...lats)+0.5],
          [Math.min(...lngs)-0.5, Math.min(...lats)-0.5],
        ]]
      }
    };
    fitProj.fitExtent([[24, 24], [MAP_W - 24, MAP_H - 24]], bbox);
  }

  mapProj.scale(fitProj.scale()).translate(fitProj.translate());
  mapPath = d3.geoPath().projection(mapProj);

  // FIX: show ONLY the selected state outline, hide all others
  mapSvg.selectAll('.bg-state')
    .attr('d', mapPath)
    .attr('fill', f => {
      const name = (f.properties.name || '').toLowerCase();
      return name === stateName.toLowerCase() ? '#eaeae8' : 'none';
    })
    .attr('stroke', f => {
      const name = (f.properties.name || '').toLowerCase();
      return name === stateName.toLowerCase() ? 'rgba(30,20,10,0.7)' : 'none';
    })
    .attr('stroke-width', 1.2);
}

// ── TOOLTIP ───────────────────────────────────────────────────
let tooltip = null;

function showTooltip(event, d) {
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'map-tooltip';
    tooltip.style.cssText = [
      'position:fixed','z-index:9999',
      'background:#1a1a1a','color:#f0f0ee',
      'padding:12px 16px','border-radius:5px',
      "font-family:'Bitter',serif",'font-size:12px',
      'pointer-events:none','max-width:260px','line-height:1.65',
      'display:none','box-shadow:0 4px 16px rgba(0,0,0,0.25)',
    ].join(';');
    document.body.appendChild(tooltip);
  }

  const col  = STATUS_COLOR[d.status] || '#555';
  const pb   = d.pushback === 'Yes'
    ? '<div style="color:#f0c060;font-size:11px;margin-top:6px;padding-top:6px;' +
      'border-top:1px solid rgba(245,238,204,0.15)">&#9873; Community pushback on record</div>'
    : '';
  const mwRow = d.mw
    ? '<span style="color:rgba(245,238,204,0.5)">Capacity</span>' +
      '<span>' + d.mw + ' MW</span>'
    : '';

  tooltip.innerHTML =
    '<div style="font-weight:700;font-size:13px;margin-bottom:6px;padding-bottom:6px;' +
    'border-bottom:1px solid rgba(245,238,204,0.2)">' + (d.name || 'Unnamed') + '</div>' +
    '<div style="display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:11px">' +
    '<span style="color:rgba(245,238,204,0.5)">City</span>' +
    '<span>' + (d.city || 'Unknown') + '</span>' +
    '<span style="color:rgba(245,238,204,0.5)">Status</span>' +
    '<span><span style="display:inline-block;padding:1px 8px;border-radius:8px;' +
    'background:' + col + ';font-size:10px">' + d.status + '</span></span>' +
    '<span style="color:rgba(245,238,204,0.5)">Operator</span>' +
    '<span>' + (d.operator || 'Unknown') + '</span>' +
    mwRow +
    '</div>' + pb;

  tooltip.style.display = 'block';
  positionTooltip(event);
}

function hideTooltip() {
  if (tooltip) tooltip.style.display = 'none';
}

function positionTooltip(e) {
  if (!tooltip) return;
  const tw = 250, th = 120;
  const x  = e.clientX + 16;
  const y  = e.clientY - 10;
  tooltip.style.left = Math.min(x, window.innerWidth  - tw) + 'px';
  tooltip.style.top  = Math.min(y, window.innerHeight - th) + 'px';
}

document.addEventListener('mousemove', e => {
  if (tooltip && tooltip.style.display === 'block') positionTooltip(e);
});

// ── RANKINGS ──────────────────────────────────────────────────
function showTab(tab, btn) {
  activeTab    = tab;
  activeFilter = tab === 'total' ? 'all' : tab === 'companies' ? 'all' : tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const layout = document.querySelector('.rankings-layout');
  const panel  = document.getElementById('company-rankings-panel');

  if (tab === 'companies') {
    renderRankings(); // calls renderCompanyRankings which hides layout
  } else {
    // Restore normal layout, hide company panel
    if (layout) layout.style.display = '';
    if (panel)  panel.style.display  = 'none';
    renderRankings();
    drawStateMap(activeState);
  }
}

// Company data for rankings
const COMPANIES = [
  { s:'Amazon/AWS',     total:75, op:23, con:6,  pro:42 },
  { s:'Microsoft',      total:54, op:13, con:6,  pro:33 },
  { s:'Google',         total:33, op:10, con:5,  pro:16 },
  { s:'Meta',           total:19, op:9,  con:8,  pro:2  },
  { s:'STACK Infra',    total:16, op:12, con:0,  pro:4  },
  { s:'Digital Realty', total:16, op:12, con:1,  pro:3  },
  { s:'Equinix',        total:15, op:11, con:1,  pro:3  },
  { s:'Lumen',          total:12, op:12, con:0,  pro:0  },
  { s:'DataBank',       total:9,  op:7,  con:0,  pro:2  },
];

function renderRankings() {
  if (activeTab === 'companies') {
    renderCompanyRankings();
    return;
  }
  const keyMap = { total:'total', operating:'op', construction:'con', proposed:'pro' };
  const key    = keyMap[activeTab] || 'total';
  const sorted = [...STATES].sort((a, b) => b[key] - a[key]);
  const maxVal = sorted[0][key] || 1;

  document.getElementById('rankings-bars').innerHTML = sorted.map(d => {
    const num      = d[key];
    const isActive = d.s === activeState;
    const hl       = isActive
      ? 'background:rgba(26,26,26,0.07);outline:1.5px solid rgba(26,26,26,0.25);border-radius:2px;'
      : '';

    if (activeTab === 'total') {
      const opW  = (d.op  / maxVal * 100).toFixed(1);
      const conW = (d.con / maxVal * 100).toFixed(1);
      const proW = (d.pro / maxVal * 100).toFixed(1);
      const conL = +opW;
      const proL = conL + +conW;
      return `<div class="rank-row" style="${hl}" onclick="selectState('${d.s}')">
        <span class="rank-state" style="${isActive ? 'font-weight:700' : ''}">${d.s}</span>
        <div class="rank-track">
          <div class="rank-fill op"  style="width:${opW}%;left:0"></div>
          <div class="rank-fill con" style="width:${conW}%;left:${conL}%"></div>
          <div class="rank-fill pro" style="width:${proW}%;left:${proL}%"></div>
        </div>
        <span class="rank-num">${d.total}</span>
      </div>`;
    }

    const cls = activeTab === 'operating' ? 'op' : activeTab === 'construction' ? 'con' : 'pro';
    const w   = (num / maxVal * 100).toFixed(1);
    return `<div class="rank-row" style="${hl}" onclick="selectState('${d.s}')">
      <span class="rank-state" style="${isActive ? 'font-weight:700' : ''}">${d.s}</span>
      <div class="rank-track">
        <div class="rank-fill ${cls}" style="width:${w}%;left:0"></div>
      </div>
      <span class="rank-num">${num}</span>
    </div>`;
  }).join('');
}

function renderCompanyRankings() {
  // Hide the normal rankings+map layout, show the company panel
  const layout  = document.querySelector('.rankings-layout');
  const tabRow  = document.querySelector('.tab-row');
  let   panel   = document.getElementById('company-rankings-panel');

  if (layout) layout.style.display = 'none';

  if (!panel) {
    // Build the panel once and insert after the tab row
    panel = document.createElement('div');
    panel.id = 'company-rankings-panel';
    panel.style.cssText = 'margin-bottom:20px';
    tabRow.insertAdjacentElement('afterend', panel);
  }

  const maxVal = Math.max(...COMPANIES.map(c => c.total));

  panel.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 340px;gap:40px;align-items:start">
      <div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${COMPANIES.map(c => {
            const opW  = (c.op  / maxVal * 100).toFixed(1);
            const conW = (c.con / maxVal * 100).toFixed(1);
            const proW = (c.pro / maxVal * 100).toFixed(1);
            const conL = +opW;
            const proL = conL + +conW;
            return `<div class="rank-row" style="cursor:default">
              <span class="rank-state" style="width:100px;font-family:'Bitter',serif;font-size:0.78rem;white-space:nowrap">${c.s}</span>
              <div class="rank-track">
                <div class="rank-fill op"  style="width:${opW}%;left:0"></div>
                <div class="rank-fill con" style="width:${conW}%;left:${conL}%"></div>
                <div class="rank-fill pro" style="width:${proW}%;left:${proL}%"></div>
              </div>
              <span class="rank-num">${c.total}</span>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div style="background:var(--card-bg);border:1px solid var(--border);border-radius:6px;padding:24px">
        <div style="font-family:'Bitter',serif;font-size:1rem;color:var(--text);margin-bottom:14px">Top operators</div>
        <p style="font-size:0.85rem;line-height:1.8;color:var(--muted);margin-bottom:16px">
          Amazon leads with 75 facilities but 42 are still proposed.
          Meta has the most active construction with 8 facilities
          simultaneously underway. Lumen's 12 are all operating with none planned.
        </p>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:0.8rem;color:var(--muted);font-style:italic">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="width:10px;height:10px;border-radius:50%;background:#3d7a5e;display:inline-block;flex-shrink:0"></span>
            Operating / Expanding
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="width:10px;height:10px;border-radius:50%;background:#c08b3a;display:inline-block;flex-shrink:0"></span>
            Under Construction
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="width:10px;height:10px;border-radius:50%;background:#4a6fa5;display:inline-block;flex-shrink:0"></span>
            Proposed
          </div>
        </div>
      </div>
    </div>`;

  panel.style.display = 'block';
}


function selectState(abbr) {
  activeState = abbr;
  renderRankings();
  drawStateMap(abbr);
}

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderRankings();
  renderCompanyBarStatic();
  const tryInit = () => {
    if (typeof d3 !== 'undefined' && typeof topojson !== 'undefined' && typeof STATE_FACILITIES !== 'undefined') {
      initMap();
    } else {
      setTimeout(tryInit, 80);
    }
  };
  tryInit();
});

// ============================================================
// COMPANY SCROLLY — sticky number panel synced with narrative cards
// ============================================================

function initCompanyScrolly() {
  const chapters = document.querySelectorAll('.company-chapter');
  if (!chapters.length) return;

  // Animated counter for the sticky panel
  let currentRaf = null;
  function countTo(el, target, duration = 600) {
    if (currentRaf) cancelAnimationFrame(currentRaf);
    const start   = performance.now();
    const from    = parseInt(el.textContent) || 0;
    function tick(now) {
      const p    = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (target - from) * ease);
      if (p < 1) currentRaf = requestAnimationFrame(tick);
      else el.textContent = target;
    }
    currentRaf = requestAnimationFrame(tick);
  }

  // Update sticky panel to match active chapter
  function updateSticky(chapter) {
    const total = parseInt(chapter.dataset.total);
    const op    = parseInt(chapter.dataset.op    || 0);
    const con   = parseInt(chapter.dataset.con   || 0);
    const pro   = parseInt(chapter.dataset.pro   || 0);
    const name  = chapter.dataset.company;
    const note  = chapter.dataset.note;

    document.getElementById('csn-label').textContent = name;
    document.getElementById('csn-sub').textContent   = 'facilities';
    document.getElementById('csn-note').textContent  = note;

    // Animate count
    countTo(document.getElementById('csn-count'), total);

    // Rebuild mini bars
    const barsEl = document.getElementById('csn-bars');
    barsEl.innerHTML = '';

    const rows = [
      { cls: 'op',  label: 'Operating', n: op  },
      { cls: 'con', label: 'Building',  n: con },
      { cls: 'pro', label: 'Proposed',  n: pro },
    ].filter(r => r.n > 0);

    rows.forEach(r => {
      const pct = Math.round((r.n / total) * 100);
      barsEl.innerHTML += `
        <div class="csn-bar-row">
          <span class="csn-bar-label ${r.cls}">${r.label}</span>
          <div class="csn-bar-track">
            <div class="csn-bar-fill ${r.cls}" style="width:0%" data-pct="${pct}"></div>
          </div>
          <span class="csn-bar-num">${r.n}</span>
        </div>`;
    });

    // Animate bars after a short delay
    setTimeout(() => {
      barsEl.querySelectorAll('.csn-bar-fill').forEach(fill => {
        fill.style.width = fill.dataset.pct + '%';
      });
    }, 50);
  }

  // IntersectionObserver — fires when a chapter enters the viewport
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // Mark active
        chapters.forEach(c => c.classList.remove('active'));
        entry.target.classList.add('active');
        updateSticky(entry.target);
      }
    });
  }, {
    root:       null,
    rootMargin: '-30% 0px -50% 0px', // fires when chapter is in the middle third of the viewport
    threshold:  0,
  });

  chapters.forEach(c => observer.observe(c));

  // Init with first chapter
  if (chapters[0]) {
    chapters[0].classList.add('active');
    updateSticky(chapters[0]);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initCompanyScrolly();
  // Render company bar chart into the pre-placed panel on page 3
  renderCompanyBarStatic();
});

// Renders the company bars into #company-rankings-panel without touching the layout
function renderCompanyBarStatic() {
  const panel = document.getElementById('company-rankings-panel');
  if (!panel) return;

  const maxTotal = Math.max(...COMPANIES.map(c => c.total));

  panel.innerHTML = COMPANIES.map(c => {
    const pctTotal = (c.total / maxTotal * 100).toFixed(1);
    const pctOp    = (c.op    / c.total * 100).toFixed(1);
    const pctCon   = (c.con   / c.total * 100).toFixed(1);
    const pctPro   = (c.pro   / c.total * 100).toFixed(1);
    return `
      <div style="display:grid;grid-template-columns:160px 1fr 60px;
                  align-items:center;gap:12px;padding:8px 0;
                  border-bottom:1px solid var(--border)">
        <div style="font-family:'Bitter',serif;font-size:0.88rem;
                    color:var(--text)">${c.s}</div>
        <div style="position:relative;height:22px;background:rgba(144,152,160,0.08);
                    border-radius:2px;overflow:hidden">
          <div style="position:absolute;left:0;top:0;height:100%;
                      display:flex;border-radius:2px;overflow:hidden;width:${pctTotal}%">
            <div style="background:var(--operating);opacity:0.85;flex:${c.op}"></div>
            <div style="background:var(--construction);opacity:0.85;flex:${c.con}"></div>
            <div style="background:var(--proposed);opacity:0.75;flex:${c.pro}"></div>
          </div>
        </div>
        <div style="font-family:'Bitter',serif;font-size:0.88rem;
                    color:var(--muted);text-align:right">${c.total}</div>
      </div>`;
  }).join('') + `
    <div style="display:flex;gap:16px;margin-top:12px;font-size:0.75rem;
                font-style:italic;color:var(--muted);font-family:'Bitter',serif">
      <span><span style="display:inline-block;width:10px;height:10px;
        background:var(--operating);border-radius:2px;margin-right:4px;vertical-align:middle"></span>Operating</span>
      <span><span style="display:inline-block;width:10px;height:10px;
        background:var(--construction);border-radius:2px;margin-right:4px;vertical-align:middle"></span>Building</span>
      <span><span style="display:inline-block;width:10px;height:10px;
        background:var(--proposed);border-radius:2px;margin-right:4px;vertical-align:middle"></span>Proposed</span>
    </div>`;
}
// ============================================================
// county_map.js — Page 5
// Left map:  Data center density (normalized per state)
// Right map: Median household income (all 3,140 US counties)
// Both zoom to selected state. Scatter: income vs facilities.
// ============================================================

(function () {

const FIPS_TO_ABBR = {
  '01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT',
  '10':'DE','11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL',
  '18':'IN','19':'IA','20':'KS','21':'KY','22':'LA','23':'ME','24':'MD',
  '25':'MA','26':'MI','27':'MN','28':'MS','29':'MO','30':'MT','31':'NE',
  '32':'NV','33':'NH','34':'NJ','35':'NM','36':'NY','37':'NC','38':'ND',
  '39':'OH','40':'OK','41':'OR','42':'PA','44':'RI','45':'SC','46':'SD',
  '47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA','54':'WV',
  '55':'WI','56':'WY',
};

// ── STATE ─────────────────────────────────────────────────────
let DC_DATA     = [];   // 467 counties with data centers
let INCOME_DATA = {};   // fips → income (all 3,140 counties)
let TOPO        = null;
let dcMetric    = 'total';
let activeState = 'MI';

// SVG refs
let dcPaths, incPaths;
let dcSvg, incSvg;
let dcProj, incProj, dcPathFn, incPathFn;
let tooltip;
let scatterTooltip;
const MW = 420, MH = 280;

// ── INIT ──────────────────────────────────────────────────────
function init() {
  if (!document.getElementById('map-dc')) return;

  Promise.all([
    fetch('data/county_data.json').then(r => r.json()),
    fetch('data/county_income.json').then(r => r.json()),
    d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/counties-10m.json'),
  ]).then(([dcData, incomeArr, topo]) => {
    DC_DATA = dcData;
    TOPO    = topo;

    // Build income lookup by FIPS → income value
    incomeArr.forEach(r => { INCOME_DATA[r.fips] = r.income; });

    // Build DC lookup by name+state
    DC_DATA.forEach(d => {
      _dcLookup[`${d.county.toLowerCase()}||${d.state.toLowerCase()}`] = d;
    });

    buildMaps();
    buildScatter();
    buildLegends();
    updateCountyMaps();

  }).catch(err => console.error('county_map error:', err));
}

// ── LOOKUPS ───────────────────────────────────────────────────
const _dcLookup = {};

function getDCData(feature) {
  const sf   = feature.id.toString().padStart(5,'0').slice(0,2);
  const abbr = FIPS_TO_ABBR[sf];
  const name = (feature.properties.name || '').toLowerCase();
  return abbr ? (_dcLookup[`${name}||${abbr.toLowerCase()}`] || null) : null;
}

function getIncome(feature) {
  const fips = feature.id.toString().padStart(5,'0');
  return INCOME_DATA[fips] || null;
}

function getStateAbbr(feature) {
  return FIPS_TO_ABBR[feature.id.toString().padStart(5,'0').slice(0,2)] || null;
}

// ── BUILD BOTH MAP SVGS ───────────────────────────────────────
function buildMaps() {
  dcSvg  = makeSvg('map-dc');
  incSvg = makeSvg('map-income');

  dcProj   = d3.geoAlbersUsa().scale(900).translate([MW/2, MH/2]);
  incProj  = d3.geoAlbersUsa().scale(900).translate([MW/2, MH/2]);
  dcPathFn  = d3.geoPath().projection(dcProj);
  incPathFn = d3.geoPath().projection(incProj);

  const features = topojson.feature(TOPO, TOPO.objects.counties).features;

  // County fills
  dcPaths  = makePaths(dcSvg,  features, dcPathFn,  'dc');
  incPaths = makePaths(incSvg, features, incPathFn, 'income');

  // State border overlays (drawn on top so they're always visible)
  const stateFeat = topojson.feature(TOPO, TOPO.objects.states).features;
  [dcSvg, incSvg].forEach(svg => {
    svg.append('g')
      .selectAll('path')
      .data(stateFeat)
      .join('path')
      .attr('class','state-border')
      .attr('fill','none')
      .attr('stroke','rgba(44,30,10,0.35)')
      .attr('stroke-width', 0.6)
      .attr('pointer-events','none');
  });
}

function makeSvg(id) {
  return d3.select(`#${id}`).append('svg')
    .attr('viewBox', `0 0 ${MW} ${MH}`)
    .attr('width','100%').style('display','block');
}

function makePaths(svg, features, pathFn, type) {
  return svg.append('g')
    .selectAll('path')
    .data(features)
    .join('path')
    .attr('d', pathFn)
    .attr('stroke','rgba(144,152,160,0.12)')
    .attr('stroke-width', 0.25)
    .on('mouseover', (ev, d) => {
      const fips = d.id.toString().padStart(5,'0');
      highlightCounty(fips, ev, d);
    })
    .on('mouseout', () => {
      unhighlightCounty();
    });
}

// Highlight matching county on BOTH maps simultaneously
function highlightCounty(fips, ev, feature) {
  const dc  = getDCData(feature);
  const inc = getIncome(feature);
  if (dc || inc) showTip(ev, feature, dc, inc);

  // Stroke both maps' matching county
  [dcPaths, incPaths].forEach(paths => {
    if (!paths) return;
    paths
      .attr('stroke', d => d.id.toString().padStart(5,'0') === fips
        ? 'rgba(20,10,5,0.9)' : 'rgba(144,152,160,0.12)')
      .attr('stroke-width', d => d.id.toString().padStart(5,'0') === fips
        ? 1.8 : 0.25);
  });
}

function unhighlightCounty() {
  hideTip();
  [dcPaths, incPaths].forEach(paths => {
    if (!paths) return;
    paths
      .attr('stroke', 'rgba(144,152,160,0.12)')
      .attr('stroke-width', 0.25);
  });
}

// ── COLORS ────────────────────────────────────────────────────
const DC_COLORS = {
  total: ['#f0f0ee','#f0e8e6','#d4948a','#b86050','#a63d2f'],  // pink — all
  op:    ['#f0f0ee','#d4ede6','#8bbfab','#5aa08a','#3d7a5e'],  // emerald — operating
  pro:   ['#f0f0ee','#ccd8e8','#7898c0','#4a6fa5','#4a6fa5'],  // dusk blue — proposed
};
const INC_COLORS = ['#f0f0ee','#f0e8e6','#d4948a','#b86050','#a63d2f'];  // red — same as DC total  // gold — income

function lerp5(colors, t) {
  const clamped = Math.max(0, Math.min(t, 0.9999));
  const i = Math.floor(clamped * 4);
  return d3.interpolate(colors[i], colors[i+1])(clamped * 4 - i);
}

// DC color: normalized to MAX within the selected state
function dcColor(feature, stateMax) {
  const r = getDCData(feature);
  if (!r || r[dcMetric] === 0) return 'rgba(139,119,80,0.06)';
  const t = stateMax > 0 ? r[dcMetric] / stateMax : 0;
  return lerp5(DC_COLORS[dcMetric], t);
}

// Income color: always global scale ($25k – $180k)
function incomeColor(feature) {
  const inc = getIncome(feature);
  if (!inc) return 'rgba(139,119,80,0.06)';
  const t = (inc - 25000) / (180000 - 25000);
  return lerp5(INC_COLORS, t);
}

// ── COMPUTE STATE MAX (for normalization) ─────────────────────
function getStateMax(abbr) {
  const counties = DC_DATA.filter(d => d.state === abbr);
  if (!counties.length) return 1;
  return Math.max(...counties.map(d => d[dcMetric] || 0), 1);
}

// ── UPDATE BOTH MAPS ──────────────────────────────────────────
window.updateCountyMaps = function () {
  const sel = document.getElementById('state-select');
  activeState = sel ? sel.value : 'VA';

  if (!dcPaths || !incPaths) return;

  // Zoom both maps
  zoomToState(activeState);

  const stateMax = getStateMax(activeState);

  // DC map
  dcPaths.transition().duration(300)
    .attr('fill', d => {
      const abbr = getStateAbbr(d);
      if (abbr !== activeState) return 'rgba(139,119,80,0.04)';
      return dcColor(d, stateMax);
    })
    .attr('opacity', d => getStateAbbr(d) === activeState ? 1 : 0.12);

  // Income map — always all counties colored
  incPaths.transition().duration(300)
    .attr('fill', d => incomeColor(d))
    .attr('opacity', d => getStateAbbr(d) === activeState ? 1 : 0.18);

  buildLegends();
};

// ── ZOOM ──────────────────────────────────────────────────────
function zoomToState(abbr) {
  if (!TOPO) return;
  const stateFips = Object.entries(FIPS_TO_ABBR).find(([,a]) => a === abbr)?.[0];
  if (!stateFips) return;
  const feat = topojson.feature(TOPO, TOPO.objects.states).features
    .find(f => f.id.toString().padStart(2,'0') === stateFips);
  if (!feat) return;

  const PAD = 24;
  [[dcSvg, dcProj, 'dc'], [incSvg, incProj, 'inc']].forEach(([svg, proj, tag]) => {
    const p2 = d3.geoAlbersUsa();
    p2.fitExtent([[PAD, PAD], [MW-PAD, MH-PAD]], feat);
    proj.scale(p2.scale()).translate(p2.translate());
    const pf = d3.geoPath().projection(proj);
    if (tag === 'dc') dcPathFn = pf; else incPathFn = pf;
    svg.selectAll('path').attr('d', pf);
  });
}

function resetZoom() {
  [[dcSvg, dcProj, 'dc'], [incSvg, incProj, 'inc']].forEach(([svg, proj, tag]) => {
    proj.scale(900).translate([MW/2, MH/2]);
    const pf = d3.geoPath().projection(proj);
    if (tag === 'dc') dcPathFn = pf; else incPathFn = pf;
    svg.selectAll('path').attr('d', pf);
  });
}

// ── METRIC SWITCH ─────────────────────────────────────────────
window.setDCMetric = function (metric, btn) {
  dcMetric = metric;
  document.querySelectorAll('.hm-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  updateCountyMaps();
};

// ── LEGENDS ───────────────────────────────────────────────────
function buildLegends() {
  renderLegend('legend-dc',     DC_COLORS[dcMetric], 'Fewer', 'More (within state)');
  renderLegend('legend-income', INC_COLORS,           'Lower income', 'Higher income');  // red scale
}

function renderLegend(id, colors, leftLabel, rightLabel) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = `
    <div style="display:inline-flex;align-items:center;gap:4px;
                font-family:'Bitter',serif;font-size:0.68rem;
                color:var(--muted);font-style:italic">
      <span>${leftLabel}</span>
      ${colors.map(c => `<span style="display:inline-block;width:26px;height:8px;
        background:${c};border-radius:1px;border:0.5px solid rgba(139,119,80,0.2)"></span>`).join('')}
      <span>${rightLabel}</span>
    </div>`;
}

// ── TOOLTIP ───────────────────────────────────────────────────
function showTip(ev, feature, dc, inc) {
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.style.cssText = [
      'position:fixed','z-index:9999','background:#1a1a1a','color:#f0f0ee',
      'padding:10px 14px','border-radius:4px',
      "font-family:'Bitter',serif",'font-size:12px',
      'pointer-events:none','max-width:230px','line-height:1.6','display:none',
    ].join(';');
    document.body.appendChild(tooltip);
  }

  const sf    = feature.id.toString().padStart(5,'0').slice(0,2);
  const abbr  = feature._state || FIPS_TO_ABBR[sf] || '';
  const cname = feature.properties.name || '';
  const incStr = inc ? `<div style="color:rgba(245,238,204,0.75);font-size:11px;margin-top:2px">
    Median income: $${inc.toLocaleString()}</div>` : '';

  let dcStr = '';
  if (dc) {
    const other = dc.total - dc.op - dc.con - dc.pro;
    const rows = [
      dc.op  > 0 ? `<span style="color:#7dbf5a">${dc.op} operating</span>` : '',
      dc.con > 0 ? `<span style="color:#e8c060">${dc.con} building</span>` : '',
      dc.pro > 0 ? `<span style="color:#8ab0e8">${dc.pro} proposed</span>` : '',
      other  > 0 ? `<span style="color:#9098a0">${other} other</span>` : '',
    ].filter(Boolean).join(' ');
    dcStr = `<div style="display:flex;flex-wrap:wrap;gap:6px;font-size:11px;margin-top:3px">${rows}</div>
    <div style="font-size:12px;margin-top:2px">Total: <strong>${dc.total}</strong></div>`;
  } else {
    dcStr = `<div style="color:rgba(245,238,204,0.5);font-size:11px;margin-top:3px">No data centers</div>`;
  }

  tooltip.innerHTML = `
    <div style="font-weight:700;margin-bottom:3px">${cname}, ${abbr}</div>
    ${dcStr}${incStr}`;
  tooltip.style.display = 'block';
  moveTip(ev);
}
function hideTip() { if (tooltip) tooltip.style.display = 'none'; }
function moveTip(ev) {
  if (!tooltip) return;
  tooltip.style.left = Math.min(ev.clientX+14, window.innerWidth-250)+'px';
  tooltip.style.top  = Math.min(ev.clientY-10, window.innerHeight-140)+'px';
}
document.addEventListener('mousemove', moveTip);

// ── SCATTER ───────────────────────────────────────────────────
function buildScatter() {
  const wrap = document.getElementById('scatter-chart');
  if (!wrap) return;

  const data = DC_DATA.filter(d => d.income && d.total >= 1);

  const margin = {top:56, right:130, bottom:72, left:56};
  const TW = 600 - margin.left - margin.right;
  const TH = 480 - margin.top  - margin.bottom;

  // Zoom instruction
  const hint = document.createElement('div');
  hint.style.cssText = "font-family:'Bitter',serif;font-size:0.75rem;" +
    "font-style:italic;color:var(--muted);margin-bottom:6px;text-align:right;opacity:0.7";
  hint.textContent = 'Scroll to zoom · Click and drag to pan · Double-click to reset';
  wrap.insertBefore(hint, wrap.firstChild);

  const svg = d3.select(wrap).append('svg')
    .attr('viewBox', `0 0 ${TW+margin.left+margin.right} ${TH+margin.top+margin.bottom}`)
    .attr('width','100%')
    .style('display','block');

  // Clip path so dots don't bleed outside axes on zoom
  svg.append('defs').append('clipPath')
    .attr('id','scatter-clip')
    .append('rect')
    .attr('x',0).attr('y',0)
    .attr('width',TW).attr('height',TH);

  const g = svg.append('g').attr('transform',`translate(${margin.left},${margin.top})`);

  // Base scales
  const xBase  = d3.scaleLinear().domain([30000, 200000]).range([0, TW]);
  const yBase  = d3.scaleSqrt().domain([0, 250]).range([TH, 0]);

  // Current transform (updated on zoom)
  let xScale = xBase.copy();
  let yScale = yBase.copy();

  function jitterY(d) {
    let h = 0;
    for (let i = 0; i < d.county.length; i++)
      h = (Math.imul(31, h) + d.county.charCodeAt(i)) | 0;
    return ((h & 0xffff) / 0xffff - 0.5) * 4;
  }

  // Grid lines group (redrawn on zoom)
  const gridG = g.append('g').attr('class','grid-lines');

  // Median income line (repositioned on zoom)
  const medianLine = g.append('line')
    .attr('stroke','rgba(26,26,26,0.25)')
    .attr('stroke-dasharray','4,3').attr('stroke-width',1);
  const medianLabel = g.append('text')
    .attr('font-size','9px').attr('font-style','italic')
    .attr('font-family',"'Bitter',serif")
    .attr('fill','rgba(26,26,26,0.4)').text('US median');
  g.append('text')
    .attr('x',xBase(66062)+5).attr('y',26)
    .text('$66,062')
    .attr('font-size','9px').attr('font-weight','600')
    .attr('font-style','normal')
    .attr('font-family',"'Bitter',serif")
    .attr('fill','rgba(26,26,26,0.55)');

  // Dots layer — clipped
  const dotsG = g.append('g').attr('clip-path','url(#scatter-clip)');

  // Sort large first
  const sorted = [...data].sort((a,b) => b.total - a.total);

  function dotR(d) {
    return d.total >= 100 ? 11 : d.total >= 40 ? 8
         : d.total >= 15  ? 6  : d.total >= 5  ? 4 : 2.8;
  }

  function dotR(d) {
    return d.total >= 100 ? 11 : d.total >= 40 ? 8
         : d.total >= 15  ? 6  : d.total >= 5  ? 4 : 2.8;
  }

  const circles = dotsG.selectAll('circle').data(sorted).join('circle')
    .attr('fill', '#a63d2f')
    .attr('opacity', d => d.total >= 5 ? 0.75 : 0.45)
    .attr('stroke', 'rgba(163,61,47,0.2)')
    .attr('stroke-width', 0.5)
    .style('cursor', 'pointer')
    .on('mouseover', function(ev, d) {
      showScatterTip(ev, d);
      d3.select(this)
        .attr('opacity', 1)
        .attr('stroke', 'rgba(26,26,26,0.7)')
        .attr('stroke-width', 1.8);
    })
    .on('mouseout', function(ev, d) {
      if (scatterTooltip) scatterTooltip.style.display = 'none';
      d3.select(this)
        .attr('opacity', d.total >= 5 ? 0.75 : 0.45)
        .attr('stroke', 'rgba(163,61,47,0.2)')
        .attr('stroke-width', 0.5);
    });

  // Outlier labels layer — clipped
  const labelsG = g.append('g');
  const outliers = [
    {county:'Loudoun',       state:'VA', dx:-10, dy:-10, anchor:'end'},
    {county:'Prince William',state:'VA', dx: 10, dy:-10, anchor:'start'},
    {county:'Fulton',        state:'GA', dx: 10, dy: -8, anchor:'start'},
    {county:'Coahoma',       state:'MS', dx:  8, dy:-12, anchor:'start'},
  ];
  const labelEls = outliers.map(l => {
    const d = data.find(c => c.county===l.county && c.state===l.state);
    if (!d) return null;
    const grp = labelsG.append('g');
    const bg  = grp.append('rect')
      .attr('rx', 2)
      .attr('fill', 'rgba(240,240,238,0.9)')
      .attr('stroke', 'rgba(26,26,26,0.15)')
      .attr('stroke-width', 0.5);
    const txt = grp.append('text')
      .text(`${l.county}, ${l.state}`)
      .attr('font-size','8.5px').attr('font-style','italic')
      .attr('font-family',"'Bitter',serif")
      .attr('fill','#1a1a1a').attr('text-anchor',l.anchor);
    return { el: txt, bg, grp, d, dx:l.dx, dy:l.dy };
  }).filter(Boolean);

  // Axes
  const xAxisG = g.append('g').attr('transform',`translate(0,${TH})`);
  const yAxisG = g.append('g');

  // Axis labels
  g.append('text').attr('x',TW/2).attr('y',TH+62)
    .text('County median household income (2019–2023)')
    .attr('text-anchor','middle').attr('font-size','10px').attr('font-style','italic')
    .attr('font-family',"'Bitter',serif").attr('fill','#9098a0');
  g.append('text').attr('transform','rotate(-90)').attr('x',-TH/2).attr('y',-40)
    .text('Facilities (√ scale)')
    .attr('text-anchor','middle').attr('font-size','10px').attr('font-style','italic')
    .attr('font-family',"'Bitter',serif").attr('fill','#9098a0');

  // Size legend — outside chart right side
  const legendX = TW + 24;
  g.append('text').attr('x',legendX).attr('y',12)
    .text('Circle size').attr('font-size','11px').attr('font-style','italic')
    .attr('font-family',"'Bitter',serif").attr('fill','#1a1a1a');

  [{r:3,label:'1–4'},{r:6,label:'5–49'},{r:11,label:'50+'}]
  .forEach((s,i) => {
    const cy = 32 + i*26, cx = legendX + 12;
    g.append('circle').attr('cx',cx).attr('cy',cy).attr('r',s.r)
      .attr('fill','#a63d2f').attr('opacity',0.45)
      .attr('stroke','rgba(166,61,47,0.35)').attr('stroke-width',0.6);
    g.append('text').attr('x',cx+16).attr('y',cy+4).text(s.label)
      .attr('font-size','9.5px').attr('font-style','italic')
      .attr('font-family',"'Bitter',serif").attr('fill','#6b6b72');
  });

  // ── SCATTER TOOLTIP ─────────────────────────────────────────
  function showScatterTip(ev, d) {
    if (!scatterTooltip) {
      scatterTooltip = document.createElement('div');
      scatterTooltip.style.cssText = [
        'position:fixed','z-index:9999',
        'background:#1a1a1a','color:#f5f4f0',
        'padding:12px 16px','border-radius:4px',
        "font-family:'Bitter',serif",'font-size:12px',
        'pointer-events:none','max-width:240px',
        'line-height:1.6','display:none',
        'box-shadow:0 4px 16px rgba(0,0,0,0.3)',
      ].join(';');
      document.body.appendChild(scatterTooltip);
    }
    const inc = d.income ? '$' + d.income.toLocaleString() : 'n/a';
    scatterTooltip.innerHTML =
      '<div style="font-weight:700;font-size:14px;margin-bottom:6px;' +
      'padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.15)">' +
      d.county + ' County, ' + d.state + '</div>' +
      '<div style="display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:12px">' +
      '<span style="color:rgba(255,255,255,0.5)">Income</span>' +
      '<span style="font-weight:600">' + inc + '</span>' +
      '<span style="color:rgba(255,255,255,0.5)">Total</span>' +
      '<span>' + d.total + ' facilities</span>' +
      '<span style="color:rgba(255,255,255,0.5)">Operating</span>' +
      '<span style="color:#5db890">' + d.op + '</span>' +
      '<span style="color:rgba(255,255,255,0.5)">Building</span>' +
      '<span style="color:#d4a060">' + d.con + '</span>' +
      '<span style="color:rgba(255,255,255,0.5)">Proposed</span>' +
      '<span style="color:#7a9fd4">' + d.pro + '</span>' +
      '</div>';
    scatterTooltip.style.display = 'block';
    // Position near cursor
    const x = Math.min(ev.clientX + 16, window.innerWidth  - 260);
    const y = Math.min(ev.clientY - 10, window.innerHeight - 180);
    scatterTooltip.style.left = x + 'px';
    scatterTooltip.style.top  = y + 'px';
  }

  // ── RENDER function: redraws positions after zoom ────────────
  function render() {
    // Grid
    gridG.call(
      d3.axisLeft(yScale).ticks(6).tickSize(-TW).tickFormat('')
    );
    gridG.select('.domain').remove();
    gridG.selectAll('.tick line').attr('stroke','rgba(26,26,26,0.07)');

    // Axes
    xAxisG.call(d3.axisBottom(xScale).ticks(7)
      .tickFormat(d => '$'+d3.format(',')(d)))
    .call(styleAxis)
    .selectAll('text')
      .attr('transform','rotate(-45)')
      .style('text-anchor','end')
      .attr('dx','-0.5em')
      .attr('dy','0.15em');
    yAxisG.call(d3.axisLeft(yScale)
      .tickValues([1,5,10,25,50,100,187]).tickFormat(d => d)).call(styleAxis);

    // Median line
    const mx = xScale(66062);
    medianLine.attr('x1',mx).attr('x2',mx).attr('y1',0).attr('y2',TH);
    medianLabel.attr('x',mx+4).attr('y',14);

    // Dots
    circles
      .attr('cx', d => xScale(d.income))
      .attr('cy', d => yScale(d.total) + jitterY(d))
      .attr('r',  d => dotR(d));

    // Labels
    labelEls.forEach(({el, d, dx, dy}) => {
      const cx = xScale(d.income);
      const cy = yScale(d.total);
      const visible = cx >= 0 && cx <= TW && cy >= 0 && cy <= TH;
      el.attr('x', cx + dx).attr('y', cy + dy)
        .attr('opacity', visible ? 1 : 0);
    });
  }

  render(); // initial draw

  // ── ZOOM ────────────────────────────────────────────────────
  const zoom = d3.zoom()
    .scaleExtent([1, 20])
    .translateExtent([[0, 0], [TW, TH]])
    .extent([[0, 0], [TW, TH]])
    .on('zoom', (event) => {
      const t = event.transform;
      xScale = t.rescaleX(xBase);
      yScale = t.rescaleY(yBase);
      render();
    });

  // Apply zoom to the SVG — circles remain interactive underneath
  svg.style('cursor','crosshair')
    .call(zoom)
    .on('dblclick.zoom', function() {
      svg.transition().duration(400)
        .call(zoom.transform, d3.zoomIdentity);
    });

  // Restore pointer-events on dots group so hover still works
  dotsG.attr('pointer-events','all');
}


function styleAxis(ax) {
  ax.select('.domain').attr('stroke','rgba(26,26,26,0.2)').attr('stroke-width',1);
  ax.selectAll('.tick line').attr('stroke','rgba(26,26,26,0.1)');
  ax.selectAll('text').style('font-size','10px')
    .style('font-family',"'Bitter',serif").style('fill','#5a5568');
}

// ── START ─────────────────────────────────────────────────────
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();
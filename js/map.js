// ============================================================
// map.js — D3 v7 + TopoJSON
// ============================================================

const WIDTH  = 960;
const HEIGHT = 540;

const svg            = d3.select('#map-canvas');
const usGroup        = svg.select('#us-outline');
const operatingGroup = svg.select('#dots-operating');
const conGroup       = svg.select('#dots-construction');
const proposedGroup  = svg.select('#dots-proposed');

const projection = d3.geoAlbersUsa()
  .scale(1000)
  .translate([WIDTH / 2, HEIGHT / 2]);

const pathGen = d3.geoPath().projection(projection);

// ── Draw US map ───────────────────────────────────────────────
d3.json('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json')
  .then(us => {
    const states    = topojson.feature(us, us.objects.states);
    const stateMesh = topojson.mesh(us, us.objects.states, (a, b) => a !== b);
    const nation    = topojson.mesh(us, us.objects.nation);

    usGroup.append('path')
      .datum(topojson.feature(us, us.objects.nation))
      .attr('d', pathGen)
      .attr('fill', 'rgba(0,0,0,0.04)')
      .attr('stroke', 'none');

    usGroup.selectAll('.state')
      .data(states.features)
      .join('path')
      .attr('class', 'state')
      .attr('d', pathGen)
      .attr('fill', 'transparent')
      .attr('stroke', 'rgba(60,45,20,0.5)')
      .attr('stroke-width', 0.6)
      .attr('stroke-linejoin', 'round');

    usGroup.append('path')
      .datum(stateMesh)
      .attr('d', pathGen)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(60,45,20,0.45)')
      .attr('stroke-width', 0.6)
      .attr('stroke-linejoin', 'round');

    usGroup.append('path')
      .datum(nation)
      .attr('d', pathGen)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(20,15,10,0.85)')
      .attr('stroke-width', 2)
      .attr('stroke-linejoin', 'round');

    buildDots();
  })
  .catch(err => {
    console.error('TopoJSON failed:', err);
    buildDots();
  });

// ── Pre-compute dot positions + random delays ─────────────────
// Nothing is drawn until showLayer() fires on scroll.
const dotData = {};

function buildDots() {
  const operating    = DATA.filter(d => d.status_clean === 'Operating' || d.status_clean === 'Expanding');
  const construction = DATA.filter(d => d.status_clean === 'Under Construction');
  const proposed     = DATA.filter(d => d.status_clean === 'Proposed');

  dotData.operating    = prepareDots(operating,    '#3d7a5e', 2.5);
  dotData.construction = prepareDots(construction, '#c08b3a', 3.0);
  dotData.proposed     = prepareDots(proposed,     '#4a6fa5', 2.5);
}

function prepareDots(points, color, r) {
  const shuffled = [...points].sort(() => Math.random() - 0.5);
  const SPREAD   = 2000; // ms — total window dots spread across

  return shuffled
    .map(d => {
      const p = projection([d.lng, d.lat]);
      if (!p) return null;
      return {
        cx:    p[0],
        cy:    p[1],
        r,
        color,
        delay: Math.random() * SPREAD,
        name:  d.facility_name || '',
      };
    })
    .filter(Boolean);
}

// ── Reveal dots when layer triggers ──────────────────────────
// Timers start from the moment showLayer() is called —
// perfectly in sync with the scroll, not page load.
const activeTimers = {};

function revealDots(layer, group) {
  const dots    = dotData[layer] || [];
  const SPREAD  = 7000;
  const FADEDUR = 300;

  // Cancel any leftover timers from a previous reveal
  (activeTimers[layer] || []).forEach(t => clearTimeout(t));
  activeTimers[layer] = [];

  // Remove old circles so we start fresh
  group.selectAll('circle').remove();

  dots.forEach(d => {
    const circle = group.append('circle')
      .attr('cx', d.cx)
      .attr('cy', d.cy)
      .attr('r',  d.r)
      .attr('fill', d.color)
      .attr('opacity', 0)
      .attr('data-name', d.name);

    const t = setTimeout(() => {
      circle.transition()
        .duration(FADEDUR)
        .attr('opacity', 0.9);
    }, d.delay);

    activeTimers[layer].push(t);
  });
}

// ── Counter — synced with dots, snaps on fast scroll ─────────
const runningCounters = {};
const counterEls      = {};
const counterTargets  = {};

function animateCounter(el, target, layer) {
  // If another counter is still running, snap it to its final number
  Object.keys(runningCounters).forEach(l => {
    if (l !== layer) {
      cancelAnimationFrame(runningCounters[l]);
      counterEls[l].textContent = counterTargets[l].toLocaleString();
      delete runningCounters[l];
    }
  });

  counterEls[layer]     = el;
  counterTargets[layer] = target;

  const DURATION = 2000; // matches dot SPREAD so they finish together
  const start    = performance.now();

  function tick(now) {
    const progress = Math.min((now - start) / DURATION, 1);
    el.textContent = Math.round(progress * target).toLocaleString();
    if (progress < 1) {
      runningCounters[layer] = requestAnimationFrame(tick);
    } else {
      el.textContent = target.toLocaleString(); // guarantee exact final number
      delete runningCounters[layer];
    }
  }

  runningCounters[layer] = requestAnimationFrame(tick);
}

// ── Scroll logic ──────────────────────────────────────────────
const targets = { operating: 529, construction: 119, proposed: 651 };
const active  = { operating: false, construction: false, proposed: false, all: false };

const legend   = document.getElementById('legend');
const triggers = {
  operating:    document.getElementById('trigger-operating'),
  construction: document.getElementById('trigger-construction'),
  proposed:     document.getElementById('trigger-proposed'),
  all:          document.getElementById('trigger-all'),
};

const groups = {
  operating:    operatingGroup,
  construction: conGroup,
  proposed:     proposedGroup,
};

function showLayer(layer) {
  document.getElementById(`dots-${layer}`).style.opacity = '1';
  document.getElementById(`stat-${layer}`).style.opacity = '1';
  document.getElementById(`leg-${layer}`).style.opacity  = '1';
  document.getElementById(`narrative-${layer}`).classList.add('visible');

  revealDots(layer, groups[layer]);

  animateCounter(
    document.getElementById(`stat-${layer}`).querySelector('.counter-anim'),
    targets[layer],
    layer
  );
}

function hideLayer(layer) {
  // Cancel pending dot timers
  (activeTimers[layer] || []).forEach(t => clearTimeout(t));
  activeTimers[layer] = [];

  document.getElementById(`dots-${layer}`).style.opacity = '0';
  document.getElementById(`stat-${layer}`).style.opacity = '0';
  document.getElementById(`leg-${layer}`).style.opacity  = '0';
  document.getElementById(`narrative-${layer}`).classList.remove('visible');

  // Clear circles so they redraw fresh next show
  groups[layer].selectAll('circle').remove();
}

function onScroll() {
  const scrollY      = window.scrollY;
  const containerTop = document.getElementById('scroll-container').offsetTop;
  const threshold    = window.innerHeight * 0.3;

  const opTop   = triggers.operating.offsetTop    + containerTop;
  const conTop  = triggers.construction.offsetTop + containerTop;
  const propTop = triggers.proposed.offsetTop     + containerTop;
  const allTop  = triggers.all.offsetTop          + containerTop;

  // Operating
  if (scrollY >= opTop - threshold) {
    if (!active.operating) {
      active.operating = true;
      showLayer('operating');
      legend.style.opacity = '1';
    }
  } else if (active.operating) {
    active.operating = false;
    hideLayer('operating');
  }

  // Under Construction
  if (scrollY >= conTop - threshold) {
    if (!active.construction) {
      active.construction = true;
      showLayer('construction');
      document.getElementById('narrative-operating').classList.remove('visible');
    }
  } else if (active.construction) {
    active.construction = false;
    hideLayer('construction');
    if (active.operating) document.getElementById('narrative-operating').classList.add('visible');
  }

  // Proposed
  if (scrollY >= propTop - threshold) {
    if (!active.proposed) {
      active.proposed = true;
      showLayer('proposed');
      document.getElementById('narrative-construction').classList.remove('visible');
    }
  } else if (active.proposed) {
    active.proposed = false;
    hideLayer('proposed');
    if (active.construction) document.getElementById('narrative-construction').classList.add('visible');
  }

  // All shown
  if (scrollY >= allTop - threshold) {
    if (!active.all) {
      active.all = true;
      document.getElementById('narrative-proposed').classList.remove('visible');
    }
  } else if (active.all) {
    active.all = false;
    if (active.proposed) document.getElementById('narrative-proposed').classList.add('visible');
  }
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();
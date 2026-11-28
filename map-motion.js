// Screen-space effects sit above the cached world. Camera changes reproject them;
// idle water and selection animate independently of the terrain renderer.
const svgNS = 'http://www.w3.org/2000/svg';
let mapSequence = 0;
function node(tag, attributes = {}) {
  const el = document.createElementNS(svgNS, tag);
  Object.entries(attributes).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
}

export function createMapMotion(container, reduced) {
  const overlay = node('svg', { class: 'atlas-motion', 'aria-hidden': 'true', focusable: 'false' });
  const water = node('g', { class: 'water-glints', fill: 'none' });
  const route = node('path', { class: 'charted-route' });
  const maskId = 'atlas-label-mask-' + ++mapSequence;
  const defs = node('defs');
  const mask = node('mask', { id: maskId, maskUnits: 'userSpaceOnUse', x: 0, y: 0 });
  const clear = node('rect', { fill: 'white' });
  const badgeMask = node('path', { fill: 'black' });
  mask.append(clear, badgeMask);
  defs.append(mask);
  const tile = node('g', { class: 'selected-hex', mask: 'url(#' + maskId + ')' });
  const tileShadow = node('path', { class: 'hex-shadow' });
  const tileLight = node('path', { class: 'hex-light' });
  const corners = node('path', { class: 'hex-corners' });
  tile.append(tileShadow, tileLight, corners);
  const flag = node('g', { class: 'expedition-standard' });
  flag.append(
    node('ellipse', { cx: 0, cy: 1, rx: 8, ry: 3, fill: '#253728', opacity: '.54' }),
    node('path', { d: 'm-3 0 3-2 4 2-3 2Z', fill: '#f0cf88', stroke: '#58462b' }),
    node('path', { d: 'M0 0v-24', stroke: '#423822', 'stroke-width': 3 }),
    node('path', { d: 'M0 -1v-24', stroke: '#f5da95', 'stroke-width': 1.15 }),
    node('path', {
      d: 'M1-23q5-2 10 0l5 1-4 3 2 4q-7-3-13-1Z',
      fill: '#af533e',
      stroke: '#4a3724',
      'stroke-width': 1.1,
    }),
    node('path', { d: 'M5-21l3-1 2 2-3 2Z', fill: '#ffe1a2' }),
    node('circle', { cx: 0, cy: -24, r: 1.7, fill: '#ffdf91' }),
  );
  const feedback = node('text', { class: 'map-feedback', 'text-anchor': 'middle' });
  const aim = node('path', {
    class: 'keyboard-reticle',
    d: 'M-9 0h5M4 0h5M0-9v5M0 4v5',
    fill: 'none',
  });
  overlay.append(defs, water, route, tile, flag, feedback, aim);
  container.append(overlay);

  let view = null,
    waterKey = '',
    waterSize = 0,
    charted = [],
    origin = null,
    marker = null;
  let journey = null,
    pulse = null,
    clock = 0,
    previousTime = null,
    frame = 0;
  let tripTitle = '',
    lastAttempts = 0,
    lastPoints = 0;
  const waterCells = new Map();
  const hidden = () => document.hidden || !!document.querySelector('dialog[open]');
  const write = (element, name, value) => {
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  };
  const translate = ([x, y]) => 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')';
  const path = (points) =>
    points.length ? 'M' + points.map((p) => p.map((n) => n.toFixed(2)).join(' ')).join('L') : '';
  const screen = (point) => view.screenAt(...point);
  function markerAt() {
    if (!journey) return marker;
    const t = Math.min(1, Math.max(0, (clock - journey.start) / journey.duration));
    const eased = t * t * (3 - 2 * t);
    return journey.from.map((value, i) => value + (journey.to[i] - value) * eased);
  }
  function renderRoute() {
    if (!view) return;
    const point = markerAt();
    const routePoints = origin ? [origin, ...charted] : [];
    if (journey && routePoints.length > 1) routePoints[routePoints.length - 1] = point;
    write(route, 'd', path(routePoints.map(screen)));
    flag.style.display = point ? '' : 'none';
    if (point) {
      const [x, y] = screen(point);
      flag.setAttribute('transform', translate([x + 8, y - 2]));
    }
    if (pulse) {
      const elapsed = Math.min(1, (clock - pulse.start) / 1800);
      const [x, y] = screen(pulse.point);
      feedback.textContent = pulse.text;
      feedback.setAttribute(
        'transform',
        translate([x + 14, y - 32 - (reduced.matches ? 0 : 12 * elapsed)]),
      );
      feedback.style.opacity = String(reduced.matches ? 1 : Math.min(1, (1 - elapsed) * 4));
    } else feedback.textContent = '';
  }
  function advance(time) {
    frame = 0;
    if (hidden()) {
      previousTime = null;
      return;
    }
    if (previousTime !== null) clock += Math.min(80, time - previousTime);
    previousTime = time;
    if (journey && (reduced.matches || clock >= journey.start + journey.duration)) {
      marker = journey.to;
      journey = null;
    }
    if (pulse && clock - pulse.start >= 1800) pulse = null;
    renderRoute();
    if (journey || pulse) frame = requestAnimationFrame(advance);
    else previousTime = null;
  }
  function wake() {
    const paused = hidden();
    overlay.classList.toggle('motion-paused', paused);
    if (paused) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = null;
    } else if (!frame && (journey || pulse)) frame = requestAnimationFrame(advance);
  }
  // A route briefing opens immediately after a correct guess. Advance the
  // standard while the player can actually see it, including after dismissal.
  const dialogs = new MutationObserver(wake);
  dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', wake);

  function setExpedition(s, provincePoint, selectedPoint) {
    const ids = s.charted || [];
    const points = ids.map(provincePoint).filter(Boolean);
    const fresh = !tripTitle || s.routeTitle !== tripTitle || points.length < charted.length;
    if ((!s.active && !s.completed) || !s.routeTitle) {
      origin = marker = journey = pulse = null;
      tripTitle = '';
      charted = [];
      lastAttempts = lastPoints = 0;
    } else if (fresh) {
      // On journal restore, only connect stops the player has discovered.
      origin = points.length ? points[0] : selectedPoint;
      marker = points.at(-1) || origin;
      journey = pulse = null;
      tripTitle = s.routeTitle;
      charted = points;
      lastAttempts = s.attempts;
      lastPoints = s.points;
    } else {
      if (points.length > charted.length) {
        const from = markerAt() || selectedPoint,
          to = points.at(-1);
        marker = to;
        journey = !reduced.matches && from && to ? { from, to, start: clock, duration: 900 } : null;
        pulse = { text: '+' + (s.points - lastPoints), point: to, start: clock };
      } else if (s.attempts > lastAttempts && selectedPoint) {
        pulse = { text: 'Try again', point: selectedPoint, start: clock };
      }
      charted = points;
      lastPoints = s.points;
      lastAttempts = s.attempts;
    }
    renderRoute();
    wake();
  }
  function renderWater({ worldAt, screenAt, width, height, scale, terrain }) {
    const [left, top] = worldAt(0, 0),
      [right, bottom] = worldAt(width, height);
    const dx = 96,
      dy = 52,
      size = scale > 3 ? 0.35 : 0.67;
    const firstCol = Math.floor(left / dx) - 1,
      lastCol = Math.ceil(right / dx);
    const firstRow = Math.floor(top / dy) - 1,
      lastRow = Math.ceil(bottom / dy);
    write(water, 'transform', translate(screenAt(0, 0)) + ' scale(' + scale + ')');
    const key = [firstCol, lastCol, firstRow, lastRow, size, terrain, scale < 0.66].join(',');
    if (key === waterKey) return;
    waterKey = key;
    if (!terrain || scale < 0.66) {
      if (waterCells.size) water.replaceChildren();
      waterCells.clear();
      return;
    }
    // Keep waves and their animation phase when neighboring cells enter or
    // leave the view. Land cells are also cached to avoid repeated hit tests.
    for (const [id, cell] of waterCells) {
      if (cell.row < firstRow || cell.row > lastRow || cell.col < firstCol || cell.col > lastCol) {
        cell.wave?.remove();
        waterCells.delete(id);
      }
    }
    if (size !== waterSize) {
      waterSize = size;
      for (const { wave, x, y } of waterCells.values()) {
        if (wave) write(wave, 'transform', translate([x, y]) + ' scale(' + size + ')');
      }
    }
    const waves = document.createDocumentFragment();
    for (let r = firstRow; r <= lastRow; r++) {
      for (let c = firstCol; c <= lastCol; c++) {
        const id = r + ',' + c;
        if (waterCells.has(id)) continue;
        const hash = Math.abs(Math.imul(c + 39, 4663) ^ Math.imul(r + 571, 2927));
        const wx = (c + (hash % 73) / 93) * dx,
          wy = (r + (hash % 29) / 39) * dy;
        const cell = { row: r, col: c, x: wx, y: wy, wave: null };
        waterCells.set(id, cell);
        if (!view.isWaterAt(wx, wy)) continue;
        const g = node('g', { transform: translate([wx, wy]) + ' scale(' + size + ')' });
        const crest = node('path', { class: 'wave-crest', d: 'M-7 0q3 1.8 6 .1t6 .1m-2 2.4q2 .6 4-.1' });
        crest.style.animationDelay = '-' + (hash % 60) / 10 + 's';
        g.append(crest);
        waves.append(g);
        cell.wave = g;
      }
    }
    water.append(waves);
  }
  function render(next) {
    view = next;
    const { width, height, selection, badges } = next;
    const points = selection?.corners.map(screen) || [];
    let badgesOverHex = [];
    if (points.length) {
      const xs = points.map(([x]) => x), ys = points.map(([,y]) => y);
      const x0 = Math.min(...xs) - 2, y0 = Math.min(...ys) - 2;
      const x1 = Math.max(...xs) + 2, y1 = Math.max(...ys) + 2;
      badgesOverHex = badges.filter(([l,t,r,b]) => l < x1 && r > x0 && t < y1 && b > y0);
    }
    // The SVG mask needs an offscreen surface. Use it only while a label
    // can cover the selection or an expedition route is drawn.
    if (badgesOverHex.length) write(tile, 'mask', 'url(#' + maskId + ')');
    else if (tile.hasAttribute('mask')) tile.removeAttribute('mask');
    const routeCovered = origin && charted.length && badges.length;
    if (routeCovered) write(route, 'mask', 'url(#' + maskId + ')');
    else if (route.hasAttribute('mask')) route.removeAttribute('mask');
    const masks = routeCovered ? badges : badgesOverHex;
    if (masks.length) {
      for (const element of [mask, clear]) {
        write(element, 'width', String(width));
        write(element, 'height', String(height));
      }
    }
    write(badgeMask, 'd', masks.map(([left,top,right,bottom]) =>
      'M' + left + ' ' + top + 'H' + right + 'V' + bottom + 'H' + left + 'Z').join(''));
    write(aim, 'transform', translate([width / 2, height / 2]));
    renderWater(next);
    const outline = path(points) + (points.length ? 'Z' : '');
    tileShadow.setAttribute('d', outline);
    tileLight.setAttribute('d', outline);
    const tips = points
      .map((p, i) => {
        const a = points[(i + 5) % 6],
          b = points[(i + 1) % 6];
        const edge = (q) => p.map((v, j) => v + (q[j] - v) * 0.27);
        return path([edge(a), p, edge(b)]);
      })
      .join('');
    corners.setAttribute('d', tips);
    renderRoute();
  }
  function destroy() {
    cancelAnimationFrame(frame);
    dialogs.disconnect();
    document.removeEventListener('visibilitychange', wake);
    reduced.removeEventListener('change', wake);
    overlay.remove();
  }
  return { render, setExpedition, destroy };
}

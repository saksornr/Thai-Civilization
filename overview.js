import { NATIONAL_ART } from './national-art.js';

// Keep north up and use the same local equirectangular projection as the main map.
const lonFactor = Math.cos((15 * Math.PI) / 180);
const centerLon = 101.25,
  centerLat = 13;

function outline(geometry) {
  const path = new Path2D();
  const rings = geometry.type === 'MultiPolygon' ? geometry.coordinates.flat() : geometry.coordinates;
  for (const ring of rings) {
    ring.forEach(([lon, lat], i) => {
      if (i === 0) path.moveTo(lon, lat);
      else path.lineTo(lon, lat);
    });
    path.closePath();
  }
  return path;
}

// GPP in the province dataset is expressed in millions of current-price baht.
export function populateNationalTotals(provinces) {
  const group = document.getElementById('national-totals');
  const complete = provinces.length === 77 && new Set(provinces.map(p => p.id)).size === 77;
  const full = new Intl.NumberFormat('en');
  const compact = digits => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: digits });
  let visible = 0;
  for (const button of group.querySelectorAll('[data-national-stat]')) {
    const key = button.dataset.nationalStat;
    button.hidden = !complete || !provinces.every(p => Number.isSafeInteger(p[key]) && p[key] >= 0);
    if (button.hidden) continue;
    const sum = provinces.reduce((total, p) => total + p[key], 0);
    const isPopulation = key === 'population';
    const exact = isPopulation
      ? `${full.format(sum)} residents across 77 provinces in the 2025 preliminary Population and Housing Census. Thailand National Statistical Office, table 4.`
      : `${full.format(sum * 1000000)} baht in combined gross provincial product across 77 provinces at 2024 current market prices. NESDC provincial accounts, table 10.1, published by the Thailand National Statistical Office.`;
    button.querySelector('strong').textContent = isPopulation
      ? compact(1).format(sum)
      : '฿' + compact(2).format(sum * 1000000);
    button.title = exact;
    button.setAttribute('aria-label', exact + ' View data sources.');
    button.onclick = () => document.getElementById('sources').click();
    visible++;
  }
  group.hidden = visible === 0;
}

export function createOverview(canvas, { geo, provinces, onCenter }) {
  populateNationalTotals(provinces);
  const sheet = NATIONAL_ART[0];
  const atlas = new Image();
  const ctx = canvas.getContext('2d');
  const base = document.createElement('canvas');
  const baseCtx = base.getContext('2d');
  const countries = geo.countries.map((country) => ({
    code: country.code,
    path: outline(country.geometry),
  }));
  const capitals = new Map(provinces.map((p) => [p.id, p.capital]));
  const tiles = new Map(
    geo.provinces.map((p) => [
      p.id,
      {
        path: outline(p.geometry),
        capital: capitals.get(p.id) ?? p.center,
        forest: p.coverPct.forest,
      },
    ]),
  );
  let width = 0,
    height = 0,
    scale = 1,
    ratio = 1,
    view;

  function point(lon, lat) {
    return [width / 2 + (lon - centerLon) * scale * lonFactor, height / 2 - (lat - centerLat) * scale];
  }

  function geographicTransform(context) {
    const [x, y] = point(0, 0);
    context.setTransform(ratio * scale * lonFactor, 0, 0, -ratio * scale, x * ratio, y * ratio);
  }

  function paint() {
    if (!width || !height) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    if (!view) return;
    const picked = !national() || document.body.dataset.provincePicked === 'true';
    const selected = picked ? tiles.get(view.selected) : null;
    if (selected) {
      geographicTransform(ctx);
      ctx.fillStyle = '#edc77c';
      ctx.fill(selected.path, 'evenodd');
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    let footprint = view.footprint;
    if (!footprint?.length && view.bounds) {
      const [west, south, east, north] = view.bounds;
      footprint = [[west, north], [east, north], [east, south], [west, south]];
    }
    if (footprint?.length >= 3) {
      ctx.beginPath();
      footprint.forEach(([lon, lat], i) => {
        const [x, y] = point(lon, lat);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = '#fce5a020';
      ctx.fill();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#18342abf';
      ctx.stroke();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = '#ffebaf';
      ctx.stroke();
    }
    if (selected) {
      const [x, y] = point(...selected.capital);
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffe6a4';
      ctx.fill();
      ctx.strokeStyle = '#463b28';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = base.width = Math.round(width * ratio);
    canvas.height = base.height = Math.round(height * ratio);
    scale = Math.min(width / (10.6 * lonFactor), height / 16.9);
    baseCtx.fillStyle = '#24494b';
    baseCtx.fillRect(0, 0, base.width, base.height);
    if (atlas.complete && atlas.naturalWidth) {
      const [west, south, east, north] = sheet.extent;
      const [x, y] = point(west, north);
      const [x2, y2] = point(east, south);
      baseCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      baseCtx.imageSmoothingQuality = 'high';
      baseCtx.drawImage(atlas, x, y, x2 - x, y2 - y);
    } else {
      geographicTransform(baseCtx);
      baseCtx.lineWidth = 0.5 / scale;
      baseCtx.strokeStyle = '#506553';
      for (const country of countries) {
        baseCtx.fillStyle = '#63765e';
        baseCtx.fill(country.path, 'evenodd');
        baseCtx.stroke(country.path);
      }
      for (const tile of tiles.values()) {
        baseCtx.fillStyle = tile.forest > 45 ? '#9caa7b' : tile.forest > 20 ? '#b4b47e' : '#c3b884';
        baseCtx.fill(tile.path, 'evenodd');
      }
    }
    geographicTransform(baseCtx);
    const kingdom = countries.find((country) => country.code === 'THA');
    if (kingdom) {
      baseCtx.strokeStyle = '#ddd0a0';
      baseCtx.lineWidth = 0.75 / scale;
      baseCtx.stroke(kingdom.path);
    }
    paint();
  }

  function click(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((event.clientX - rect.left) / rect.width) * width;
    const y = ((event.clientY - rect.top) / rect.height) * height;
    onCenter(centerLon + (x - width / 2) / (scale * lonFactor), centerLat - (y - height / 2) / scale);
  }

  const minimapToggle = document.getElementById('minimap-toggle');
  const minimapPanel = document.getElementById('minimap-panel');
  const menuToggle = document.getElementById('camera-menu-btn');
  const menu = document.getElementById('camera-menu');
  const compact = matchMedia('(max-width: 680px), (max-height: 540px)');
  const listeners = new AbortController();
  const { signal } = listeners;
  let manualMinimap = false;
  const national = () => document.body.dataset.mapTier === 'country';
  const floatingMinimap = () => compact.matches && !national();

  function setMinimap(open) {
    if (minimapPanel.hidden === !open) return;
    minimapPanel.hidden = !open;
    minimapToggle.setAttribute('aria-expanded', String(open));
    if (open) resize();
  }

  function setMenu(open) {
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  function onMinimapKey(event) {
    const vector = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
    if (!vector && event.key !== 'Home') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Home') {
      document.getElementById('zoom-reset').click();
      return;
    }
    const [lon, lat] = view?.center ?? [centerLon, centerLat];
    const step = event.shiftKey ? 2.5 : 0.75;
    onCenter(Math.max(96, Math.min(107, lon + vector[0] * step)), Math.max(5, Math.min(21, lat + vector[1] * step)));
  }

  minimapToggle.addEventListener('click', () => {
    manualMinimap = true;
    setMenu(false);
    setMinimap(minimapPanel.hidden);
  }, { signal });
  function matchLayout() {
    if (!manualMinimap) setMinimap(!floatingMinimap());
  }
  compact.addEventListener('change', matchLayout, { signal });
  const layoutObserver = new MutationObserver(changes => {
    if (changes.some(change => change.oldValue !== document.body.getAttribute(change.attributeName))) {
      matchLayout();
      paint();
    }
  });
  layoutObserver.observe(document.body, {
    attributeFilter: ['data-map-tier', 'data-province-picked'],
    attributeOldValue: true,
  });
  menuToggle.addEventListener('click', () => {
    if (floatingMinimap() && !minimapPanel.hidden) setMinimap(false);
    setMenu(menu.hidden);
  }, { signal });
  document.addEventListener('pointerdown', (event) => {
    if (!menu.hidden && !event.target.closest('.camera-tools')) setMenu(false);
    if (floatingMinimap() && !minimapPanel.hidden && !event.target.closest('.overview-frame')) setMinimap(false);
  }, { signal });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (!menu.hidden) {
      setMenu(false);
      menuToggle.focus();
    } else if (floatingMinimap() && !minimapPanel.hidden) {
      setMinimap(false);
      minimapToggle.focus();
    }
  }, { signal });
  atlas.addEventListener('load', resize, { signal });
  atlas.src = new URL(sheet.file, import.meta.url).href;
  canvas.addEventListener('click', click, { signal });
  canvas.addEventListener('keydown', onMinimapKey, { signal });
  matchLayout();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    update(nextView) {
      view = nextView;
      paint();
    },
    destroy() {
      observer.disconnect();
      layoutObserver.disconnect();
      listeners.abort();
    },
  };
}

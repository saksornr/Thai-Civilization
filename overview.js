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

export function createOverview(canvas, { geo, provinces, onCenter }) {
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
    const selected = tiles.get(view.selected);
    if (selected) {
      geographicTransform(ctx);
      ctx.fillStyle = '#edc77c';
      ctx.fill(selected.path, 'evenodd');
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (view.bounds) {
      const [west, south, east, north] = view.bounds;
      const [x1, y1] = point(west, north),
        [x2, y2] = point(east, south);
      const x = Math.max(1, x1),
        y = Math.max(1, y1);
      const w = Math.min(width - 1, x2) - x,
        h = Math.min(height - 1, y2) - y;
      if (w > 0 && h > 0) {
        ctx.fillStyle = 'rgba(244,220,159,0.10)';
        ctx.fillRect(x, y, w, h);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(21,32,31,0.85)';
        ctx.strokeRect(x, y, w, h);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#fae4ae';
        ctx.strokeRect(x, y, w, h);
      }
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

  canvas.addEventListener('click', click);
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
      canvas.removeEventListener('click', click);
    },
  };
}

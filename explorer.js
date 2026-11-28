const formatNumber = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
const formatDecimal = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const regionColors = {
  Central: '#f1c46f', East: '#f49b7b', North: '#86c8ac',
  Northeast: '#c4b1e1', South: '#71c1d7', West: '#a3cc71',
};
const columns = [
  { key: 'name', label: 'Province' },
  { key: 'population', label: 'Population' },
  { key: 'gpp', label: 'GPP (฿ bn)' },
  { key: 'area', label: 'Area (km²)' },
];
const svgNamespace = 'http://www.w3.org/2000/svg';

function svg(tag, attributes, label) {
  const node = document.createElementNS(svgNamespace, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (label != null) node.textContent = label;
  return node;
}
function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value != null) node.textContent = value;
  return node;
}
function valid(value) { return typeof value === 'number' && Number.isFinite(value); }
function display(value, formatter = formatNumber) { return valid(value) ? formatter.format(value) : '—'; }
function fold(value) { return String(value ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[\s._-]+/g, ''); }
function metric(row, key) { return key === 'gpp' && valid(row.gpp) ? row.gpp / 1000 : row[key]; }

function logAxis(values, start, end) {
  let min = Math.log10(Math.min(...values)) - 0.065;
  let max = Math.log10(Math.max(...values)) + 0.065;
  if (max - min < 0.7) { const mid = (max + min) / 2; min = mid - 0.35; max = mid + 0.35; }
  const project = value => start + (Math.log10(value) - min) / (max - min) * (end - start);
  const ticks = [];
  for (let power = Math.floor(min); power <= Math.ceil(max); power++) {
    for (const step of [1, 2, 5]) {
      const value = step * 10 ** power;
      if (Math.log10(value) >= min && Math.log10(value) <= max) ticks.push(value);
    }
  }
  return { project, ticks };
}

export function createExplorer({ provinces, onSelect }) {
  const all = Array.isArray(provinces) ? provinces : provinces.provinces;
  const regions = [...new Set(all.map(row => row.region).filter(Boolean))].sort();
  const comparable = all.filter(row => row.population > 0 && row.gpp > 0);
  const dialog = el('dialog', 'xp-dialog');
  dialog.setAttribute('aria-labelledby', 'xp-title');
  dialog.innerHTML = `
    <header class="xp-head">
      <div><h2 id="xp-title">Province explorer</h2>
        <p>Compare Thailand’s provinces and open a province on the map.</p></div>
      <button type="button" class="xp-close" autofocus aria-label="Close province explorer">
        <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16"/></svg>
      </button>
    </header>
    <div class="xp-toolbar">
      <label class="xp-search">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="m12 12 5 5"/></svg>
        <input type="search" placeholder="Search provinces" aria-label="Search provinces in English or Thai">
      </label>
      <select class="xp-region" aria-label="Filter by region"><option value="">All regions</option></select>
    </div>
    <div class="xp-viewbar">
      <div class="xp-views" role="group" aria-label="Explorer view">
        <button type="button" data-view="table" aria-pressed="true">Table</button>
        <button type="button" data-view="chart" aria-pressed="false">Scatter plot</button>
      </div>
      <output class="xp-count" aria-live="polite"></output>
    </div>
    <div class="xp-table-scroll" role="region" aria-label="Province statistics, sortable table" tabindex="0">
      <table class="xp-table"><thead><tr></tr></thead><tbody></tbody></table>
    </div>
    <div class="xp-chart-panel" hidden>
      <div class="xp-chart" role="group" aria-label="Chart of province population and gross provincial product, both on logarithmic scales"></div>
      <div class="xp-legend" aria-label="Regions"></div>
      <div class="xp-chart-footer"><p class="xp-point-detail" aria-live="polite"></p>
        <button type="button" class="xp-open-point" hidden>Open on map</button></div>
    </div>
    <footer class="xp-sources">Population from the preliminary 2025 census · Gross provincial product at 2024 current prices</footer>`;
  const get = selector => dialog.querySelector(selector);
  const input = get('input');
  const region = get('select');
  const tableScroll = get('.xp-table-scroll');
  const head = get('thead tr');
  const body = get('tbody');
  const chartPanel = get('.xp-chart-panel');
  const chart = get('.xp-chart');
  const legend = get('.xp-legend');
  const detail = get('.xp-point-detail');
  const openPoint = get('.xp-open-point');
  document.body.append(dialog);
  regions.forEach(item => region.add(new Option(item, item)));

  let sortKey = 'population';
  let descending = true;
  let mode = 'table';
  let filtered = all.slice();
  let highlighted = null;
  let previousFocus = null;

  function close() { if (dialog.open) dialog.close(); }
  function select(row) { close(); onSelect(row.name); }

  for (const { key, label } of columns) {
    const th = el('th');
    th.scope = 'col';
    const button = el('button', '', label);
    button.type = 'button';
    button.dataset.key = key;
    const sortIcon = el('span', 'xp-sort-icon');
    sortIcon.setAttribute('aria-hidden', 'true');
    button.append(sortIcon);
    button.addEventListener('click', () => {
      descending = sortKey === key ? !descending : key !== 'name';
      sortKey = key;
      update();
    });
    th.append(button);
    head.append(th);
  }

  function table() {
    head.querySelectorAll('button').forEach(button => {
      const current = button.dataset.key === sortKey;
      const cell = button.parentElement;
      if (current) cell.setAttribute('aria-sort', descending ? 'descending' : 'ascending');
      else cell.removeAttribute('aria-sort');
      button.lastElementChild.textContent = current ? (descending ? '▾' : '▴') : '↕';
    });
    const fragment = document.createDocumentFragment();
    filtered.forEach(row => {
      const tr = el('tr');
      const first = el('th');
      first.scope = 'row';
      const nameButton = el('button', 'xp-name', row.name);
      nameButton.type = 'button';
      nameButton.setAttribute('aria-label', 'Open ' + row.name + ' on the map');
      const thaiName = el('small', '', row.thai);
      thaiName.lang = 'th';
      nameButton.append(thaiName);
      first.append(nameButton);
      tr.append(first);
      columns.slice(1).forEach(({ key }) => {
        tr.append(el('td', '', display(metric(row, key), key === 'gpp' ? formatDecimal : formatNumber)));
      });
      tr.addEventListener('click', () => select(row));
      fragment.append(tr);
    });
    if (!filtered.length) {
      const tr = el('tr');
      const td = el('td', 'xp-empty', 'No provinces match these filters.');
      td.colSpan = columns.length;
      tr.append(td);
      fragment.append(tr);
    }
    body.replaceChildren(fragment);
    tableScroll.scrollTop = 0;
  }

  function highlight(row) {
    highlighted = row;
    for (const point of chart.querySelectorAll('[data-id]')) {
      const active = !!row && point.dataset.id === String(row.id);
      point.classList.toggle('xp-active-point', active);
      point.tabIndex = active ? 0 : -1;
    }
    if (!row) {
      const first = chart.querySelector('[data-id]');
      if (first) first.tabIndex = 0;
    }
    openPoint.hidden = !row;
    detail.textContent = row
      ? row.name + ' · ' + display(row.population) + ' people · ฿' + display(metric(row, 'gpp'), formatDecimal) + ' bn GPP'
      : 'Select a point to open its province. Use arrow keys to move between points.';
  }

  function plot() {
    chart.replaceChildren();
    const visible = filtered.filter(row => row.population > 0 && row.gpp > 0)
      .sort((a, b) => a.population - b.population);
    legend.replaceChildren();
    regions.filter(item => visible.some(row => row.region === item)).forEach(item => {
      const key = el('span', 'xp-legend-item');
      const swatch = el('i');
      swatch.style.backgroundColor = regionColors[item] || '#aec3b5';
      key.append(swatch, document.createTextNode(item));
      legend.append(key);
    });
    if (!visible.length) {
      chart.append(el('p', 'xp-chart-empty', 'No provinces with both measures match these filters.'));
      highlight(null);
      detail.textContent = '';
      return;
    }
    const width = Math.max(260, Math.round(chart.clientWidth));
    const height = width < 420 ? 244 : 279;
    const left = 45, right = width - 18, top = 14, bottom = height - 45;
    const x = logAxis(comparable.map(row => row.population), left, right);
    const y = logAxis(comparable.map(row => metric(row, 'gpp')), bottom, top);
    const graph = svg('svg', { viewBox: '0 0 ' + width + ' ' + height, 'aria-label': 'Province scatter plot', role: 'group' });
    for (const value of x.ticks) {
      const pos = x.project(value);
      graph.append(svg('line', { x1: pos, x2: pos, y1: top, y2: bottom, class: 'xp-grid' }),
        svg('text', { x: pos, y: bottom + 16, 'text-anchor': 'middle', class: 'xp-tick' }, compact.format(value)));
    }
    for (const value of y.ticks) {
      const pos = y.project(value);
      graph.append(svg('line', { x1: left, x2: right, y1: pos, y2: pos, class: 'xp-grid' }),
        svg('text', { x: left - 6, y: pos + 4, 'text-anchor': 'end', class: 'xp-tick' }, compact.format(value)));
    }
    graph.append(svg('path', { d: 'M' + left + ' ' + top + 'V' + bottom + 'H' + right, class: 'xp-axis', fill: 'none' }),
      svg('text', { x: (left + right) / 2, y: height - 4, 'text-anchor': 'middle', class: 'xp-axis-title' }, 'Population (people, log scale)'));
    const points = [];
    visible.forEach((row, i) => {
      const name = row.name + ', ' + display(row.population) + ' people, ' + display(metric(row, 'gpp'), formatDecimal) + ' billion baht GPP';
      const point = svg('circle', { cx: x.project(row.population), cy: y.project(metric(row, 'gpp')), r: 4.3,
        fill: regionColors[row.region] || '#aec3b5', class: 'xp-point', 'data-id': row.id,
        tabindex: i ? -1 : 0, role: 'button', 'aria-label': 'Open ' + name + ' on the map' });
      point.append(svg('title', {}, name));
      point.addEventListener('pointerenter', () => highlight(row));
      point.addEventListener('focus', () => highlight(row));
      point.addEventListener('click', () => select(row));
      point.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(row); return; }
        const shift = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (shift) {
          event.preventDefault();
          points[(i + shift + points.length) % points.length].focus();
        }
      });
      graph.append(point);
      points.push(point);
    });
    chart.append(el('p', 'xp-y-title', 'Gross provincial product (฿ billion, log scale)'), graph);
    highlight(visible.includes(highlighted) ? highlighted : null);
  }

  function update() {
    const search = fold(input.value);
    filtered = all.filter(row => (!region.value || row.region === region.value) &&
      (!search || fold(row.name).includes(search) || fold(row.thai).includes(search) || String(row.id) === search));
    filtered.sort((a, b) => {
      let comparison;
      if (sortKey === 'name') comparison = a.name.localeCompare(b.name, 'en');
      else {
        if (!valid(a[sortKey])) return valid(b[sortKey]) ? 1 : a.name.localeCompare(b.name);
        if (!valid(b[sortKey])) return -1;
        comparison = a[sortKey] - b[sortKey];
      }
      return (descending ? -comparison : comparison) || a.name.localeCompare(b.name);
    });
    get('.xp-count').textContent = filtered.length + (filtered.length === 1 ? ' province' : ' provinces');
    tableScroll.hidden = mode !== 'table';
    chartPanel.hidden = mode !== 'chart';
    dialog.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === mode)));
    if (mode === 'table') table();
    else plot();
  }
  function open() {
    if (dialog.open) return;
    previousFocus = document.activeElement;
    dialog.showModal();
    update();
    const focusTarget = window.matchMedia?.('(pointer: coarse)').matches ? get('.xp-close') : input;
    focusTarget.focus({ preventScroll: true });
  }
  get('.xp-close').addEventListener('click', close);
  dialog.addEventListener('close', () => {
    if (document.activeElement === document.body && previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  });
  input.addEventListener('input', update);
  region.addEventListener('change', update);
  dialog.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.view;
    update();
  }));
  openPoint.addEventListener('click', () => { if (highlighted) select(highlighted); });
  let oldWidth = 0;
  const observer = new ResizeObserver(() => {
    if (!dialog.open || mode !== 'chart' || !chart.clientWidth || chart.clientWidth === oldWidth) return;
    oldWidth = chart.clientWidth;
    plot();
  });
  observer.observe(chart);
  return { open, close };
}

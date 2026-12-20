import { portable } from './game-files.js'
// Model estimates at a province capital. The time belongs to the source data.
const minute = 60_000;
const hour = 60 * minute;
const retention = 48 * hour;
const recent = new Map();
const pending = new Map();

const feeds = {
  weather: {
    endpoint: 'https://api.open-meteo.com/v1/forecast',
    variables: 'temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m',
    source: 'Open-Meteo',
    url: 'https://open-meteo.com/en/docs',
    freshness: hour,
    blank: { temperature: null, code: null, description: null, humidity: null, wind: null }
  },
  air: {
    endpoint: 'https://air-quality-api.open-meteo.com/v1/air-quality',
    variables: 'us_aqi,pm2_5',
    source: 'Copernicus CAMS via Open-Meteo',
    url: 'https://open-meteo.com/en/docs/air-quality-api',
    freshness: 3 * hour,
    blank: { aqi: null, pm25: null }
  }
};

const descriptions = new Map([
  [0, 'Clear sky'], [1, 'Mostly clear'], [2, 'Partly cloudy'], [3, 'Overcast'],
  [45, 'Fog'], [48, 'Rime fog'], [51, 'Light drizzle'], [53, 'Drizzle'],
  [55, 'Heavy drizzle'], [56, 'Light freezing drizzle'], [57, 'Freezing drizzle'],
  [61, 'Light rain'], [63, 'Rain'], [65, 'Heavy rain'], [66, 'Light freezing rain'],
  [67, 'Freezing rain'], [71, 'Light snow'], [73, 'Snow'], [75, 'Heavy snow'],
  [77, 'Snow grains'], [80, 'Light rain showers'], [81, 'Rain showers'],
  [82, 'Heavy rain showers'], [85, 'Snow showers'], [86, 'Heavy snow showers'],
  [95, 'Thunderstorm'], [96, 'Thunderstorm with hail'], [99, 'Thunderstorm with heavy hail']
]);

function number(value) {
  return Number.isFinite(value) ? value : null;
}

function unavailable(kind) {
  const feed = feeds[kind];
  return { source: feed.source, url: feed.url, time: null, status: 'unavailable', ...feed.blank };
}

function classify(kind, reading, refreshFailed = false) {
  const age = Date.now() - Date.parse(reading?.time);
  if (!Number.isFinite(age) || age < -15 * minute || age > retention) return unavailable(kind);
  const status = refreshFailed || age > feeds[kind].freshness ? 'stale' : 'current';
  return { ...reading, status };
}

async function fetchJson(url, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' }, signal: controller.signal, credentials: 'same-origin'
    });
    if (!response.ok) throw new Error('Data source unavailable');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fromProvider(kind, latitude, longitude) {
  const feed = feeds[kind];
  const url = new URL(feed.endpoint);
  url.search = new URLSearchParams({
    latitude, longitude, current: feed.variables, timeformat: 'unixtime'
  }).toString();
  try {
    const { current } = await fetchJson(url, 4800);
    const seconds = number(current?.time);
    if (!seconds) return unavailable(kind);
    const time = new Date(seconds * 1000).toISOString();
    let values;
    if (kind === 'weather') {
      const code = number(current.weather_code);
      values = {
        temperature: number(current.temperature_2m), humidity: number(current.relative_humidity_2m),
        wind: number(current.wind_speed_10m), code, description: descriptions.get(code) ?? null
      };
      if (values.temperature === null) return unavailable(kind);
    } else {
      values = { aqi: number(current.us_aqi), pm25: number(current.pm2_5) };
      if (values.aqi === null && values.pm25 === null) return unavailable(kind);
    }
    return classify(kind, { ...unavailable(kind), ...values, time });
  } catch {
    return unavailable(kind);
  }
}

// The Vercel function and the standalone static site use identical source and time handling.
export async function getProviderConditions(latitude, longitude) {
  const [weather, air] = await Promise.all([
    fromProvider('weather', latitude, longitude), fromProvider('air', latitude, longitude)
  ]);
  return { weather, air };
}

function remembered(key) {
  if (recent.has(key)) return recent.get(key);
  try {
    const record = JSON.parse(globalThis.localStorage?.getItem(key) || 'null');
    return record && Date.now() - record.checked < retention ? record : null;
  } catch {
    return null;
  }
}

async function refresh(latitude, longitude, key, prior) {
  let next;
  if (globalThis.location?.hostname.endsWith('.vercel.app')) {
    try {
      const query = new URLSearchParams({ lat: latitude, lon: longitude });
      next = await fetchJson('/api/conditions?' + query, 6500);
      if (!next?.weather || !next?.air) next = null;
    } catch {
      // Previews and older static hosts may have no Vercel function.
    }
  }
  if (!next) {
    next = await getProviderConditions(latitude, longitude);
  } else {
    // A shared hosting IP may be rate-limited while the visitor can reach the public API.
    await Promise.all(Object.keys(feeds).map(async kind => {
      if (next[kind].status === 'unavailable') next[kind] = await fromProvider(kind, latitude, longitude);
    }));
  }

  for (const kind of Object.keys(feeds)) {
    const failed = next[kind].status === 'unavailable';
    next[kind] = classify(kind, failed ? prior?.data?.[kind] : next[kind], failed);
  }
  const record = { checked: Date.now(), data: next };
  recent.set(key, record);
  try { globalThis.localStorage?.setItem(key, JSON.stringify(record)); } catch { /* Private browsing. */ }
  return next;
}

export async function getConditions(latitude, longitude, { force = false } = {}) {
  if (portable || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < 5 || latitude > 21 || longitude < 97 || longitude > 106) {
    return { weather: unavailable('weather'), air: unavailable('air') };
  }
  const lat = latitude.toFixed(3);
  const lon = longitude.toFixed(3);
  const key = 'siam-atlas-feed-v1:' + lat + ',' + lon;
  const record = remembered(key);
  if (record?.data?.weather && record?.data?.air && !force) {
    const allCurrent = Object.values(record.data).every(feed => feed.status === 'current');
    const elapsed = Date.now() - record.checked;
    if (elapsed >= 0 && elapsed < (allCurrent ? 10 * minute : minute)) {
      return Object.fromEntries(Object.keys(feeds).map(kind => [
        kind, classify(kind, record.data[kind], record.data[kind].status === 'stale')
      ]));
    }
  }
  if (!pending.has(key)) {
    pending.set(key, refresh(lat, lon, key, record).finally(() => pending.delete(key)));
  }
  return pending.get(key);
}

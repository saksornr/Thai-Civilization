import { readFile } from 'node:fs/promises';
import { getProviderConditions } from '../live.js';

let capitals;
async function findCapital(lat, lon) {
  if (!capitals) {
    const data = JSON.parse(await readFile(new URL('../data/provinces.json', import.meta.url), 'utf8'));
    capitals = new Map(data.provinces.map(({ capital: [longitude, latitude] }) =>
      [[latitude.toFixed(3), longitude.toFixed(3)].join(','), [latitude, longitude]]
    ));
  }
  return capitals.get([lat, lon].join(','));
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Use GET.' });
  }
  const { lat, lon } = req.query;
  // Only published province capitals are valid. Equivalent points share one cache key.
  const capital = await findCapital(lat, lon);
  if (!capital || typeof lat !== 'string' || typeof lon !== 'string') {
    return res.status(400).json({ error: 'Choose a province capital from the atlas.' });
  }
  const result = await getProviderConditions(...capital);
  const available = Object.values(result).every(feed => feed.status === 'current');
  res.setHeader('Cache-Control', available
    ? 'public, max-age=60, s-maxage=600, stale-while-revalidate=60'
    : 'public, max-age=15, s-maxage=30');
  return res.status(200).json(result);
}

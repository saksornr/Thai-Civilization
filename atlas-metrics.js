// GPP and all industry figures use the workbook's native unit, millions of baht.
const sectors = {
  agriculture: ['Agriculture', 'rice'], mining: ['Mining', 'mountain'],
  manufacturing: ['Manufacturing', 'factory'], electricity: ['Electricity', 'power'],
  water: ['Water supply', 'water'], construction: ['Construction', 'construction'],
  trade: ['Trade', 'trade'], transport: ['Transport', 'transport'],
  hospitality: ['Hospitality', 'hospitality'], information: ['Information', 'signal'],
  finance: ['Finance', 'bank'], realEstate: ['Real estate', 'home'],
  professional: ['Professional services', 'research'], administration: ['Administrative services', 'work'],
  government: ['Public administration', 'landmark'], education: ['Education', 'education'],
  health: ['Health', 'health'], arts: ['Arts', 'arts'], otherServices: ['Other services', 'work'],
};
export function sectorInfo(key) {
  const [title, icon] = sectors[key] || ['Unavailable', 'info'];
  return {key, title, icon};
}
export const sectorKeys = Object.keys(sectors);
const population = {key:'population', title:'Population', icon:'population', unit:'residents', group:'People', description:'Residents counted in the 2025 preliminary census.', colors:['#47355b','#805581','#b16a86','#e29b79','#ffe09a'], color:'#eddcb7'};
const gpp = {key:'gpp', title:'GPP', icon:'coins', unit:'baht', group:'Economy', description:'Gross provincial product at 2024 current market prices.', colors:['#795534','#9d7445','#c19850','#e3c471','#fff0a9'], color:'#f5c347'};
const unemployment = {key:'unemployment', title:'Unemployment', icon:'work', unit:'%', group:'People', description:'Unemployed people as a percentage of the labour force in Q4 2025.', colors:['#3a6965','#65917d','#aab28a','#daac7a','#ee886f'], color:'#e4d6bb'};
export const lensDefinitions = [
  {key:'terrain', title:'Terrain', icon:'map', unit:'', group:'Base map', description:'Elevation and land cover.',colors:['#32647b','#70945c','#cbb67f','#e8e1c7']},
  population,
  {key:'growthRate', title:'Population growth', icon:'growth', unit:'% per year', group:'People', description:'Published average annual population growth from 2010 to 2025.', colors:['#b46862','#d5a490','#e6d9b4','#99bc8b','#547f64']},
  {key:'density', title:'Density', icon:'density', unit:'residents/km²', group:'People', description:'Residents per square kilometre in the 2025 preliminary census.', colors:['#44455f','#677492','#8ca5ab','#b9d3bc','#e4efbd']},
  {key:'income', title:'Income', icon:'income', unit:'baht per household per month', group:'Economy', description:'Mean monthly household income in baht in the 2025 Household Socio-Economic Survey.', colors:['#72452f','#a76a37','#d29c45','#eac971','#fff2b4']},
  gpp, unemployment,
  {key:'education', title:'Education', icon:'education', unit:'% of Thai people aged 25+', group:'Knowledge', description:'Share of Thai people aged 25 or older who completed tertiary education in 2025.', colors:['#294869','#426d98','#669bbd','#a1c7d7','#dff1f3']},
  {key:'paddy', title:'Paddy', icon:'rice', unit:'% of provincial land', group:'Land', description:'Share of the province classified as rice paddy in 2013.', colors:['#485936','#697b42','#95a64c','#c1c56b','#e4dfa0']},
];
function output(key, color) {
  const {title,icon} = sectorInfo(key);
  return {key:'sector-'+key,title:title+' output',icon,color,unit:'baht',description:'Gross value added by the '+title.toLowerCase()+' sector at 2024 current market prices.'};
}
export const headlineDefinitions = [
  population, output('agriculture','#8bc34e'), output('manufacturing','#e89b59'), gpp,
  output('education','#68b2d9'), output('arts','#bf8cdb'), unemployment,
];
export function metricValue(record, key) {
  const value = key.startsWith('sector-') ? record?.sectors?.[key.slice(7)] : record?.[key];
  return Number.isFinite(value) ? value : null;
}
const short = new Intl.NumberFormat('en', {notation:'compact', maximumSignificantDigits:3});
const exact = new Intl.NumberFormat('en', {maximumFractionDigits:2});
export function formatMetric(key, value, compact=false) {
  if (!Number.isFinite(value)) return 'Unavailable';
  if (key === 'growthRate') return (value > 0 ? '+' : '') + value.toFixed(2) + '%';
  if (key === 'education' || key === 'unemployment' || key === 'paddy') return exact.format(value)+'%';
  const money = key === 'gpp' || key === 'income' || key.startsWith('sector-');
  if (key === 'gpp' || key.startsWith('sector-')) value *= 1e6;
  return (money ? '฿' : '') + (compact ? short : exact).format(value);
}
export function nationalValue(dataset, provinces, key) {
  const national = metricValue(dataset?.national, key);
  if (national !== null) return national;
  if (!['population','gpp'].includes(key) && !key.startsWith('sector-')) return null;
  const values = provinces.map(p => metricValue(p,key));
  return values.length === 77 && values.every(Number.isFinite) ? values.reduce((a,b)=>a+b,0) : null;
}
const sourceKeys = {
  population:'population', growthRate:'growthRate', density:'population', income:'income',
  education:'education', unemployment:'unemployment', gpp:'gpp', paddy:'paddy',
};
const landCoverSource = {title:'GLCNMO v3 land cover', date:'2013', url:'https://globalmaps.github.io/glcnmo.html'};
export function metricSource(dataset, key) {
  if (key === 'paddy') return landCoverSource;
  const id = key.startsWith('sector-') ? 'sectors' : sourceKeys[key];
  return dataset?.sources?.find(s => s.id === id || s.metrics?.includes(key)) ||
    {title:'Source unavailable',date:'',url:''};
}
export const unavailableColor = '#8d8991';
export const filteredColor = '#525b61';
export function createLensScale(provinces, key, range=null) {
  const colors = lensDefinitions.find(item => item.key === key)?.colors || gpp.colors;
  const values = provinces.map(p => metricValue(p,key)).filter(Number.isFinite).sort((a,b)=>a-b);
  const thresholds = colors.slice(1).map((_,i) => values[Math.ceil(values.length*(i+1)/colors.length)-1]);
  const inRange = value => Number.isFinite(value) && (!range || (value >= range[0] && value <= range[1]));
  function color(value) {
    if (!Number.isFinite(value)) return unavailableColor;
    if (!inRange(value)) return filteredColor;
    const i = thresholds.findIndex(t => value <= t);
    return colors[i < 0 ? colors.length-1 : i];
  }
  return {colors, thresholds, inRange, color};
}

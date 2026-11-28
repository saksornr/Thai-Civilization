// Shared regional vocabulary for the volumetric and lightweight settlements.
const plans = {
  10: { style: 'central', blocks: 17, precinct: 'royal' },
  14: { style: 'central', blocks: 9, precinct: 'brick' },
  20: { style: 'songkhla', blocks: 6 },
  30: { style: 'isan', blocks: 7, precinct: 'sim' },
  34: { style: 'isan', blocks: 9, precinct: 'ubon' },
  40: { style: 'isan', blocks: 9, precinct: 'sim' },
  50: { style: 'lanna', blocks: 10, precinct: 'lanna' },
  57: { style: 'lanna', blocks: 6, precinct: 'lanna' },
  58: { style: 'lanna', blocks: 5, precinct: 'lanna' },
  64: { style: 'central', blocks: 6, precinct: 'brick' },
  65: { style: 'central', blocks: 6, precinct: 'royal' },
  71: { style: 'central', blocks: 6 },
  80: { style: 'phuket', blocks: 6 },
  82: { style: 'harbor', blocks: 6 },
  83: { style: 'phuket', blocks: 9, waterfront: true },
  90: { style: 'songkhla', blocks: 9, waterfront: true },
}

export const heritageCity = id => plans[id]
export const streetColors = {
  central: { walls: ['#eadab5', '#f2e3bd', '#c7c5a4'], roof: '#9b533b', shutter: '#4c7d70' },
  lanna: { walls: ['#906044', '#7a513e', '#a07651'], roof: '#644139', shutter: '#c49663' },
  isan: { walls: ['#bb9261', '#d0b178', '#ab794f'], roof: '#af633c', shutter: '#7a4934' },
  phuket: { walls: ['#f0cfa3', '#9fbab0', '#c4a7be'], roof: '#ab5b40', shutter: '#537d70' },
  songkhla: { walls: ['#d1b692', '#e3d0ae', '#c3ae90'], roof: '#885544', shutter: '#74463a' },
  harbor: { walls: ['#78978b', '#c09054', '#9c6253'], roof: '#8d9290', shutter: '#775844' },
}

import { streetColors } from './heritage-cities.js'

const sprites = new WeakMap()
const width = 192, height = 132, ground = 96

function renderCity(plan) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const project = ([x, z, y = 0]) => [width / 2 + (x - z) * .87, ground + (x + z) * .41 - y]
  function face(color, ...corners) {
    ctx.fillStyle = color
    ctx.beginPath()
    corners.forEach((corner, i) => {
      const [x, y] = project(corner)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.fill()
  }
  function floor(x, z, w, d, y, color) {
    face(color, [x,z,y], [x+w,z,y], [x+w,z+d,y], [x,z+d,y])
  }
  function box(x, z, w, d, h, base, color, side = '#8a654d', top = color) {
    const y = base + h
    face(side, [x+w,z,base], [x+w,z+d,base], [x+w,z+d,y], [x+w,z,y])
    face(color, [x,z+d,base], [x+w,z+d,base], [x+w,z+d,y], [x,z+d,y])
    floor(x, z, w, d, y, top)
  }
  function gable(x, z, w, d, y, rise, roof, trim) {
    const ridge = x + w / 2, peak = y + rise
    face('#663e33', [x,z+d,y], [x+w,z+d,y], [ridge,z+d,peak])
    face(roof, [x+w,z,y], [x+w,z+d,y], [ridge,z+d,peak], [ridge,z,peak])
    face(trim, [x,z+d,y], [ridge,z+d,peak], [ridge,z+d+.9,peak], [x,z+d+.9,y])
    face(trim, [x+w,z+d,y], [ridge,z+d,peak], [ridge,z+d+.9,peak], [x+w,z+d+.9,y])
    face(trim, [ridge,z,peak], [ridge,z+d,peak], [ridge,z+d,peak+1], [ridge,z,peak+1])
  }
  function row(x, z, style, variation) {
    const { walls, roof, shutter } = streetColors[style]
    const raised = style === 'harbor' || style === 'lanna' || style === 'isan'
    const arcade = style === 'phuket' || style === 'songkhla'
    const base = raised ? (style === 'harbor' ? 7 : 3) : 0
    for (let i = 0; i < 3; i++) {
      const left = x + i * 6, w = 5.7, d = 10
      const h = raised ? 8 : 10 + (i + variation) % 4
      if (raised) {
        box(left, z+d-1, 1, 1, base, -1, '#634731')
        box(left+w-1, z+d-1, 1, 1, base, -1, '#634731')
      }
      box(left, z, w, d, h, base, walls[(i + variation) % walls.length])
      if (style === 'central') {
        box(left-.25, z-.4, w+.5, d+.7, 1.4, h, '#e1cda3', '#9e8e71', roof)
        box(left, z+d, w, 1.5, 1, 3, shutter)
      } else {
        gable(left-.65,z-.7,w+1.3,d+1.5,base+h,style === 'harbor' ? 3 : 5,roof,'#daae7e')
      }
      if (arcade) {
        face('#684f42', [left+1,z+d+.05,0], [left+w-1,z+d+.05,0],
          [left+w-1,z+d+.05,3], [left+w/2,z+d+.05,4.8], [left+1,z+d+.05,3])
      }
      box(left+1.4, z+d, 2.8, .3, 2.9, base+h-4.7, shutter, shutter)
    }
  }
  function temple(x, z, kind) {
    if (kind === 'brick') {
      box(x-1,z-1,21,19,3,0,'#ac755a')
      box(x+6,z,9,8,12,3,'#a6654d','#714737')
      for (let i=0; i<4; i++) box(x+5+i,z+i,11-2*i,8-2*i,2.3,14+i*2,'#b17a58','#83533d')
      box(x,z+10,19,5,5,3,'#a96b50','#804d3f')
      return
    }
    const lanna = kind === 'lanna', royal = kind === 'royal'
    if (kind === 'ubon') {
      floor(x-1,z-2,31,23,.2,'#4f9392')
      box(x+19,z+6,10,9,2,4,'#a28257')
      box(x+21,z+7,6,6,8,6,'#96674b')
      box(x+21,z+6,1,1,5,0,'#76543d')
      box(x+26,z+6,1,1,5,0,'#76543d')
      gable(x+20,z+6,8,8,14,7,'#854938','#d9a070')
      z += 6
    }
    const wall = lanna ? '#805743' : '#e7d0a6'
    const roof = royal ? '#374968' : '#8c4231'
    const trim = royal ? '#edc465' : '#d8a078'
    box(x-2,z-2,21,22,2,0,'#d5bd89','#84745b')
    box(x,z,16,18,10,2,wall,'#826045')
    for (let i = 0; i < 4; i++) box(x+1+4*i,z+18,1.2,.6,8,2,'#dbb77f')
    if (kind === 'sim' || kind === 'ubon') {
      floor(x,z-1,18,20,2.2,'#dbc792')
      face('#849594', [x,z+18,3], [x+16,z+18,3], [x+16,z+18,5.5], [x,z+18,5.5])
    }
    gable(x-2,z-2,20,22,12,lanna || royal ? 10 : 15,roof,trim)
    if (royal || lanna) {
      gable(x,z-2,16,17,18,10,roof,trim)
      gable(x+2,z-2,12,12,23,9,roof,trim)
      const [cx, cy] = project([x+23,z+4,0])
      const tiers = [[7,0],[6,3],[5,6],[4,10],[3,15],[2,18],[1,22]]
      for (const [r,y] of tiers) {
        ctx.beginPath()
        ctx.ellipse(cx, cy-y, r, r*.49, 0, 0, Math.PI*2)
        ctx.fillStyle = royal ? (y % 2 ? '#e8b851' : '#c59038') : (y % 2 ? '#866b58' : '#a38765')
        ctx.fill()
      }
      ctx.fillRect(cx-.65, cy-28, 1.3, 7)
    }
  }

  const large = plan.blocks > 10
  const extent = large ? 49 : 41
  floor(-extent,-extent,extent*2,extent*2,0,'#807955')
  floor(-extent+2,-extent+2,extent*2-4,extent*2-4,.1,'#b39c73')
  for (const n of [-36,-12,12,36]) {
    floor(n,-extent,3,extent*2,.2,'#d2bc8c')
    floor(-extent,n,extent*2,3,.2,'#d2bc8c')
  }
  const waterfront = plan.waterfront || plan.style === 'harbor'
  if (waterfront) {
    floor(-extent,14,extent*2,extent-7,-.3,'#518d8a')
    floor(-extent,14,extent*2,3,.3,'#b28d61')
    floor(-25,17,3,14,2,'#ac8055')
    floor(11,17,3,14,2,'#ac8055')
    for (const x of [-19, 20])
      face('#88583c', [x,34,0],[x+4,29,0],[x+10,30,0],[x+6,35,0])
  }

  const buildings = []
  const precinct = plan.precinct && { x: -9, z: -9, draw: () => temple(-9,-9,plan.precinct) }
  if (precinct) buildings.push(precinct)
  const rows = waterfront ? [-34,-15,6,25] : [-34,-15,7,23]
  const cols = large ? [-40,-19,3,24] : [-34,-10,14]
  for (const z of rows) for (const x of cols) {
    if (precinct && z > -23 && z < 14 && x > -28 && x < 15) continue
    const style = waterfront && z === 25 ? 'harbor' : plan.style
    if (plan.blocks < 8 && (x+z) % 4 === 0 && z !== 25) continue
    buildings.push({ x, z, draw: () => row(x,z,style,Math.abs(x+z)) })
  }
  buildings.sort((a,b) => a.x + a.z - b.x - b.z)
  buildings.forEach(building => building.draw())
  return canvas
}

export function drawHeritageCity(ctx, x, y, size, plan) {
  if (!sprites.has(plan)) sprites.set(plan, renderCity(plan))
  ctx.drawImage(sprites.get(plan), x-size/2, y-size*ground/width, size, size*height/width)
}

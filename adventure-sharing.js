import { gameFile } from './game-files.js'
export const publicGameUrl = 'https://thaiciv.saksorn.com/'

export function parseChallenge(params, routes) {
  const token = params.get('adventure')
  if (token === null) return null
  const match = /^([a-z]+)\.([1-9]\d*)\.([0-6])\.(0|[1-9]\d*)$/.exec(token)
  if (!match || params.getAll('adventure').length !== 1) return { invalid:true }
  const [, id, version, stampCount, stepsUsed] = match
  const trail = routes.find(route => route.id === id && route.version === Number(version))
  const stamps = Number(stampCount), steps = Number(stepsUsed)
  if (!trail || stamps > trail.stops.length || steps > trail.budget || stamps > steps ||
      (stamps === trail.stops.length && steps !== trail.budget)) return { invalid:true }
  return { trail, stamps, steps }
}

export function challengeUrl(base, trail, result) {
  const url = new URL(base)
  url.search = ''
  url.hash = ''
  url.searchParams.set('adventure', [trail.id, trail.version, result.stamps, result.steps].join('.'))
  return url.href
}

export function compareScores(player, friend) {
  return Math.sign(player.stamps - friend.stamps || friend.steps - player.steps)
}

export async function storyConfig() {
  if (!window.Capacitor?.isNativePlatform()) return { publicUrl:publicGameUrl }
  try {
    const response = await fetch('./adventure-config.json')
    if (response.ok) return await response.json()
  } catch { /* Play remains available without sharing configuration. */ }
  return { publicUrl:publicGameUrl }
}

export function nativeShare() {
  return window.Capacitor?.isNativePlatform() ? window.Capacitor.Plugins?.AdventureShare : null
}

export function encodeImage(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function canvas(width, height) {
  return Object.assign(document.createElement('canvas'), { width, height })
}

function png(image) {
  return new Promise(resolve => image.toBlob(resolve, 'image/png'))
}

function drawWalk(ctx, scene, trail, score, language) {
  const ink = '#173831', gold = '#ffe3a0', finishColor = '#d5f1e6'
  const { line, pins, finish } = scene
  const [startX, startY] = line[0]
  function dot(x, y, radius, color) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }
  function start(x, y) {
    dot(x, y, 17, ink)
    dot(x, y, 12, gold)
    dot(x, y, 5, ink)
  }
  function end(x, y) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = ink
    ctx.fillRect(-14, -14, 28, 28)
    ctx.fillStyle = finishColor
    ctx.fillRect(-10, -10, 20, 20)
    ctx.restore()
  }
  if (score.steps) {
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(startX, startY)
    for (const [x, y] of line.slice(1)) ctx.lineTo(x, y)
    ctx.lineWidth = 15
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.lineWidth = 8
    ctx.strokeStyle = gold
    ctx.stroke()
    if (finish[0] === startX && finish[1] === startY) dot(startX, startY, 23, gold)
    else start(startX, startY)
    end(...finish)
  } else {
    start(startX, startY)
  }

  const occupied = [line[0], finish]
  const offsets = [[0,-39], [38,-33], [-38,-33], [44,0], [-44,0], [0,42]]
  ctx.font = '700 30px Barlow, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [index, [x, y]] of pins.entries()) {
    const candidates = offsets.map(([dx, dy]) => [x + dx, y + dy])
    const [labelX, labelY] = candidates.find(([px, py]) =>
      occupied.every(([ox, oy]) => Math.hypot(px - ox, py - oy) > 44)) ?? candidates[0]
    occupied.push([labelX, labelY])
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(labelX, labelY)
    ctx.lineWidth = 4
    ctx.strokeStyle = gold
    ctx.stroke()
    dot(labelX, labelY, 22, ink)
    dot(labelX, labelY, 18, gold)
    ctx.fillStyle = ink
    ctx.fillText(index + 1, labelX, labelY)
  }

  ctx.fillStyle = '#102d26ee'
  ctx.beginPath()
  ctx.roundRect(80, 1510, 920, score.landmarks.length ? 185 : 64, 14)
  ctx.fill()
  start(112, 1542)
  ctx.fillStyle = gold
  ctx.textAlign = 'left'
  const sans = language ? '"Adventure Thai", sans-serif' : 'Barlow, sans-serif'
  ctx.font = '600 30px ' + sans
  const startLabel = score.steps ? (language ? 'จุดเริ่มต้น' : 'Start') : (language ? 'จุดตั้งต้น' : 'Camp')
  ctx.fillText(startLabel + ' · ' + trail.camp[language], 140, 1542, 382)
  if (score.steps) {
    end(564, 1542)
    ctx.fillStyle = finishColor
    ctx.fillText(language ? 'จุดสิ้นสุด' : 'Finish', 592, 1542)
  }
  ctx.font = '600 29px ' + sans
  for (const [index, landmark] of score.landmarks.entries()) {
    const x = 109 + index % 2 * 452
    const y = 1587 + Math.floor(index / 2) * 39
    ctx.fillStyle = gold
    ctx.fillText(String(index + 1).padStart(2, '0'), x, y)
    ctx.fillStyle = '#fff4dd'
    ctx.fillText(landmark.names[language], x + 52, y, 368)
  }
  ctx.textBaseline = 'alphabetic'
}

export async function renderStory(preview, trail, score, language, routeImage) {
  const background = canvas(1080, 1920)
  const sticker = canvas(640, 480)
  const [scene] = await Promise.all([
    routeImage,
    Promise.allSettled([
      document.fonts.load('36px "Adventure Thai"', 'แลนด์มาร์ก'),
      document.fonts.load('82px "DM Serif Text"'),
      document.fonts.load('600 36px Barlow'),
    ]),
  ])
  const bg = background.getContext('2d')
  bg.fillStyle = trail.color
  bg.fillRect(0, 0, background.width, background.height)
  if (scene) {
    bg.drawImage(scene.image, 0, 0)
  } else {
    const art = new Image()
    art.src = gameFile(trail.art)
    await art.decode().catch(() => {})
    if (art.naturalWidth) {
      const scale = Math.max(background.width / art.naturalWidth, background.height / art.naturalHeight)
      const width = art.naturalWidth * scale, height = art.naturalHeight * scale
      bg.drawImage(art, (background.width - width) / 2, (background.height - height) / 2, width, height)
    }
  }
  const shade = bg.createLinearGradient(0, 0, 0, 1920)
  shade.addColorStop(0, trail.color)
  shade.addColorStop(scene ? .44 : .38, 'transparent')
  shade.addColorStop(scene ? .72 : .65, 'transparent')
  shade.addColorStop(1, trail.color)
  bg.fillStyle = shade
  bg.fillRect(0, 0, 1080, 1920)
  if (scene) drawWalk(bg, scene, trail, score, language)
  bg.fillStyle = '#fff4dd'
  bg.textAlign = 'center'
  bg.font = '600 36px Barlow, sans-serif'
  bg.fillText('THAICIV', 540, scene ? 248 : 270)
  bg.font = '82px "DM Serif Text", Georgia, serif'
  bg.fillText('Thailand Adventure', 540, scene ? 342 : 378, 920)

  const card = sticker.getContext('2d')
  card.fillStyle = trail.color
  card.beginPath()
  card.roundRect(6, 6, 628, 468, 36)
  card.fill()
  card.strokeStyle = '#f3db9e'
  card.lineWidth = 4
  card.stroke()
  card.textAlign = 'center'
  card.fillStyle = '#fff4dd'
  const sans = language ? '"Adventure Thai", sans-serif' : 'Barlow, sans-serif'
  card.font = '36px ' + sans
  card.fillText(trail.names[language], 320, 88, 540)
  card.font = '118px "DM Serif Text", Georgia, serif'
  card.fillText(score.stamps + ' / ' + trail.stops.length, 320, 239)
  card.font = '34px ' + sans
  card.fillText(language ? 'ตราประทับ' : 'landmark stamps', 320, 295)
  card.fillText(language ? 'เดิน ' + score.steps + ' จาก ' + trail.budget + ' ก้าว' :
    score.steps + ' of ' + trail.budget + ' steps walked', 320, 348)
  card.fillStyle = '#f3db9e'
  card.fillText(language ? 'ทำคะแนนแซงฉันได้ไหม' : 'Can you beat my route?', 320, 422, 545)

  preview.width = 1080
  preview.height = 1920
  const ctx = preview.getContext('2d')
  ctx.drawImage(background, 0, 0)
  if (scene) ctx.drawImage(sticker, 252, 395, 576, 432)
  else ctx.drawImage(sticker, 135, 655, 810, 608)
  preview.dataset.backdrop = scene ? 'terrain' : 'illustration'
  const [backgroundBlob, stickerBlob, scorecard] = await Promise.all([png(background), png(sticker), png(preview)])
  return { background:backgroundBlob, sticker:stickerBlob, scorecard }
}

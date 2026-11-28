// Original miniature architecture in a right-handed Y-up world. Each archetype
// bakes into a single vertex-coloured mesh, shared by its map instances.
import * as THREE from './vendor/three.module.min.js'
import { streetColors } from './heritage-cities.js'

const TAU = Math.PI * 2
const colors = new Map()
const paint = (hex) => {
  if (!colors.has(hex)) colors.set(hex, new THREE.Color(hex))
  return colors.get(hex)
}
const roofRed = ['#933e31', '#aa4933', '#b95637', '#9f4130']
const cream = '#eee0bb',
  gold = '#e8b153',
  warmStone = '#c8b58c'
const trunk = '#715039',
  timber = '#945f3c'
const lerp = (a, b, f) => a + (b - a) * f

export class Clay {
  constructor() {
    this.positions = []
    this.colors = []
    this.transforms = [new THREE.Matrix4()]
    this.vertex = new THREE.Vector3()
  }
  place(x, y, z, yaw, scale, build) {
    const m = new THREE.Matrix4().makeRotationY(yaw)
    m.scale(new THREE.Vector3(scale, scale, scale)).setPosition(x, y, z)
    this.transforms.push(this.transforms.at(-1).clone().multiply(m))
    build()
    this.transforms.pop()
  }
  tri(a, b, c, color) {
    const m = this.transforms.at(-1),
      s = paint(color)
    for (const p of [a, b, c]) {
      this.vertex.set(...p).applyMatrix4(m)
      this.positions.push(this.vertex.x, this.vertex.y, this.vertex.z)
      this.colors.push(s.r, s.g, s.b)
    }
  }
  quad(a, b, c, d, color) {
    this.tri(a, b, d, color)
    this.tri(b, c, d, color)
  }
  // Radius samples form an actual closed solid, including ledges between equal-height rings.
  profile(x, y, z, rings, color, segments = 8, angle = Math.PI / 8) {
    const ring = ([h, r]) =>
      Array.from({ length: segments }, (_, i) => {
        const t = angle + (TAU * i) / segments
        return [x + r * Math.cos(t), y + h, z + r * Math.sin(t)]
      })
    let prev = ring(rings[0])
    for (let j = 1; j < rings.length; j++) {
      const next = ring(rings[j]),
        shade = rings[j][2] || color
      for (let i = 0; i < segments; i++) {
        const k = (i + 1) % segments
        this.quad(prev[i], next[i], next[k], prev[k], shade)
      }
      prev = next
    }
    if (rings.at(-1)[1] > 0.01) {
      const cap = [x, y + rings.at(-1)[0], z]
      for (let i = 0; i < segments; i++) this.tri(cap, prev[(i + 1) % segments], prev[i], color)
    }
  }
  box(x, y, z, w, h, d, color) {
    const a = x - w / 2,
      b = x + w / 2,
      l = z - d / 2,
      r = z + d / 2,
      t = y + h
    this.quad([a, y, r], [b, y, r], [b, t, r], [a, t, r], color)
    this.quad([b, y, l], [a, y, l], [a, t, l], [b, t, l], color)
    this.quad([a, y, l], [a, y, r], [a, t, r], [a, t, l], color)
    this.quad([b, y, r], [b, y, l], [b, t, l], [b, t, r], color)
    this.quad([a, t, r], [b, t, r], [b, t, l], [a, t, l], color)
    this.quad([a, y, l], [b, y, l], [b, y, r], [a, y, r], color)
  }
  beam(a, b, r1, r2, color, sides = 5) {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const u = new THREE.Vector3()
      .crossVectors(
        dir,
        Math.abs(dir.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0),
      )
      .normalize()
    const v = new THREE.Vector3().crossVectors(dir, u)
    const ring = (p, r, i) => {
      const t = (TAU * i) / sides,
        c = Math.cos(t) * r,
        s = Math.sin(t) * r
      return [p[0] + c * u.x + s * v.x, p[1] + c * u.y + s * v.y, p[2] + c * u.z + s * v.z]
    }
    for (let i = 0; i < sides; i++) {
      const j = i + 1
      this.quad(ring(a, r1, i), ring(a, r1, j), ring(b, r2, j), ring(b, r2, i), color)
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    g.computeBoundingBox()
    return g
  }
}

function stairs(m, x, y, z, w, steps, rise, run, shade) {
  for (let i = 0; i < steps; i++) m.box(x, y, z - i * run, w, (i + 1) * rise, run + 0.03, shade)
}

// Each stepped eave has a concave tile slope, raised at each gable end.
// The gilded beams follow the slope and curl upward into a carved chofah.
function roof(m, width, depth, y, height, options = {}) {
  const { red = roofRed[1], trim = gold, detail = true } = options
  const xs = [-1, -0.62, 0, 0.62, 1],
    hs = [0, 0.23, 1, 0.23, 0]
  const zs = detail ? [-1, -0.8, -0.35, 0, 0.35, 0.8, 1] : [-1, 0, 1]
  const p = (i, z, under = 0) => [
    (xs[i] * width) / 2,
    y + hs[i] * height + Math.max(0, Math.abs(z) - 0.7) * 0.85 * height - under,
    (z * depth) / 2,
  ]
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < zs.length - 1; j++)
      m.quad(p(i, zs[j + 1]), p(i + 1, zs[j + 1]), p(i + 1, zs[j]), p(i, zs[j]), red)
    for (const end of [-1, 1]) {
      m.quad(p(i, end, 0.13), p(i + 1, end, 0.13), p(i + 1, end), p(i, end), trim)
      if (detail) m.beam(p(i, end), p(i + 1, end), 0.075, 0.075, trim)
    }
  }
  for (const i of [0, 4])
    for (let j = 0; j < zs.length - 1; j++) {
      m.quad(p(i, zs[j], 0.15), p(i, zs[j + 1], 0.15), p(i, zs[j + 1]), p(i, zs[j]), trim)
      if (detail) m.beam(p(i, zs[j]), p(i, zs[j + 1]), 0.065, 0.065, trim)
    }
  for (const end of [-1, 1]) {
    const peak = p(2, end),
      lower = p(0, end)
    m.tri(
      [lower[0] + 0.12, lower[1] - 0.03, lower[2]],
      [width / 2 - 0.12, lower[1] - 0.03, lower[2]],
      [0, peak[1] - 0.06, peak[2]],
      '#90492f',
    )
    if (detail) {
      for (const xs of [-0.74, -0.51, 0.51, 0.74]) {
        const p0 = [(xs * width) / 2, lower[1], lower[2] + end * 0.04],
          p1 = [xs * width * 0.18, lower[1] + height * 0.6, lower[2] + end * 0.04]
        m.beam(p0, p1, 0.04, 0.025, '#d5a25a', 4)
      }
      for (const ix of [0, 2, 4]) {
        const a = p(ix, end),
          sz = ix === 2 ? 1 : 0.65,
          b = [a[0], a[1] + 0.38 * sz, a[2] + 0.24 * sz * end],
          c = [a[0], a[1] + 1.12 * sz, a[2] + 0.45 * sz * end]
        m.beam(a, b, 0.14 * sz, 0.115 * sz, trim)
        m.beam(b, c, 0.115 * sz, 0.012, trim)
      }
      const centre = [0, lower[1] + 0.14, lower[2] + end * 0.03]
      for (const x of [-0.6, 0, 0.6])
        m.beam(
          centre,
          [x * width * 0.47, lower[1] + (1 - Math.abs(x)) * 0.6 * height, lower[2] + end * 0.03],
          0.07,
          0.035,
          trim,
        )
    }
  }
  m.beam(p(2, -1), p(2, 1), 0.095, 0.095, trim)
}

function templeHall(m, detail, brick = false, lanna = false) {
  const base = brick ? '#a9623c' : cream,
    accent = lanna ? '#963f2e' : '#b64e32'
  m.box(0, 0, 0, 5.5, 0.32, 8.2, '#ad986f')
  m.box(0, 0.32, 0, 5.1, 0.35, 7.8, base)
  m.box(0, 0.67, 0, 3.65, 2.25, 6.25, base)
  for (const s of [-1, 1]) {
    m.box(0, 0.72, s * 3.14, 0.88, 1.62, 0.12, '#613d2e')
    if (detail) {
      for (const k of [-1, 0, 1]) m.box(s * 1.84, 1.04, k * 1.7, 0.05, 1.1, 0.66, '#6a5041')
      for (const k of [-1.5, -0.5, 0.5, 1.5])
        m.profile(
          s * 2.18,
          0.62,
          k * 1.95,
          [
            [0, 0.14],
            [2.15, 0.14],
            [2.22, 0.24],
          ],
          '#d4c5a2',
          5,
        )
    }
  }
  stairs(m, 0, 0, 4.4, 1.7, 3, 0.18, 0.24, '#ccb992')
  roof(m, 5.95, 8.1, 2.7, 1.38, { red: accent, detail })
  roof(m, 4.62, 6.35, 3.38, 1.33, { red: lanna ? '#804638' : '#954930', detail })
  roof(m, 3.72, 4.65, 4.02, 1.29, { red: accent, detail })
}

// The capital's porcelain prang and the brick prasat of Ayutthaya use different
// stepped profiles. They remain silhouettes with depth on every azimuth.
function prang(m, ivory, detail, high = true) {
  const body = ivory ? '#e6dcbc' : '#a66143',
    rim = ivory ? '#fcf1d5' : '#c78b5f'
  const shade = ivory ? '#a8a18c' : '#94543c',
    inset = ivory ? '#6d8b7b' : '#784631'
  const seg = detail ? 12 : 8
  m.profile(
    0,
    0,
    0,
    [
      [0, 2.63],
      [0.34, 2.63],
      [0.34, 2.43],
      [0.62, 2.43],
      [0.62, 2.23],
      [0.97, 2.23],
    ],
    rim,
    8,
  )
  m.profile(
    0,
    0.93,
    0,
    [
      [0, 2.06],
      [0.54, 1.97],
      [0.62, 2.14],
      [0.82, 2.13],
      [0.82, 1.83],
      [1.55, 1.68],
      [1.63, 1.82],
      [1.81, 1.82],
      [1.81, 1.48],
      [2.78, 1.42],
      [2.88, 1.56],
      [3.05, 1.55],
    ],
    body,
    8,
  )
  const tiers = high ? 7 : 5,
    start = 3.93
  for (let i = 0; i < tiers; i++) {
    const f = i / tiers,
      r = 1.54 * (1 - Math.pow(f, 1.25)) + 0.1,
      h = (ivory ? 0.6 : 0.53) * (1 - 0.26 * f),
      baseY = start + (ivory ? 0.6 : 0.53) * (i - (0.13 * i * (i - 1)) / tiers)
    m.profile(
      0,
      baseY,
      0,
      [
        [0, r],
        [0.15 * h, r * 1.025],
        [0.25 * h, r * 0.96, shade],
        [0.83 * h, r * 0.89],
        [h, r * 0.88, rim],
      ],
      body,
      seg,
    )
    if (ivory && i < 5) {
      const collar = i % 2 ? '#60948e' : '#b68753'
      m.profile(
        0,
        baseY + h * 0.22,
        0,
        [
          [0, r * 0.994],
          [h * 0.105, r * 0.98],
        ],
        collar,
        detail ? 12 : 8,
      )
    }
    if (detail && i < 5) {
      for (let k = 0; k < 8; k++) {
        const a = (k * TAU) / 8 + 0.18
        m.profile(
          r * 0.94 * Math.cos(a),
          baseY + h * 0.33,
          r * 0.94 * Math.sin(a),
          [
            [0, 0.105],
            [h * 0.37, 0.1],
            [h * 0.72, 0.018],
          ],
          ivory ? (i % 2 ? inset : '#be9568') : rim,
          4,
        )
      }
    }
  }
  if (ivory) {
    for (const [level, r, shade] of [
      [0.72, 2.19, '#52958f'],
      [1.64, 2.13, '#af6349'],
      [2.61, 1.79, '#55918b'],
      [3.83, 1.54, '#c2a667'],
    ])
      m.profile(
        0,
        level,
        0,
        [
          [0, r],
          [0.12, r * 0.996],
        ],
        shade,
        8,
      )
  }
  if (detail && ivory) {
    // Polychrome porcelain flower bands and shaded entrance arches distinguish
    // the Bangkok prang from the older red-brick sanctuary.
    for (const [level, r] of [
      [0.82, 2.16],
      [1.65, 1.94],
      [2.56, 1.75],
      [3.95, 1.5],
    ]) {
      for (let k = 0; k < 16; k++) {
        const a = (k * TAU) / 16,
          dx = Math.cos(a) * r,
          dz = Math.sin(a) * r,
          s = k % 2 ? '#287c7c' : '#bf6541'
        m.place(dx, level, dz, Math.PI / 2 - a, 1, () => {
          m.quad([-0.13, 0.17, 0], [0, 0, 0.055], [0.13, 0.17, 0], [0, 0.34, 0.055], s)
        })
      }
    }
    for (const yaw of [0, Math.PI / 2, Math.PI, Math.PI * 1.5])
      m.place(0, 0, 0, yaw, 1, () => {
        for (const s of [-1, 1]) {
          m.profile(
            s * 0.43,
            1.66,
            1.72,
            [
              [0, 0.12],
              [0.98, 0.11],
              [1.03, 0.15],
            ],
            rim,
            5,
          )
          m.beam([s * 0.55, 2.68, 1.7], [0, 3.34, 1.6], 0.065, 0.025, '#b59e69')
        }
      })
  }
  const apex = start + (ivory ? 0.6 : 0.53) * (tiers - 0.13 * (tiers - 1))
  m.profile(
    0,
    apex - 0.05,
    0,
    [
      [0, 0.4],
      [0.34, 0.3],
      [0.47, 0.34],
      [0.58, 0.23],
      [1.04, 0.13],
      [1.49, 0.06],
      [1.8, 0],
    ],
    ivory ? gold : '#a86c45',
    8,
  )
  for (const yaw of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    m.place(0, 0, 0, yaw, 1, () => {
      m.box(0, 1.75, 1.63, 0.63, 1.02, 0.14, inset)
      m.tri([-0.48, 2.72, 1.72], [0.48, 2.72, 1.72], [0, 3.3, 1.65], rim)
      if (detail) {
        stairs(m, 0, 0, 3.28, 0.93, 6, 0.205, 0.22, rim)
        for (const s of [-1, 1]) m.box(s * 0.51, 0.86, 2.28, 0.14, 0.76, 0.8, shade)
      }
    })
  }
}
function capitalTemple(m, detail, ivory) {
  const stone = ivory ? '#d0bfa1' : '#ac7951',
    cap = ivory ? '#e9dec1' : '#bd8b63'
  m.box(0, 0, 0, 11.8, 0.48, 13.0, stone)
  m.box(0, 0.48, 0, 11.2, 0.2, 12.5, cap)
  m.place(0, 0.67, -0.32, 0, ivory ? 1.44 : 1.29, () => prang(m, ivory, detail))
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      m.place(sx * 4.1, 0.67, sz * 4.45, 0, ivory ? 0.58 : 0.65, () => prang(m, ivory, false, false))
      if (detail) {
        m.box(sx * 5.3, 0.67, sz * 3.3, 0.26, 0.52, 4.6, cap)
        m.box(sx * 3.8, 0.67, sz * 5.87, 3.25, 0.55, 0.22, cap)
      }
    }
  for (const s of [-1, 1]) {
    stairs(m, 0, 0, s * 6.9, 2.45, 3, 0.18, 0.22, cap)
    if (!ivory)
      for (const k of [-1, 0, 1])
        m.place(s * 6.83, 0, k * 2.72, 0, 0.26, () => prang(m, false, false, false))
  }
  if (ivory) m.place(-8.1, 0, -1.1, Math.PI * 0.5, 0.86, () => templeHall(m, detail))
  else {
    // The brick viharn is an open ruin: its column bases and broken walls
    // survive beneath the central tower, without a reconstructed tile roof.
    m.box(0, 0, 8.75, 5.28, 0.34, 6.35, '#a86f4e')
    m.box(0, 0.34, 8.75, 4.91, 0.3, 5.98, '#be8b63')
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const z = 6.16 + i * 1.3,
          h = [1.9, 1.08, 2.18, 1.24, 1.7][side === 1 ? i : 4 - i]
        m.profile(
          side * 2.02,
          0.64,
          z,
          [
            [0, 0.34],
            [0.19, 0.34],
            [0.19, 0.28],
            [h, 0.25],
            [h + 0.1, 0.18],
          ],
          '#a66e4d',
          detail ? 8 : 5,
        )
        if (detail)
          m.profile(
            side * 2.02,
            0.64 + h - 0.22,
            z,
            [
              [0, 0.265],
              [0.07, 0.265],
            ],
            '#c08d63',
            8,
          )
      }
      m.box(side * 2.33, 0.65, 8.15, 0.26, 0.48, 3.62, '#b17a54')
      m.box(side * 2.33, 0.65, 9.4, 0.28, 0.79, 0.88, '#996346')
    }
    m.box(0, 0.64, 6.1, 3.5, 0.42, 0.72, '#a76e4d')
    stairs(m, 0, 0, 12.24, 2.12, 3, 0.18, 0.22, '#bd8b65')
  }
}
function chedi(m, detail) {
  m.profile(
    0,
    0,
    0,
    [
      [0, 2.75],
      [0.4, 2.75],
      [0.4, 2.46],
      [0.76, 2.46],
      [0.76, 2.13],
      [1.2, 2.13],
      [1.2, 1.8],
    ],
    cream,
    8,
  )
  m.profile(
    0,
    1.19,
    0,
    [
      [0, 1.8],
      [0.31, 1.83],
      [0.4, 1.62],
      [0.6, 1.62],
      [0.83, 1.75],
      [1.03, 1.83],
      [1.52, 1.76],
      [2.04, 1.51],
      [2.58, 1.03],
      [2.93, 0.71],
      [3.01, 0.87],
      [3.27, 0.82],
      [3.33, 0.58],
      [4.14, 0.41],
      [5.15, 0.22],
      [6.22, 0.04],
    ],
    '#d6a147',
    detail ? 16 : 8,
  )
  if (detail)
    for (let i = 0; i < 6; i++)
      m.profile(
        0,
        4.5 + i * 0.27,
        0,
        [
          [0, 0.61 - i * 0.072],
          [0.075, 0.61 - i * 0.072],
        ],
        '#f7c665',
        12,
      )
}
function home(m, detail, coastal = false, variant = 0) {
  const wall = ['#b27243', '#ae8255', '#916246'][variant % 3],
    w = 2.4,
    d = 3.42
  const deck = coastal ? 1.38 : 0.7
  for (const x of [-1, 1]) for (const z of [-1.42, 1.42]) m.box(x, 0, z, 0.18, deck, 0.18, '#674b35')
  m.box(0, deck, 0, w + 0.32, 0.23, d + 0.6, timber)
  m.box(0, deck + 0.2, -0.14, w, 1.28, d - 0.25, wall)
  m.box(-0.15, deck + 0.21, d / 2 - 0.26, 0.62, 1.1, 0.055, '#523c32')
  if (detail) {
    m.box(-1.215, deck + 0.62, 0.16, 0.044, 0.56, 0.77, '#435554')
    for (const k of [-0.5, 0.5]) m.box(0.55, deck + 0.7, d / 2 - 0.23, 0.48, 0.48, 0.08, '#485a53')
    for (let i = 0; i < 4; i++) m.box(0, deck + 0.25 + i * 0.3, d / 2 - 0.29, w, 0.04, 0.1, '#a07148')
    stairs(m, -0.72, 0, d / 2 + 1.42, 0.52, 4, deck / 4, 0.28, '#856144')
  }
  roof(m, w + 0.74, d + 0.58, deck + 1.38, 1.23, {
    red: ['#a95036', '#936343', '#775548'][variant % 3],
    trim: '#916b46',
    detail: false,
  })
}
function village(m, detail, type) {
  const coastal = type === 'coast'
  const sites =
    type === 'market'
      ? [
          [-2.15, 1.1, 0.18, 0.87],
          [1.25, -2.15, 0.72, 0.75],
        ]
      : type === 'farmstead'
        ? [
            [0.65, 0.13, -0.35, 1.08],
            [-2.43, -1.4, -0.92, 0.62],
          ]
        : type === 'coast'
          ? [
              [-1.72, 1.22, 0, 0.95],
              [1.32, -1.47, 0.2, 0.82],
            ]
          : [
              [-2.25, 1.0, 0.1, 1],
              [1.38, -2.5, -0.2, 0.88],
              [2.41, 1.58, 0.12, 0.7],
            ]
  for (const [i, [x, z, rot, s]] of sites.entries())
    m.place(x, 0, z, rot, s, () =>
      home(m, detail, coastal, (i + (type === 'market' ? 2 : type === 'farmstead' ? 1 : 0)) % 3),
    )
  if (type === 'market') {
    for (let i = 0; i < 2; i++)
      m.place(1.4 + i * 0.35, 0, 0.6 + i * 1.68, -0.12, 1, () => {
        const col = i ? '#c19263' : '#668e82'
        m.box(0, 0.7, 0, 1.63, 0.16, 0.85, '#875a3b')
        for (const x of [-0.85, 0.85])
          for (const z of [-0.5, 0.5]) m.box(x, 0, z, 0.075, i ? 1.46 : 1.61, 0.075, trunk)
        m.quad([-0.98, 1.48, 0.73], [0.98, 1.48, 0.73], [0.98, 1.76, 0], [-0.98, 1.76, 0], col)
        m.quad([-0.98, 1.76, 0], [0.98, 1.76, 0], [0.98, 1.48, -0.73], [-0.98, 1.48, -0.73], col)
        if (detail)
          for (let k = 0; k < 3; k++)
            m.profile(
              k * 0.43 - 0.45,
              0.85,
              0,
              [
                [0, 0.15],
                [0.15, 0.23],
                [0.22, 0.16],
              ],
              ['#b4804d', '#a5a04e', '#c59c62'][k],
              6,
            )
      })
  }
  if (detail && type === 'farmstead') {
    m.place(-1.3, 0, 1.65, 0.4, 0.64, () => tree(m, false, 'teak'))
    m.box(-0.9, 0, 2.7, 2.2, 0.09, 0.2, '#ab9366')
  }
}
function pier(m, detail) {
  for (const x of [-0.8, 0.8])
    for (const z of [-2.2, 0.3, 2.3]) m.box(x, -0.45, z, 0.19, 1.2, 0.19, '#674830')
  m.box(0, 0.65, 0, 1.95, 0.19, 5.4, '#a48259')
  if (detail) for (let i = 0; i < 12; i++) m.box(0, 0.84, i * 0.44 - 2.45, 1.96, 0.03, 0.035, '#77573e')
  for (const s of [-1, 1]) m.box(s * 0.82, 0.84, -2.35, 0.2, 0.7, 0.2, '#865c3d')
}
function longtail(m, detail) {
  const stations = [
    [-2.25, 0.055, 0.72],
    [-1.4, 0.39, 0.42],
    [-0.4, 0.52, 0.42],
    [0.9, 0.46, 0.4],
    [1.65, 0.31, 0.57],
    [2.25, 0.04, 0.91],
  ]
  for (let i = 1; i < stations.length; i++) {
    const [a, aw, ah] = stations[i - 1],
      [b, bw, bh] = stations[i]
    for (const s of [-1, 1]) {
      m.quad(
        [s * aw * 0.55, 0.1, a],
        [s * bw * 0.55, 0.1, b],
        [s * bw, bh, b],
        [s * aw, ah, a],
        '#79482d',
      )
      m.beam([s * aw, ah, a], [s * bw, bh, b], 0.052, 0.052, '#dda241', 4)
    }
    m.quad(
      [-aw * 0.65, 0.16, a],
      [aw * 0.65, 0.16, a],
      [bw * 0.65, 0.16, b],
      [-bw * 0.65, 0.16, b],
      '#584c35',
    )
  }
  for (const z of [-0.7, 0.2, 0.9]) m.box(0, 0.34, z, 0.78, 0.09, 0.19, '#a17646')
  if (detail) {
    const cover = '#b84f32'
    for (const x of [-0.33, 0.33])
      for (const z of [-0.83, 0.26]) m.box(x, 0.32, z, 0.055, 0.72, 0.055, '#b09364')
    m.box(0, 1.04, -0.3, 0.94, 0.1, 1.43, cover)
    m.beam([0.15, 0.62, -1.22], [0.23, 0.06, -2.86], 0.06, 0.035, '#725e45')
    m.beam([0, 0.68, 1.9], [0, 1.26, 2.33], 0.11, 0.05, '#ae5539')
  }
}

function canopy(m, detail, colors) {
  const rings = [
    [0, 0.6],
    [0.28, 0.96],
    [0.65, 0.88],
    [0.91, 0.55],
    [1.06, 0.17],
  ]
  const n = detail ? 7 : 5
  for (let j = 0; j < rings.length - 1; j++) {
    const ring = (i, k) => {
      const [h, r] = rings[k],
        t = (TAU * i) / n + (k % 2) * 0.21
      return [Math.cos(t) * r * (1 + 0.08 * Math.sin(i * 4 + k)), h, Math.sin(t) * r]
    }
    for (let i = 0; i < n; i++) {
      const a = ring(i, j),
        b = ring(i + 1, j),
        c = ring(i + 1, j + 1),
        d = ring(i, j + 1)
      m.quad(a, d, c, b, colors[j])
    }
  }
  for (const [k, col] of [
    [0, colors[0]],
    [4, colors[3]],
  ]) {
    const [h, r] = rings[k]
    for (let i = 0; i < n; i++) {
      const t = (TAU * i) / n + (k % 2) * 0.21,
        t2 = t + TAU / n
      m.tri(
        [0, h + (k === 4 ? 0.04 : 0), 0],
        [Math.cos(t) * r, h, Math.sin(t) * r],
        [Math.cos(t2) * r, h, Math.sin(t2) * r],
        col,
      )
    }
  }
}
function tree(m, detail, type) {
  const cols =
    type === 'teak'
      ? ['#475f38', '#638548', '#81a05b', '#9ca85e']
      : ['#345d43', '#46794d', '#679453', '#87aa64']
  m.beam([0, 0, 0], [0.12, 2.6, 0.03], 0.24, 0.1, trunk, 5)
  for (const [x, y, z, s] of [
    [-0.62, 1.65, 0.05, 0.77],
    [0.62, 2.05, 0.29, 0.79],
    [-0.03, 2.72, -0.3, 0.85],
  ]) {
    if (detail) m.beam([0, 1.25, 0], [x, y + 0.48, z], 0.12, 0.06, trunk)
    m.place(x, y, z, 0.55 * x, 1.48 * s, () => canopy(m, detail, cols))
  }
}
function palm(m, detail) {
  m.beam([0, 0, 0], [0.22, 2.2, 0], 0.22, 0.15, '#8f8058', 6)
  m.beam([0.22, 2.2, 0], [0.7, 4.27, 0.08], 0.15, 0.1, '#8c835a', 6)
  const n = detail ? 9 : 6
  for (let i = 0; i < n; i++)
    m.place(0.7, 4.25, 0.08, (i * TAU) / n, 1, () => {
      const l = 1.75 + (i % 3) * 0.22
      m.quad([0, 0, 0], [-0.3, 0.17, l * 0.39], [0, 0.36, l * 0.59], [0.32, 0.19, l * 0.39], '#72a05c')
      m.quad(
        [-0.3, 0.17, l * 0.39],
        [-0.2, 0.12, l * 0.72],
        [0, -0.34, l],
        [0, 0.36, l * 0.59],
        '#59884e',
      )
      m.tri([0, 0.36, l * 0.59], [0, -0.34, l], [0.32, 0.19, l * 0.39], '#426f45')
    })
}
function grove(m, detail, type) {
  const coords = [
    [-2.4, -1.25, 1.04],
    [0.59, -2.42, 0.93],
    [2.5, -0.4, 1.12],
    [-0.55, 0.41, 1.18],
    [-2.4, 1.82, 0.88],
    [1.54, 2.0, 0.92],
  ]
  for (const [i, [x, z, s]] of coords.entries())
    m.place(x, 0, z, i * 0.92, s, () => (type === 'palm' ? palm(m, detail) : tree(m, detail, type)))
}
function rockyIsland(m, detail) {
  const mass = (x, z, y, h, r, tilt) => {
    const levels = [
        [0, 1],
        [0.15, 1.07],
        [0.44, 0.9],
        [0.81, 0.66],
        [1, 0.27],
      ],
      n = detail ? 8 : 6
    const point = (j, i) => {
      const a = (TAU * i) / n,
        jitter = 1 + 0.11 * Math.sin(i * 3 + j * 0.43)
      return [
        x + tilt * levels[j][0] + Math.cos(a) * r * levels[j][1] * jitter,
        y + h * levels[j][0],
        z + Math.sin(a) * r * levels[j][1] * jitter * 0.72,
      ]
    }
    for (let j = 1; j < levels.length; j++)
      for (let i = 0; i < n; i++) {
        const shade =
          j === 1
            ? '#7a886b'
            : j === 4
              ? '#829063'
              : ['#afb09a', '#a9aa91', '#b4b39b', '#929c88'][i % 4]
        m.quad(point(j - 1, i), point(j, i), point(j, i + 1), point(j - 1, i + 1), shade)
        if (j === 4) m.tri([x + tilt, y + h + 0.19, z], point(j, i + 1), point(j, i), '#768752')
        if (detail && j >= 2 && i % 2 === 0) {
          const a = point(j - 1, i),
            b = point(j, i),
            edge = point(j - 1, i + 1)
          // Thin fractured streaks of lighter limestone, displaced from the face.
          const t = (TAU * (i + 0.22)) / n,
            dx = Math.cos(t) * 0.025,
            dz = Math.sin(t) * 0.025
          m.tri(
            [lerp(a[0], edge[0], 0.16) + dx, a[1], lerp(a[2], edge[2], 0.16) + dz],
            [lerp(a[0], edge[0], 0.32) + dx, a[1], lerp(a[2], edge[2], 0.32) + dz],
            [b[0] + dx, b[1], b[2] + dz],
            '#c5c2a4',
          )
        }
      }
  }
  mass(-0.8, 0.12, 0, 5.4, 1.52, 0.4)
  mass(1.05, -0.55, 0, 3.65, 1.47, 0.28)
  m.place(-0.65, 4.68, 0, 0.3, detail ? 0.86 : 0.68, () =>
    canopy(m, false, ['#4c6b43', '#617b4b', '#798b56', '#88955b']),
  )
}
function orchard(m, detail) {
  for (const [x, z] of [
    [-1.8, -1.6],
    [0.5, -1.6],
    [2.8, -1.6],
    [-1.8, 1.2],
    [0.5, 1.2],
    [2.8, 1.2],
  ]) {
    m.beam([x, 0, z], [x, 1.5, z], 0.11, 0.09, trunk, 4)
    m.place(x, 1.12, z, 0.36, 1.14, () =>
      canopy(m, detail, ['#446542', '#527649', '#6d854c', '#899559']),
    )
  }
}
function field(m, detail) {
  // Contiguous raised earthen bunds, flooded edges and rows. Colour variation
  // distinguishes worked paddy from woodland even at an oblique angle.
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const x = i * 1.57 - 1.72 + (j % 2) * 0.16,
        z = j * 1.92 - 1.91
      const colors = [
        '#8ca65f',
        '#b2b25c',
        '#95aa58',
        '#a6b764',
        '#a1b06a',
        '#94a56a',
        '#bcaf5e',
        '#94aa69',
        '#a3b468',
      ]
      m.box(x, 0.02, z, 1.5, 0.05, 1.79, colors[i + 3 * j])
      if (detail)
        for (let k = 0; k < 3; k++) m.box(x - 0.48 + k * 0.47, 0.06, z, 0.04, 0.035, 1.71, '#c0c17a')
    }
  m.box(-0.9, 0.01, 0, 0.1, 0.07, 5.78, '#887f4e')
  m.box(0.67, 0.01, 0, 0.1, 0.07, 5.78, '#a6a66c')
  m.box(0, 0.018, -0.96, 4.98, 0.06, 0.11, '#b2a877')
  if (detail) m.box(-2.63, 0.018, 0, 0.17, 0.02, 5.83, '#7d9d80')
}
// Texture coordinates follow the tangential/vertical planes of each masonry
// face. Porch roofs and gold finials retain their original painted colours.
function masonryUV(g, ivory) {
  const vertices = g.getAttribute('position'),
    normals = g.getAttribute('normal'),
    colors = g.getAttribute('color')
  const uv = new Float32Array(vertices.count * 2),
    coverage = new Float32Array(vertices.count)
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i),
      nx = normals.getX(i),
      nz = normals.getZ(i)
    const horiz = Math.abs(normals.getY(i)) > 0.86
    const length = Math.max(0.01, Math.hypot(nx, nz))
    const u = horiz ? x : (nz * x - nx * z) / length,
      v = horiz ? z : y
    uv[i * 2] = u / (ivory ? 1.38 : 2.0)
    uv[i * 2 + 1] = v / (ivory ? 1.18 : 1.2)
    coverage[i] = ivory
      ? colors.getZ(i) > 0.2 && colors.getX(i) > 0.52
        ? horiz
          ? 0.22
          : 0.86
        : 0
      : horiz
        ? 0.5
        : 0.86
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('masonry', new THREE.BufferAttribute(coverage, 1))
}
function streetBlock(m, style, detail, distant = false) {
  const palette = streetColors[style]
  const raised = ['lanna', 'isan', 'harbor'].includes(style)
  const arcade = style === 'phuket'
  const flat = style === 'central'
  const deck = style === 'harbor' ? 1.55 : raised ? .72 : .14
  const width = 2.6, depth = 4.5
  const height = raised ? 1.6 : 3.25
  const houses = style === 'harbor' ? [-2.8, 0, 2.8] : [-2.62, 0, 2.62]
  if (!raised) {
    m.box(0, -.08, .15, 8.15, .25, 6.65, '#bca683')
    m.box(0, -.06, 3.41, 8.15, .24, .32, '#d3bf98')
  }
  for (const [index, x] of houses.entries()) {
    const shift = raised ? (index === 1 ? -.72 : .35) : 0
    m.place(x, 0, shift, 0, 1, () => {
      const floor = arcade ? 1.46 : 0
      m.box(0, deck - .06, 0, width, .19, depth, raised ? timber : warmStone)
      if (raised)
        for (const a of [-1, 1]) for (const b of [-1.65, 1.65])
          m.box(a, 0, b, .2, deck, .2, '#654833')
      m.box(0, deck, arcade ? -.65 : 0, width - .12, height, arcade ? depth - 1.3 : depth, palette.walls[index])
      if (arcade) {
        m.box(0, deck + floor, depth / 2 - .1, width, height - floor, .28, palette.walls[index])
        for (const side of [-1, 1]) m.box(side * 1.08, deck, 2.05, .23, floor, .31, '#ecd4aa')
        m.beam([-1, deck + floor - .28, 2.02], [0, deck + floor, 2.02], .1, .1, cream, 4)
        m.beam([0, deck + floor, 2.02], [1, deck + floor - .28, 2.02], .1, .1, cream, 4)
      }
      if (!distant) {
        const front = depth / 2 + .028
        if (!arcade) m.box(0, deck + .05, front, 1.48, raised ? .91 : 1.28, .065, '#483e32')
        for (const at of [-.65, .65]) {
          m.box(at, deck + height - 1.08, front + .1, .48, raised ? .54 : .9, .06, palette.shutter)
          if (!raised) m.box(at, deck + height - 1.08, -front, .42, .69, .16, palette.shutter)
          if (detail) m.box(at, deck + height - 1.15, front + .12, .68, .12, .145, '#bbab8a')
        }
        if (flat || style === 'songkhla') {
          m.quad([-1.29, 1.5, front], [-1.29, 1.21, front + .76],
            [1.29, 1.21, front + .76], [1.29, 1.5, front], palette.shutter)
        }
      }
      if (flat) {
        m.box(0, height + deck, 0, width, .24, depth, cream)
        m.box(0, height + deck + .24, 2.12, width, .38, .23, palette.walls[index])
        if (detail && index === 1) m.box(-.19, height + deck + .24, -.54, 1.8, .65, 1.29, palette.walls[index])
      } else {
        roof(m, width + .55, depth + .48, height + deck, raised ? .93 : .81,
          { red: palette.roof, trim: style === 'harbor' ? '#b6bab0' : palette.shutter, detail: false })
      }
    })
  }
  if (style === 'harbor') {
    m.box(0, 1.41, 3.75, 8.5, .16, 1.4, '#ae7f55')
    for (const x of [-3.9, -1.3, 1.3, 3.9])
      m.box(x, 0, 4.2, .24, 1.42, .24, '#75513b')
    m.box(1.2, 1.42, 5.12, 1.07, .14, 2.7, '#98744e')
  }
}

function cityPrecinct(m, style, detail, distant = false) {
  if (style === 'brick') {
    m.box(0, 0, 0, 9.7, .36, 7.85, '#aa7657')
    m.place(-2.05, .36, -1.46, 0, .76, () => prang(m, false, detail, true))
    m.place(2.2, .36, 1.2, 0, .62, () => templeHall(m, false, true))
    return
  }
  const lanna = style === 'lanna', royal = style === 'royal'
  const width = royal ? 10.5 : 8.4, depth = royal ? 10.6 : 9.5
  const trim = royal ? gold : lanna ? '#bc8c57' : '#ad7651'
  const red = royal ? '#294056' : lanna ? '#614038' : '#a45235'
  m.box(0, 0, 0, width, .28, depth, royal ? '#c7ab81' : '#a68f68')
  m.place(-.9, .28, 1.03, 0, 1, () => {
    m.box(0, 0, 0, 5.6, .6, 6.3, '#c2a781')
    m.box(0, .6, -.26, 4.18, 2.3, 5.45, lanna ? '#704630' : cream)
    m.box(0, .61, 2.51, 1.12, 1.75, .12, '#6b4330')
    if (!distant) {
      stairs(m, 0, 0, 3.6, 1.65, 3, .17, .27, '#d0b88d')
      for (const x of [-2.12, 2.12])
        for (const z of [-1.85, 1.02, 2.95])
          m.box(x, .55, z, .2, 2.35, .2, lanna ? '#8e634c' : '#e4cb9b')
      if (style === 'sim' || style === 'ubon')
        for (const side of [-1, 1]) {
          m.box(side * 2.1, 1.15, -.1, .06, .72, 3.65, '#ba9870')
          for (let i = 0; i < 5; i++)
            m.box(side * 2.14, 1.28 + (i % 2) * .16, 1.19 - i * .62, .05, .23, .37, i % 2 ? '#90623e' : '#5a7780')
        }
    }
    roof(m, 6.9, 7.2, 2.85, 1.56, { red, trim, detail })
    if (lanna || royal) roof(m, 5.55, 6.15, 3.55, 1.49, { red, trim, detail })
    if (royal) roof(m, 4.38, 4.69, 4.23, 1.39, { red: '#733d30', trim, detail })
  })
  if (style === 'ubon') {
    m.box(3.04, .3, -2.45, 3.35, .08, 3.45, '#658c84')
    m.place(3.04, .34, -2.40, 0, .68, () => home(m, detail, true, 2))
  } else if (royal || lanna) {
    const color = royal ? gold : '#9c6149'
    m.profile(3.1, .28, -2.48,
      [[0,1.75],[.35,1.75],[.55,1.34],[.94,1.34],[1.25,1.43],[1.94,1.44],[2.59,1.12],
        [3.21,.73],[3.48,.78],[3.72,.43],[4.27,.27],[royal ? 6.9 : 5,.01]],
      color, detail ? 14 : 8)
  }
}

export const cultureTempleTypes = new Set([
  'wat-saket', 'wat-chaloem-phra-kiat', 'phra-pathom-chedi',
  'wat-yai-chai-mongkhon', 'wat-muang', 'wat-phra-phutthabat',
])

function cultureTemple(m, type, detail) {
  const stone = '#bd956b', ochre = '#d78b3c', white = '#eee3ca'
  m.box(0, 0, 0, 8.2, .26, 7.6, '#aa946a')
  if (type === 'wat-saket') {
    m.profile(0,.23,0,[[0,3.7],[.75,3.5],[1.55,2.8],[2.5,1.95],[3,1.3]],'#a99a78',14)
    for(let i=0;i<4;i++) m.box(-2.1+i*.45,.22+i*.56,1.5-i*.31,1.16,.22,.66,white)
    m.profile(0,3.24,0,[[0,1.48],[.32,1.48],[.54,1.16],[1.03,1],[1.5,.68],[2,.22],[2.7,.02]],gold,14)
    return
  }
  if (type === 'wat-muang') {
    m.box(0,.26,0,5.8,.48,4.4,ochre)
    m.profile(0,.74,0,[[0,2.05],[.36,2.36],[.76,2],[1.1,1.14],[1.9,1.13],[2.65,1.04],[3.1,.74]],gold,16)
    m.profile(0,3.72,.1,[[0,.41],[.21,.61],[.78,.63],[.98,.51],[1.04,.28],[1.33,0]],'#eec862',12)
    m.beam([-1.48,1.23,.2],[-.91,3,.07],.38,.31,gold,7)
    m.beam([1.48,1.23,.2],[.91,3,.07],.38,.31,gold,7)
    m.beam([-1.47,1.26,.25],[-.57,1.1,1.02],.36,.29,'#d99e45',7)
    m.beam([1.47,1.26,.25],[.57,1.1,1.02],.36,.29,'#d99e45',7)
    return
  }
  if (type === 'wat-phra-phutthabat') {
    stairs(m,0,.25,3.77,2.25,7,.115,.34,white)
    m.box(0,.26,-.46,5.1,1.06,4.6,white)
    m.box(0,1.32,-.46,3.9,2.2,3.6,'#bc833f')
    m.box(0,1.33,1.36,1.0,1.75,.12,'#642e30')
    m.profile(0,3.42,-.46,[[0,2.8],[.23,2.14],[.55,2.37],[.77,1.47],[1.07,1.63],[1.31,1.03],[1.61,1.21],[2,.62],[2.85,.02]],gold,4)
    return
  }
  const pathom = type === 'phra-pathom-chedi'
  const chaloem = type === 'wat-chaloem-phra-kiat'
  const plaster = pathom ? ochre : chaloem ? white : '#b07953'
  m.profile(0,.27,0,[[0,3.1],[.35,3.1],[.48,2.8],[.9,2.8]],stone,pathom?14:8)
  const offset = chaloem ? -1.55 : 0
  m.profile(0,1.1,offset,[[0,2.67],[.3,2.52],[.45,2.16],[.73,2.3],[1,2.13],[1.7,1.68],[2.5,1.21],[2.91,.65],[3.15,.73],[3.48,.6],[4.57,.03]],plaster,pathom?18:12)
  if (chaloem) m.place(0,.26,2.55,0,.73,()=>templeHall(m,detail))
  else if (pathom) {
    for(let k=0;k<4;k++){
      const yaw=k*Math.PI/2
      m.place(Math.sin(yaw)*3.5,.28,Math.cos(yaw)*3.5,yaw,.61,()=>templeHall(m,false))
    }
  } else {
    stairs(m,0,.25,3.78,1.6,7,.12,.27,'#d4a77c')
    for(const x of [-2.75,2.75])m.profile(x,.27,-2.9,[[0,.66],[.5,.66],[.69,.51],[1.2,.42],[1.92,.03]],plaster,8)
  }
}

export function modelGeometry(type, detail = true) {
  const m = new Clay()
  if (cultureTempleTypes.has(type)) {
    cultureTemple(m, type, detail)
    return m.geometry()
  }
  if (type.startsWith('street-')) streetBlock(m, type.slice(7), detail)
  else if (type.startsWith('precinct-')) cityPrecinct(m, type.slice(9), detail)
  else if (type === 'wat-arun') capitalTemple(m, detail, true)
  else if (type === 'wat-chaiwatthanaram') capitalTemple(m, detail, false)
  else if (type === 'lanna') {
    m.place(-1.2, 0, 1.42, -0.14, 1, () => templeHall(m, detail, false, true))
    m.place(2.85, 0, -2.15, 0, 0.86, () => chedi(m, detail))
  } else if (type === 'wat') {
    m.place(-1.12, 0, 1.12, 0.08, 0.86, () => templeHall(m, detail))
    m.place(2.12, 0, -2.27, 0, 0.68, () => chedi(m, detail))
  } else if (['village', 'coast', 'market', 'farmstead'].includes(type)) village(m, detail, type)
  else if (type === 'grove' || type === 'teak' || type === 'palm') grove(m, detail, type)
  else if (type === 'paddy') field(m, detail)
  else if (type === 'karst') rockyIsland(m, detail)
  else if (type === 'orchard') orchard(m, detail)
  else if (type === 'pier') pier(m, detail)
  else if (type === 'longtail') longtail(m, detail)
  else throw new Error('Unknown Thai model ' + type)
  const g = m.geometry()
  if (type === 'wat-arun' || type === 'wat-chaiwatthanaram') masonryUV(g, type === 'wat-arun')
  return g
}

export function distantGeometry(type) {
  if (cultureTempleTypes.has(type)) return modelGeometry(type, false)
  const m = new Clay()
  if (type.startsWith('street-')) streetBlock(m, type.slice(7), false, true)
  else if (type.startsWith('precinct-')) cityPrecinct(m, type.slice(9), false, true)
  else if (type === 'wat-arun' || type === 'wat-chaiwatthanaram') {
    const ivory = type === 'wat-arun',
      rgb = ivory ? cream : '#ab6c4b'
    m.box(0, 0, 0, 10.8, 0.65, 11.6, rgb)
    const outline = (x, z, scale) =>
      m.place(x, 0.65, z, 0, scale, () =>
        m.profile(
          0,
          0,
          0,
          [
            [0, 2.4],
            [1.2, 2.3],
            [1.5, 1.73],
            [3.3, 1.42],
            [4.0, 1.52],
            [6.3, 0.9],
            [8.1, 0.34],
            [9.3, 0, ivory ? gold : rgb],
          ],
          rgb,
          6,
        ),
      )
    outline(0, 0, ivory ? 1.4 : 1.25)
    for (const x of [-1, 1]) for (const z of [-1, 1]) outline(4 * x, 4.4 * z, 0.56)
  } else if (type === 'wat' || type === 'lanna') {
    m.box(-0.75, 0, 1, 3.8, 2.65, 6.45, cream)
    m.place(-0.75, 0, 1, 0, 1, () => roof(m, 5.55, 7.8, 2.6, 1.65, { red: '#ae5135', detail: false }))
    m.profile(
      2.35,
      0,
      -2.25,
      [
        [0, 1.76],
        [0.88, 1.66],
        [1.5, 1.34],
        [2, 1.42],
        [3.2, 0.48],
        [5.5, 0],
      ],
      gold,
      6,
    )
  } else if (['village', 'coast', 'market', 'farmstead'].includes(type)) {
    for (const [x, z, s] of [
      [-1.35, 1, 1],
      [1.3, -1, 0.88],
      [2, 1.8, 0.65],
    ])
      m.place(x, 0, z, 0.12, s, () => {
        m.box(0, 0.2, 0, 2.24, 1.64, 3.1, timber)
        const w = 1.4,
          z = 1.85,
          h = 1.76
        m.quad([-w, h, z], [0, h + 1.13, z], [0, h + 1.13, -z], [-w, h, -z], '#ac6040')
        m.quad([0, h + 1.13, z], [w, h, z], [w, h, -z], [0, h + 1.13, -z], '#915238')
      })
  } else if (type === 'karst') rockyIsland(m, false)
  else if (['teak', 'grove', 'palm', 'orchard'].includes(type)) {
    for (const [x, z, s] of [
      [-2, -1, 0.84],
      [0.53, -1.7, 1.05],
      [1.85, 0.55, 0.81],
      [-0.71, 1.5, 0.94],
    ]) {
      m.place(x, 0, z, 0, s, () =>
        m.profile(
          0,
          0,
          0,
          [
            [0, 0.18],
            [1.1, 0.2],
            [1.45, 1.1],
            [2.45, 1.47],
            [3.42, 0.9],
            [3.88, 0.18],
          ],
          type === 'teak' ? '#768a47' : '#537a48',
          5,
        ),
      )
    }
  } else if (type === 'paddy') {
    m.box(-1.45, 0, 0, 2.85, 0.08, 6.4, '#a5ae69')
    m.box(1.3, 0, 0, 2.55, 0.09, 6.4, '#aeb65c')
  } else if (type === 'pier') pier(m, false)
  else if (type === 'longtail') longtail(m, false)
  return m.geometry()
}

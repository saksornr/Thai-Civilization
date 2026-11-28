import * as THREE from './vendor/three.module.min.js'
import { elephantPose } from './elephant-visuals.js'

export const elephantFormationScale=3.25

export function createElephantModels() {
  const root = new THREE.Group()
  root.scale.setScalar(elephantFormationScale)
  root.name = 'Surin elephant troop'
  const sphere = new THREE.SphereGeometry(1, 12, 8)
  const box = new THREE.BoxGeometry(1, 1, 1)
  const materials = new Map()
  const parts = new Map()
  function part(parent, geometry, color, at, scale) {
    if (!parts.has(geometry)) parts.set(geometry, new Map())
    const colors = parts.get(geometry)
    if (!colors.has(color)) colors.set(color, [])
    const node = new THREE.Object3D()
    node.position.set(...at)
    node.scale.set(...scale)
    parent.add(node)
    colors.get(color).push(node)
    return node
  }
  const oval = (parent, color, at, scale) => part(parent, sphere, color, at, scale)
  const block = (parent, color, at, scale) => part(parent, box, color, at, scale)
  function joint(parent, at) {
    const node = new THREE.Group()
    node.position.set(...at)
    parent.add(node)
    return node
  }
  const gray = '#73727a', skin = '#605f6b', earPink = '#987a83', gold = '#d9ae62'
  const cloth = '#344873', teak = '#835435'
  function elephant(x, z, size, hasTusks) {
    const mount = joint(root, [x, 0, z])
    mount.scale.setScalar(size)
    const body = joint(mount, [0, 0, 0])
    oval(body, gray, [0, 2.54, -.45], [1.16, 1.13, 1.86])
    oval(body, skin, [0, 2.58, .8], [1, 1, .96])
    const head = joint(body, [0, 2.9, 1.3])
    oval(head, gray, [0, .16, .29], [.75, .83, .78])
    for (const x of [-.28, .28]) oval(head, gray, [x, .63, .44], [.36, .35, .45])
    const earJoints = [], legs = []
    for (const side of [-1, 1]) {
      const ear = joint(head, [side * .62, .05, .16])
      oval(ear, skin, [side * .24, -.18, 0], [.48, .66, .18]).rotation.z = -side * .23
      oval(ear, earPink, [side * .27, -.2, .13], [.31, .5, .075]).rotation.z = -side * .23
      oval(head, '#24232c', [side * .58, .24, .79], [.095, .068, .053])
      earJoints.push(ear)
      if (hasTusks) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * .46, -.26, .69),
          new THREE.Vector3(side * .58, -.53, 1.1),
          new THREE.Vector3(side * .69, -.46, 1.48),
          new THREE.Vector3(side * .72, -.15, 1.71),
        ])
        part(head, new THREE.TubeGeometry(curve, 9, .084, 6, false), '#efe1b7', [0,0,0], [1,1,1])
      }
    }
    for (const z of [.72, -1.35]) {
      for (const x of [-.68, .68]) {
        const leg = joint(body, [x, 2.05, z])
        oval(leg, skin, [0, -.45, 0], [.34, .72, .32])
        const lower = joint(leg, [0, -.83, 0])
        oval(lower, gray, [0, -.55, 0], [.31, .64, .31])
        oval(lower, skin, [0, -1.04, .08], [.36, .2, .39])
        legs.push({ leg, lower })
      }
    }
    const trunk = joint(head, [0, -.16, .8]), trunkJoints = []
    let section = trunk
    for (let i = 0; i < 5; i++) {
      const width = .32 - .034 * i
      oval(section, gray, [0, -.21, .06], [width, .34, width])
      trunkJoints.push(section)
      if (i < 4) section = joint(section, [0, -.37, .08])
    }
    const tail = joint(body, [0, 2.68, -2.04])
    oval(tail, skin, [0, -.42, -.05], [.09, .47, .09]).rotation.x = .14
    oval(tail, '#44414b', [0, -.85, -.12], [.13, .21, .13])
    oval(body, cloth, [0, 3.2, -.44], [1.12, .55, 1.22])
    for (const x of [-1.01, 1.01]) {
      const skirt = joint(body, [x, 2.9, -.42])
      skirt.rotation.z = x * .19
      block(skirt, cloth, [0, 0, 0], [.12, .95, 1.92])
      block(skirt, gold, [0, -.43, 0], [.15, .14, 1.94])
      for (const z of [-.76, 0, .76]) block(skirt, gold, [0, -.04, z], [.16, .13, .18]).rotation.x = Math.PI / 4
    }
    block(body, teak, [0, 3.75, -.42], [1.43, .26, 1.55])
    for (const side of [-1, 1]) {
      block(body, teak, [side * .62, 4.08, -.42], [.13, .58, 1.48])
      block(body, gold, [side * .63, 4.4, -.42], [.17, .09, 1.49])
    }
    block(body, teak, [0, 4.09, -1.07], [1.2, .63, .14])
    const rider = joint(body, [0, 4.06, -.19])
    oval(rider, '#be914f', [0, .3, 0], [.27, .44, .23])
    for (const x of [-.22, .22]) {
      oval(rider, '#443b36', [x, -.07, .14], [.12, .17, .32])
      oval(rider, '#8e6145', [x, .24, .19], [.085, .16, .12]).rotation.x = -.85
    }
    oval(rider, '#8e6145', [0, .73, .07], [.18, .22, .17])
    oval(rider, '#ead7ad', [0, .88, .045], [.21, .08, .20])
    oval(rider, '#bd9b66', [0, .97, .03], [.145, .11, .15])
    return { mount, body, earJoints, legs, trunkJoints, tail }
  }
  const elephants = [elephant(-2.3, 1.2, 1, true), elephant(2.15, -1.9, .89, false)]
  const batches = []
  for (const [geometry, colors] of parts) for (const [color, nodes] of colors) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }))
    const mesh = new THREE.InstancedMesh(geometry, materials.get(color), nodes.length)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = false
    root.add(mesh)
    batches.push({ mesh, nodes })
  }
  const inverse = new THREE.Matrix4(), matrix = new THREE.Matrix4()
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.8, 5, 42), new THREE.MeshBasicMaterial({
    color: '#ffe9a9', side: THREE.DoubleSide, transparent: true, opacity: .9, depthWrite: false,
  }))
  ring.rotation.x = -Math.PI / 2
  ring.position.y = .085
  root.add(ring)
  const wake = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.2, 32), new THREE.MeshBasicMaterial({
    color: '#e3fff5', side: THREE.DoubleSide, transparent: true, opacity: .5, depthWrite: false,
  }))
  wake.rotation.x = -Math.PI / 2
  wake.position.y = .07
  root.add(wake)
  function update(state, time, reduced, height) {
    ring.visible = state.selected
    wake.visible = state.wet > .42
    if (wake.visible) {
      const spread = 1 + (reduced ? 0 : (time / 1200) % 1)
      wake.scale.set(spread * 1.25, spread, 1)
      wake.material.opacity = (.8 - spread * .33) * state.wet
    }
    elephants.forEach((elephant, i) => {
      const pose = elephantPose(time, state, i, reduced)
      elephant.mount.position.y = height(elephant.mount.position.x, elephant.mount.position.z)
      elephant.body.position.y = pose.lift
      elephant.body.rotation.z = pose.sway
      elephant.tail.rotation.z = pose.tail
      elephant.legs.forEach(({ leg, lower }, index) => {
        leg.rotation.x = pose.legs[index]
        lower.rotation.x = Math.max(0, -pose.legs[index] * 1.2)
      })
      elephant.trunkJoints.forEach((joint, index) => {
        joint.rotation.x = (index ? -.10 : -.18) - pose.trunk * (index < 2 ? .7 : .37)
      })
      elephant.earJoints.forEach((ear, index) => { ear.rotation.y = (index ? 1 : -1) * (.22 + pose.ear) })
    })
    // Share a draw call for matching articulated parts across the whole troop.
    root.updateWorldMatrix(true, true)
    inverse.copy(root.matrixWorld).invert()
    for (const { mesh, nodes } of batches) {
      nodes.forEach((node, i) => mesh.setMatrixAt(i, matrix.multiplyMatrices(inverse, node.matrixWorld)))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { root, update }
}

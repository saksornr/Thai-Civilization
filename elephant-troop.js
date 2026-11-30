import { centerOf, createElephantGrid } from './elephant-grid.js'

export function createElephantTroop(geo, onChange) {
  const grid = createElephantGrid(geo)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const surinCamp = [103.49675, 15.26658]
  let cell = grid.nearestLand(...surinCamp)
  let path = [], started = 0, heading = Math.PI / 4, selected = false
  let message = 'Select a destination hex.'
  let steps = null, walked = []
  function beginWalk(budget, camp = surinCamp) {
    path = []
    cell = grid.nearestLand(...camp)
    heading = Math.PI / 4
    steps = budget
    walked = [cell]
    selected = true
    message = 'Choose a landmark or a land hex.'
    onChange()
  }
  const speed = next => grid.kind(next) === 'land' ? 350 : 550
  function advance(time) {
    if (!path.length) return
    while (path.length && time >= started + speed(path[0])) {
      started += speed(path[0])
      updateHeading(cell, path[0])
      cell = path.shift()
      if (steps !== null) walked.push(cell)
    }
    if (!path.length) {
      message = grid.kind(cell) === 'water' ? 'Arrived in coastal water.' : 'The troop has arrived.'
      onChange()
    }
  }
  function updateHeading(from, to) {
    const [lon, lat] = centerOf(from), [east, north] = centerOf(to)
    heading = Math.atan2((east - lon) * 96.5926, (lat - north) * 100)
  }
  function snapshot(time = performance.now()) {
    advance(time)
    const origin = centerOf(cell)
    const next = path[0]
    const t = next ? Math.max(0, Math.min(1, (time - started) / speed(next))) : 0
    const to = next ? centerOf(next) : origin
    if (next) updateHeading(cell, next)
    const wet = Number(grid.kind(cell) === 'water') * (1 - t) + Number(Boolean(next) && grid.kind(next) === 'water') * t
    return {
      cell, selected, steps, moving: Boolean(next), heading, wet, message,
      point: origin.map((n, i) => n + (to[i] - n) * t),
      route: path, destination: path.at(-1) ?? cell,
    }
  }
  function select(value = true) {
    if (selected === value) return
    selected = value
    if (selected) message = path.length ? 'The troop is moving.' : 'Select a destination hex.'
    onChange()
  }
  function command(target, time = performance.now()) {
    advance(time)
    if (steps !== null && path.length) return false
    const next = path[0]
    const goal = target && { q: target.q, r: target.r }
    const route = goal && grid.route(next ?? cell, goal, steps !== null)
    if (!route) {
      message = steps !== null ? 'Choose a connected Thai land hex.' : target && grid.kind(target) === 'water' && !grid.passable(target)
        ? 'The troop can swim up to two hexes from Thai land.'
        : 'The troop cannot reach that hex.'
      onChange()
      return false
    }
    if (steps !== null) {
      const cost = route.length - 1
      if (cost > steps) {
        message = 'That walk needs ' + cost + ' steps. You have ' + steps + '.'
        onChange()
        return false
      }
      steps -= cost
    }
    if (reduced.matches) {
      if (route.length > 1) updateHeading(route.at(-2), goal)
      if (steps !== null) walked.push(...route.slice(1))
      cell = goal
      path = []
    } else {
      path = (next ? route : route.slice(1))
      if (!next) started = time
    }
    message = path.length ? 'The troop is moving.' : grid.kind(cell) === 'water' ? 'Arrived in coastal water.' : 'The troop has arrived.'
    onChange()
    return true
  }
  return { snapshot, select, command, beginWalk,
    walkedCells: () => walked.map(point => ({ ...point })),
    endWalk() { steps = null; walked = []; select(false) },
    landmarkCell: coordinates => grid.nearestLand(...coordinates),
    walkingCost(target) {
      const route = grid.route(cell, target, true)
      return route ? route.length - 1 : Infinity
    },
  }
}

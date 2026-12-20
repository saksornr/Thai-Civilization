import { receiveTerrainArt, makeWorld } from './terrain.js'
import { compileGeometry, paintTerrainTile } from './landscape.js'

let scene
let surface
self.onmessage = ({ data }) => {
  try {
    if (data.geo) {
      receiveTerrainArt(data.art)
      const world = makeWorld(data.geo)
      const countries = data.geo.countries.map(country => ({
        ...country,
        ...compileGeometry(country.geometry, world.projectSurface),
      }))
      const thailand = countries.find(country => country.code === 'THA' || country.name === 'Thailand')
      const rivers = data.rivers.map(river => ({
        rank: river.rank,
        ...compileGeometry({ type: 'LineString', coordinates: river.points }, world.projectSurface),
      }))
      scene = { world, countries, thailand, rivers }
      surface = new OffscreenCanvas(1, 1)
      if (!surface.getContext('2d', { alpha: false })) throw new Error('No worker canvas context')
      self.postMessage({ ready: true })
      return
    }
    const { job, layers } = data
    paintTerrainTile(surface, job, { ...scene, layers })
    const bitmap = surface.transferToImageBitmap()
    self.postMessage({ bitmap, job }, [bitmap])
  } catch {
    self.postMessage({ failed: true })
  }
}

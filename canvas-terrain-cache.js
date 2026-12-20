import { gameFile } from './game-files.js'
import { copyTerrainArt } from './terrain.js'
const MAX_BYTES = 52 * 1024 * 1024
const MAX_TILES = 170

function release(surface) {
  if (typeof surface.close === 'function') surface.close()
  else surface.width = surface.height = 0
}

// The viewport nominates its nearest missing tile on each frame. There is
// never more than one in flight, and outdated layer results cannot enter the cache.
export function createTerrainTileCache({ geo, rivers, paint, onUpdate }) {
  const tiles = new Map()
  let bytes = 0
  let generation = 0
  let requested
  let inFlight
  let idle = null
  let startupTimer
  let worker
  let workerReady = false
  let canUseWorker = typeof Worker === 'function' && typeof OffscreenCanvas === 'function'

  function save(key, surface) {
    const size = 4 * surface.width * surface.height
    while (tiles.size >= MAX_TILES || bytes + size > MAX_BYTES) {
      const [oldKey, old] = tiles.entries().next().value
      tiles.delete(oldKey)
      bytes -= 4 * old.width * old.height
      release(old)
    }
    tiles.set(key, surface)
    bytes += size
    onUpdate()
  }

  function useFallback() {
    worker?.terminate()
    worker = undefined
    clearTimeout(startupTimer)
    inFlight = undefined
    canUseWorker = false
    onUpdate()
  }

  function startWorker() {
    try {
      worker = new Worker(gameFile('./terrain-tile-worker.js'), { type: 'module' })
      worker.onerror = useFallback
      worker.onmessageerror = useFallback
      worker.onmessage = ({ data }) => {
        if (data.failed) return useFallback()
        if (data.ready) {
          clearTimeout(startupTimer)
          workerReady = true
          onUpdate()
          return
        }
        inFlight = undefined
        if (data.job.generation === generation) save(data.job.key, data.bitmap)
        else {
          release(data.bitmap)
          onUpdate()
        }
      }
      const target = worker
      copyTerrainArt().then(art => {
        const transfer = art.filter(Boolean)
        if (worker !== target) {
          transfer.forEach(image => image.close())
          return
        }
        target.postMessage({ geo, rivers, art }, transfer)
      }).catch(useFallback)
      startupTimer = setTimeout(useFallback, 5000)
    } catch {
      useFallback()
    }
  }

  const requestIdle = window.requestIdleCallback?.bind(window) ?? (fn => setTimeout(fn, 32))
  const cancelIdle = window.cancelIdleCallback?.bind(window) ?? clearTimeout
  function request(job, layers) {
    requested = job
    if (!job) {
      if (idle !== null) cancelIdle(idle)
      idle = null
      return
    }
    if (canUseWorker) {
      if (!worker) startWorker()
      if (!canUseWorker || !workerReady || inFlight) return
      inFlight = job
      worker.postMessage({ job: { ...job, generation }, layers })
    } else if (idle === null) {
      idle = requestIdle(() => {
        idle = null
        if (requested) save(requested.key, paint(requested, layers))
      }, { timeout: 180 })
    }
  }

  function clear() {
    generation++
    request(null)
    for (const tile of tiles.values()) release(tile)
    tiles.clear()
    bytes = 0
  }

  return {
    get(key) {
      const tile = tiles.get(key)
      if (tile) {
        tiles.delete(key)
        tiles.set(key, tile)
      }
      return tile
    },
    request,
    clear,
    destroy() {
      clear()
      clearTimeout(startupTimer)
      worker?.terminate()
    },
  }
}

"""Rebuild the lightweight country overview from the same local terrain, art and rivers.

Requires Pillow, Playwright for Python, and a local Chromium executable.
There is no build step or browser dependency to serve the published atlas.
"""
import argparse
import base64
import io
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--chromium', default=which('chromium') or which('google-chrome'))
args = parser.parse_args()
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/data/heritage.json')
        data = page.evaluate('''async () => {
          const {artReady, makeWorld} = await import('/terrain.js')
          const {BAKED_BOUNDS, compileGeometry, paintLandscape} = await import('/landscape.js')
          const [geo, lines] = await Promise.all(['geo','rivers'].map(n => fetch('/data/'+n+'.json').then(r => r.json())))
          await artReady
          const world = makeWorld(geo), proj = world.projectSurface
          const countries = geo.countries.map(c => ({...c,...compileGeometry(c.geometry,proj)}))
          const thailand = countries.find(c => c.code === 'THA')
          const rivers = lines.map(l => ({rank:l.rank,...compileGeometry({type:'LineString',coordinates:l.points},proj)}))
          const [l,t,r,b] = BAKED_BOUNDS, scale = .72
          const canvas = document.createElement('canvas'); canvas.width = Math.round((r-l)*scale); canvas.height = Math.round((b-t)*scale)
          const ctx = canvas.getContext('2d',{alpha:false});ctx.setTransform(scale,0,0,scale,-l*scale,-t*scale)
          paintLandscape(ctx,BAKED_BOUNDS,{world,countries,thailand,rivers,layers:{grid:true,relief:true,rivers:true}})
          return canvas.toDataURL().split(',')[1]
        }''')
        browser.close()
    server.shutdown()
output = ROOT / 'assets/world/overview.webp'
Image.open(io.BytesIO(base64.b64decode(data))).save(output, quality=74, method=5)
print(f'Wrote {output.name} ({output.stat().st_size:,} bytes).')

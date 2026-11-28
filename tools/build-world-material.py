"""Bake the broad geographic material and province IDs used by the WebGL terrain.

Run with NumPy, SciPy and Pillow after rebuilding data/geo.json. Fine soil, cultivated
plots, flowing water, vector rivers and selection are composited in world space.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
geo = json.loads((ROOT / 'data/geo.json').read_text())
w, s, e, n = geo['extent']
width, height = 3072, 2112
out = ROOT / 'assets/world'

def xy(point):
    return ((point[0]-w)/(e-w)*width, (n-point[1])/(n-s)*height)

def polygons(image, geom, value):
    draw = ImageDraw.Draw(image)
    for polygon in (geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]):
        for i, ring in enumerate(polygon):
            draw.polygon([xy(pt) for pt in ring], fill=value if i==0 else 0)

ids = Image.new('L',(width,height))
for item in geo['countries']:
    polygons(ids,item['geometry'], 1)
for item in geo['provinces']:
    polygons(ids,item['geometry'],int(item['id']))
code = np.asarray(ids)
land = code>0
z = np.linspace(n,s,height,dtype='f4')[:,None]
x = np.linspace(w,e,width,dtype='f4')[None,:]

def grid(key,order):
    g=geo[key]; a=np.array(g['values'],dtype='f4').reshape(g['rows'],g['cols'])
    rz,cx=np.broadcast_arrays((g['north']-z)/g['step'],(x-g['west'])/g['step'])
    return map_coordinates(a,[rz,cx],order=order,mode='constant',cval=0,prefilter=False)

def noise(size,seed):
    rng=np.random.default_rng(seed); vals=rng.random((height//size+2,width//size+2),dtype='f4')
    rows,cols=np.broadcast_arrays(np.arange(height,dtype='f4')[:,None]/size,np.arange(width,dtype='f4')[None,:]/size)
    return map_coordinates(vals,[rows,cols],order=1,mode='nearest')-.5

def mix(a,b,t):return a+(b-a)*t

def smooth(a,b,v):
    p=np.clip((v-a)/(b-a),0,1);return p*p*(3-2*p)

alt=grid('elevation',1); cover=grid('landCover',0)
wood=gaussian_filter((((cover>=1)&(cover<=6))|(cover==14)).astype('f4'),2.4)
paddy=gaussian_filter(((cover>=11)&(cover<=13)).astype('f4'),1.8)
macro=noise(63,72); medium=noise(16,51); fine=noise(4,23)
# Quiet, continuous pigments and relief shadows rather than a uniform hex color.
rock=np.clip((alt-510)/910 + 0.38*medium,0,.85)
shade=np.clip((np.gradient(alt,axis=1)*.0023+np.gradient(alt,axis=0)*.00155),-.16,.16)
shore=distance_transform_edt(~land).astype('f4') * ((e-w)*96.5926/width)
beach=1-smooth(1.2,4.7,distance_transform_edt(land).astype('f4')*((e-w)*96.5926/width))
# ETOPO5 smooths some nearshore depths, so coast distance also contributes to optical shoal color.
survey=geo['elevation']
xmargin=np.minimum(x-survey['west'],survey['east']-x);zmargin=np.minimum(z-survey['south'],survey['north']-z)
coverage=smooth(0,.8,np.minimum(xmargin,zmargin))
# Interpolate into a coast-distance estimate at the survey limits, avoiding false
# shallow-water strips where an out-of-domain elevation sample would equal zero.
depth=mix(np.minimum(3600,shore**1.17*5.5),np.maximum(-alt,0),coverage)
coast=np.exp(-shore/17); shelf=(.16+.84*(1/(1+(depth/42)**.96)))*np.exp(-shore/195)
reef=np.sin(shore*.8+macro*3+medium*2)*np.exp(-shore/10)*.032
pigments=np.zeros((height,width,3),dtype='uint8')
for i,(prairie,trees,fields,stone, sand, abyss, open_sea, lagoon) in enumerate(zip((142,160,95),(79,121,70),(164,173,100),(147,146,111),(213,197,140),(24,75,102),(36,129,144),(115,194,164))):
    earth=mix(prairie,trees,wood*.82);earth=mix(earth,fields,paddy*.86);earth=mix(earth,stone,rock)
    earth=earth*(1+shade+macro*.22+medium*.13+fine*.05)
    earth=mix(earth,sand,beach*.82)
    sea=mix(abyss,open_sea,shelf*.86);sea=mix(sea,lagoon,coast*.86)
    sea=sea*(1+medium*.034+reef)
    pigments[:,:,i]=np.clip(np.where(land,earth,sea),0,255)
Image.fromarray(pigments).save(out/'world-pigments.webp',quality=86,method=5)
# R is an exact country/province code. G is paddy/crop cover and B is coastal proximity.
params=np.dstack([code,np.round(255*paddy).astype('u1'),np.round(np.where(land,np.where(code>1,np.exp(-distance_transform_edt(code>1)*.80),0),coast)*255).astype('u1')])
Image.fromarray(params).save(out/'world-domains.png',optimize=True)
print('Baked',width,'×',height,'surface and domain atlases')

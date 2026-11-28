"""Build ThaiCiv's strategic cartography from the offline survey inputs.

Python, Pillow, NumPy and SciPy are needed for this optional art rebuild only.
Both north-up sheets use the same world-space cell lattice, source samples,
lighting and pigments. The game overlays vector rivers, boundaries and labels.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
GEO = json.loads((ROOT / 'data/geo.json').read_text())
OUT = ROOT / 'assets/world'
LON = 96.5926
# Two survey subdivisions per playable 22-unit hex radius. This is cartographic
# generalization of measured cover and terrain, independent of province identity.
RADIUS = 22 / 2
WIDTH = np.sqrt(3) * RADIUS
ROW = 1.5 * RADIUS

def blend(a, b, t):
    return a + (b-a)*t

def smooth(low, high, a):
    x=np.clip((a-low)/(high-low),0,1)
    return x*x*(3-2*x)

def cell_noise(c,r,seed):
    # Include negative columns and rows without platform-specific signed overflow.
    c,r=np.asarray(c,dtype='int32').view('uint32'),np.asarray(r,dtype='int32').view('uint32')
    h=c*np.uint32(374761393)+r*np.uint32(668265263)+np.uint32(seed)
    h=(h^(h>>13))*np.uint32(1274126177)
    return ((h^(h>>16)).astype('float64')/4294967295).astype('f4')

def survey(name,x,z,linear=True):
    data=GEO[name]
    coords=np.broadcast_arrays((data['north']-15+z/100)/data['step'],(100+x/LON-data['west'])/data['step'])
    return map_coordinates(np.asarray(data['values'],dtype='f4').reshape(data['rows'],data['cols']),coords,order=int(linear),mode='constant',cval=0,prefilter=False)

def draw_masks(extent,w,h):
    west,south,east,north=extent
    masks=[]
    for features in [GEO['countries'],GEO['provinces']]:
        m=Image.new('L',(w,h));pen=ImageDraw.Draw(m)
        for f in features:
            geom=f['geometry'];polys=geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
            for rings in polys:
                for i,ring in enumerate(rings):
                    pen.polygon([((lon-west)/(east-west)*w,(north-lat)/(north-south)*h) for lon,lat in ring],fill=(255 if i==0 else 0))
        masks.append(np.asarray(m)>0)
    return masks

# Each palette uses three ordered pigments: cool shade, average and warm light.
PIGMENTS = {
  'forest': ((35,100,65),(63,131,76),(105,154,88)),
  'dryforest': ((80,132,66),(111,152,72),(141,164,84)),
  'crop': ((145,170,68),(176,183,74),(207,188,91)),
  'paddy': ((125,165,77),(165,185,77),(195,198,104)),
  'mosaic': ((102,151,80),(144,169,79),(182,185,94)),
  'plain': ((118,151,88),(154,167,99),(186,181,112)),
  'wet': ((65,137,106),(100,157,115),(136,174,131)),
  'town': ((147,116,81),(178,141,99),(200,159,110)),
  'rock': ((110,125,113),(144,147,120),(173,161,124)),
}

def build(name,extent,w,h,context=None):
    west,south,east,north=extent
    ux=(east-west)*LON/w;uz=(north-south)*100/h
    x=(west-100)*LON+(np.arange(w,dtype='f4')+.5)*ux
    z=(15-north)*100+(np.arange(h,dtype='f4')+.5)*uz
    x=x[None,:];z=z[:,None]
    # Nearest point of the two interleaved rectangular lattices forms true hexes.
    ra=np.rint(z/(2*ROW))*2;ca=np.rint(x/WIDTH)
    rb=np.rint((z-ROW)/(2*ROW))*2+1;cb=np.rint((x-WIDTH/2)/WIDTH)
    da=(x-ca*WIDTH)**2+(z-ra*ROW)**2;db=(x-(cb+.5)*WIDTH)**2+(z-rb*ROW)**2
    odd=db<da;r=np.where(odd,rb,ra);c=np.where(odd,cb,ca)
    cx=(c+odd*.5)*WIDTH;cz=r*ROW
    # ETOPO5 and GLCNMO sample at the cell center. Land/water remains clipped
    # to the detailed vector coast so that Phuket and smaller estuaries survive.
    alt=survey('elevation',cx,cz);cover=survey('landCover',cx,cz,False)
    hdiff=(survey('elevation',cx+7,cz)-survey('elevation',cx-7,cz))*.0012
    zdiff=(survey('elevation',cx,cz+7)-survey('elevation',cx,cz-7))*.00086
    slope=np.sqrt(hdiff*hdiff+zdiff*zdiff)
    directional=np.clip(hdiff+zdiff,-.34,.28)
    n=cell_noise(c,r,52);v=cell_noise(c,r,641)
    broad=np.sin(cx*.016+np.sin(cz*.013)*1.6)*.10+np.sin(cz*.019-cx*.004)*.065
    tone=np.clip(n*.72+.12+broad+directional*.44,0,1)
    # Six deliberate pigments per class read as individual painted cells at the national scale.
    tone=np.round(tone*5)/5
    kinds=list(PIGMENTS);kind=np.full((h,w),kinds.index('plain'),dtype='u1')
    for label,condition in [('forest',np.isin(cover,[1,3,4,5,14])),('dryforest',np.isin(cover,[2,6])),('crop',cover==11),('paddy',cover==12),('mosaic',cover==13),('wet',np.isin(cover,[9,10,15])),('town',cover==18)]:
        kind[condition]=kinds.index(label)
    pigments=np.asarray(list(PIGMENTS.values()),dtype='f4')
    bank=blend(pigments[kind,0],pigments[kind,1],np.clip(tone*2,0,1)[:,:,None]);bank=blend(bank,pigments[kind,2],np.clip(tone*2-1,0,1)[:,:,None])
    # Warm limestone and cooler ridges break up the highland forests. The wheat-
    # and yellow-green mosaic stays concentrated in the two major farming basins.
    ridge=np.clip(smooth(360,1260,alt)*.71 + smooth(.13,.52,slope)*.29,0,.87)
    stone=blend(pigments[-1,0],pigments[-1,2],np.clip(tone+.11,0,1)[:,:,None]);bank=blend(bank,stone,ridge[:,:,None])
    bank*=np.clip(1+directional*.68,.76,1.17)[:,:,None]
    dx=x-cx;dz=z-cz
    edge=RADIUS*.8660254-np.maximum(abs(dx),abs(dx)*.5+abs(dz)*.8660254)
    # A faint bevel and a few fine paper-like marks distinguish cells without
    # outlining the entire landscape in black or making it look like a wireframe.
    lit_edge=(1-smooth(0,1.12,edge))*(np.where((dx+dz*.5)<0,.082,-.074))
    within_cell=(dx/WIDTH*-0.007+dz/(2*RADIUS)*-.006)
    bank*=1+(lit_edge+within_cell)[:,:,None]
    land,thai=draw_masks(extent,w,h)
    coast=distance_transform_edt(~land,sampling=(uz,ux)).astype('f4')
    inner_coast=distance_transform_edt(land,sampling=(uz,ux)).astype('f4')
    # Sample coast distance at cell centers for a tiered shelf edge, and use the
    # true coastline close in for the fine wet sand line.
    sc=np.clip(((cx-(west-100)*LON)/ux).astype('i4'),0,w-1)
    sr=np.clip(((cz-(15-north)*100)/uz).astype('i4'),0,h-1)
    mid_coast=coast[sr,sc]
    shallow=np.exp(-np.maximum(-alt,0)/90)
    # Discrete shelf terraces read clearly at country distance. Their outer
    # limits follow registered seafloor depth and the hex-centered coastal band.
    shelf_at=mid_coast+v*2.2
    tiers=(.22*smooth(77,69,shelf_at)+.33*smooth(43,37,shelf_at)+.45*smooth(20,15,shelf_at))
    rise=tiers*(.70+.30*shallow)
    fringe=smooth(12.0,.5,coast)
    marine=np.zeros_like(bank)
    for i,(deep,offshore,reef,foam) in enumerate(zip((19,43,68),(27,66,103),(53,119,150),(115,185,193))):
        a=blend(deep,offshore,.18+.44*smooth(245,35,coast));a=blend(a,reef,rise*.84);a=blend(a,foam,fringe*.70)
        a+=((v-.5)*1.3+(n-.5)*3.8*rise)+np.sin(mid_coast*.10)*rise*1.4
        marine[:,:,i]=a
    # Cartographic context remains legible from its drainage and ridges while
    # the Thai provinces carry the full biome palette.
    lum=.25*bank[:,:,0]+.60*bank[:,:,1]+.15*bank[:,:,2]
    foreign=np.dstack([73+.26*(lum-97),85+.27*(lum-97),79+.23*(lum-97)])
    foreign*=1+(directional*.34+(n-.5)*.04)[:,:,None]
    shore_color=np.array([176,177,135],dtype='f4');foreign=blend(foreign,shore_color,(smooth(3.7,.3,inner_coast)*.59)[:,:,None])
    sea_land=np.where(land[:,:,None],foreign,marine)
    rgb=np.where(thai[:,:,None],bank,sea_land)
    dist=distance_transform_edt(thai,sampling=(uz,ux)).astype('f4')
    rim=smooth(3.3,.35,dist)*thai
    # A restrained warm edge prints the playable silhouette over its neighbors.
    rgb=blend(rgb,np.asarray([234,220,157],dtype='f4'),(rim*.91)[:,:,None])
    if context:
        # A crop has fewer offshore islands in its distance calculation. Blend to
        # the geographically identical pixels of the wide sheet around all four
        # margins, so the shelf continues uninterrupted into the outer world.
        cw,cs,ce,cn=GEO['extent']
        with Image.open(OUT/context) as outer:
            sx=(east-west)/(ce-cw)*outer.width/w
            sy=(north-south)/(cn-cs)*outer.height/h
            ox=(west-cw)/(ce-cw)*outer.width
            oy=(cn-north)/(cn-cs)*outer.height
            aligned=outer.transform((w,h),Image.Transform.AFFINE,(sx,0,ox,0,sy,oy),Image.Resampling.BILINEAR)
        mx=np.minimum(x-(west-100)*LON,(east-100)*LON-x)
        mz=np.minimum(z-(15-north)*100,(15-south)*100-z)
        weight=smooth(6,95,np.minimum(mx,mz))
        rgb=blend(np.asarray(aligned,dtype='f4'),rgb,weight[:,:,None])
    image=Image.fromarray(np.clip(rgb,0,255).astype('u1'))
    image.save(OUT/name,quality=96,method=6)
    print(name,image.size,(OUT/name).stat().st_size)

if __name__=='__main__':
    build('country-context.webp',[68,-8,137,38],1708,1178)
    build('country-detail.webp',[93.5,3.4,109,22.6],1504,1928,'country-context.webp')

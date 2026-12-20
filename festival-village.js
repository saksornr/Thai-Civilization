import * as THREE from './vendor/three.module.min.js'
import { Clay } from './thai-models.js'
import { villageStyle, trees, houses, shrubs, lilyBeds, riverBeds, footpaths, gardenRandom } from './festival-environs.js'

const timber='#61372b',wood='#995734',thatch='#bb7148'
const foliage=['#2e6948','#418445','#69a440','#207452','#85a73e','#55953a']
const sin=Math.sin,cos=Math.cos
function hut(m,glass,t,i){
  const roof=i%3?t.roof:t.coast?'#277879':'#923d2d'
  const color=i%2?t.paint:i%3?'#ba7048':wood
  const edge=t.trim
  // Teak piles, railing and shaded front veranda.
  for(const x of [-2.05,-.87,.87,2.05])for(const z of [-1.39,.98,1.82]){
    m.box(x,-1.18,z,.152,2.06,.15,timber)
    if(z>1){
      m.box(x,.42,z,.134,1.97,.14,wood)
      m.box(x,2.24,z,.2,.15,.2,edge)
    }
  }
  m.box(0,.24,.21,4.63,.21,3.61,timber)
  m.box(0,.45,.21,4.66,.09,3.65,thatch)
  m.box(0,.54,-.17,4.13,2,2.38,color)
  for(const side of [-1,1]){
    for(let k=0;k<=6;k++)m.box(side*(.96+k*.18),.53,1.94,.075,.65,.085,timber)
    m.box(side*1.53,1.14,1.94,1.36,.09,.147,wood)
    m.box(side*2.064,1.14,1.4,.118,.088,1.17,wood)
    for(const z of [-.75,.37]){
      glass.box(side*2.076,1.24,z,.052,.94,.62,'#ffca6e')
      m.box(side*2.1,1.62,z,.06,.081,.68,wood)
      m.box(side*2.14,1.2,z,.079,1,.047,wood)
    }
    m.box(side*1.37,1.09,1.05,.87,1.23,.09,timber)
    glass.box(side*1.37,1.21,1.106,.72,1,.036,'#ffd683')
    m.box(side*1.37,1.65,1.134,.8,.075,.067,timber)
    m.box(side*1.37,1.15,1.164,.053,1.15,.081,timber)
    m.box(side*1.37,1.12,1.18,.98,.08,.2,thatch)
  }
  m.box(0,.52,1.04,1.19,1.91,.08,timber)
  glass.box(0,.53,1.104,.8,1.73,.025,'#e99545')
  m.box(0,.53,1.18,.057,1.79,.065,wood)
  for(let j=0;j<4;j++)m.box(0,.5-.23*j,2.27+j*.31,1.56,.13,.38,wood)
  // Projecting gable and ridge beam. The crossed northern finials are
  // made from two separate beams above each end of the ridge.
  const ridge=t.gable==='porch'?3.79:t.gable==='cross'?4.63:4.15
  for(const s of [-1,1]){
    const z=s*1.37-.17
    m.tri([-2.1,2.52,z],[2.1,2.52,z],[0,ridge-.16,z],color)
    m.box(0,2.47,z,4.4,.109,.114,timber)
    const ez=2.17*s+.11
    for(const side of [-1,1]){
      const x=side*2.81
      const end=t.gable==='cross'?-.28*side:0
      m.beam([x,2.25,ez],[end,ridge+(end?.32:0),ez],.088,.072,edge,6)
      if(t.gable==='spike')m.beam([x,2.25,ez],[x*1.05,2.58,ez],.095,.01,edge)
    }
    m.quad([0,ridge,-2.06],[0,ridge,2.28],[s*2.81,2.25,2.28],[s*2.81,2.25,-2.06],roof)
    m.box(s*2.8,2.15,.11,.118,.154,4.41,timber)
    for(let n=0;n<8;n++){
      const z2=-1.73+n*.51
      m.beam([0,ridge,z2],[s*2.81,2.25,z2],.035,.04,t.gable==='straw'?thatch:timber)
    }
    m.beam([s*1.94,2.37,2.1],[s*1.94,2.02,2.1],.027,.028,timber)
    glass.profile(s*1.94,1.66,2.11,[[0,.108],[.11,.2],[.34,.18],[.44,.079]],i%2?'#ffbc59':'#fc9359',8)
  }
  m.beam([0,ridge,-2.27],[0,ridge,2.49],.103,.103,edge,7)
}
function palm(m,i){
  const bend=.28+.14*sin(i*7.36)
  for(let j=0;j<6;j++){
    const x=sin(j*.33)*bend
    const y=j*.67
    m.beam([x,y,0],[sin((j+1)*.33)*bend,y+.68,0],.157-j*.009,.15-j*.008,j%2?wood:'#925638',8)
  }
  for(let j=0;j<9;j++){
    const a=j*2.4+i*.85,r=1.8+.75*sin(a*1.4),c=cos(a),s=sin(a)
    const tip=[bend+c*r,3.9+.76*cos(j*3),s*r]
    const center=[bend+c*r*.55,4.84+.43*cos(j*4),s*r*.55]
    const top=[bend,3.95,.03],f=foliage[(i+j)%foliage.length]
    for(const d of [-.42,.42]){
      const edge=[center[0]+d*s,center[1]-.32,center[2]-d*c]
      m.tri(top,edge,center,f)
      m.tri(center,edge,tip,d>0?f:'#2c804e')
    }
  }
  for(let j=0;j<3;j++)m.profile(bend+cos(j*2)*.18,3.61,sin(j*2)*.22,[[0,.16],[.2,.21],[.37,.12]],'#a3b139',6)
}
function canopy(m,t,i){
  m.profile(0,-.15,0,[[0,.28],[.68,.2],[2.57,.11]],timber,7)
  for(let j=0;j<5;j++){
    const a=j*2.4+.27*i
    const x=j?cos(a)*1.02:0,z=j?sin(a)*1.03:0,y=j?1.21+.38*cos(a):2.29
    m.beam([0,.82,0],[x,y+.98,z],.147,.081,timber)
    const r=j?.96:1.26
    m.profile(x,y+.39,z,[[0,.6],[.51,r],[1.24,r*.88],[1.84,.48],[1.98,.15]],
      j%2?t.tree:foliage[(i+j)%foliage.length],7,a)
    if((i+j)%3===0)for(let k=0;k<5;k++)m.profile(x+.74*cos(k),y+.92,.9*sin(k)+z,
      [[0,.07],[.084,.126],[.18,.076]],t.bloom,6)
  }
}
function shrub(m,t,i){
  for(let j=0;j<5;j++){
    const x=.56*cos(j*2.4),z=.47*sin(j*2.4),y=.45+.17*sin(i+j*2)
    m.profile(x,0,z,[[0,.32],[y,.58],[y+.27,.31]],foliage[(i+j)%6],6)
    for(let k=-1;k<=1;k++)m.profile(x+k*.19,y+.15,z+.17*cos(k*3),[[0,.113],[.098,.147],[.207,.085]],
      (i+j)%3?t.bloom:'#f6b033',6)
  }
}
function bank(m,t){
  const lawn=t.coast?'#a7b557':t.region==='Northeast'?'#a9ad52':'#7fa64e'
  const waterEdge=t.river?9.25:7.73
  // A stone quay continues into the lane behind the stalls.
  for(const s of [-1,1]){
    m.box(s*(waterEdge+22),-1.61,0,44,.89,77,lawn)
    m.box(s*waterEdge,-1.68,0,.27,.94,24,'#755a45')
    for(let k=-11;k<11;k++){
      m.box(s*waterEdge,-.8,k,.37,.15,.978,k%2?'#ab9173':'#baa07b')
    }
  }
  m.box(0,-1.58,-29,98,.82,40,lawn)
  m.box(0,-1.53,24.92,43,.81,38,lawn)
  m.box(0,-1.59,5.93,2*waterEdge,.88,.33,'#755c44')
  m.box(0,-1.6,-9,2*waterEdge,.86,.25,'#8c7358')
  if(!t.river){
    m.box(0,-1.51,.32,13.13,.92,8.17,lawn)
    m.box(0,-1.41,-6.6,10.36,.86,5.78,lawn)
    for(const s of [-1,1]){
      for(let i=-4;i<=4;i++)m.box(s*6.5,-.93,.29+i*.91,.32,.41,.88,i%2?'#936a42':'#a88050')
      for(let i=0;i<4;i++)m.box(s*5.07,-.95,-4.5-i*1.25,.34,.45,1.21,'#996c52')
    }
    for(let i=-6;i<=6;i++)m.box(i,-.92,4.32,.97,.39,.26,'#ac8a61')
  }
  for(const x of [-15.81,-3.48,1.67,9.2,14.71]){
    for(const z of [-15,-17,-19]){
      m.box(x,-1,z,4.78,.37,1.86,t.region==='North'?'#719647':'#a6b14f')
      m.box(x,-.71,z+.048,4.6,.13,1.61,t.region==='North'?'#88b35c':'#d2b554')
    }
  }
  m.box(0,-.79,11,3.94,.09,10.19,'#c8a366')
  for(let j=0;j<7;j++)m.box(0,-.713,7.49+j*1.31,3.34,.03,1.23,j%2?'#dfbd7f':'#e2ba78')
  for(const x of [-1.56,1.56]){
    m.box(x,-1.46,5.02,.19,1.84,.19,timber)
    m.box(x,-1.46,6.57,.19,1.84,.19,timber)
    m.box(x,-.06,5.8,.12,.116,1.72,wood)
    m.box(x,.28,5.8,.134,.096,1.73,wood)
    for(const z of [5.02,6.57])m.profile(x,.33,z,[[0,.157],[.14,.108],[.224,.036]],t.trim)
  }
  for(let i=0;i<=9;i++)m.box(0,-.61-i*.021,4.69+i*.235,3.16,.146,.228,i%3?thatch:wood)
}

function villagePaths(m,t){
  const random=gardenRandom(315)
  for(const {points,height:y,half} of footpaths(t)){
    let prev
    for(let i=0;i<points.length;i++){
      const [a,b]=points[Math.max(0,i-1)],[u,v]=points[Math.min(i+1,points.length-1)]
      const [x,z]=points[i],d=Math.hypot(u-a,v-b)
      const dx=(v-b)*half/d,dz=(a-u)*half/d
      const edges=[-1,1].map(s=>[x+dx*s,y,z+dz*s])
      if(prev){
        m.quad(prev[0],edges[0],edges[1],prev[1],t.coast?'#e3bd7e':'#c8a367')
        const [px,pz]=points[i-1]
        for(let j=1;j<=6;j++){
          const k=j/6,s=j%2?-1:1
          const midX=px+(x-px)*k,midZ=pz+(z-pz)*k
          const offset=random()*1.29-.69
          m.profile(midX+dx*offset,y+.012,midZ+dz*offset,[[0,.087],[.014,.069]],j%2?'#f5d49b':'#ad874a',5)
          const size=.15+random()*.19
          const tx=midX+dx*s*1.25,tz=midZ+dz*s*1.25
          for(let blade=-1;blade<=1;blade++)m.tri([tx-.05,y-.02,tz],[tx+.06,y-.02,tz+.03],
            [tx+blade*.16,y+size*(blade?.73:1),tz+.085],j%2?'#658440':'#afbc45')
        }
      }
      prev=edges
    }
  }
  if(t.river)return
  for(const s of [-1,1]){
    // Low split-bamboo fence at the edge of the orchard.
    for(let j=0;j<7;j++){
      const x=s*(1.64+.53*j)
      m.profile(x,-.58,-6.89,[[0,.055],[.82,.054],[.88,.027]],'#86552f',6)
      if(j===6)continue
      for(const y of [-.38,.06])m.beam([x,y,-6.84],[x+s*.53,y,-6.84],.046,.046,'#dd9b49',6)
    }
    for(let i=0;i<13;i++){
      const x=s*(1.59+i*.254),z=-6.36+random()*.5
      m.profile(x,-.57,z,[[0,.18],[.25,.196],[.39,.113]],foliage[i%4],5)
      m.profile(x,-.24,z,[[0,.089],[.1,.13],[.17,.061]],i%3?t.bloom:'#ffcc53',6)
    }
  }
}
function grounds(t){
  const m=new Clay(),glass=new Clay(),random=gardenRandom(964)
  bank(m,t)
  villagePaths(m,t)
  for(const [i,[x,z,yaw,scale]] of houses.entries()){
    // Both parts get exactly the same local transform.
    m.place(x,-.69,z,yaw,scale,()=>glass.place(x,-.69,z,yaw,scale,()=>hut(m,glass,t,i)))
  }
  for(const [i,[x,z,scale]] of trees.entries()){
    m.place(x,-.79,z,i*2.4,scale,()=>t.palms&&i%3?palm(m,i):canopy(m,t,i))
  }
  for(const [i,[x,z]] of shrubs.entries()){
    const u=z<5.92?Math.sign(x)*Math.max(Math.abs(x),t.river?9.56:8.32):x
    m.place(u,-.73,z,i*2.4,.75+random()*.3,()=>shrub(m,t,i))
  }
  // The floodplain is framed by distant bamboo groves.
  for(let i=0;i<110;i++){
    const s=i%2?1:-1,side=i<62
    const x=side?s*(15.5+random()*7):random()*38-19
    const z=side?random()*30-16:-14-random()*6
    const h=2.74+random()*4
    m.profile(x,-.82,z,[[0,.82],[h*.52,2.03],[h*.83,1.57],[h,.42]],foliage[i%6],7)
  }
  for(const [x,z] of t.river?riverBeds:lilyBeds){
    if(!t.river&&Math.abs(x)<5.3)continue
    for(let i=0;i<7;i++){
      const u=x+.51*cos(i*2.39),v=z+.6*sin(i*2.39)
      m.profile(u,-1.135+i*.004,v,[[0,.22],[.034,.23]],i%2?'#70a45a':'#48874a',8)
      if(i%3===0)m.profile(u,-1.1,v,[[0,.034],[.103,.125],[.187,.06]],i?'#ffada3':'#ffd571',7)
    }
  }
  for(let i=0;i<140;i++){
    const x=(i%2?-1:1)*(2.41+random()*12),z=6+random()*4
    for(let j=-1;j<=1;j++){
      m.tri([x+.07*j,-.73,z],[x+.075*j+.087,-.73,z],[x+.21*j,-.65+random()*.32,z+.07],
        i%2?'#57853d':'#99b83d')
    }
  }
  return {ground:m.geometry(),glass:glass.geometry()}
}

// Animated surface on the surrounding canal. The stage reflects as a dark
// shape broken by waves, with columns of amber from the lights above it.
function water(){
  const plane=new THREE.PlaneGeometry(58,58)
  const material=new THREE.ShaderMaterial({
    uniforms:{clock:{value:0},night:{value:0},coast:{value:0}},
    vertexShader:[
      'varying vec2 p;',
      'void main(){p=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    ].join('\n'),
    fragmentShader:[
      'varying vec2 p;',
      'uniform float clock,night,coast;',
      'void main(){',
      ' float r=sin(p.y*21.+p.x*3.+clock*2.3+sin(p.x*5.+clock))+cos(p.y*39.-p.x*2.-clock);',
      ' float ripple=sin(p.x*4.2+p.y*12.+sin(p.x*2.5+clock)*2.+clock*.74);',
      ' vec2 d=abs(p+vec2(.02*r,-.05*ripple));',
      ' float deck=1.-smoothstep(.0,1.15,max(d.x-6.,d.y-3.9));',
      ' vec3 deep=mix(vec3(.09,.41,.41),vec3(.05,.5,.55),coast);',
      ' vec3 base=mix(deep,vec3(.032,.19,.27),night);',
      ' float glow=1.-smoothstep(.0,.39,abs(sin(p.x*1.56+.08*r+.12*ripple)));',
      ' glow*=smoothstep(.18,1.2,r+ripple*.63)*.73;',
      ' float sparkle=smoothstep(1.82,1.99,r)*smoothstep(.0,.9,ripple);',
      ' vec3 c=base*(.98+r*.037+ripple*.046-deck*.49)+glow*night*vec3(.92,.48,.17);',
      ' c+=vec3(.44,.7,.65)*sparkle*(1.-night*.55);',
      ' gl_FragColor=vec4(c,1.);',
      '}',
    ].join('\n'),
  })
  const mesh=new THREE.Mesh(plane,material)
  mesh.name='Festival water'
  mesh.rotation.x=-Math.PI/2
  mesh.position.y=-1.13
  return mesh
}

export function createFestivalVillage(scene){
  const root=new THREE.Group()
  root.name='Festival surroundings'
  root.visible=false
  scene.add(root)
  const river=water()
  const soil=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))
  soil.name='Village'
  soil.castShadow=true
  soil.receiveShadow=true
  const windows=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}))
  windows.name='Lit windows'
  root.add(soil,windows,river)
  let key
  function update(venue,floor,time){
    root.visible=!!venue
    if(!venue)return
    const shape=(venue.region??'Central')+(venue.type==='river'?'-river':'-garden')
    if(key!==shape){
      const style=villageStyle(venue)
      const next=grounds(style)
      soil.geometry.dispose()
      windows.geometry.dispose()
      soil.geometry=next.ground
      windows.geometry=next.glass
      river.material.uniforms.coast.value=Number(style.coast)
      key=shape
    }
    root.position.set(venue.x,floor,venue.z)
    const night=!!venue.night
    river.material.uniforms.clock.value=time
    river.material.uniforms.night.value=Number(night)
    windows.material.color.set(night?'#ffdd9b':'#78624f')
    soil.material.color.set(night?'#8ba8cc':'#d3ded9')
  }
  return {update,dispose(){
    scene.remove(root)
    for(const mesh of root.children){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }}
}

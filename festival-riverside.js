// Painted isometric setting for the lightweight view. Only rebuild the
// static scenery when the camera, regional palette or time of day changes.
import { halo } from './festival-illustration.js'
import { villageStyle, trees, houses, shrubs, lilyBeds, riverBeds, footpaths, gardenRandom } from './festival-environs.js'
import { oval, polygon, outline } from './culture-workshop-ui.js'

const umber='#6c392c',cream='#ffe8b5'
const leaves=['#226147','#459456','#79a848','#2c7757','#588e3e']
const cache=new WeakMap()
const sin=Math.sin,cos=Math.cos
function box(ctx,x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(x,y,w,h)
}
function cottage(ctx,t,i){
  const ridge=t.gable==='cross'?-119:-103
  const shade=i%2?t.paint:'#b76947'
  const roof=i%3?t.roof:'#9b4336'
  const lit='#6a4133'
  oval(ctx,5,1,81,22,'#102f3257')
  for(const x of [-62,-46,-15,15,46,68])box(ctx,x,-23,4,25,umber)
  polygon(ctx,[[-53,-17],[-73,-28],[42,-28],[66,-19]],'#bd7a42')
  box(ctx,-52,-18,120,7,umber)
  polygon(ctx,[[-44,-29],[-66,-36],[-66,-82],[-44,-71]],'#794639')
  box(ctx,-44,-72,104,45,shade)
  polygon(ctx,[[-44,-72],[9,ridge],[60,-72]],shade)
  box(ctx,-3,-65,24,38,lit)
  box(ctx,8,-65,3,38,umber)
  for(const x of [-37,31]){
    box(ctx,x,-63,23,27,umber)
    box(ctx,x+2,-61,19,22,lit)
    box(ctx,x+11,-61,2,24,umber)
    box(ctx,x,-51,22,2,umber)
    for(let j=0;j<=5;j++)box(ctx,x-5+j*6,-35,2,18,umber)
    box(ctx,x-6,-36,33,3,'#e69955')
  }
  polygon(ctx,[[-79,-77],[-20,ridge-10],[9,ridge],[-53,-65]],roof)
  polygon(ctx,[[-53,-65],[-36,-66],[13,ridge+9],[66,-63],[73,-68],[8,ridge]],roof)
  for(let j=0;j<6;j++)outline(ctx,[[-20+j*4,ridge-9+1.48*j],[-78+4.4*j,-77+j*1.8]],'#61262779',1.8)
  const rise=t.gable==='cross'?10:1
  outline(ctx,[[-55,-66],[9+rise,ridge-rise],[8,ridge]],t.trim,3)
  outline(ctx,[[9-rise,ridge-rise],[72,-66]],t.trim,3)
  box(ctx,-45,-70,105,3,'#ffd596')
  for(let x of [-47,63]){
    box(ctx,x,-67,2,48,umber)
    oval(ctx,x,-51,5.3,7.3,'#dc5b43')
  }
}
function orchard(ctx,t,i){
  oval(ctx,0,0,45,16,'#11373556')
  outline(ctx,[[1,1],[-6,-40],[3,-89]],'#744631',8)
  if(t.palms&&i%3){
    ctx.translate(3,-87)
    for(let j=0;j<10;j++){
      const a=j*2.4,r=37+20*Math.abs(sin(a))
      polygon(ctx,[[0,0],[r*.45*cos(a),r*.5*sin(a)-9],[r*cos(a),r*.69*sin(a)+8],
        [r*.42*cos(a)-6*sin(a),r*.38*sin(a)]],leaves[j%5])
    }
    for(let j=0;j<3;j++)oval(ctx,cos(j*2)*5,sin(j*2)*5+6,4,5,'#acb549')
    return
  }
  for(let j=0;j<7;j++){
    const x=sin(j*2.4)*22,y=-38-j*10
    outline(ctx,[[-1,y+17],[x,y]],umber,4.5)
    oval(ctx,x,y,25,26,j%2?t.tree:leaves[j%5])
    oval(ctx,x-7,y-8,17,15,'#d2e37530')
    if((i+j)%4===0)for(let k=-1;k<=1;k++)oval(ctx,x+k*9,y+7-3*k*k,3.9,4.1,t.bloom)
  }
}
function flowers(ctx,t,i){
  oval(ctx,0,0,34,9,'#0c3a2a56')
  for(let j=0;j<14;j++){
    const x=cos(j*2.4)*22,y=-10-j%3*4+sin(i+j*2.4)*6
    oval(ctx,x,y,8,8,leaves[j%5])
    oval(ctx,x,y-5,4,4,j%2?t.bloom:'#ffac31')
    oval(ctx,x-1,y-6,2.1,1.7,cream)
  }
}
function paintLand(ctx,venue,t){
  const night=venue.night,rand=gardenRandom(646)
  const grass=t.coast?'#9fb765':t.region==='Northeast'?'#b7b956':'#83ab57'
  const channel=t.river?273:232
  box(ctx,-4200,-5600,8400,11200,grass)
  ctx.save()
  ctx.transform(1,-.115,.19,.54,0,0)
  for(let j=0;j<1100;j++){
    const x=rand()*1700-850,y=rand()*1470-745
    outline(ctx,[[x-3,y-7],[x,y],[x+3,y-8]],j%2?'#507f4859':'#d5d95b91',1.7)
  }
  box(ctx,-channel-7,-283,channel*2+14,484,'#b79059')
  box(ctx,-channel,-276,channel*2,469,'#5e6049')
  box(ctx,-channel,-259,channel*2,447,night?'#145666':t.coast?'#258994':'#27918a')
  for(let j=0;j<460;j++){
    const x=(rand()*2-1)*(channel-16),y=-258+rand()*445
    oval(ctx,x,y,1+rand()*7,1.44,night&&j%5===0?'#faad5794':'#befff74c')
  }
  for(const [x,z] of t.river?riverBeds:lilyBeds){
    for(let i=0;i<7;i++){
      const u=x*30+cos(i*2.4)*13,v=z*30+24+sin(i*2.4)*15
      oval(ctx,u,v,7,6,i%2?'#77a846':'#387b42')
      if(i%2)oval(ctx,u,v-3,3.1,4,'#ffaf94')
    }
  }
  if(!t.river){
    box(ctx,-197,-110,394,263,'#664c36')
    box(ctx,-197,-112,394,254,grass)
    box(ctx,-159,-270,318,193,grass)
  }
  for(const {points,half} of footpaths(t)){
    const path=points.map(([x,z])=>[x*30,z*30])
    outline(ctx,path,'#829744',half*65)
    outline(ctx,path,t.coast?'#e4c58f':'#d1ac77',half*60)
    for(const [x,z] of path){
      for(let i=-1;i<2;i++)oval(ctx,x+Math.sin(z+i*9)*9,z+13*i,3,2,i?'#be934f':'#edd7a0')
    }
  }
  box(ctx,-52,195,104,654,'#d4b57e')
  for(let j=0;j<17;j++)for(let i=0;i<4;i++){
    box(ctx,-50+i*25,195+j*26,24.3,25.2,(i+j)%3?'#e4bf88':'#e1b87b')
  }
  for(let j=0;j<9;j++){
    box(ctx,-45,130+j*8,90,8,umber)
    box(ctx,-45,130+j*8,90,7,j%2?'#be7741':'#a66b3a')
  }
  for(let s of [-1,1]){
    box(ctx,43*s,134,4,68,umber)
    for(const y of [127,195]){
      box(ctx,43*s, y,5,17,umber)
      oval(ctx,43*s+2.5,y,3.2,4,cream)
    }
  }
  ctx.restore()
  const sky=ctx.createLinearGradient(0,-445,0,-279)
  sky.addColorStop(0,night?'#193957':'#65b6c3')
  sky.addColorStop(1,night?'#785986':'#ffe1a4')
  box(ctx,-4200,-5600,8400,5370,sky)
  oval(ctx,79,-348,25,25,night?'#ffefd1':'#fff1b8')
  if(night)for(let i=0;i<220;i++)oval(ctx,rand()*960-480,-299-rand()*320,.97,.97,'#fff1be')
  for(let j=0;j<3;j++){
    const ridge=[[-1500,-207]]
    for(let u=-1500;u<=1500;u+=21){
      ridge.push([u,-309+j*25+19*cos(u*.026+j*6.9)+12*sin(u*.049)+rand()*9])
    }
    polygon(ctx,[...ridge,[1500,-207]],['#749b99','#588579','#287462'][j])
  }
  for(let i=0;i<161;i++){
    const x=(rand()*2-1)*1270,y=rand()*41-228
    oval(ctx,x,y,28,24,leaves[i%5])
  }
  const objects=[]
  function add(x,z,s,fn){
    objects.push({x:30*x+5.7*z,y:16.2*z-3.45*x+22,s,fn})
  }
  for(const [i,[x,z,,s]] of houses.entries()){
    add(x,z,s,()=>cottage(ctx,t,i))
  }
  for(const [i,[x,z,s]] of trees.entries()){
    add(x,z,s,()=>orchard(ctx,t,i))
  }
  for(const [i,[x,z]] of shrubs.entries()){
    add(z<5.92?Math.sign(x)*Math.max(Math.abs(x),t.river?9.56:8.32):x,z,.83,()=>flowers(ctx,t,i))
  }
  for(const side of [-1,1])for(let i=0;i<4;i++){
    add(side*(3.27+i%2),10.35+i*1.65,.87,()=>flowers(ctx,t,i))
    if(i%2===0)add(side*2.4,9.46+i*3.67,.81,()=>{
      oval(ctx,0,0,9,5,'#48342862')
      box(ctx,-3,-54,6,54,umber)
      box(ctx,-9,-66,18,19,'#e99847')
      polygon(ctx,[[-16,-66],[0,-76],[16,-66]],umber)
      box(ctx,-11,-47,22,4,umber)
    })
  }
  for(const {x,y,s,fn} of objects.sort((a,b)=>a.y-b.y)){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(s,s)
    fn()
    ctx.restore()
  }
  if(night){
    const tint=ctx.createLinearGradient(0,-359,0,-215)
    tint.addColorStop(0,'#0f233d20')
    tint.addColorStop(1,'#0f233dc0')
    box(ctx,-4200,-5600,8400,11200,tint)
    for(const side of [-1,1])for(let i=0;i<=2;i+=2){
      const z=9.46+i*3.67
      const x=side*72+5.7*z,y=16.2*z-side*8.28-24
      halo(ctx,x,y,39,'#ffc450')
      box(ctx,x-6.8,y-6.8,13.6,13.6,'#ffc967')
    }
    for(const [x,z,,s] of houses){
      const u=30*x+5.7*z,v=16.2*z-3.45*x+22
      for(let k of [-47,63]){
        const a=u+k*s,b=v-51*s
        halo(ctx,a,b,28*s,'#ffb543')
        oval(ctx,a,b,4*s,6*s,'#ffbe65')
      }
      for(let a of [-35,33])for(let k=0;k<2;k++)box(ctx,u+(a+k*11)*s,v-59*s,8*s,18*s,'#f0af61')
    }
  }else box(ctx,-4200,-5600,8400,11200,'#193d3424')
}
export function drawVillage(ctx,venue){
  const {a,d,e,f}=ctx.getTransform()
  const {width,height}=ctx.canvas
  const key=[a,d,e,f,width,height,venue.region,venue.type,venue.night].join('/')
  let backdrop=cache.get(ctx)
  if(key!==backdrop?.key){
    const image=backdrop?.image??document.createElement('canvas')
    const ratio=Math.min(1,Math.sqrt(2160000/(width*height)))
    image.width=Math.ceil(width*ratio)
    image.height=Math.ceil(height*ratio)
    const bg=image.getContext('2d')
    bg.setTransform(a*ratio,0,0,d*ratio,e*ratio,f*ratio)
    paintLand(bg,venue,villageStyle(venue))
    backdrop={key,image}
    cache.set(ctx,backdrop)
  }
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(backdrop.image,0,0,width,height)
  ctx.restore()
}

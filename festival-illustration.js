import { oval, outline, polygon } from './culture-workshop-ui.js'

// Small painted landscapes for the river, lantern and procession stages.
export function halo(ctx,x,y,r,color='#ffcf6c'){
  const glow=ctx.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,color+'be')
  glow.addColorStop(.42,color+'49')
  glow.addColorStop(1,color+'00')
  ctx.fillStyle=glow
  ctx.fillRect(x-r,y-r,r*2,r*2)
}
function temple(ctx,x,y,s,lit){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(s,s)
  ctx.fillStyle='#2e4547'
  ctx.fillRect(-26,-21,52,23)
  const roof='#264247'
  for(const [center,h,wide] of [[-28,-7,14],[34,-4,17],[0,-17,29]]){
    ctx.save()
    ctx.translate(center,h)
    polygon(ctx,[[-wide,0],[-wide*.5,-7],[0,-wide*.95],[wide*.6,-6],[wide,0],[wide,-1],[wide*.9,6],[-wide*.94,6]],roof)
    outline(ctx,[[-wide-2,-6],[-wide,0],[-wide*.5,-7],[0,-wide*.95],[wide*.6,-6],[wide,0],[wide+2,-6]],'#c78850',1.3)
    outline(ctx,[[0,-wide*.9],[0,-wide-8]],'#bd894f',1.4)
    ctx.restore()
  }
  for(let i=-22;i<=22;i+=7){
    ctx.fillStyle=lit?'#ffb450':'#a57541'
    ctx.fillRect(i,-11,3,8)
  }
  ctx.restore()
}
export function riverScene(ctx,{night=false,phase=0,festival=false}={}){
  const sky=ctx.createLinearGradient(0,0,0,83)
  sky.addColorStop(0,night?'#132c46':'#74b2bb')
  sky.addColorStop(.65,night?'#565677':'#ffd495')
  sky.addColorStop(1,night?'#ca8158':'#f39861')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,360,90)
  const sun=night?78:258
  halo(ctx,sun,31,35,night?'#fff9d1':'#fff194')
  oval(ctx,sun,31,night?11:19,night?11:19,'#fff2c2')
  for(let i=0;i<24;i++){
    const x=(i*89+30)%360,y=(i*37+9)%57
    if(night)oval(ctx,x,y,i%2?.72:.43,.63,'#f6d9a7ae')
    else oval(ctx,x,y,16+i%4*5,.8+(i%3)*.4,'#ffe9c059')
  }
  for(let layer=0;layer<3;layer++){
    const pts=[]
    for(let i=0;i<=36;i++){
      const y=51+layer*9+Math.sin(i*.28+layer)*6-Math.cos(i*.48+1.9*layer)*7-Math.sin(i*1.1)*1.5
      pts.push([i*10,y])
    }
    polygon(ctx,[...pts,[360,90],[0,90]],night?['#414660','#2d3f59','#193e47'][layer]:['#989583','#458482','#255858'][layer])
  }
  temple(ctx,night?136:95,76,.73,night)
  temple(ctx,night?318:319,73,.54,night)
  for(let i=0;i<52;i++){
    const x=(i*43)%360,y=76+(9*i%11)*.62
    oval(ctx,x,y,6+i%6,4+i%8,night?'#14313a':'#1e4e4b')
    if(i%4===1){
      halo(ctx,x,y,6,'#ffb66b')
      oval(ctx,x,y,1.2,1.6,'#ffd975')
    }
  }
  const water=ctx.createLinearGradient(0,81,0,151)
  water.addColorStop(0,night?'#345970':'#367680')
  water.addColorStop(1,night?'#102c3d':'#113c4a')
  ctx.fillStyle=water;ctx.fillRect(0,81,360,95)
  for(let i=0;i<92;i++){
    const y=82+(i*17)%62
    const x=((i*53)%370)+Math.cos(phase+i)*1.9
    const light=Math.abs(x-sun)<16+(y-82)*.38
    oval(ctx,x,y,(i%6+2)*1.75,.22+i%3*.16,light?'#ffd08baf':'#82d0be54')
  }
  if(festival){
    for(let i=0;i<12;i++){
      const x=(i*37+13)%350,y=(i*47+17)%58
      const r=1.5+(i%3)*.68
      halo(ctx,x,y,r*4,'#ffb454')
      oval(ctx,x,y,r,r*1.36,'#ffb665')
      oval(ctx,x,y+r*.65,r*.73,r*.45,'#fff1a0')
    }
  }
}
export function pennants(ctx,y,shift=0){
  for(let start=-15;start<360;start+=102){
    ctx.beginPath()
    ctx.moveTo(start,y);ctx.quadraticCurveTo(start+51,y+20,start+102,y)
    ctx.strokeStyle='#5e4538';ctx.lineWidth=1.1;ctx.stroke()
    for(let i=0;i<6;i++){
      const x=start+8+i*17,ty=y+Math.sin((i+.5)*Math.PI/6)*10
      polygon(ctx,[[x-5,ty],[x+5,ty],[x+shift,ty+11]],['#d04a3c','#ffce68','#28776e'][i%3])
    }
  }
}

// A painted riverside workshop. Cache the still layers so a long pointer
// stroke only repaints the player's piece and its guide marks.
const studios=new Map()
function lantern(ctx,x,y,s,tint){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(s,s)
  outline(ctx,[[0,-44],[0,0]],'#53392a',1.1)
  halo(ctx,0,2,28,'#ffbc5e')
  polygon(ctx,[[-8,-8],[0,-11],[8,-8],[10,-2],[8,9],[0,13],[-8,9],[-10,-2]],tint)
  polygon(ctx,[[-4,-9],[3,-9],[4,9],[-3,10]],'#ffe7a7a6')
  for(const i of [-1,1]){
    outline(ctx,[[i*7,-7],[i*8,2],[i*6,9]],'#ffebaaa1',.83)
    outline(ctx,[[-7,i*10],[7,i*10]],'#864329',2.7)
    outline(ctx,[[i*2,11],[i*1.4,20]],'#efaf59',1.1)
  }
  oval(ctx,0,14,2.25,2.25,'#ffcf67')
  ctx.restore()
}
function brushJar(ctx,x,facing){
  ctx.save()
  ctx.translate(x,126)
  ctx.scale(facing,1)
  oval(ctx,3,12,20,3,'#311d2588')
  for(let i=0;i<4;i++){
    ctx.save()
    ctx.translate(-4+i*2,0)
    ctx.rotate((i-1.5)*.22)
    const end=-26-i*3
    outline(ctx,[[0,0],[0,end]],i%2?'#b9663c':'#d99b57',3.1)
    outline(ctx,[[0,end],[0,end-4]],'#ffe4a0',3.5)
    polygon(ctx,[[-2,end-4],[-2.3,end-8],[1,end-14],[2.6,end-8],[2,end-4]],i%2?'#e9d6ab':'#c84c41')
    ctx.restore()
  }
  polygon(ctx,[[-12,-8],[11,-8],[14,1],[10,12],[-9,12],[-14,3]],'#1b4346')
  polygon(ctx,[[-9,-8],[5,-8],[8,3],[5,11],[-8,11],[-10,0]],'#388075')
  oval(ctx,0,-8,12,2.4,'#f3c572')
  outline(ctx,[[-11,6],[0,8],[11,6]],'#e5ab57',1.2)
  for(let i=-1;i<=1;i++)polygon(ctx,[[i*6,-4],[i*6+2,0],[i*6,4],[i*6-2,0]],'#efc882')
  ctx.restore()
}
function paintedStudio(style){
  const plate=document.createElement('canvas')
  plate.width=720;plate.height=340
  const c=plate.getContext('2d')
  c.scale(2,2)
  const tree=style==='tree',mask=style==='mask',boat=style==='kolae'
  const night=mask||tree
  const block=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  riverScene(c,{night,festival:tree})
  if(boat){
    // A row of coconut palms on the far bank.
    for(const [x,h] of [[28,33],[44,20],[305,29],[334,41]]){
      const y=76-h
      outline(c,[[x-6,77],[x-4,y+10],[x,y]],'#214441',2.3)
      for(let i=0;i<7;i++){
        const a=i*1.6,w=17*Math.sin(a),d=Math.cos(a)*9
        polygon(c,[[x,y],[x+w*.6,y+d-3],[x+w,y+d+6],[x+w*.58,y+d],[x,y+1]],'#24544a')
      }
    }
  }
  const fog=c.createLinearGradient(0,0,0,115)
  fog.addColorStop(0,night?'#29182759':'#123d3c25')
  fog.addColorStop(1,night?'#182632ba':'#15313493')
  block(fog,0,0,360,131)
  for(const x of [4,345,...(boat?[]:tree?[110,316]:[67,283])]){
    block('#40282b',x,0,11,123)
    block('#774233',x+2,0,6,121)
    block('#ad6741',x+1,0,1,117)
    for(const y of [8,83]){
      block('#b67544',x-1,y,13,2)
      block('#e5ad6c',x-1,y+3,13,1)
    }
  }
  block('#47262a',0,100,360,25)
  for(let i=0;i<25;i++){
    const x=i*15.1
    block(i%2?'#734030':'#63332c',x,99,14,26)
    polygon(c,[[x+3,110],[x+7,104],[x+11,110],[x+7,116]],'#edb7584d')
  }
  for(const y of [99,116]){
    block('#542f2e',0,y,360,5)
    block('#a46036',0,y,360,3)
    block('#e0a25f',0,y,360,1)
  }
  const bench=c.createLinearGradient(0,120,0,170)
  bench.addColorStop(0,'#ba754a')
  bench.addColorStop(.6,'#895036')
  bench.addColorStop(1,'#603529')
  block(bench,0,121,360,49)
  for(let i=0;i<60;i++){
    const x=i*173%360,y=124+i*7%45
    oval(c,x,y,6+i%6*4,.22+i%3*.098,i%2?'#df9b5d60':'#50242163')
  }
  for(const y of [130,144,164])block('#4e252873',0,y,360,.78)
  if(boat) pennants(c,3)
  else{
    block('#522c26',0,0,360,5)
    for(const side of [-1,1]){
      const x=180+side*150
      lantern(c,x,26,1.19,night?'#ef7941':'#c65041')
      lantern(c,x-22*side,14,.8,'#f5af4c')
    }
  }
  if(mask||tree){
    const x=tree?225:180
    const shade=c.createRadialGradient(x,80,3,x,80,106)
    shade.addColorStop(0,tree?'#2b2137':'#302127')
    shade.addColorStop(.65,tree?'#251b2dd6':'#351e23da')
    shade.addColorStop(1,'#2f1f2800')
    block(shade,x-107,0,214,170)
    if(mask){
      brushJar(c,41,1)
      brushJar(c,317,-1)
      for(const [i,tint] of ['#c6464a','#edb74e','#458ca5','#5d9e71'].entries()){
        const at=i<2?66+i*27:263+(i-2)*27,y=143+(i%2?3:-3)
        oval(c,at,y+8,15,3,'#3723269e')
        oval(c,at,y,13,8,'#d69f65')
        oval(c,at,y-2,13,6,'#ffedc2')
        oval(c,at,y-2,11,4.8,tint)
        oval(c,at-4,y-3,3.5,1,'#fff4b67a')
      }
    }
  }
  const vignette=c.createRadialGradient(180,76,77,180,76,204)
  vignette.addColorStop(0,'#28202300')
  vignette.addColorStop(1,'#200c1580')
  block(vignette,0,0,360,170)
  return plate
}
export function studio(ctx,style){
  if(!studios.has(style))studios.set(style,paintedStudio(style))
  ctx.drawImage(studios.get(style),0,0,360,170)
}

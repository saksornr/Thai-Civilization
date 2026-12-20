// The lightweight renderer shares the precise staging and animation timeline
// with the 3D map. Artwork here is drawn at display resolution on a local plane.
import { halo } from './festival-illustration.js'
import { giftHooks, lampPegs } from './festival-assembly.js'
import { drawVillage } from './festival-riverside.js'
import { canopies } from './festival-environs.js'
import { drawMali } from './mali.js'
import { oval, outline, polygon } from './culture-workshop-ui.js'

const boards=['#d49c5f','#dfa768','#e8b771','#f2bb6d']
const gold='#ffca68',wood='#955936',dark='#53342d',cream='#ffecc2'
function box(ctx,x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(x,y,w,h)
}
function plaza(ctx,venue){
  const night=venue.night
  ctx.save()
  ctx.transform(1,-.115,.19,.54,0,0)
  oval(ctx,3,18,197,127,'#0d241f4f')
  box(ctx,-179,-102,358,235,'#593929')
  box(ctx,-180,-99,360,220,'#df984a')
  box(ctx,-180,-103,360,220,'#473324')
  box(ctx,-180,-110,360,220,night?'#45665a':'#799342')
  box(ctx,-167,-101,334,202,night?'#5c755d':'#9bb351')
  for(let i=0;i<17;i++){
    box(ctx,-153+i*18,-85,17.86,170,boards[i%4])
    for(const y of [-55,0,55])box(ctx,-153+i*18,y+i%2*13,17.8,.88,'#98664589')
  }
  for(const sign of [-1,1]){
    box(ctx,-155,sign*86,310,2,cream)
    box(ctx,-155*sign,-86,2,173,cream)
    box(ctx,-111,sign*66,222,3,dark)
    for(let i=-11;i<=11;i++)box(ctx,i*9.4,sign*66,5,3,i%2?cream:gold)
  }
  if(venue.type==='river'){
    const river=ctx.createLinearGradient(0,-40,0,43)
    river.addColorStop(0,'#1e7175')
    river.addColorStop(.5,'#3ba8a1')
    river.addColorStop(1,'#145563')
    box(ctx,-122,-41,244,89,river)
    for(const s of [-1,1])for(let n=0;n<17;n++){
      box(ctx,-122+n*14.4,2+s*45,14,6,'#874c30')
      box(ctx,-122+n*14.4,2+s*45,14,1.5,'#ffc071')
    }
  }else if(venue.type==='track'){
    box(ctx,-122,-40,244,80,'#ca7548')
    box(ctx,-122,0,244,40,'#f0a35f')
    for(const y of [-39,0,38])box(ctx,-122,y,244,2,cream)
    box(ctx,-99,-39,1.7,78,cream)
    for(let i=0;i<13;i++)for(let j=0;j<2;j++)
      box(ctx,94+j*6,i*6-39,6,6,(i+j)%2?cream:dark)
  }else{
    const cloth=venue.type==='craft'?'#176d63':'#b44334'
    box(ctx,-94,-32,188,76,cloth)
    for(const s of [-1,1]){
      for(const y of [5,9]) box(ctx,-91,6+s*(38-y),182,1.3,cream)
      for(let n=0;n<11;n++){
        const x=16*(n-5),y=6+s*22
        polygon(ctx,[[x-4,y],[x,y-4],[x+4,y],[x,y+4]],gold)
      }
    }
  }
  for(let i=0;i<4;i++){
    box(ctx,-32-2*i,109+i*9,64+4*i,12,dark)
    box(ctx,-32-2*i,109+i*9,64+4*i,7,'#e8aa63')
  }
  if(night)box(ctx,-180,-110,360,220,'#1430414a')
  ctx.restore()
}
function tree(ctx){
  outline(ctx,[[0,0],[-5,-48],[0,-93]],wood,8)
  for(let i=0;i<7;i++){
    const x=Math.sin(i*2.62)*18,y=-39-i*9
    outline(ctx,[[-2,y+20],[x,y]],wood,3)
    const leaf=['#24694a','#2b8460','#5e963f','#9dad52'][i%4]
    polygon(ctx,[[x-21,y+4],[x-16,y-16],[x+1,y-26],[x+19,y-12],[x+20,y+7],[x+5,y+16],[x-8,y+13]],leaf)
    polygon(ctx,[[x-21,y+4],[x,y-8],[x+19,y-12],[x+20,y+7],[x+5,y+16],[x-8,y+13]],'#103b3342')
    for(const s of [-1,0,1])oval(ctx,x+s*10,y+5+s*2.6,2.7,3.2,i%2?'#ffcf5d':'#f47a3e')
  }
}
function kiosk(ctx,shade){
  box(ctx,-29,-19,58,17,wood)
  for(const s of [-1,1])box(ctx,s*25,-47,2.5,48,dark)
  for(let i=-4;i<=4;i++){
    box(ctx,i*5.7-2.5,-18,5,15,i%2?'#b67544':'#d48752')
    oval(ctx,i*5.7,-22+i%2*1.9,4,3.6,['#f3aa30','#99bf32','#e35142'][Math.abs(i)%3])
  }
  box(ctx,-31,-21,62,2,gold)
  for(let i=0;i<11;i++){
    const x=i*6-33,c=i%2?cream:shade
    polygon(ctx,[[x,-42],[x+6,-42],[x+7,-61],[x+1,-61]],c)
    polygon(ctx,[[x,-42],[x+6,-42],[x+6,-38],[x+3,-35],[x,-38]],c)
    box(ctx,x,-42,6,5,'#50171244')
  }
  outline(ctx,[[-33,-61],[35,-61]],gold,2.6)
}
function festoon(ctx){
  for(const sign of [-1,1])outline(ctx,[[sign*126,0],[sign*126,-116]],wood,2.8)
  const points=[]
  for(let i=-5;i<=5;i++){
    const x=i*24.3,y=-94-Math.abs(i)*4.1
    points.push([x,y])
    outline(ctx,[[x,y],[x,y+18]],dark,.9)
    if(i!==5)polygon(ctx,[[x+5,y],[x+20,y-1],[x+12,y+14]],['#dc5441',gold,'#21977d'][Math.abs(i)%3])
  }
  outline(ctx,points,dark,1.45)
}
function pot(ctx){
  polygon(ctx,[[-13,-8],[13,-8],[10,0],[-10,0]],wood)
  for(let j=-2;j<=2;j++){
    const x=j*5
    oval(ctx,x,-10,4,4,'#4c9348')
    oval(ctx,x,-13-j%2*2,3.9,3.5,j%2?'#ffbe32':'#ed5942')
    oval(ctx,x-.9,-14-j%2*2,1.5,1.2,cream)
  }
}

function hull(ctx){
  ctx.transform(1,-.115,0,1,0,0)
  polygon(ctx,[[-95,-26],[-69,-12],[65,-12],[83,-18],[96,-39],[89,-14],[69,0],[-65,1],[-89,-9]],dark)
  polygon(ctx,[[-94,-25],[-68,-10],[67,-10],[85,-19],[95,-38],[85,-11],[66,-4],[-70,-4]],'#cc5031')
  outline(ctx,[[-94,-26],[-68,-10],[67,-10],[85,-19],[95,-38]],gold,3.5)
  outline(ctx,[[-78,-7],[-63,-3],[65,-4],[86,-14]],cream,1.4)
  for(const [x,y] of [[-94,-26],[95,-38]])
    polygon(ctx,[[x,y],[x-4,y-4],[x,y-14],[x+4,y-4]],gold)
  for(let n=0;n<3;n++)outline(ctx,[[89,-29+n*3],[83-n*4,-16+n*3]],['#e96039',cream,'#5ca15e'][n],2.2)
}
function frameRack(ctx){
  ctx.transform(1,-.115,0,1,0,0)
  const line=lampPegs.map(([x,y])=>[x*30,-y*24])
  outline(ctx,line,gold,2.1)
  for(const [i,[x,y]] of line.entries()){
    outline(ctx,[[x,-10],[x,y]],'#c08448',2.2)
    if(i)outline(ctx,[[line[i-1][0],-10],[x,y]],wood,1.3)
    oval(ctx,x,y+1,6,2,dark)
  }
}
function treeRack(ctx){
  ctx.transform(1,-.115,0,1,0,0)
  outline(ctx,[[0,-10],[0,-105]],wood,7)
  for(const {x,y} of giftHooks){
    outline(ctx,[[0,-24*y],[x*30,-24*y-15]],wood,3.2)
    outline(ctx,[[0,-24*y-4],[x*30,-24*y-15]],gold,1.6)
    oval(ctx,x*30,-24*y-16,2.8,2.8,gold)
  }
  for(let j=0;j<3;j++){
    const w=25-6*j,h=-94-j*5.4
    polygon(ctx,[[-w,h],[0,h-9],[w,h]],j===1?gold:'#d65336')
    box(ctx,-w,h-1,w*2,1.6,cream)
  }
  polygon(ctx,[[0,-121],[-3,-111],[0,-108],[3,-111]],gold)
  for(let j=-3;j<=3;j++)oval(ctx,j*5,-18-j%2,5,7,j%2?'#307445':'#4f963c')
  polygon(ctx,[[-18,0],[-22,-14],[22,-14],[17,0]],wood)
  box(ctx,-22,-15,44,3,gold)
  box(ctx,-19,-4,38,2,gold)
}
function treeGift(ctx,index){
  const {kind,color}=giftHooks[index]
  outline(ctx,[[0,-18],[0,-3]],cream,1.2)
  if(kind==='paper'){
    polygon(ctx,[[-9,-6],[9,-6],[8,7],[4,4],[0,9],[-4,4],[-8,7]],color)
    for(let i=-1;i<=1;i++)box(ctx,i*5,-4,1,8,cream)
    box(ctx,-10,-6,20,1.5,gold)
  }else{
    box(ctx,-8,-7,16,14,color)
    box(ctx,-1,-7,2,14,cream)
    box(ctx,-8,-1,16,2,gold)
    outline(ctx,[[-6,-11],[0,-7],[6,-11]],gold,2.4)
  }
}
function marketBoat(ctx,{pose,yaw}){
  const color=canopies[pose]
  const drift=Math.sin(yaw)+.19*Math.cos(yaw)
  const p=(x,z,h=0)=>[x+drift*z,z*.54-x*.115-h]
  oval(ctx,0,3,18,35,'#08293179')
  polygon(ctx,[p(0,-65,11),p(15,-29,5),p(17,24,6),p(0,65,16),p(0,68,1),p(-17,21,0),p(-15,-29,3)],'#70362b')
  const gunwale=[p(0,-65,11),p(15,-29,7),p(17,24,8),p(0,65,18),p(-17,25,8),p(-15,-28,7),p(0,-65,11)]
  polygon(ctx,gunwale,'#bd7639')
  outline(ctx,gunwale,color,4)
  outline(ctx,gunwale,'#ffdb72',1.13)
  outline(ctx,[p(0,-35,6),p(0,-35,43)],'#6d351b',3)
  const [a,b]=p(0,-35,38)
  oval(ctx,a,b+3,29,15,'#713f32')
  for(let i=0;i<12;i++){
    const rim=j=>[a+29*Math.cos(j*Math.PI/6),b+14*Math.sin(j*Math.PI/6)]
    polygon(ctx,[[a,b-8],rim(i),rim(i+1)],i%3?color:'#fff0b9')
    outline(ctx,[[a,b-8],rim(i)],'#ffda808c',1.1)
  }
  oval(ctx,a,b-8,2.7,2.1,'#ffdb5a')
  outline(ctx,[p(9,-16,23),p(24,9,-1)],'#552f20',2.8)
  const [x,y]=p(0,-7,17)
  box(ctx,x-6,y-5,12,12,pose%2?'#b74d35':'#2c727d')
  outline(ctx,[[x+6,y-3],[x+12,y+1],[x+15,y-1]],'#cb824e',4)
  oval(ctx,x,y-9,5,6,'#ce8b55')
  for(const side of [-1,1])oval(ctx,x+side*2,y-7,.94,1.18,'#39221b')
  oval(ctx,x,y-14,11,5.2,'#f1b252')
  polygon(ctx,[[x-10,y-14],[x,y-21],[x+10,y-14]],'#ffda82')
  for(const [i,[u,v]] of [[-7,9],[7,9],[0,31]].entries()){
    const [a,b]=p(u,v,11)
    const r=i===2?11:7
    oval(ctx,a,b+2,r,6,'#773e29')
    oval(ctx,a,b,r,5,'#ffd985')
    for(let j=0;j<7;j++)oval(ctx,a+Math.sin(j*2.4)*r*.57,b-2+3*Math.cos(j*2.4),r*.37,2.8,
      ['#fb9923','#8bb342','#e8382f'][(i+pose)%3])
  }
  outline(ctx,[p(0,41,7),p(0,41,20)],'#733f27',2)
}

export function drawFestival(ctx,items,venue,frame,project,sprite,actors,aim){
  const at=project(venue.x,venue.z)
  // One unit is 30 illustration pixels. Protect the sky and front stair from
  // clipping even on a compact phone where only a short strip is visible.
  const unit=Math.max(6,Math.min(frame.print?74:65,frame.width/14.4,frame.height/10.22))*(frame.zoom??1)
  ctx.save()
  ctx.translate(at.x,at.y+unit*1.17-10)
  ctx.scale(unit/30,unit/30)
  drawVillage(ctx,venue)
  plaza(ctx,venue)
  const night=venue.night
  const nodes=items.filter(a=>!a.ground).map(item=>{
    const x=(item.x-venue.x)*30,z=(item.z-venue.z)*30
    const fixed=venue.craft==='fireboat'&&['oil-lamp','wick-light'].includes(item.kind)||item.kind==='offering-gift'
    return {item,x:x+.19*z,y:.54*z-.115*x,depth:z-(fixed?0:.2*x)+(item.kind==='mali'?60:item.kind==='souvenir-cloth'?4:0)}
  }).sort((a,b)=>a.depth-b.depth)
  for(const {item,x,y} of nodes){
    const {kind,size,lift}=item
    if(lift<.12&&!['water-glint','lamp-reflection','bamboo-frame','market-boat','paper-light'].includes(kind)){
      const width=actors.has(kind)?10:kind==='grove'?28:kind==='fair-stall'?31:19
      oval(ctx,x+1,item.visitor?y-lift*24:y,width*size,4.25*size,'#321c2854')
    }
  }
  for(const {item,x,y} of nodes){
    const {kind,size,lift,color,pose}=item
    ctx.save()
    ctx.translate(x,y-lift*24)
    ctx.scale(size,size)
    if(kind==='mali'){
      drawMali(ctx,pose)
      const transform=ctx.getTransform()
      aim?.(transform.e,transform.f-17*transform.d,34*transform.a)
    }else if(kind==='firefly'){
      halo(ctx,0,0,20,'#ffe476')
      oval(ctx,0,0,1.55,1.55,'#fff6a8')
    }else if(kind==='butterfly'){
      ctx.rotate(Math.sin(item.yaw)*.65)
      for(const s of [-1,1]){
        oval(ctx,(pose?2:4)*s,-2,pose?2:3,4,'#ffac2d')
        oval(ctx,2.4*s,2,1.7,2.7,'#ff7a34')
      }
    }else if(kind==='market-boat')marketBoat(ctx,item)
    else if(kind==='festival-hull')hull(ctx)
    else if(kind==='bamboo-frame')frameRack(ctx)
    else if(kind==='oil-lamp'){
      oval(ctx,0,-2,5,3.6,'#ef9543')
      oval(ctx,0,-4,6,1.7,cream)
      box(ctx,-.6,-7,1.2,3,dark)
    }else if(kind==='lamp-reflection')oval(ctx,0,0,7,1.1,'#ffce7f')
    else if(kind==='offering-tree')treeRack(ctx)
    else if(kind==='offering-gift')treeGift(ctx,pose)
    else if(kind==='grove')tree(ctx)
    else if(kind==='planter')pot(ctx)
    else if(kind==='fair-stall')kiosk(ctx,color)
    else if(kind==='festoon')festoon(ctx)
    else if(kind==='display-table'){
      for(const s of [-1,1])box(ctx,s*17,-13,3.6,14,wood)
      box(ctx,-22,-17,44,6,dark)
      box(ctx,-23,-18,46,3,gold)
    }else if(kind==='water-glint')oval(ctx,0,lift<0?-2:0,14,.92,'#a8ece7')
    else if(kind==='paper-light'||kind==='sky-lantern'){
      if(night||kind==='sky-lantern')halo(ctx,0,-8,kind==='sky-lantern'?35:25,'#ffba47')
      if(kind==='sky-lantern')ctx.scale(1.38,1.5)
      polygon(ctx,[[-5,-1],[-7,-14],[-4,-20],[4,-20],[7,-14],[5,-1]],color)
      oval(ctx,0,-3,5,3,'#fff6ba')
      outline(ctx,[[-5,-16],[5,-16]],cream,1.1)
      outline(ctx,[[0,-17],[0,-5]],'#fff4d478',1.5)
    }else if(kind==='souvenir-cloth'){
      ctx.drawImage(sprite(item,4),-72,-104,144,129.6)
    }else if(kind==='festival-standard'){
      outline(ctx,[[0,0],[0,-79]],wood,3.6)
      outline(ctx,[[-20,-75],[20,-75]],gold,2)
      oval(ctx,0,-80,4,4,gold)
    }else if(kind==='race-pennant'){
      polygon(ctx,[[1,-74],[48,-64],[34,-53],[48,-39],[1,-45]],color)
      outline(ctx,[[3,-70],[41,-63],[29,-53],[41,-43],[3,-48]],cream,1.3)
    }else{
      const span=actors.has(kind)?107:item.landmark?218:item.playerBoat?61:kind==='buffalo'?108:kind==='wick-light'?63:95
      if((kind==='raceboat'||kind==='kolae')&&Math.sin(item.yaw)<0)ctx.scale(-1,1)
      if(kind==='buffalo'&&pose===2)ctx.translate(0,-1.6)
      const scale=Math.max(1,Math.min(4,Math.ceil(Math.abs(ctx.getTransform().a)*span/100)))
      ctx.drawImage(sprite(item,scale),-span*.5,-span*.72,span,span*.9)
    }
    ctx.restore()
  }
  ctx.restore()
}

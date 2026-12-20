// Reusable painted sets. A plate belongs to just one game canvas and can be
// garbage collected with it. Every moving part and hit target stays live.
import { oval, outline, polygon } from './culture-workshop-ui.js'
import { halo, riverScene, studio, pennants } from './festival-illustration.js'
const plates=new WeakMap()
const cream='#f9d894'
const teak='#502f2a'
const red='#b44136'
const jade='#216859'
const fill=(c,f,x,y,w,h)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
const stripe=(c,y,ink)=>outline(c,[[0,y],[360,y]],ink,1)
function ramp(c,begin,end,stops){
  const g=c.createLinearGradient(0,begin,0,end)
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
  return g
}
function diamond(c,x,y,r,color){
  polygon(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],color)
}
function flower(c,x,y,size,color){
  c.save();c.translate(x,y);c.scale(size,size)
  for(let n=0;n<6;n++){
    c.rotate(Math.PI/3)
    oval(c,0,-4,2.6,4.7,color)
  }
  oval(c,0,0,2.7,2.7,'#efb849')
  c.restore()
}
function leafy(c,x,y,angle,n=9,scale=1){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(scale,scale)
  for(let i=0;i<n;i++){
    const j=i*6,h=8+i%4*2
    const side=i%2?1:-1
    const color=['#2c754d','#589650','#418758','#85a64f'][i%4]
    polygon(c,[[0,-j],[-1,-j-6],[side*h,-j-13],[side*(h*.7),-j-5]],color)
    outline(c,[[0,-j],[side*h*.77,-j-10]],'#e2d96961',.9)
  }
  outline(c,[[0,0],[0,-n*6-2]],'#7c904d',1.4)
  c.restore()
}
function botanical(c,y){
  for(const side of [-1,1]){
    const x=180+side*175
    leafy(c,x,y,-side*.21,9,1.1)
    leafy(c,x,y,-side*.8,7,.9)
    leafy(c,x,y,-side*1.31,6,.74)
    for(let j=0;j<3;j++)flower(c,x-side*(10+j*8),y-12-j%2*8,.89-j*.13,j===2?'#f6ca5b':'#df6554')
  }
}
function garland(c,x,y,color){
  outline(c,[[x,-3],[x,y+3]],'#d5a660',1)
  for(let i=0;i<y;i+=4)oval(c,x,i,2.3,2.5,i%3?'#f2bf58':'#ffe2a1')
  flower(c,x,y,.84,color)
  for(let j=-1;j<=1;j++){
    outline(c,[[x+j*2,y+4],[x+j*3,y+14-Math.abs(j)*4]],cream,1.2)
    oval(c,x+j*3,y+14-Math.abs(j)*4,1.77,3,color)
  }
}
function table(c,y,deep=false){
  const colors=deep?['#774033','#553129','#3f2525']:['#b87349','#975035','#6c3728']
  fill(c,ramp(c,y,170,colors),0,y,360,170-y)
  for(let i=0;i<140;i++){
    const x=i*73%360,h=y+((i*97)%Math.max(1,170-y))
    oval(c,x,h,5+i%9*2,.21+i%3*.12,i%2?'#3b211f60':'#ffbc6d50')
  }
  for(let i=y;i<170;i+=18){
    stripe(c,i,'#311f2382')
    stripe(c,i+1,'#ffcb7d3d')
  }
  stripe(c,y,'#e59858')
}
function mat(c,color,edge='#d4a45b'){
  fill(c,color,0,0,360,170)
  for(let x=0;x<360;x+=3){
    fill(c,x%2?'#2e243436':'#f7dea31a',x,0,1,170)
  }
  for(let y=0;y<170;y+=3)stripe(c,y,y%2?'#e3c7830f':'#2534331b')
  for(const y of [8,162]){
    for(const d of [-5,5])stripe(c,y+d,edge)
    for(let x=0;x<364;x+=15){
      diamond(c,x,y,4,edge)
      diamond(c,x,y,2,color)
      oval(c,x+7.5,y,1.1,1.1,edge)
    }
  }
}
function field(c,night=false){
  const colors=night?['#1b2547','#5b4b77','#e59968']:['#519ea9','#abd5c1','#f7c481']
  fill(c,ramp(c,0,115,colors),0,0,360,170)
  const x=night?71:265,y=night?29:39
  halo(c,x,y,42,'#ffdb8d')
  oval(c,x,y,night?10:16,night?10:16,'#ffebae')
  for(let i=0;i<30;i++){
    const a=(i*67+7)%360,b=9+i*71%57
    if(night)oval(c,a,b,.46+i%3*.15,.76,'#fff1af')
    else oval(c,a,b,5+i%6*4,.8+i%4*.43,'#ffe6b756')
  }
  for(let band=0;band<3;band++){
    const pts=[]
    for(let i=0;i<=36;i++){
      const h=74+16*band+11*Math.sin(i*.48+band*8)+3*Math.cos(i*2.6)+5*Math.cos(i*.82)
      pts.push([i*10,h])
    }
    polygon(c,[...pts,[360,170],[0,170]],(night?['#44405c','#274156','#193638']:['#648c84','#477c69','#245e50'])[band])
  }
  for(let n=0;n<50;n++){
    const x=n*43%360,y=102+7*Math.sin(x/50)
    oval(c,x,y,4+n%7,5+n%10,night?'#193539':'#255245')
    if(n%5===2)oval(c,x,104,1.2,1.5,'#ffc861')
  }
  fill(c,ramp(c,112,170,night?['#3b5556','#203635']:['#a4a65b','#507754']),0,112,360,58)
  for(let i=0;i<57;i++)oval(c,i*53%360,116+(i*37)%53,5+i%6,.52,'#ffcc831d')
}
function riverside(c,night,shore,festival=false){
  c.save()
  // Keep the moon and the rooflines round even in the shallowest skyline.
  if(shore<65)c.translate(0,shore-81)
  else c.scale(1,shore/81)
  riverScene(c,{night,festival})
  c.restore()
  // The horizon height can change while the stage and guide marks don't.
  fill(c,ramp(c,shore,170,night?['#395970','#203e50','#11313e']:['#458e92','#317982','#174b5a']),0,shore,360,170-shore)
  for(let i=0;i<144;i++){
    const x=(i*97+5)%360,y=shore+2+(i*31)%(169-shore)
    const glows=Math.abs(x-(night?78:258))<15+(y-shore)*.24
    oval(c,x,y,2+i%6*2.3,.32+i%3*.15,glows?'#f9c37586':'#b9e2ca4d')
  }
}
function stage(c,style){
  const night=style!=='dance'
  riverside(c,night,85,night)
  fill(c,night?'#1021388a':'#4e2336b5',0,0,360,114)
  table(c,112,true)
  pennants(c,-2)
  for(const x of [18,55,305,342])garland(c,x,(x===55||x===305)?15:27,'#f2934b')
  if(style==='rhythm'){
    for(const x of [73,180,287])oval(c,x,135,35,8,'#20102166')
  }
}
function workroom(c,style){
  if(style==='night-craft'||style==='handwork'||style==='paper'){
    mat(c,style==='night-craft'?'#412934':style==='handwork'?'#6a4033':'#255548')
    return
  }
  if(style==='gallery'){
    table(c,0,true)
    for(const x of [69,180,291])halo(c,x,11,66,'#fab74c')
    return
  }
  if(style==='kitchen'||style==='leaves'){
    table(c,0,style==='kitchen')
    for(const [x,y,t] of [[-3,145,.7],[357,131,-.43],[2,41,1.02],[358,53,-.81]])leafy(c,x,y,t,6,.78)
    for(const x of [14,340])flower(c,x,153,.96,'#ea7856')
    return
  }
  studio(c,style==='dye'?'bowl':style==='wax'?'tree':'bowl')
  if(style==='wax')fill(c,'#26153444',0,0,360,170)
  if(style==='dye'){
    for(const x of [25,296]){
      polygon(c,[[x,0],[x+38,0],[x+36,102],[x+5,101]],'#1e4061')
      for(let i=0;i<7;i++){
        const y=i*13+7
        for(const dx of [12,26]){
          diamond(c,x+dx,y,5,'#98b0c2');diamond(c,x+dx,y,3,'#285c78')
        }
      }
    }
  }
  if(style==='pottery'||style==='bamboo'){
    for(const x of [28,324]){
      leafy(c,x,126,x<50?.14:-.14,7,.87)
      oval(c,x,140,20,4,'#351e237a')
      polygon(c,[[x-12,116],[x+12,116],[x+9,140],[x-8,140]],'#bf6140')
      outline(c,[[x-12,117],[x+12,117]],cream,3)
    }
  }
}
function riverMap(c,boat){
  const candle=boat==='candle'
  fill(c,ramp(c,0,170,candle?['#2c425c','#355a6a','#152d3b']:['#448c81','#286964','#23555b']),0,0,360,170)
  for(let i=0;i<100;i++)oval(c,i*71%360,i*79%170,1+i%6,.45,'#ffe29240')
  for(let edge of [0,170]){
    c.save();c.translate(0,edge)
    if(edge)c.scale(1,-1)
    const green=candle?['#1e303d','#28484d','#395449']:['#305d47','#497443','#729345']
    for(let i=-1;i<39;i++){
      const x=i*9.71,h=11+Math.cos(i/2.8)*7+Math.sin(i)*4
      oval(c,x,h,12,9,'#cfc67f')
      oval(c,x,0,11,h+7,green[0])
      oval(c,x,h-2,9,7,green[Math.abs(i%2)+1])
      oval(c,x+2,h-4,4,2,green[2])
      if(candle&&i%2){
        halo(c,x,h,9,'#ffc565')
        oval(c,x,h,1.7,2.2,'#ffd882')
      }
    }
    c.restore()
  }
}
function stall(c,style){
  const light=style==='snacks'
  const color=light?jade:red
  mat(c,light?'#1e574d':'#90462d','#deb56a')
  fill(c,ramp(c,0,30,['#201620a0','#32152100']),0,0,360,30)
  for(let i=0;i<20;i++){
    const x=i*18,f=i%2?color:cream
    polygon(c,[[x,0],[x+18,0],[x+18,12],[x+9,17],[x,12]],f)
    fill(c,'#4019273a',x,9,18,2)
  }
  fill(c,'#edb265',0,68,360,3)
  fill(c,'#2f1a246c',0,71,360,4)
  for(let x of [17,343])for(let y=93;y<152;y+=24)flower(c,x,y,.68,light?'#b8dec2':'#feb98c')
}
function paint(c,style){
  switch(style){
    case 'toss':riverside(c,false,42);break
    case 'boat':riverside(c,false,83);break
    case 'bridge':riverside(c,false,74);fill(c,'#142f347c',0,0,360,115);break
    case 'island':riverside(c,false,89);fill(c,'#142f3476',0,0,360,89);break
    case 'fireboat':riverside(c,true,85,true);break
    case 'survey':riverside(c,true,104);fill(c,'#13264055',0,0,360,102);break
    case 'market':case 'snacks':stall(c,style);break
    case 'star':
      riverside(c,true,140,true)
      fill(c,'#0d163583',0,0,360,170)
      halo(c,214,83,95,'#915484')
      break
    case 'dance':case 'spotlight':case 'rhythm':stage(c,style);break
    case 'alms':
      field(c)
      polygon(c,[[0,71],[67,49],[130,48],[226,24],[312,41],[360,28],[360,170],[0,170]],'#65844e')
      for(let i=0;i<74;i++){
        const x=i*91%360,y=64+i*29%96
        oval(c,x,y,i%4+4,.88,'#f3d88a44')
      }
      botanical(c,135)
      break
    case 'dawn':case 'doves':case 'parasol':case 'holiday':
    case 'teak':case 'masonry':case 'shutters':case 'procession':case 'rockets':
      field(c)
      if(style==='procession'||style==='rockets')pennants(c,1)
      if(style==='doves')fill(c,'#132e33a3',0,0,360,170)
      if(style==='shutters'||style==='teak'||style==='masonry'||style==='holiday')botanical(c,144)
      if(style==='parasol'||style==='dawn')botanical(c,114)
      if(style==='parasol'){
        for(let x=0;x<370;x+=7)oval(c,x,111+x%6,4,3.4,x%3?'#d86762':'#ffbb64')
      }
      if(style==='masonry')fill(c,'#14212340',0,0,360,170)
      if(style==='holiday'){
        for(const x of [37,323])garland(c,x,42,'#e97449')
        table(c,132)
      }
      break
    case 'exhibit':
      mat(c,'#285649')
      for(const x of [21,337])garland(c,x,53,'#e67646')
      break
    case 'fireworks':
      field(c,true)
      fill(c,'#1b214789',0,0,360,140)
      break
    case 'lamp':
      field(c,true)
      fill(c,'#1b223985',0,0,360,170)
      botanical(c,158)
      for(const x of [27,333])garland(c,x,61,'#c7523d')
      break
    case 'festival':
      field(c)
      pennants(c,1)
      table(c,99)
      break
    case 'garden':
      field(c)
      for(const x of [20,339])garland(c,x,45,'#fb894f')
      fill(c,'#152a2e61',0,0,360,170)
      botanical(c,162)
      break
    case 'flowers':
      mat(c,'#6e3943','#ebb876')
      for(const x of [14,346])for(let i=0;i<4;i++)flower(c,x,38+i*31,.68,i%2?'#dc9557':'#f2ca8f')
      break
    case 'map':
      fill(c,'#99ad7a',0,0,360,170)
      for(let i=0;i<65;i++){
        const x=i*67%360,y=(i*83)%170
        polygon(c,[[x,y],[x+9,y-6],[x+27,y-4],[x+13,y+4]],i%2?'#ebbc5a42':'#41693d43')
      }
      for(let i=0;i<19;i++){
        const x=i*23%360,y=i*67%170
        for(let j=0;j<3;j++){
          oval(c,x+j*4,y+j%2*6,4,5,'#51784fb8')
          oval(c,x+j*4-1,y+j%2*6-1,2.7,3.8,'#739249')
        }
      }
      break
    case 'candle':case 'flags':case 'produce':case 'coconut':case 'float':
      riverMap(c,style)
      break
    default:workroom(c,style)
  }
}
export function backdrop(ctx,style){
  let plate=plates.get(ctx)
  if(!plate){
    plate=document.createElement('canvas')
    plate.width=720;plate.height=340
    const c=plate.getContext('2d')
    c.scale(2,2)
    paint(c,style)
    const vignette=c.createRadialGradient(180,85,64,180,85,203)
    vignette.addColorStop(0,'#100e1800')
    vignette.addColorStop(1,'#100e1850')
    fill(c,vignette,0,0,360,170)
    plates.set(ctx,plate)
  }
  ctx.drawImage(plate,0,0,360,170)
}

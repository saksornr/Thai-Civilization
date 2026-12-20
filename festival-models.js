// Faceted wood, glazed tile and paper models for the playable courtyards.
import { giftHooks, lampPegs } from './festival-assembly.js'
import { canopies } from './festival-environs.js'
const wood='#955331',teak='#683827',gold='#f6bb54',cream='#ffe4a9'
const shades=['#8f4333','#cb5743','#e99056','#24766a','#53a38b']
const roofs=['#d95e38','#258777']

function court(m,type){
  // Let the sloping land and river show between the piles under the deck.
  for(const side of [-1,1]){
    const edge=side*3.4
    m.box(0,-.51,edge,11.55,.22,.22,teak)
    m.box(side*5.59,-.51,0,.22,.22,7.03,teak)
    for(let i=0;i<=6;i++){
      const x=(i-3)*1.86
      pile(m,x,edge)
      if(i===6)continue
      brace(m,x,edge,1.86,0)
    }
    for(let i=0;i<4;i++){
      const z=-3.4+i*1.7
      if(i) pile(m,side*5.58,z)
      brace(m,side*5.58,z,0,1.7)
    }
    m.box(side*1.04,-3.72,4.42,.18,3.31,.18,teak)
    m.beam([side*1.04,-.18,3.47],[side*1.04,-.52,4.56],.11,.11,wood)
  }
  m.box(0,-.34,0,11.87,.1,7.47,'#d89341')
  m.box(0,-.25,0,11.75,.16,7.36,'#a15c3b')
  m.box(0,-.1,0,11.9,.1,7.48,'#65803d')
  m.box(0,-.055,0,11.33,.066,6.94,'#8ea055')
  for(let i=0;i<17;i++){
    const x=(i-8)*.6
    m.box(x,.005,0,.586,.018,5.62,i%3===0?'#d3aa6d':i%3===1?'#d8b577':'#d6b173')
    for(const z of [-1.88,.05,1.94])m.box(x,.023,z+(i%2?.47:0),.58,.004,.012,'#a57b51')
  }
  for(const side of [-1,1]){
    m.box(side*5.12,.01,0,.09,.04,5.82,'#e1c48d')
    m.box(0,.01,side*2.86,10.3,.04,.09,'#e1c48d')
    if(side===1)for(let i=0;i<16;i++){
      const x=-5.62+i*.75,z=-3.56
      m.box(x,0,z,.1,.6,.1,wood)
      m.box(x,.59,z,.13,.1,.13,gold)
    }
    m.box(0,.04,side*2.28,7,.03,.12,'#b67647')
    for(let n=-11;n<=11;n++)m.box(n*.306,.073,side*2.28,.133,.012,.12,n%2?cream:gold)
  }
  m.box(0,.41,-3.56,11.4,.079,.085,teak)
  m.box(0,.19,-3.56,11.4,.065,.085,wood)
  for(let i=0;i<4;i++)m.box(0,-.49+i*.12,4.51-.26*i,2.63-i*.15,.16,.29,i%2?'#cc995b':'#ae7851')
  if(type==='track'){
    m.box(0,.025,0,7.97,.03,2.63,'#aa5939')
    for(const side of [-1,1]){
      m.box(0,.051,side*.655,7.89,.014,1.255,side===1?'#e49c59':'#d8894e')
      m.box(0,.064,side*1.3,7.97,.016,.055,cream)
    }
    for(let i=0;i<2;i++)for(let j=0;j<14;j++){
      m.box(3.04+.18*i,.07,-1.17+j*.18,.18,.014,.18,(i+j)%2?cream:'#5a3131')
    }
    m.box(-3.15,.07,0,.06,.015,2.57,cream)
    m.box(0,.07,0,7.97,.015,.036,cream)
  }else if(type==='river'){
    m.box(0,.031,.13,8.1,.014,2.64,'#218f8e')
    m.box(0,.045,.13,7.99,.02,2.23,'#237c84')
    for(const side of [-1,1]){
      for(let n=0;n<15;n++)m.box((n-7)*.54,.07,.13+side*1.37,.52,.14,.22,'#b17747')
      for(let n=0;n<5;n++){
        const a=(n-2)*1.92
        m.box(a,.06,.13+side*1.46,.135,.325,.135,teak)
        m.box(a,.381,.13+side*1.46,.155,.045,.155,gold)
      }
    }
  }else{
    const color=type==='craft'?'#17685a':type==='parade'?'#a93439':type==='market'?'#c87539':'#af543f'
    m.box(0,.027,.23,6.36,.016,2.39,color)
    for(const side of [-1,1]){
      for(const i of [0,1])m.box(0,.043,.23+side*(1.11-i*.099),6.25,.014,.041,cream)
      for(let i=-5;i<=5;i++){
        const x=i*.518
        m.profile(x,.043,.23+side*.815,[[0,.107],[.013,.12]],gold,4,0)
        m.profile(x,.056,.23+side*.815,[[0,.046],[.011,.05]],color,4,0)
      }
    }
  }
}
function pile(m,x,z){
  m.box(x,-4.7,z,.225,4.32,.225,'#673e30')
  m.box(x,-.63,z,.295,.19,.295,'#955434')
  m.box(x,-.68,z,.256,.06,.256,gold)
  m.box(x,-1.71,z,.252,.09,.252,wood)
}
function brace(m,x,z,dx,dz){
  m.beam([x,-1.59,z],[x+dx,-.5,z+dz],.077,.087,wood,5)
  m.beam([x,-.5,z],[x+dx,-1.59,z+dz],.087,.077,'#ad6941',5)
  m.beam([x,-1.61,z],[x+dx,-1.61,z+dz],.065,.065,teak,5)
}
function grove(m){
  m.beam([0,0,0],[-.12,2.89,.08],.22,.067,wood,7)
  for(let i=0;i<7;i++){
    const x=Math.cos(i*2.4)*.74,z=Math.sin(i*2.4)*.74,y=1.57+i*.262
    const tint=['#266846','#3c834a','#669940','#4d9c53','#81a349','#86b24e','#a4b844'][i]
    m.beam([-.06,y-.52,0],[x,y,z],.097,.044,teak)
    m.profile(x,y-.2,z,[[0,.23],[.21,.75],[.55,.74],[1.04,.25]],tint,7,i*.84)
    for(let j=-1;j<2;j++)m.profile(x+j*.3,y+.2*j,z+.67,[[0,.08],[.15,.08],[.22,0]],i%2?gold:'#f28b55',5)
  }
}
function planter(m){
  m.box(0,0,0,.89,.23,.53,teak)
  m.box(0,.23,0,.95,.066,.57,wood)
  for(let i=0;i<5;i++){
    const x=i*.165-.33,z=i%2?.13:-.13,y=.39+i%3*.06
    m.profile(x,.28,z,[[0,.067],[.128,.193],[.31,.04]],i%2?'#488451':'#6c9f47',6)
    m.profile(x,y,z,[[0,.046],[.14,.131],[.22,.076]],i%2?'#f1b538':'#eb6b55',6)
  }
}
function stall(m,pose){
  const shade=roofs[pose]
  for(const side of [-1,1]){
    m.box(side*.85,0,-.37,.08,1.9,.08,wood)
    m.box(side*.85,0,.45,.08,1.76,.08,wood)
    m.box(side*.85,1.81,0,.11,.092,1.6,teak)
  }
  m.box(0,.03,.39,1.84,.69,.57,wood)
  m.box(0,.72,.39,1.96,.08,.67,'#e7b578')
  for(let i=-4;i<=4;i++){
    m.box(i*.202,.04,.68,.18,.665,.028,i%2?'#c17c4c':'#b36e42')
    m.profile(i*.185,.79,.47,[[0,.08],[.093,.114],[.189,.075]],i%3===0?'#f67934':i%3===1?'#86be4b':'#f4c753',6)
  }
  for(let i=0;i<11;i++){
    const a=-1.06+i*.193,b=a+.193,color=i%2?cream:shade
    m.quad([a,1.75,.84],[b,1.75,.84],[b,2.2,-.06],[a,2.2,-.06],color)
    m.quad([a,2.2,-.06],[b,2.2,-.06],[b,1.79,-.81],[a,1.79,-.81],color)
    m.quad([a,1.75,.84],[b,1.75,.84],[b,1.59,.84],[a,1.59,.84],color)
    m.tri([a,1.59,.84],[b,1.59,.84],[(a+b)*.5,1.49,.84],color)
  }
  m.box(0,2.19,-.053,2.23,.074,.093,gold)
}
function festoon(m){
  for(const s of [-1,1]){
    m.box(s*4.18,0,0,.082,4.68,.082,wood)
    m.profile(s*4.18,4.64,0,[[0,.04],[.16,.145],[.39,0]],gold,8)
  }
  for(let i=-5;i<=5;i++){
    const x=i*.81,y=3.77+Math.abs(i)*.17
    m.beam([x,y,0],[x,y-.4,0],.015,.015,teak)
    if(i===5)continue
    const y2=3.77+Math.abs(i+1)*.17
    m.beam([x,y,0],[x+.81,y2,0],.025,.025,wood)
    m.tri([x+.21,y,.01],[x+.6,y2,.01],[x+.39,(y+y2)/2-.52,.075],shades[Math.abs(i)%shades.length])
  }
}
function marketBoat(m,pose){
  const cloth=canopies[pose]
  const ribs=[[-2.08,.086,.55],[-1.52,.36,.34],[-.87,.52,.29],[.79,.56,.3],[1.49,.37,.4],[2.16,.047,.78]]
  for(let i=1;i<ribs.length;i++){
    const [z,x,y]=ribs[i-1],[c,a,b]=ribs[i]
    for(const s of [-1,1]){
      m.quad([s*x*.57,-.085,z],[s*x,y,z],[s*a,b,c],[s*a*.57,-.085,c],teak)
      m.beam([s*x,y,z],[s*a,b,c],.051,.046,cloth,6)
      m.beam([s*x*.94,y-.072,z],[s*a*.94,b-.072,c],.022,.022,gold,5)
    }
    m.quad([-x,y-.041,z],[x,y-.041,z],[a,b-.041,c],[-a,b-.041,c],wood)
  }
  m.box(0,.23,-1.15,.074,1.48,.074,teak)
  for(let i=0;i<12;i++){
    const point=(i,r,y)=>[r*Math.cos(i*Math.PI/6),y,r*Math.sin(i*Math.PI/6)-1.15]
    const color=i%3?cloth:cream
    m.tri(point(i,.96,1.57),[0,1.89,-1.15],point(i+1,.96,1.57),color)
    m.quad(point(i,.96,1.57),point(i+1,.96,1.57),point(i+1,.975,1.46),point(i,.975,1.46),color)
    m.beam(point(i,.95,1.576),[0,1.9,-1.15],.012,.012,gold,4)
  }
  m.profile(0,1.84,-1.15,[[0,.09],[.126,.062],[.18,0]],gold)
  // Woven baskets, stacked fruit and a vendor holding a paddle.
  for(const [j,[x,z]] of [[-.21,.29],[.21,.32],[0,.87]].entries()){
    const fruit=['#fa9c24','#89b442','#eb4e3a'][(j+pose)%3]
    const r=j===2?.38:.235
    m.profile(x,.28,z,[[0,r*.72],[.16,r],[.196,r*1.06]],'#d9a35b',9)
    for(let i=0;i<7;i++){
      const a=i*Math.PI/3
      const u=x+(i<6?r*.62*Math.sin(a):0),v=z+(i<6?r*.62*Math.cos(a):0)
      m.profile(u,i<6?.433:.51,v,[[0,r*.27],[.09,r*.34],[.155,.035]],fruit,6)
    }
  }
  const skin='#d49054'
  m.box(0,.32,-.26,.4,.47,.29,pose%2?'#a34b3c':'#186788')
  m.box(0,.78,-.24,.315,.312,.29,skin)
  m.profile(0,1.04,-.24,[[0,.41],[.059,.38],[.318,.03]],'#f1c262',10)
  m.beam([.78,-.05,.33],[.29,.96,-.52],.032,.034,teak,6)
  m.beam([.78,-.05,.33],[.66,.21,.11],.081,.07,wood,6)
  for(const s of [-1,1]){
    m.box(.082*s,.925,-.091,.042,.053,.036,'#361f23')
    m.beam([.19*s,.73,-.24],[s>0?.44:-.31,.57,s>0?-.17:.02],.068,.077,skin)
  }
  m.box(0,.286,1.37,.065,.54,.069,teak)
  m.beam([0,.784,2.14],[.09,.407,1.66],.067,.071,cloth)
}
function hull(m){
  // Sections of the keel, tapered gunwales and turned-up prow.
  const ribs=[[-3.13,.66,.06],[-2.68,.17,.28],[-2.3,0,.41],[-1.1,0,.48],
    [1.01,0,.47],[2.33,.06,.39],[2.74,.27,.21],[3.16,1.14,.052]]
  for(let i=1;i<ribs.length;i++){
    const [x,y,z]=ribs[i-1], [a,b,c]=ribs[i]
    for(const s of [-1,1]){
      m.quad([x,y,s*z*.5],[a,b,s*c*.5],[a,b+.19,s*c*.88],[x,y+.19,s*z*.88],teak)
      m.quad([x,y+.19,s*z*.88],[a,b+.19,s*c*.88],[a,b+.42,s*c],[x,y+.42,s*z],'#c9492c')
      m.beam([x,y+.22,s*z*.91],[a,b+.22,s*c*.91],.028,.028,gold)
      m.beam([x,y+.43,s*z],[a,b+.43,s*c],.068,.062,gold,6)
    }
    m.quad([x,y+.37,-z],[a,b+.37,-c],[a,b+.37,c],[x,y+.37,z],wood)
  }
  for(let i=-7;i<=7;i++)m.profile(i*.31,.32,0,[[0,.27],[.11,.24]],i%2?'#287467':'#4c9658',6)
  for(const [x,y] of [[-3.13,1.1],[3.16,1.57]])
    m.profile(x,y,0,[[0,.06],[.1,.16],[.29,.07],[.49,.01]],gold,8)
  for(let i=0;i<3;i++)m.beam([2.96,1.05-i*.084,.18],[2.71-i*.13,.53-i*.13,.34],.064,.081,shades[i+1])
}
function frame(m){
  for(const [i,[x,y]] of lampPegs.entries()){
    m.beam([x,.37,0],[x,y,0],.042,.036,'#dfa353',7)
    if(i){
      const [u,v]=lampPegs[i-1]
      m.beam([u,v,0],[x,y,0],.043,.043,gold,6)
      m.beam([u,.38,0],[x,y,0],.022,.022,wood)
    }
    m.profile(x,y-.1,0,[[0,.07],[.07,.21],[.1,.22]],teak,8)
  }
}
function offering(m){
  m.profile(0,.04,0,[[0,.72],[.16,.82],[.28,.63],[.66,.54],[.71,.66]],wood,10)
  for(const y of [.16,.66])m.profile(0,y,0,[[0,y>.2?.68:.8],[.066,y>.2?.68:.8]],gold,10)
  m.profile(0,.64,0,[[0,.176],[3.56,.086]],teak,9)
  for(let i=0;i<10;i++){
    const a=i*.628
    m.beam([Math.cos(a)*.33,.59,Math.sin(a)*.33],[Math.cos(a)*.76,.82+.14*(i%2),Math.sin(a)*.72],.13,.021,i%2?'#519349':'#216747')
  }
  for(const {x,y} of giftHooks){
    m.beam([0,y+.06,0],[x,y+.64,.12],.063,.042,wood)
    m.beam([0,y+.19,.04],[x,y+.64,.12],.024,.032,gold)
    m.profile(x,y+.59,.12,[[0,.06],[.12,.079],[.21,0]],gold,7)
  }
  for(const y of [1.18,1.92,2.83,3.49])m.profile(0,y,0,[[0,.18],[.072,.18]],gold)
  for(let i=0;i<3;i++){
    const y=3.93+i*.225,r=.83-i*.21
    m.profile(0,y,0,[[0,r],[.053,r],[.28,.062]],i===1?gold:'#d65336',10)
    m.profile(0,y,0,[[0,r+.01],[.048,r+.01]],cream,10)
  }
  m.profile(0,4.59,0,[[0,.056],[.12,.136],[.36,.002]],gold,8)
}
function gift(m,index){
  const {kind,color}=giftHooks[index]
  m.beam([0,.65,-.07],[0,.13,0],.018,.018,gold)
  if(kind==='paper'){
    m.box(0,-.13,0,.62,.34,.049,color)
    for(let i=-1;i<=1;i++){
      const x=i*.204
      m.tri([x-.102,-.13,.017],[x+.102,-.13,.017],[x,-.31+.06*Math.abs(i),.048],color)
      m.box(x,-.083,.03,.026,.22,.016,cream)
    }
    m.box(0,.158,0,.67,.048,.067,gold)
  }else{
    m.box(0,-.21,0,.54,.49,.48,color)
    m.box(0,-.02,0,.552,.064,.488,gold)
    m.box(0,-.216,0,.077,.51,.5,cream)
    m.beam([0,.28,0],[-.19,.41,0],.036,.069,gold)
    m.beam([0,.28,0],[.19,.41,0],.036,.069,gold)
  }
}
export function festivalModel(m,kind,pose){
  if(kind.startsWith('court:')){court(m,kind.slice(6));return true}
  switch(kind){
    case 'firefly':m.profile(0,0,0,[[0,.034],[.07,.062],[.11,.027]],'#ffeb7e',5);break
    case 'butterfly':
      for(const s of [-1,1]){
        const x=s*(pose?.105:.186),y=pose?.18:.071
        m.tri([0,0,.074],[x,y,.16],[x,y,-.038],'#ffb633')
        m.tri([0,0,-.105],[0,0,.085],[x,y,-.11],'#ed722a')
      }
      break
    case 'market-boat':marketBoat(m,pose);break
    case 'festival-hull':hull(m);break
    case 'bamboo-frame':frame(m);break
    case 'oil-lamp':
      m.profile(0,0,0,[[0,.1],[.097,.2],[.149,.186]],'#d78039',9)
      m.profile(0,.107,0,[[0,.19],[.057,.211]],cream,9)
      m.profile(0,.15,0,[[0,.036],[.114,.027]],teak,6)
      break
    case 'lamp-reflection':m.box(0,0,0,.49,.008,.069,'#fbc275');break
    case 'offering-tree':offering(m);break
    case 'offering-gift':gift(m,pose);break
    case 'grove':grove(m);break
    case 'planter':planter(m);break
    case 'fair-stall':stall(m,pose);break
    case 'festoon':festoon(m);break
    case 'water-glint':m.box(0,.067,0,.5,.01,.053,'#9aebe7');break
    case 'paper-light':
      m.profile(0,.01,0,[[0,.06],[.09,.126],[.21,.166],[.54,.163],[.64,.096]],'#ffffff',8)
      m.profile(0,.12,0,[[0,.143],[.04,.147]],'#ffecd3',8)
      m.profile(0,.58,0,[[0,.168],[.05,.166]],'#c67739',8)
      break
    case 'display-table':
      for(const s of [-1,1])for(const t of [-1,1])m.box(s*.64,0,t*.43,.128,.49,.12,wood)
      m.box(0,.4,0,1.62,.096,1.13,teak)
      m.box(0,.49,0,1.69,.037,1.19,gold)
      break
    default:return false
  }
  return true
}

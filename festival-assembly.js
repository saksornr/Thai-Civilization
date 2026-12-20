// Shared layout for the player's workbench, the festival and return visits.
export const sockets=[
  {at:[134,103],name:['Stern','ท้ายเรือ']},{at:[159,91],name:['Rear slope','ช่วงลาดท้าย']},
  {at:[185,74],name:['First crest','ยอดลายแรก']},{at:[211,94],name:['Middle','กลางเรือ']},
  {at:[236,91],name:['Front slope','ช่วงลาดหน้า']},{at:[261,68],name:['Second crest','ยอดลายที่สอง']},
  {at:[287,49],name:['Bow','หัวเรือ']},
]

export const treeLoops=[
  {at:[222,51],kind:'paper',color:'#ecb459',name:['Upper branch','กิ่งบน']},
  {at:[192,79],kind:'paper',color:'#b95367',name:['Middle left branch','กิ่งกลางซ้าย']},
  {at:[263,90],kind:'paper',color:'#5ea590',name:['Middle right branch','กิ่งกลางขวา']},
  {at:[190,122],kind:'packet',color:'#b68355',name:['Lower left branch','กิ่งล่างซ้าย']},
  {at:[259,126],kind:'packet',color:'#996d90',name:['Lower right branch','กิ่งล่างขวา']},
]

// Convert from the 360 px workbench to local coordinates above the deck.
export const lampPegs=sockets.map(({at:[x,y]})=>[(x-211)*.031,.86+(103-y)*.031])
export const giftHooks=treeLoops.map(({at:[x,y],color,kind})=>({
  x:(x-225)*.034, y:1.06+(126-y)*.032, color, kind,
}))

export function assemblyState(craft){
  if(craft?.kind==='fireboat')return {frame:!!craft.frame,lamps:[...craft.lamps??[]]}
  if(craft?.kind==='salak-tree')return {hung:[...craft.hung??[]]}
  return null
}

export function floatFireboat(add,preview,time){
  const drift=.38*Math.sin(time*.54)
  const z=.21+.12*Math.cos(time*.7)
  const bob=.09+.045*Math.sin(time*2.5)
  add('festival-hull',drift,z,1,{lift:bob})
  if(preview&&!preview.frame)return
  add('bamboo-frame',drift,z,1,{lift:bob})
  for(const [i,[x,y]] of lampPegs.entries()){
    if(preview&&!preview.lamps[i])continue
    add('oil-lamp',drift+x,z+.025,1,{lift:bob+y})
    if(!preview){
      add('wick-light',drift+x,z+.025,.89+.09*Math.sin(time*5+i*9),{lift:bob+y+.19})
      for(let j=0;j<3;j++){
        add('lamp-reflection',drift+x+.058*Math.cos(time*3.1+i+j),z+.48+j*.17,
          .71-j*.13+.21*Math.cos(time*4+i+j),{lift:.08})
      }
    }
  }
}

export function dressTree(add,preview,time){
  add('offering-tree',0,.04)
  for(const [i,{x,y}] of giftHooks.entries()){
    if(preview&&!preview.hung[i])continue
    add('offering-gift',x,.19,1,{lift:y,pose:i,yaw:.23*Math.sin(time*2.1+i)})
  }
}

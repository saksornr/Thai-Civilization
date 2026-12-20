import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const architectureInstructions={
  'bay-panorama':[
    'Join the fishing pier, limestone hill and headland into a view of Prachuap Bay. Drag the panels into the frame, then flip any panel whose shoreline faces the wrong way. The panel and position menus provide the same controls.',
    'ต่อภาพท่าเรือประมง เขาหินปูน และแหลมให้เป็นภาพอ่าวประจวบ ลากภาพย่อยเข้ากรอบ แล้วกลับด้านภาพที่แนวชายฝั่งหันผิดทาง หรือใช้เมนูเลือกภาพและตำแหน่ง',
  ],
  'lanta-stilts':[
    'Raise the three timber piles until their tops meet the dashed line above the water. Drag the top of each pile, or adjust its slider. Then set the floor and balcony on the level supports.',
    'ยกเสาไม้ทั้งสามต้นให้ยอดเสาถึงเส้นประเหนือผิวน้ำ ลากปลายเสาแต่ละต้นหรือปรับด้วยแถบเลื่อน แล้ววางพื้นกับระเบียงบนเสาที่ได้ระดับ',
  ],
  'phuket-arcade':[
    'Turn the shophouse tiles to join up the covered walkway. Connect the blue entrance to the gold exit. Tap a tile to turn it, or choose a tile and press Turn tile.',
    'หมุนแผ่นตึกแถวให้ทางเดินในร่มต่อถึงกันจากทางเข้าสีฟ้าไปยังทางออกสีทอง แตะแผ่นเพื่อหมุน หรือเลือกแผ่นแล้วกดหมุนแผ่น',
  ],
  'krue-se-arch':[
    'Build the pointed arch on the exhibit model. Start each side at the bottom, add the upper bricks, then set the keystone. Drag a brick to its outline, or pick it in the menu and press Set brick.',
    'ประกอบซุ้มโค้งแหลมบนแบบจำลอง เริ่มจากฐานแต่ละด้าน ต่ออิฐส่วนบน แล้วจึงวางอิฐยอดซุ้ม ลากอิฐไปยังกรอบของชิ้นนั้น หรือเลือกอิฐในเมนูแล้วกดวางอิฐ',
  ],
}

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const panelData=[
  {name:['Fishing pier','ท่าเรือประมง'],home:275,y1:62,y2:39},
  {name:['Limestone hill','เขาหินปูน'],home:83,y1:39,y2:54},
  {name:['Curved headland','แนวแหลมโค้ง'],home:179,y1:54,y2:71},
]
const frames=[78,180,282]

function bayPanel(ctx,type,flipped,x,y,width,height){
  const panel=panelData[type]
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(width/100*(flipped?-1:1),height/82)
  ctx.fillStyle='#c5d8b6'
  ctx.fillRect(-50,-41,100,82)
  const y1=panel.y1-46,y2=panel.y2-46
  polygon(ctx,[[-50,y1],[-24,y1*.65+y2*.35],[50,y2],[50,41],[-50,41]],'#6f9ba1')
  outline(ctx,[[-50,y1],[-24,y1*.65+y2*.35],[50,y2]],'#e0c794',3)
  if(type===0){
    outline(ctx,[[-25,-2],[-2,12],[22,12]],'#b89465',6)
    outline(ctx,[[-13,4],[-13,15]],'#846d58',1.8)
    for(const [bx,by] of [[-15,24],[18,32]])
      polygon(ctx,[[bx-11,by-2],[bx+12,by-2],[bx+8,by+3],[bx-6,by+3]],'#b16a59')
  }else if(type===1){
    polygon(ctx,[[-50,y1],[-24,y1-6],[-15,y1-22],[6,y2-29],[14,y2-17],[27,y2-14],[47,y2],[50,y2]],'#778671')
    outline(ctx,[[1,-24],[11,-14],[22,-10],[41,y2]],'#879984',2)
  }else{
    polygon(ctx,[[-50,y1],[-45,y1-5],[-19,y1-15],[3,y2-13],[14,y2-10],[36,y2-3],[50,y2]],'#879b73')
    oval(ctx,25,-24,7,7,'#f5d893')
  }
  for(const [wx,wy] of [[-29,25],[8,21],[33,32]])outline(ctx,[[wx,wy],[wx+13,wy]],'#b3c4aa',1)
  ctx.restore()
}

function bayWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.baySlots??=[-1,-1,-1]
  state.bayMirrors??=[false,true,true]
  const solved=()=>state.baySlots.every((part,i)=>part===i&&!state.bayMirrors[part])
  const controls=element(stage,'div',undefined,'workshop-tools')
  const item=fieldSelect(controls,say('Panel','ภาพย่อย'))
  const slot=fieldSelect(controls,say('Frame position','ตำแหน่งในกรอบ'))
  const place=button(controls,say('Place panel','วางภาพ'),()=>fit(Number(item.value),Number(slot.value)))
  const flip=button(controls,say('Flip panel','กลับด้านภาพ'),()=>{
    const i=Number(item.value)
    state.flips=(state.flips??0)+1
    state.bayMirrors[i]=!state.bayMirrors[i]
    draw()
    if(solved())done.focus()
  })
  const done=button(controls,say('Save bay view','บันทึกภาพอ่าว'),()=>{
    if(solved()&&!recorded)finish()
    else report(say('Match the shoreline at both seams and the outlines of the three landmarks.',
      'ต่อแนวชายฝั่งทั้งสองรอยต่อ แล้วเทียบกับเค้าโครงของสถานที่ทั้งสาม'))
  })
  const readout=element(stage,'p')
  for(const [i,panel] of panelData.entries())element(item,'option',say(...panel.name)).value=i
  for(const [i,panel] of panelData.entries())
    element(slot,'option',say('Frame ','กรอบที่ ')+(i+1)+' · '+say(...panel.name)).value=i
  let held=-1,point

  function draw(){
    backdrop(ctx,'paper')
    ctx.fillStyle='#d7b385'
    ctx.fillRect(25,21,310,84)
    for(const [index,x] of frames.entries()){
      const panel=state.baySlots[index]
      ctx.fillStyle='#8eac99'
      ctx.fillRect(x-49,24,98,77)
      if(panel>=0&&held!==panel)bayPanel(ctx,panel,state.bayMirrors[panel],x,62,98,77)
      else{
        const {y1,y2}=panelData[index]
        ctx.setLineDash([4,4])
        outline(ctx,[[x-47,62+y1-46],[x+47,62+y2-46]],'#f3ddb0',1.4)
        ctx.setLineDash([])
      }
    }
    for(const [i,panel] of panelData.entries()){
      if(i!==held&&!state.baySlots.includes(i))bayPanel(ctx,i,state.bayMirrors[i],panel.home,136,76,43)
    }
    if(held>=0)bayPanel(ctx,held,state.bayMirrors[held],...point,76,43)
    item.parentElement.hidden=slot.parentElement.hidden=place.hidden=flip.hidden=solved()
    done.classList.toggle('workshop-finish',solved())
    controls.hidden=recorded
    readout.textContent=solved()?say('The bay view is joined.','ต่อภาพอ่าวครบแล้ว'):
      say('The three panels meet along one curving shore.','ภาพทั้งสามต่อกันตามแนวชายฝั่งโค้ง')
  }
  function fit(panel,index){
    const old=state.baySlots.indexOf(panel)
    if(old>=0)state.baySlots[old]=-1
    state.placements=(state.placements??0)+1
    state.baySlots[index]=panel
    item.value=panel
    draw()
    report(say('Check the shoreline and flip the panel if its ends are reversed.',
      'ตรวจแนวชายฝั่ง แล้วกลับด้านภาพหากปลายทั้งสองสลับกัน'))
    if(solved())done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      const index=frames.findIndex(at=>Math.abs(at-x)<50)
      held=y<105?state.baySlots[index]??-1:
        panelData.findIndex((panel,i)=>!state.baySlots.includes(i)&&Math.abs(x-panel.home)<40)
      if(held<0)return false
      point=[x,y]
      draw()
    },
    move(previous,next){point=next;draw()},
    end([x,y]){
      const panel=held
      held=-1
      const index=frames.findIndex(at=>Math.abs(at-x)<50)
      item.value=panel
      if(index>=0&&y>17&&y<105)fit(panel,index)
      else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:item}
}

const postX=[94,180,264]
const seabed=[119,136,151]
const floorLine=66

function lantaWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.piles??=[23,40,54]
  const level=()=>state.piles.every((value,i)=>Math.abs(seabed[i]-value-floorLine)<=3)
  const controls=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const posts=postX.map((x,i)=>{
    const name=say('Pile ','เสาต้นที่ ')+(i+1)
    const row=element(controls,'label',name,'workshop-field')
    const input=slider(row,name,10,97)
    input.oninput=()=>adjust(i,input.valueAsNumber)
    return input
  })
  const build=button(controls,say('Set the house and balcony','วางพื้นบ้านและระเบียง'),()=>{
    if(!level()){
      report(say('Raise or lower the piles until all three tops meet the line.',
        'ยกหรือลดเสาจนยอดทั้งสามต้นอยู่ที่เส้นประ'))
      return
    }
    state.error=Math.max(state.error??0,...state.piles.map((v,i)=>Math.abs(v+floorLine-seabed[i])))
    state.piles=seabed.map(y=>y-floorLine)
    state.houseBuilt=true
    finish()
  })
  const caption=element(stage,'p')
  let held=-1

  function draw(){
    backdrop(ctx,'island')
    polygon(ctx,[[0,110],[94,119],[180,136],[264,151],[360,148],[360,170],[0,170]],'#a09878')
    for(let i=0;i<7;i++){
      const y=96+i*7,x=4+i*41
      outline(ctx,[[x,y],[x+34,y]],'#a8c0aa',1)
    }
    for(const [i,x] of postX.entries()){
      const top=seabed[i]-state.piles[i]
      outline(ctx,[[x,top],[x,seabed[i]]],'#8a5e4b',8)
      outline(ctx,[[x-2,top],[x-2,seabed[i]-2]],'#c0966c',1.7)
      oval(ctx,x,top,6,3,Math.abs(top-floorLine)<=3?'#f0c983':'#be9970')
      posts[i].value=state.piles[i]
      posts[i].setAttribute('aria-valuetext',Math.abs(top-floorLine)<=3?say('Level','ได้ระดับ'):
        top>floorLine?say('Raise this pile','ยกเสาต้นนี้'):say('Lower this pile','ลดเสาต้นนี้'))
    }
    ctx.save()
    ctx.globalAlpha=state.houseBuilt?1:.36
    ctx.fillStyle='#977358'
    ctx.fillRect(84,33,157,31)
    polygon(ctx,[[70,36],[115,12],[226,12],[254,36]],'#ac654f')
    outline(ctx,[[70,36],[254,36]],'#efc58f',2)
    ctx.fillStyle='#5c7469'
    ctx.fillRect(119,43,27,17)
    ctx.fillRect(180,43,26,17)
    outline(ctx,[[79,66],[282,66]],'#c49a6e',5)
    for(const x of [246,257,268,281])outline(ctx,[[x,50],[x,65]],'#d0ac7c',2)
    outline(ctx,[[244,51],[282,51]],'#d0ac7c',2)
    ctx.restore()
    if(!state.houseBuilt){
      ctx.setLineDash([4,4])
      outline(ctx,[[63,floorLine],[291,floorLine]],'#f6dfaa',1.8)
      ctx.setLineDash([])
    }
    build.classList.toggle('workshop-finish',level())
    controls.hidden=recorded
    caption.textContent=level()?say('The supports are level.', 'เสาทั้งสามได้ระดับแล้ว'):
      say('Each pile meets the seabed at a different depth.', 'เสาแต่ละต้นลงถึงพื้นทะเลที่ความลึกต่างกัน')
  }
  function adjust(i,value){
    if(recorded)return
    state.piles[i]=clamp(Math.round(value),10,97)
    draw()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=postX.findIndex((at,i)=>Math.abs(x-at)<=24&&Math.abs(y-seabed[i]+state.piles[i])<=19)
      if(held<0)return false
    },
    move(previous,[x,y]){if(held>=0)adjust(held,seabed[held]-y)},
    end(){held=-1},
    cancel(){held=-1},
  })
  draw()
  return {control:posts[0]}
}

const arcadeTiles=[
  {open:[1,2],x:83,y:55,color:'#dca78c'},
  {open:[2,3],x:180,y:55,color:'#b8b997'},
  {open:[1,2],x:277,y:55,color:'#d8c686'},
  {open:[0,3],x:83,y:116,color:'#b1b18b'},
  {open:[0,1],x:180,y:116,color:'#c08787'},
  {open:[0,3],x:277,y:116,color:'#a0b5ad'},
]
const turnSteps=[[-1,0],[0,1],[1,0],[0,-1]]
const edges=[[0,-31],[49,0],[0,31],[-49,0]]

function arcadeWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.arcadeTurns??=[1,2,2,2,1,3]
  const controls=element(stage,'div',undefined,'workshop-tools')
  const select=fieldSelect(controls,say('Shophouse tile','แผ่นตึกแถว'))
  const turn=button(controls,say('Turn tile','หมุนแผ่น'),()=>rotate(Number(select.value)))
  const done=button(controls,say('Open the walkway','เปิดทางเดิน'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const exits=i=>arcadeTiles[i].open.map(side=>(side+state.arcadeTurns[i])%4)
  let tapped
  for(const [i] of arcadeTiles.entries())element(select,'option',say('Tile ','แผ่นที่ ')+(i+1)).value=i

  function connected(){
    const travelled=[]
    let index=3, enter=3
    while(!travelled.includes(index)){
      const sides=exits(index)
      if(!sides.includes(enter))break
      travelled.push(index)
      const exit=sides.find(side=>side!==enter)
      const [dr,dc]=turnSteps[exit]
      const row=Math.floor(index/3)+dr,col=index%3+dc
      if(index===2&&exit===1)return {travelled,open:true}
      if(row<0||row>1||col<0||col>2)break
      index=row*3+col
      enter=(exit+2)%4
    }
    return {travelled,open:false}
  }
  function draw(){
    const {travelled,open}=connected()
    backdrop(ctx,'handwork')
    for(const [i,tile] of arcadeTiles.entries()){
      const {x,y,color}=tile
      ctx.fillStyle=color
      ctx.fillRect(x-47,y-29,94,58)
      ctx.strokeStyle='#6f6151'
      ctx.strokeRect(x-44,y-26,88,52)
      for(const dx of [-30,30]){
        outline(ctx,[[x+dx-5,y+7],[x+dx-5,y-8],[x+dx,y-13],[x+dx+5,y-8],[x+dx+5,y+7]],'#e3caa1',1.4)
      }
      const arms=exits(i).map(dir=>[x+edges[dir][0],y+edges[dir][1]])
      outline(ctx,[arms[0],[x,y],arms[1]],'#66594a',13)
      outline(ctx,[arms[0],[x,y],arms[1]],travelled.includes(i)?'#f4d591':'#aa9679',8.5)
      oval(ctx,x,y,5,5,travelled.includes(i)?'#f6de9f':'#aa9679')
      ctx.fillStyle='#604d3d'
      ctx.font='bold 11px system-ui,sans-serif'
      ctx.textAlign='center'
      ctx.fillText(i+1,x-27,y+20)
    }
    outline(ctx,[[9,116],[34,116]],'#98d0d1',8)
    outline(ctx,[[323,55],[350,55]],open?'#f7da85':'#d7a766',8)
    select.parentElement.hidden=turn.hidden=open
    done.hidden=!open
    controls.hidden=recorded
    caption.textContent=open?say('A covered path joins both ends.','ทางเดินในร่มเชื่อมถึงกันแล้ว'):
      say(travelled.length+' / 6 connected','เชื่อมแล้ว '+travelled.length+' จาก 6 แผ่น')
  }
  function rotate(i){
    if(recorded||connected().open)return
    state.rotations=(state.rotations??0)+1
    state.arcadeTurns[i]=(state.arcadeTurns[i]+1)%4
    select.value=i
    const result=connected()
    draw()
    report(say('Walkway reaches '+result.travelled.length+' of 6 tiles.',
      'ทางเดินเชื่อมถึง '+result.travelled.length+' จาก 6 แผ่น'))
    if(result.open)done.focus()
  }
  if(!recorded)drag(canvas,{
    start(point){tapped=point},
    move(){},
    end([x,y]){
      if(Math.hypot(x-tapped[0],y-tapped[1])>13)return
      const i=arcadeTiles.findIndex(tile=>Math.abs(x-tile.x)<47&&Math.abs(y-tile.y)<29)
      if(i>=0)rotate(i)
    },
  })
  draw()
  return {control:select}
}

const archBlocks=[
  {name:['Left base','ฐานซ้าย'],x:118,y:87,shape:[[-13,10],[-15,-8],[12,-14],[16,8]],shelf:112,needs:-1},
  {name:['Upper left','ส่วนบนซ้าย'],x:146,y:58,shape:[[-20,6],[-5,-11],[19,-15],[19,10],[5,21]],shelf:256,needs:0},
  {name:['Keystone','อิฐยอดซุ้ม'],x:180,y:47,shape:[[-15,13],[-15,-5],[0,-17],[15,-5],[15,13],[0,3]],shelf:46,needs:4},
  {name:['Upper right','ส่วนบนขวา'],x:214,y:58,shape:[[20,6],[5,-11],[-19,-15],[-19,10],[-5,21]],shelf:179,needs:4},
  {name:['Right base','ฐานขวา'],x:242,y:87,shape:[[13,10],[15,-8],[-12,-14],[-16,8]],shelf:318,needs:-1},
]

function archWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.archBricks??=[]
  const complete=()=>state.archBricks.length===archBlocks.length
  const tools=element(stage,'div',undefined,'workshop-tools')
  const pick=fieldSelect(tools,say('Arch brick','อิฐซุ้ม'))
  for(const [i,brick] of archBlocks.entries())element(pick,'option',say(...brick.name)).value=i
  const add=button(tools,say('Set brick','วางอิฐ'),()=>place(Number(pick.value)))
  const done=button(tools,say('Open the exhibit','เปิดแบบจัดแสดง'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  let held=-1,point

  function paint(i,x,y,placed){
    const brick=archBlocks[i]
    const face=brick.shape.map(([dx,dy])=>[x+dx,y+dy])
    if(placed){
      polygon(ctx,face,i===2?'#bb7858':'#a05e49')
      outline(ctx,face.concat([face[0]]),'#d1936e',1)
    }else{
      ctx.setLineDash([3,4])
      outline(ctx,face.concat([face[0]]),'#d8b087',1.2)
      ctx.setLineDash([])
    }
  }
  function draw(){
    backdrop(ctx,'exhibit')
    ctx.fillStyle='#b58166'
    ctx.fillRect(49,25,262,90)
    for(let row=0;row<6;row++){
      const y=27+row*14
      outline(ctx,[[51,y],[310,y]],'#996a58',1)
      for(let x=62+(row%2)*10;x<303;x+=24)outline(ctx,[[x,y],[x,y+14]],'#996a58',.75)
    }
    polygon(ctx,[[132,114],[132,80],[144,63],[168,52],[180,45],[192,52],[216,63],[228,80],[228,114]],'#59473d')
    outline(ctx,[[46,115],[311,115]],'#8f6b54',3)
    for(let x=27;x<333;x+=19)outline(ctx,[[x,113],[x,123]],'#d7c5a1',1.3)
    outline(ctx,[[22,113],[333,113]],'#dec9a8',1.55)
    ctx.fillStyle='#cab28e'
    ctx.fillRect(0,126,360,44)
    for(const [i,brick] of archBlocks.entries()){
      const set=state.archBricks.includes(i)
      paint(i,brick.x,brick.y,set)
      if(!set&&i!==held)paint(i,brick.shelf,148,true)
    }
    if(held>=0)paint(held,...point,true)
    for(const option of pick.options)option.disabled=state.archBricks.includes(Number(option.value))
    if(pick.selectedOptions[0]?.disabled)pick.value=[...pick.options].find(option=>!option.disabled)?.value??''
    pick.parentElement.hidden=add.hidden=complete()
    done.hidden=!complete()
    tools.hidden=recorded
    caption.textContent=complete()?say('The pointed opening is complete.','ซุ้มโค้งแหลมประกอบครบแล้ว'):
      say('Bricks fitted ','อิฐที่วางแล้ว ')+state.archBricks.length+' / '+archBlocks.length
  }
  function place(i){
    if(recorded||state.archBricks.includes(i))return
    const {needs}=archBlocks[i]
    if((i===2&&state.archBricks.length<4)||(needs>=0&&!state.archBricks.includes(needs))){
      report(say('Build both sides from the base before fitting the top brick.',
        'วางอิฐจากฐานทั้งสองด้านก่อนใส่อิฐยอดซุ้ม'))
      draw()
      return
    }
    state.archBricks.push(i)
    draw()
    if(complete())done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=archBlocks.findIndex((brick,i)=>!state.archBricks.includes(i)&&Math.abs(x-brick.shelf)<29&&y>=126)
      if(held<0)return false
      point=[x,y]
      draw()
    },
    move(previous,next){point=next;draw()},
    end([x,y]){
      const i=held,brick=archBlocks[i]
      held=-1
      if(Math.hypot(x-brick.x,y-brick.y)<=22)place(i)
      else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:pick}
}

export const architectureWorkshops={
  'bay-panorama':bayWorkshop,'lanta-stilts':lantaWorkshop,'phuket-arcade':arcadeWorkshop,'krue-se-arch':archWorkshop,
}

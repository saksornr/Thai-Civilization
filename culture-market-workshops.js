import { background, button, drag, element, fieldSelect, outline, oval, polygon } from './culture-workshop-ui.js'

export const marketInstructions={
  'vegetarian-orders':[
    'Read the order, then drag the requested dishes onto the serving tray. Check the portions before handing it over. You can also choose a dish and press Add to tray.',
    'อ่านรายการแล้วลากอาหารเจที่สั่งลงถาด ตรวจจำนวนก่อนส่งให้ลูกค้า หรือเลือกอาหารแล้วกดเพิ่มลงถาด',
  ],
  'halal-packs':[
    'Pack the ordered Khuan Don snacks. Choose the smallest box that holds them. Drag snacks into the box or choose a snack and press Pack snack.',
    'จัดขนมควนโดนตามรายการ เลือกกล่องเล็กที่สุดที่ใส่ได้ครบ ลากขนมลงกล่อง หรือเลือกขนมแล้วกดใส่กล่อง',
  ],
  'ko-tao':[
    'Drag taro, shiitake and peanuts into the mixing bowl, then follow the lit dots clockwise to stir. You can also pick an ingredient and press Add, then press Stir clockwise.',
    'ลากเผือก เห็ดหอม และถั่วลิสงลงชามผสม แล้วลากตามจุดสว่างตามเข็มนาฬิกาเพื่อคน หรือเลือกวัตถุดิบแล้วกดใส่ชาม จากนั้นกดคนตามเข็มนาฬิกา',
  ],
}

const counters={
  'vegetarian-orders':{
    shelf:['#ddb77d','#a5644e'], tray:'#dab67e',
    items:[
      {name:['Tofu','เต้าหู้'],look:'tofu',color:'#f3cf8c'},
      {name:['Mushrooms','เห็ด'],look:'mushroom',color:'#a47658'},
      {name:['Greens','ผักใบเขียว'],look:'greens',color:'#688846'},
      {name:['Rice noodles','เส้นหมี่'],look:'noodles',color:'#e7d9ae'},
    ],
    orders:[[0,2],[3,3,1],[0,1,2,3]],
  },
  'halal-packs':{
    shelf:['#54887f','#35665d'], tray:'#d7c49a', boxed:true,
    items:[
      {name:['Crisp roti','โรตีกรอบ'],look:'roti',color:'#d59e60'},
      {name:['Khanom phuk rak','ขนมผูกรัก'],look:'roll',color:'#be8a60'},
      {name:['Egg cakes','ขนมไข่'],look:'cake',color:'#efb36b'},
      {name:['Khanom lam','ขนมลำ'],look:'lam',color:'#bb7970'},
    ],
    orders:[[0,2],[1,1,3],[0,1,2,3]],
  },
}

function food(ctx,item,x,y){
  const fill=item.color
  if(['tofu','lam'].includes(item.look)){
    for(const [dx,dy] of [[-7,1],[7,1],[0,-7]]){
      polygon(ctx,[[x+dx-7,y+dy-3],[x+dx+3,y+dy-6],[x+dx+9,y+dy-2],[x+dx+7,y+dy+5],[x+dx-6,y+dy+7]],fill)
      outline(ctx,[[x+dx-6,y+dy+6],[x+dx+5,y+dy+4]],'#9b684c',1.1)
    }
  }else if(item.look==='mushroom'){
    for(const dx of [-8,1,9]){
      outline(ctx,[[x+dx,y],[x+dx+2,y+8]],'#e5bb7e',3)
      oval(ctx,x+dx,y-2,7,4,fill)
    }
  }else if(item.look==='greens'){
    for(const [dx,dy] of [[-7,3],[0,-3],[8,3]])oval(ctx,x+dx,y+dy,8,5,fill)
    outline(ctx,[[x-13,y+6],[x+6,y-6]],'#8dac68',1.4)
  }else if(item.look==='noodles'){
    for(let i=-6;i<=6;i+=3)outline(ctx,[[x-12,y+i],[x-5,y+i-2],[x+5,y+i+2],[x+12,y+i]],fill,1.9)
  }else if(item.look==='roll'){
    for(const offset of [-6,1,8])outline(ctx,[[x-9,y+offset],[x+8,y+offset-6]],fill,4)
  }else{
    for(const [dx,dy] of [[-7,2],[7,2],[0,-6]]){
      oval(ctx,x+dx,y+dy,7,4,fill)
      oval(ctx,x+dx,y+dy-1,3.3,1.6,'#eec985')
    }
  }
}

const shelfX=[57,139,221,303]
const plateX=[131,163,197,229]
function counterWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  const menu=counters[state.kind]
  state.counterRound??=0
  state.portions??=[]
  state.box??=2
  const done=()=>state.counterRound===menu.orders.length
  const request=element(stage,'p')
  const controls=element(stage,'div',undefined,'workshop-tools')
  const item=fieldSelect(controls,menu.boxed?say('Snack','ขนม'):say('Dish','อาหารเจ'))
  let size
  if(menu.boxed){
    size=fieldSelect(controls,say('Box size','ขนาดกล่อง'))
    for(const count of [2,3,4])element(size,'option',say(count+' portions',count+' ชิ้น')).value=count
    size.onchange=()=>{
      const count=Number(size.value)
      if(count<state.portions.length){
        size.value=state.box
        report(say('Remove a portion before switching to a smaller box.','เอาขนมออกก่อนเปลี่ยนเป็นกล่องเล็กลง'))
        return
      }
      state.box=count
      draw()
    }
  }
  for(const [i,supply] of menu.items.entries())element(item,'option',say(...supply.name)).value=i
  const add=button(controls,menu.boxed?say('Pack snack','ใส่กล่อง'):say('Add to tray','เพิ่มลงถาด'),()=>place(Number(item.value)))
  const undo=button(controls,say('Remove last','เอาชิ้นล่าสุดออก'),()=>{
    state.portions.pop()
    draw()
    if(!state.portions.length)add.focus()
  })
  const serve=button(controls,menu.boxed?say('Send box','ส่งกล่อง'):say('Serve order','เสิร์ฟอาหาร'),check)
  const complete=button(controls,say('Finish the shift','จบงานที่แผง'),finish)
  complete.className='workshop-finish'
  const contents=element(stage,'p')
  let held=-1,position

  function draw(){
    background(ctx,...menu.shelf)
    for(let x=0;x<360;x+=36)polygon(ctx,[[x,0],[x+18,0],[x+18,15],[x,19]],'#eed4a76c')
    for(const [i,x] of shelfX.entries()){
      oval(ctx,x,51,28,14,'#5d513f66')
      oval(ctx,x,48,26,12,'#e0c69a')
      if(held!==i)food(ctx,menu.items[i],x,46)
    }
    const trayWidth=menu.boxed?53+24*state.box:160
    ctx.fillStyle='#654935'
    ctx.fillRect(180-trayWidth/2,85,trayWidth,57)
    ctx.fillStyle=menu.tray
    ctx.fillRect(184-trayWidth/2,90,trayWidth-8,46)
    if(menu.boxed){
      for(let i=1;i<state.box;i++){
        const x=180-trayWidth/2+i*trayWidth/state.box
        outline(ctx,[[x,92],[x,134]],'#a88562',1.1)
      }
    }
    for(const [i,foodId] of state.portions.entries()){
      const x=menu.boxed?180-trayWidth/2+(i+.5)*trayWidth/state.box:plateX[i]
      food(ctx,menu.items[foodId],x,111)
    }
    if(held>=0)food(ctx,menu.items[held],...position)
    const active=!done()&&!recorded
    for(const node of [item.parentElement,size?.parentElement,add,undo,serve])if(node)node.hidden=!active
    complete.hidden=!done()||recorded
    undo.disabled=state.portions.length===0
    request.textContent=done()?say('All three orders served.','ส่งครบสามรายการแล้ว'):
      say('Order ','รายการที่ ')+(state.counterRound+1)+' / '+menu.orders.length+' · '+
        menu.orders[state.counterRound].map(id=>say(...menu.items[id].name)).join(' + ')
    contents.textContent=state.portions.length?say('On the tray · ','จัดแล้ว · ')+
      state.portions.map(id=>say(...menu.items[id].name)).join(' + '):''
  }
  function place(id){
    if(done()||recorded)return
    if(state.portions.length>=(menu.boxed?state.box:4)){
      report(say('There is no room. Remove a portion or check the order.', 'ไม่มีที่ว่าง เอาออกหนึ่งชิ้นหรือตรวจรายการอีกครั้ง'))
      draw()
      return
    }
    state.portions.push(id)
    draw()
  }
  function check(){
    if(done()||recorded)return
    const order=menu.orders[state.counterRound]
    const sorted=[...state.portions].sort()
    if(order.length!==sorted.length||[...order].sort().some((id,i)=>id!==sorted[i])){
      report(say('Check the dishes and quantities on the order slip.', 'ตรวจชนิดอาหารและจำนวนบนใบสั่ง'))
      return
    }
    if(menu.boxed&&state.box!==order.length){
      report(say('Use the smallest box that fits this order.', 'เลือกกล่องที่เล็กที่สุดที่ใส่รายการนี้ได้ครบ'))
      return
    }
    state.counterRound++
    if(!done())state.portions=[]
    draw()
    report(say('Order served.', 'ส่งรายการแล้ว'))
    if(done())complete.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(done()||y<23||y>73)return false
      held=shelfX.findIndex(shelf=>Math.abs(x-shelf)<=34)
      if(held<0)return false
      position=[x,y]
      draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const id=held
      held=-1
      if(Math.abs(x-180)<80&&y>=83&&y<=147)place(id)
      else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:item}
}

const mixItems=[
  {name:['Taro','เผือก'],look:'tofu',color:'#b49abb'},
  {name:['Shiitake','เห็ดหอม'],look:'mushroom',color:'#9d684d'},
  {name:['Peanuts','ถั่วลิสง'],look:'cake',color:'#cfab6d'},
]
const bowlDots=[[239,74],[301,102],[239,131],[177,102]]
const mixY=[46,88,130]
const mixMoves=8

function koTaoWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.mixedItems??=[]
  state.stirs??=0
  const loaded=()=>state.mixedItems.length===mixItems.length
  const tools=element(stage,'div',undefined,'workshop-tools')
  const select=fieldSelect(tools,say('Ingredient','วัตถุดิบ'))
  for(const [i,item] of mixItems.entries())element(select,'option',say(...item.name)).value=i
  const add=button(tools,say('Add','ใส่ชาม'),()=>drop(Number(select.value)))
  const stir=button(tools,say('Stir clockwise','คนตามเข็มนาฬิกา'),pass)
  const set=button(tools,say('Serve the ko tao','จัดเสิร์ฟโกต้าว'),finish)
  set.className='workshop-finish'
  const text=element(stage,'p')
  let held,position,stirring=false
  function draw(){
    background(ctx,'#b58c67','#776d5c')
    outline(ctx,[[14,18],[348,18]],'#edc180',1.3)
    for(const [i,y] of mixY.entries()){
      oval(ctx,62,y,29,16,'#d4b486')
      if(!state.mixedItems.includes(i)&&held!==i)food(ctx,mixItems[i],62,y)
    }
    oval(ctx,239,105,86,47,'#7c5343')
    oval(ctx,239,99,85,45,'#e7c68d')
    oval(ctx,239,102,71,33,'#d0a472')
    for(const [i,value] of state.mixedItems.entries())food(ctx,mixItems[value],213+i*24,105+((state.stirs+i)%3-1)*13)
    if(loaded()){
      const [x,y]=bowlDots[state.stirs%bowlDots.length]
      if(state.stirs<mixMoves){
        outline(ctx,[bowlDots[(state.stirs+3)%4],[x,y]],'#f3d68f',1.1)
        oval(ctx,x,y,7,7,'#f8dd96')
      }else outline(ctx,[[218,112],[239,91],[263,109]],'#aaa659',4)
    }
    if(held!==undefined)food(ctx,mixItems[held],...position)
    for(const option of select.options)option.disabled=state.mixedItems.includes(Number(option.value))
    if(select.selectedOptions[0]?.disabled)
      select.value=[...select.options].find(option=>!option.disabled)?.value??''
    select.parentElement.hidden=add.hidden=loaded()
    stir.hidden=!loaded()||state.stirs===mixMoves
    set.disabled=state.stirs!==mixMoves
    tools.hidden=recorded
    text.textContent=loaded()?say('Stirring passes ','จังหวะที่คนแล้ว ')+state.stirs+' / '+mixMoves:
      say('Ingredients in bowl ','วัตถุดิบในชาม ')+state.mixedItems.length+' / '+mixItems.length
  }
  function drop(index){
    if(recorded||loaded()||state.mixedItems.includes(index))return
    state.mixedItems.push(index)
    draw()
    if(loaded()){
      report(say('Follow the first lit dot to start stirring.','ลากไปยังจุดสว่างจุดแรกเพื่อเริ่มคน'))
      stir.focus()
    }
  }
  function pass(){
    if(recorded||!loaded()||state.stirs===mixMoves)return
    state.stirs++
    draw()
    if(state.stirs===mixMoves)set.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(loaded()){
        if(state.stirs===mixMoves||Math.abs(x-239)>86||Math.abs(y-102)>55)return false
        stirring=true
        return
      }
      held=mixY.findIndex(item=>Math.abs(y-item)<=17)
      if(Math.abs(x-62)>34||held<0||state.mixedItems.includes(held)){held=undefined;return false}
      position=[x,y]
      draw()
    },
    move(previous,[x,y]){
      if(stirring){
        const [tx,ty]=bowlDots[state.stirs%4]
        if(Math.hypot(x-tx,y-ty)<=17)pass()
      }else{
        position=[x,y]
        draw()
      }
    },
    end([x,y]){
      if(stirring){stirring=false;return}
      const item=held
      held=undefined
      if(Math.hypot((x-239)*.78,y-102)<=54)drop(item)
      else draw()
    },
    cancel(){held=undefined;stirring=false;draw()},
  })
  draw()
  return {control:select}
}

export const marketWorkshops={'vegetarian-orders':counterWorkshop,'halal-packs':counterWorkshop,'ko-tao':koTaoWorkshop}

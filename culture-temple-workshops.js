import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const templeInstructions={
  'arun-mosaic':[
    'Tap a porcelain piece in the tray to turn it a quarter turn, then drag it into its matching outline. With a keyboard, choose a piece, use Rotate piece, then choose Fit piece.',
    'แตะชิ้นกระเบื้องในถาดเพื่อหมุนทีละ 90 องศา แล้วลากไปใส่ในช่องรูปเดียวกัน ถ้าใช้แป้นพิมพ์ ให้เลือกชิ้นกระเบื้อง กดหมุนชิ้นกระเบื้อง แล้วกดใส่ชิ้นกระเบื้อง',
  ],
  'centipede-flag':[
    'Drag a bamboo crosspiece from the tray to each of the three empty rows. When the cloth is ready, pull the rope handle down to raise the flag. With a keyboard, choose a row and attach a crosspiece, then use the hoist slider.',
    'ลากซี่ไม้ไผ่จากถาดไปใส่ในช่องว่างทั้งสามแถว เมื่อประกอบผืนธงแล้ว ให้ดึงห่วงเชือกลงเพื่อชักธงขึ้น ถ้าใช้แป้นพิมพ์ ให้เลือกแถวแล้วกดใส่ซี่ไม้ไผ่ จากนั้นใช้แถบเลื่อนชักธง',
  ],
  'flower-alms':[
    'Drag the flower stems, incense and candle to the mat. Pull both ribbon ends toward the middle to tie the bundle. With a keyboard, choose each item and add it, then use Tie ribbon twice.',
    'ลากก้านดอกไม้ ธูป และเทียนมาวางบนเสื่อ แล้วดึงปลายริบบิ้นทั้งสองเข้าหากันเพื่อมัดช่อ ถ้าใช้แป้นพิมพ์ ให้เลือกของทีละอย่างแล้วกดใส่ในช่อ จากนั้นกดมัดริบบิ้นสองครั้ง',
  ],
}

const porcelain=[
  {name:['Blue petal','กลีบดอกสีน้ำเงิน'], tray:[57,40], slot:[231,43], angle:0, turns:1,
    ink:'#487e9a', points:[[-9,8],[-11,-2],[-6,-10],[3,-13],[10,-7],[13,-1],[7,7],[0,12]]},
  {name:['Amber petal','กลีบดอกสีเหลืองอำพัน'], tray:[57,72], slot:[267,76], angle:1, turns:0,
    ink:'#b77946', points:[[-9,7],[-12,-3],[-3,-13],[7,-10],[10,-4],[11,6],[0,12]]},
  {name:['Green leaf','ใบไม้สีเขียว'], tray:[57,104], slot:[188,114], angle:-.55, turns:3,
    ink:'#507b62', points:[[-12,5],[-6,-5],[4,-12],[12,-10],[9,0],[2,7],[-9,10]]},
  {name:['Turquoise leaf','ใบไม้สีเขียวอมฟ้า'], tray:[57,136], slot:[275,114], angle:.55, turns:2,
    ink:'#52878a', points:[[-11,-10],[3,-10],[10,-4],[13,6],[5,10],[-4,6],[-8,0]]},
]

function ceramic(ctx,tile,x,y,turns=0,ghost=false){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate((tile.angle+turns)*Math.PI/2)
  if(ghost){
    polygon(ctx,tile.points,'#a9866b69')
    outline(ctx,[...tile.points,tile.points[0]],'#715f58',1.3)
  }else{
    const glaze=ctx.createLinearGradient(-10,-10,10,10)
    glaze.addColorStop(0,'#fff0d5')
    glaze.addColorStop(1,tile.ink)
    polygon(ctx,tile.points,glaze)
    outline(ctx,[...tile.points,tile.points[0]],'#fcdfb6',1)
    outline(ctx,[[0,-8],[-2,-1],[0,8]],tile.ink,2.4)
    outline(ctx,[[-6,-4],[-2,0],[5,-4]],tile.ink,1.2)
    oval(ctx,0,-8,1.5,1.5,'#f8ead3')
  }
  ctx.restore()
}

function mosaicWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.turns??=porcelain.map(tile=>tile.turns)
  state.seated??=porcelain.map(()=>false)
  const tools=element(stage,'div',undefined,'workshop-tools')
  const choice=fieldSelect(tools,say('Porcelain piece','ชิ้นกระเบื้องเคลือบ'))
  porcelain.forEach(({name},i)=>{element(choice,'option',say(...name)).value=i})
  const rotate=button(tools,say('Rotate piece','หมุนชิ้นกระเบื้อง'),()=>turn(Number(choice.value)))
  const fit=button(tools,say('Fit piece','ใส่ชิ้นกระเบื้อง'),()=>seat(Number(choice.value)))
  const done=button(tools,say('Finish mosaic','ต่อลายเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  let held=-1, position, grabPoint

  function draw(){
    backdrop(ctx,'paper')
    ctx.fillStyle='#887264'
    ctx.fillRect(25,19,65,133)
    ctx.fillStyle='#d7c4a8'
    ctx.fillRect(109,12,243,148)
    ctx.fillStyle='#e4d1b3'
    ctx.fillRect(121,29,219,105)
    for(const y of [21,143]){
      outline(ctx,[[116,y],[345,y]],'#987b6b',2)
      for(let x=122;x<346;x+=14)
        polygon(ctx,[[x-4,y],[x,y-4],[x+4,y],[x,y+4]],x%3?'#698986':'#bd905e')
    }
    for(const side of [-1,1]){
      outline(ctx,[[231,98],[231+side*15,115],[231+side*40,122],[231+side*58,109]],'#7a8970',2.3)
      for(const y of [49,85,117])oval(ctx,side<0?132:328,y,4,4,'#a39a80')
    }
    ceramic(ctx,{...porcelain[0],angle:2,ink:'#b78369'},231,107)
    ceramic(ctx,{...porcelain[1],angle:3,ink:'#9b786b'},194,76)
    oval(ctx,231,76,13,14,'#ab825d')
    oval(ctx,231,75,10,10,'#e1ae68')
    for(const [x,y] of [[230,70],[235,75],[231,79],[226,75]])oval(ctx,x,y,2,2,'#fff0c8')
    for(const [i,tile] of porcelain.entries()){
      ceramic(ctx,tile,...tile.slot,0,!state.seated[i])
      if(!state.seated[i]&&i!==held)ceramic(ctx,tile,...tile.tray,state.turns[i])
    }
    if(held>=0)ceramic(ctx,porcelain[held],...position,state.turns[held])
    const next=state.seated.indexOf(false)
    for(const [i,option] of Array.from(choice.options).entries())option.disabled=state.seated[i]
    if(next>=0&&state.seated[Number(choice.value)])choice.value=next
    const complete=next<0
    choice.parentElement.hidden=rotate.hidden=fit.hidden=complete
    choice.disabled=rotate.disabled=fit.disabled=recorded||complete
    done.disabled=recorded||!complete
    tools.hidden=recorded
  }
  function turn(index){
    if(recorded||state.seated[index])return
    state.rotations=(state.rotations??0)+1
    state.turns[index]=(state.turns[index]+1)%4
    draw()
    const left=(4-state.turns[index])%4
    report(left?say('Quarter turns still needed: '+left,'ต้องหมุนอีก '+left+' ครั้ง'):
      say('The piece now matches its outline.','ชิ้นกระเบื้องหันตรงกับช่องแล้ว'))
  }
  function seat(index){
    if(recorded||state.seated[index])return
    if(state.turns[index]){
      report(say('Turn the piece to match its outline.','หมุนชิ้นกระเบื้องให้ตรงกับช่อง'))
      return
    }
    const focused=document.activeElement===fit
    state.seated[index]=true
    draw()
    const count=state.seated.filter(Boolean).length
    report(say(count+' of 4 pieces fitted.','ใส่ชิ้นกระเบื้องแล้ว '+count+' จาก 4 ชิ้น'))
    if(focused&&count===porcelain.length)done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=porcelain.findIndex(({tray:[a,b]},i)=>!state.seated[i]&&Math.abs(x-a)<24&&Math.abs(y-b)<15)
      if(held<0)return false
      position=grabPoint=[x,y]
      draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const index=held
      const [a,b]=porcelain[index].slot
      held=-1
      draw()
      if(Math.hypot(x-grabPoint[0],y-grabPoint[1])<9)turn(index)
      else if(Math.hypot(x-a,y-b)<=21)seat(index)
      else report(say('Find the outline that matches this piece.','หาช่องที่มีรูปตรงกับชิ้นกระเบื้องนี้'))
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:choice}
}

const crossRows=[54,91,128]

function crosspiece(ctx,x,y){
  outline(ctx,[[x-49,y],[x+49,y]],'#ddba7e',2.6)
  for(const side of [-1,1]){
    const tip=x+side*49
    polygon(ctx,[[tip,y],[tip-side*12,y+4],[tip,y+12]],'#f4df9b')
  }
}

function banner(ctx,x,y,installed,scale=1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  const cloth=[[-15,-67],[15,-67],[20,-52],[17,48],[12,63],[0,70],[-12,63],[-17,48],[-20,-52]]
  polygon(ctx,cloth,'#a74850')
  outline(ctx,[...cloth,cloth[0]],'#df9974',1.5)
  outline(ctx,[[0,-62],[0,61]],'#d9856a',1.6)
  for(const [i,row] of crossRows.entries()){
    const line=row-91
    if(installed[i])crosspiece(ctx,0,line)
    for(const x of [-14,14])oval(ctx,x,line,3,4,installed[i]?'#f1c587':'#713e49')
    if(!installed[i]){
      ctx.setLineDash([3,4])
      outline(ctx,[[-25,line],[25,line]],'#ffde9db6',1.7)
      ctx.setLineDash([])
    }
  }
  ctx.restore()
}

function flagWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.ribs??=crossRows.map(()=>false)
  state.hoisted??=0
  const tools=element(stage,'div',undefined,'workshop-tools')
  const rowChoice=fieldSelect(tools,say('Banner row','แถวบนผืนธง'))
  for(const [i,name] of [['Top','แถวบน'],['Middle','แถวกลาง'],['Bottom','แถวล่าง']].entries())
    element(rowChoice,'option',say(...name)).value=i
  const attach=button(tools,say('Attach crosspiece','ใส่ซี่ไม้ไผ่'),()=>mount(Number(rowChoice.value)))
  const rope=slider(tools,say('Hoist flag','ชักธงขึ้น'),0,100)
  let held, location, ropeOffset
  const handleY=()=>39+state.hoisted*1.01

  function draw(){
    const next=state.ribs.indexOf(false)
    const ready=next<0
    backdrop(ctx,'procession')
    if(ready){
      polygon(ctx,[[0,133],[62,122],[137,135],[245,114],[316,129],[360,121],[360,170],[0,170]],'#536b59')
      outline(ctx,[[167,27],[167,161]],'#d1a371',6)
      oval(ctx,164,23,13,4.5,'#e6b674')
      polygon(ctx,[[155,22],[148,15],[152,25],[170,27],[176,21],[166,19]],'#edc283')
      outline(ctx,[[170,23],[175,14],[178,13],[181,15]],'#edc283',3.4)
      outline(ctx,[[180,15],[186,16]],'#e59864',2)
      const y=108-state.hoisted*.4
      outline(ctx,[[167,28],[206,y-43]],'#d8b47c',1.6)
      banner(ctx,206,y,state.ribs,.67)
      if(state.hoisted<100){
        outline(ctx,[[296,29],[296,149]],'#a7a78c',1.5)
        outline(ctx,[[290,27],[296,30],[302,27]],'#edd29c',2)
        const handle=handleY()
        oval(ctx,296,handle,10,6,'#eac486')
        outline(ctx,[[308,handle-3],[308,146],[304,140]],'#ffe0a8',1.5)
      }
    }else{
      ctx.fillStyle='#806a55'
      ctx.fillRect(12,65,106,47)
      outline(ctx,[[16,73],[113,73]],'#9b805f',2)
      banner(ctx,217,91,state.ribs)
      if(held==='rib')crosspiece(ctx,...location)
      else crosspiece(ctx,65,86)
    }
    for(const [i,option] of Array.from(rowChoice.options).entries())option.disabled=state.ribs[i]
    if(next>=0&&state.ribs[Number(rowChoice.value)])rowChoice.value=next
    rowChoice.parentElement.hidden=attach.hidden=ready
    rowChoice.disabled=attach.disabled=recorded||ready
    rope.hidden=recorded||!ready
    rope.disabled=recorded||!ready
    rope.value=state.hoisted
    tools.hidden=recorded
  }
  function mount(index){
    if(recorded||state.ribs[index])return
    const focused=document.activeElement===attach
    state.order=(state.order??'')+index
    state.ribs[index]=true
    draw()
    const count=state.ribs.filter(Boolean).length
    if(count===crossRows.length){
      report(say('Flag assembled. Pull the rope down to hoist it.','ประกอบธงแล้ว ดึงเชือกลงเพื่อชักธงขึ้น'))
      if(focused)rope.focus()
    }else report(say(count+' of 3 crosspieces attached.','ใส่ซี่ไม้ไผ่แล้ว '+count+' จาก 3 ซี่'))
  }
  function raise(amount){
    if(recorded||state.hoisted===100||!state.ribs.every(Boolean))return
    state.hoisted=Math.min(100,Math.max(0,Math.round(amount)))
    draw()
    if(state.hoisted===100)finish()
  }
  rope.oninput=()=>raise(rope.valueAsNumber)
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(state.ribs.every(Boolean)){
        if(Math.abs(x-296)>24||Math.abs(y-handleY())>21)return false
        held='rope'
        ropeOffset=y-handleY()
      }else{
        if(x<12||x>116||y<65||y>112)return false
        held='rib'
        location=[x,y]
        draw()
      }
    },
    move(previous,[x,y]){
      if(held==='rope')raise((y-ropeOffset-39)/1.01)
      else if(held==='rib'){location=[x,y];draw()}
    },
    end([x,y]){
      if(held==='rib'){
        held=undefined
        const row=crossRows.findIndex((at,i)=>!state.ribs[i]&&Math.abs(at-y)<17)
        if(Math.abs(x-217)<59&&row>=0){mount(row);return}
        draw()
        report(say('Find an empty row on the flag.','หาตำแหน่งแถวที่ยังว่างบนผืนธง'))
      }
      held=undefined
    },
    cancel(){held=undefined;draw()},
  })
  draw()
  return {control:rowChoice}
}

const almsItems=[
  {name:['White Khao Phansa stem','ก้านดอกเข้าพรรษาสีขาว'], color:'#f2e6c9', tray:[56,34], bundle:[205,87]},
  {name:['Purple Khao Phansa stem','ก้านดอกเข้าพรรษาสีม่วง'], color:'#a485bf', tray:[56,67], bundle:[221,76]},
  {name:['Incense','ธูป'], tray:[56,100], bundle:[239,88]},
  {name:['Candle','เทียน'], tray:[56,133], bundle:[254,100]},
]
const ribbonEnds=[161,282]

function drawAlmsItem(ctx,index,x,y,size=1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  if(index<2){
    outline(ctx,[[2,44],[0,12],[-2,-17]],'#658068',2.8)
    polygon(ctx,[[0,22],[-10,13],[-15,5],[-7,7],[0,16]],'#7d9a73')
    polygon(ctx,[[1,33],[10,17],[15,11],[12,22],[2,35]],'#51765d')
    for(const [dx,dy] of [[4,-15],[-4,-11],[4,-6],[-4,-2],[4,3]]){
      polygon(ctx,[[0,dy+6],[dx-4,dy],[dx,dy-5],[dx+5,dy-1],[dx+3,dy+4]],almsItems[index].color)
    }
    oval(ctx,-1,-16,2.1,2.4,'#eed8a2')
  }else if(index===2){
    for(const dx of [-4,0,4]){
      outline(ctx,[[dx-1,46],[dx+1,-15]],'#a36359',1.9)
      outline(ctx,[[dx+1,-15],[dx+1,-21]],'#6e6159',1.9)
    }
  }else{
    outline(ctx,[[0,39],[0,-18]],'#e7b565',6)
    outline(ctx,[[-1,39],[-1,-16]],'#ffe1a0',1.9)
    outline(ctx,[[0,-21],[0,-24]],'#76604f',1.4)
  }
  ctx.restore()
}

function flowerWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.gathered??=almsItems.map(()=>false)
  state.tied??=ribbonEnds.map(()=>false)
  const tools=element(stage,'div',undefined,'workshop-tools')
  const itemChoice=fieldSelect(tools,say('Offering item','ของสำหรับตักบาตร'))
  almsItems.forEach(({name},i)=>{element(itemChoice,'option',say(...name)).value=i})
  const add=button(tools,say('Add to bundle','ใส่ในช่อ'),()=>gather(Number(itemChoice.value)))
  const tie=button(tools,say('Tie ribbon','มัดริบบิ้น'),()=>knot(state.tied.indexOf(false)))
  const done=button(tools,say('Finish bundle','จัดช่อเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  let held, position

  function draw(){
    const next=state.gathered.indexOf(false)
    const ready=next<0
    const complete=state.tied.every(Boolean)
    backdrop(ctx,'handwork')
    ctx.fillStyle='#927758'
    ctx.fillRect(22,14,69,142)
    ctx.fillStyle='#b89465'
    ctx.fillRect(116,21,218,129)
    for(let y=28;y<149;y+=6)outline(ctx,[[122,y],[329,y]],y%4?'#c7a477':'#a5855f',1)
    if(!ready){
      ctx.setLineDash([4,4])
      outline(ctx,[[177,48],[268,48],[268,137],[177,137],[177,48]],'#f6dcab',1.7)
      ctx.setLineDash([])
    }
    for(const [index,{tray:[tx,ty],bundle:[bx,by]}] of almsItems.entries()){
      if(state.gathered[index]){
        drawAlmsItem(ctx,index,complete?224+(bx-224)*.7:bx,by,1)
      }else if(held?.item!==index)drawAlmsItem(ctx,index,tx,ty,.48)
    }
    if(held?.item!==undefined)drawAlmsItem(ctx,held.item,...position,.78)
    if(ready){
      const ribbon='#ad5f63'
      for(const [index,x] of ribbonEnds.entries()){
        if(state.tied[index]){
          const direction=index===0?-1:1
          outline(ctx,[[224,115],[224+direction*18,109],[224+direction*14,118],[224,115],
            [224+direction*13,129]],ribbon,3.7)
        }else{
          const end=held?.ribbon===index?position:[x,123]
          outline(ctx,[[224,115],[(224+end[0])/2,119],end],ribbon,3.9)
          oval(ctx,...end,5.5,4,'#e6a399')
        }
      }
      if(complete)oval(ctx,224,116,6,4,'#cd7b7c')
    }
    for(const [i,option] of Array.from(itemChoice.options).entries())option.disabled=state.gathered[i]
    if(next>=0&&state.gathered[Number(itemChoice.value)])itemChoice.value=next
    itemChoice.parentElement.hidden=add.hidden=ready
    itemChoice.disabled=add.disabled=recorded||ready
    tie.hidden=!ready||complete
    tie.disabled=recorded||!ready||complete
    done.disabled=recorded||!complete
    tools.hidden=recorded
  }
  function gather(index){
    if(recorded||state.gathered[index])return
    const focused=document.activeElement===add
    state.order=(state.order??'')+index
    state.gathered[index]=true
    draw()
    const count=state.gathered.filter(Boolean).length
    if(count===almsItems.length){
      report(say('All items are ready. Draw the ribbon ends together.','ของครบแล้ว ดึงปลายริบบิ้นเข้าหากัน'))
      if(focused)tie.focus()
    }else report(say(count+' of 4 items gathered.','เตรียมของแล้ว '+count+' จาก 4 อย่าง'))
  }
  function knot(index){
    if(recorded||index<0||state.tied[index]||!state.gathered.every(Boolean))return
    const focused=document.activeElement===tie
    state.tied[index]=true
    draw()
    const complete=state.tied.every(Boolean)
    report(complete?say('The flower bundle is tied.','มัดช่อดอกไม้เรียบร้อยแล้ว'):
      say('Pull in the other ribbon end.','ดึงปลายริบบิ้นอีกด้านเข้ามา'))
    if(focused&&complete)done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(state.gathered.every(Boolean)){
        const ribbon=ribbonEnds.findIndex((a,i)=>!state.tied[i]&&Math.abs(x-a)<22&&Math.abs(y-123)<22)
        if(ribbon<0)return false
        held={ribbon}
      }else{
        const item=almsItems.findIndex(({tray:[a,b]},i)=>!state.gathered[i]&&Math.abs(x-a)<25&&Math.abs(y-b)<15)
        if(item<0)return false
        held={item}
      }
      position=[x,y];draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const {item,ribbon}=held
      held=undefined
      if(item!==undefined&&x>=169&&x<=276&&y>=37&&y<=142){gather(item);return}
      if(ribbon!==undefined&&Math.abs(x-224)<23&&Math.abs(y-117)<24){knot(ribbon);return}
      draw()
      if(item!==undefined)report(say('Place this item inside the marked area.','วางของชิ้นนี้ในบริเวณที่ทำเครื่องหมายไว้'))
      else report(say('Bring the ribbon to the middle of the bundle.','ดึงริบบิ้นมาที่กลางช่อ'))
    },
    cancel(){held=undefined;draw()},
  })
  draw()
  return {control:itemChoice}
}

export const templeWorkshops={
  'arun-mosaic':mosaicWorkshop,
  'centipede-flag':flagWorkshop,
  'flower-alms':flowerWorkshop,
}

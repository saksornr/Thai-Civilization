import { backdrop } from './workshop-scenery.js'
import { button, drag, element, outline, oval, polygon } from './culture-workshop-ui.js'

export const riverInstructions = [
  'Drag the boat along the channel through each numbered marker. The last marker you reached is your checkpoint. Use the arrow keys on Paddle to steer, or press the button to paddle toward the next marker.',
  'ลากเรือไปตามร่องน้ำผ่านจุดหมายที่มีหมายเลขตามลำดับ จุดล่าสุดที่ผ่านแล้วเป็นจุดเริ่มใหม่ กดลูกศรขณะเลือกปุ่มพายเรือเพื่อบังคับทิศทาง หรือกดปุ่มเพื่อพายไปยังจุดถัดไป',
]

const routes = {
  '56': {
    water: ['#2c465c','#3c6775'], boat:'candle', bank:'#445d6c',
    points:[[41,119],[108,113],[130,58],[200,37],[271,72],[245,124],[153,135]],
    marker:[
      ['Leave the landing','ออกจากท่าน้ำ'],['Approach the island','เข้าใกล้ลานกลางน้ำ'],
      ['Round Tilok Aram','พายอ้อมวัดติโลกอาราม'],['Follow the candlelight','ตามแสงเทียน'],
      ['Complete the curve','พายจนครบรอบลาน'],['Return toward the shore','กลับไปทางฝั่ง'],
    ],
  },
  '73': {
    water:['#4d8586','#3e6e70'], boat:'produce', bank:'#748353',
    points:[[34,105],[90,69],[151,119],[223,75],[301,105]],
    marker:[
      ['Pass the bank-side shops','ผ่านร้านค้าริมตลิ่ง'],['Follow the Tha Chin bend','เลี้ยวตามโค้งแม่น้ำท่าจีน'],
      ['Approach Lam Phaya','เข้าใกล้ตลาดน้ำลำพญา'],['Reach the market landing','ถึงท่าน้ำของตลาด'],
    ],
  },
  '74': {
    water:['#557684','#456872'], boat:'flags', bank:'#827953',
    points:[[36,110],[102,122],[161,60],[222,109],[316,64]],
    marker:[
      ['Leave the Mahachai bank','ออกจากฝั่งมหาชัย'],['Enter the Tha Chin channel','เข้าสู่ร่องน้ำท่าจีน'],
      ['Follow the procession bend','เลี้ยวตามขบวนทางน้ำ'],['Reach the Tha Chalom side','ถึงฝั่งท่าฉลอม'],
    ],
  },
  '75': {
    water:['#4c7b75','#3a6a67'], boat:'coconut', bank:'#6b804c',
    points:[[36,103],[97,52],[154,100],[209,126],[267,63],[322,97]],
    marker:[
      ['Leave the orchard bend','พายออกจากโค้งสวน'],['Pass the palm bank','ผ่านตลิ่งที่มีต้นมะพร้าว'],
      ['Follow the narrow canal','เลี้ยวตามคลองแคบ'],['Approach the vendors','เข้าใกล้เรือพ่อค้าแม่ค้า'],
      ['Bring the coconuts to market','นำมะพร้าวมาถึงตลาด'],
    ],
  },
  '84': {
    water:['#4f7585','#446676'], boat:'float', bank:'#7b825e',
    points:[[37,124],[89,82],[150,56],[211,112],[274,119],[321,72]],
    marker:[
      ['Leave the float landing','ออกจากท่าเรือพระ'],['Enter the Tapi channel','เข้าสู่ร่องแม่น้ำตาปี'],
      ['Round the river bend','เลี้ยวตามโค้งแม่น้ำ'],['Escort the float upstream','พาเรือพระล่องไปตามแม่น้ำ'],
      ['Reach the festival landing','ถึงท่าน้ำงานชักพระ'],
    ],
  },
}

const gap = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])

function channelDistance(point,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const along=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(dx*dx+dy*dy)))
  return gap(point,[a[0]+along*dx,a[1]+along*dy])
}

function drawBoat(ctx,kind,x,y,angle){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  outline(ctx,[[-19,-4],[-27,-8]],'#b5d5be92',1.1)
  outline(ctx,[[-19,4],[-27,8]],'#b5d5be92',1.1)
  polygon(ctx,[[-18,-5],[13,-6],[21,0],[13,6],[-18,5],[-21,0]],'#664d42')
  polygon(ctx,[[-16,-3],[12,-4],[17,0],[12,4],[-16,3]],'#c29361')
  if(kind==='candle'){
    oval(ctx,2,0,8,7,'#f2d2817a')
    oval(ctx,2,0,2.5,2.5,'#fff1b1')
  }else if(kind==='produce'||kind==='coconut'){
    for(const cx of [-4,2,8])oval(ctx,cx,0,3.3,2.9,kind==='coconut'?'#70835b':'#ddac65')
  }else{
    const color=kind==='float'?'#ba6650':'#b95a50'
    outline(ctx,[[-5,2],[-5,-7]],'#d6aa73',1.3)
    polygon(ctx,[[-4,-7],[7,-6],[5,-2],[-4,-2]],color)
    if(kind==='float')polygon(ctx,[[0,-3],[7,-7],[13,-3],[10,2],[2,2]],'#e6ba6e')
  }
  oval(ctx,-10,0,2.8,2.5,'#f0ca89')
  ctx.restore()
}

export function riverWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  const {points,marker,water,bank,boat}=routes[state.provinceId]
  state.buoy??=0
  state.boatPosition??=[...points[0]]
  state.turn??=0
  const tools=element(stage,'div',undefined,'workshop-tools')
  const paddle=button(tools,say('Paddle','พายเรือ'),stroke)
  paddle.setAttribute('aria-describedby','fieldwork-instruction')
  paddle.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown')
  const restart=button(tools,say('Return to checkpoint','กลับไปยังจุดล่าสุด'),recover)
  const done=button(tools,say('Finish route','จบเส้นทางเรือ'),finish)
  done.className='workshop-finish'
  const briefing=element(stage,'p')
  const complete=()=>state.buoy===points.length-1
  let dragging=false

  function draw(){
    backdrop(ctx,boat)
    const [first,...rest]=points
    outline(ctx,points,bank,62)
    outline(ctx,points,water[0],57)
    for(let i=0;i<24;i++){
      const x=(i*97+20)%360,y=(i*43+13)%170
      oval(ctx,x,y,5+i%4,.62,'#bcdfc044')
    }
    if(boat==='candle'){
      oval(ctx,184,79,38,16,'#a17865')
      polygon(ctx,[[163,80],[205,80],[197,69],[192,69],[184,53],[177,69],[171,69]],'#ce9b74')
      for(const x of [165,176,191,201])oval(ctx,x,84,2.4,2.4,'#f6d698')
    }else{
      for(const [x,y] of [[21,20],[59,25],[198,19],[314,30],[319,143],[268,151]]){
        outline(ctx,[[x,y+3],[x,y+11]],'#977759',1.6)
        polygon(ctx,[[x-9,y+4],[x-3,y-2],[x+6,y-2],[x+11,y+4]],boat==='flags'?'#b47c59':'#ad8a5c')
      }
    }
    ctx.setLineDash([3,5])
    outline(ctx,points,'#eed4a289',1.75)
    ctx.setLineDash([])
    oval(ctx,...first,5,4,'#e7c386')
    for(const [i,[x,y]] of rest.entries()){
      const reached=i<state.buoy
      const next=i===state.buoy
      oval(ctx,x,y,next?13:10,next?13:10,reached?'#66846f':next?'#f2cb83':'#344f5c')
      ctx.fillStyle=next?'#3e4238':'#f1dfb6'
      ctx.font='bold 10px system-ui,sans-serif'
      ctx.textAlign='center'
      ctx.fillText(reached?'✓':i+1,x,y+3.6)
    }
    drawBoat(ctx,boat,...state.boatPosition,state.turn)
    briefing.textContent=complete()?say('Route complete.','ถึงจุดหมายสุดท้ายแล้ว'):
      (state.buoy+1)+' / '+marker.length+' · '+say(...marker[state.buoy])
    paddle.hidden=restart.hidden=complete()
    paddle.disabled=restart.disabled=recorded||complete()
    done.disabled=recorded||!complete()
    tools.hidden=recorded
  }

  function recover(){
    if(recorded||complete())return
    state.missed=true
    state.boatPosition=[...points[state.buoy]]
    draw()
    report(say('Back at the last marker. Follow the channel to the next one.',
      'กลับมาที่จุดล่าสุดแล้ว พายตามร่องน้ำไปยังจุดถัดไป'))
  }

  function steer(target){
    if(recorded||complete())return
    const current=state.boatPosition
    const previous=points[state.buoy], next=points[state.buoy+1]
    const steps=Math.max(1,Math.ceil(gap(current,target)/3))
    let reached=false
    for(let i=1;i<=steps;i++){
      const point=[current[0]+(target[0]-current[0])*i/steps,current[1]+(target[1]-current[1])*i/steps]
      if(channelDistance(point,previous,next)>23){
        dragging=false
        recover()
        return
      }
      state.boatPosition=point
      if(gap(point,next)<=10){
        state.boatPosition=[...next]
        state.buoy++
        reached=true
        break
      }
    }
    if(gap(current,state.boatPosition)>.4)state.turn=Math.atan2(state.boatPosition[1]-current[1],state.boatPosition[0]-current[0])
    const focused=document.activeElement===paddle
    draw()
    if(reached){
      report(say(state.buoy+' of '+marker.length+' markers reached.',
        'ถึงจุดหมายแล้ว '+state.buoy+' จาก '+marker.length+' จุด'))
      if(complete()&&focused)done.focus()
    }
  }

  function stroke(){
    if(dragging||complete())return
    state.missed=true
    const [x,y]=state.boatPosition
    const target=points[state.buoy+1]
    const step=Math.min(1,16/Math.max(1,gap([x,y],target)))
    steer([x+(target[0]-x)*step,y+(target[1]-y)*step])
  }
  const arrows={ArrowLeft:[-9,0],ArrowRight:[9,0],ArrowUp:[0,-9],ArrowDown:[0,9]}
  paddle.onkeydown=event=>{
    const delta=arrows[event.key]
    if(!delta||dragging)return
    event.preventDefault()
    steer([state.boatPosition[0]+delta[0],state.boatPosition[1]+delta[1]])
  }
  if(!recorded)drag(canvas,{
    start(point){
      if(complete()||gap(point,state.boatPosition)>27)return false
      dragging=true
    },
    move(previous,next){if(dragging)steer(next)},
    end(){dragging=false},
    cancel(){dragging=false},
  })
  draw()
  return {control:paddle}
}

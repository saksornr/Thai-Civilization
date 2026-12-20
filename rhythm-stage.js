import { tempo } from './mastery.js'
import { riverScene, pennants, halo } from './festival-illustration.js'
import { oval, outline, polygon } from './culture-workshop-ui.js'
import { button, element } from './journey-art.js'

function drawBoat(ctx,x,swing,color){
  ctx.save()
  ctx.translate(x,108)
  const shadow=ctx.createRadialGradient(0,9,2,0,12,58)
  shadow.addColorStop(0,'#061f36a0');shadow.addColorStop(1,'#133d4800')
  oval(ctx,-3,8,65,5,shadow)
  for(let i=0;i<6;i++){
    const a=-40+i*14
    const lean=3+swing*3
    polygon(ctx,[[a-4,0],[a-4+lean,-14],[a+2+lean,-14],[a+5,0]],i%2?color:'#f1ba68')
    oval(ctx,a+lean,-17,3.7,4.1,'#c78550')
    oval(ctx,a+lean-1,-19,4.3,2.5,'#383336')
    outline(ctx,[[a+lean,-12],[a+7,-9],[a+7+swing*3,-6]],'#ebaa68',2.3)
  }
  polygon(ctx,[[-63,-8],[-48,-5],[37,-5],[56,-12],[67,-26],[63,-12],[50,0],[29,7],[-39,7],[-54,2]],'#9a4430')
  outline(ctx,[[-62,-9],[-43,-4],[34,-4],[54,-10],[66,-25]],'#ffcd6b',2.4)
  for(let i=0;i<6;i++){
    const a=-40+i*14
    outline(ctx,[[a+9,-10],[a-2-swing*10,13]],'#f5c987',1.7)
    oval(ctx,a-2-swing*10,14,4,1.2,'#b0ede2bd')
  }
  outline(ctx,[[54,-10],[52,0]],color,3)
  oval(ctx,66,-24,3,4,'#ffce66')
  ctx.restore()
}
function drawDrum(ctx,beat,color){
  riverScene(ctx,{night:true,festival:true})
  pennants(ctx,-4)
  const wood=ctx.createLinearGradient(108,0,244,0)
  wood.addColorStop(0,'#602321');wood.addColorStop(.5,color);wood.addColorStop(1,'#562b25')
  for(const dir of [-1,1]){
    const x=180+dir*42
    outline(ctx,[[x-8*dir,78],[x+7*dir,125]],'#e2a24e',7)
    oval(ctx,x+7*dir,125,10,2,'#915335')
  }
  polygon(ctx,[[114,47],[246,47],[224,109],[136,109]],wood)
  oval(ctx,180,109,44,8,'#8f4c26')
  for(let i=-3;i<=3;i++){
    const x=180+i*16
    outline(ctx,[[x-7,61-Math.abs(i)*2],[180+i*12,111],[x+7,61-Math.abs(i)*2]],'#f5bd57',2)
  }
  oval(ctx,180,48,67,25+beat,'#fbcb75')
  oval(ctx,180,46,63,23+beat,'#6e3526')
  oval(ctx,180,45,60,22+beat,'#f0d3a1')
  oval(ctx,180,45,28,11,'#d7ad74')
  oval(ctx,180,45,24,9,'#8b5333')
  if(beat>0)halo(ctx,180,45,26+beat*12)
  for(const dir of [-1,1]){
    const x=180+dir*13,y=39-10*(1-beat/3)
    outline(ctx,[[180+dir*85,6],[x,y]],'#73402b',6)
    outline(ctx,[[180+dir*85,5],[x,y-1]],'#d49d5b',3)
    oval(ctx,x,y,8,7,'#c04b36')
    oval(ctx,x-2,y-2,5,3,'#e67546')
  }
}

export function rhythmStage(parent,step,task,{t,reduced,strike}){
  const state=task.rhythm, paddle=step.key==='paddle',interval=tempo[task.place.provinceId]
  const stage=element('div',null,parent,'fieldwork-theater rhythm-stage')
  const canvas=element('canvas',null,stage)
  canvas.width=720; canvas.height=264; canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  const timing=element('div',null,stage,'rhythm-timing')
  const track=element('span',null,timing,'rhythm-track')
  const indicator=element('i',null,track)
  track.style.setProperty('--beat-width',24000/interval+'%')
  const cue=element('span',null,timing,'rhythm-cue')
  const hit=button(stage,paddle?t('Paddle','พายเรือ'):t('Strike the drum','ตีกลอง'),tap,'fieldwork-choice')
  hit.dataset.choice=step.key
  const meter=element('progress',null,stage)
  meter.max=step.count;meter.value=task.hits
  meter.setAttribute('aria-label',paddle?t('Paddle strokes','จำนวนครั้งที่พาย'):t('Drum beats','จำนวนครั้งที่ตี'))
  let frame=0,previous,oldCue,lastMove=0
  const phase=now=>state.last==null?0:(now-state.last)/interval
  const error=now=>Math.round(Math.abs(phase(now)-Math.max(1,Math.round(phase(now))))*interval)
  function draw(now){
    const p=phase(now)
    const inTime=state.last!=null&&error(now)<=120
    const cueText=state.last==null?t('Start','เริ่ม'):inTime?t('Now!','ตอนนี้!'):t('Wait','รอ')
    if(cueText!==oldCue){
      cue.textContent=cueText
      timing.classList.toggle('in-time',inTime)
      oldCue=cueText
    }
    indicator.style.left=reduced?'50%':(state.last==null?0:Math.max(0,((p+.5)%1)*100))+'%'
    if(previous===undefined||(!reduced&&now-lastMove>=32&&p<.75)){
      lastMove=now
      previous=p
      const anim=reduced||state.last==null?1:Math.min(1,p*2.4)
      if(paddle){
        riverScene(ctx,{phase:p})
        const progress=(task.hits-(task.hits?1-anim:0))/step.count
        drawBoat(ctx,69+progress*211,Math.sin(anim*Math.PI*2),'#d75039')
        outline(ctx,[[322,95],[322,47]],'#67452c',2)
        polygon(ctx,[[323,47],[348,54],[323,62]],'#ffcb63')
      }else drawDrum(ctx,(1-anim)*3,task.place.provinceId==='52'?'#a04537':'#236758')
    }
    if(state.last!=null)frame=requestAnimationFrame(draw)
  }
  function tap(){
    if(task.finished)return
    const now=performance.now()
    if(state.last!=null)state.error=Math.max(state.error??0,error(now))
    state.last=now
    task.hits++
    meter.value=task.hits
    if(task.hits<step.count){
      cancelAnimationFrame(frame)
      previous=undefined
      draw(now)
    }
    strike(paddle)
  }
  canvas.onclick=tap
  draw(performance.now())
  return {destroy:()=>cancelAnimationFrame(frame)}
}

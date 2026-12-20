import { glyph, element, button } from './journey-art.js'
import { stampImage } from './journal-stamps.js'
import { craftDesign, formatMeasure, masteryGoal, palettes } from './mastery.js'

// Four illustrated quarters of the actual province stamp. Rotation is an
// optional puzzle, so all of the original craft controls stay available.
function sealPuzzle(parent,state,t,lang,sound){
  const details=element('details',null,parent,'seal-puzzle')
  const trigger=element('summary',t('Open stamp puzzle','เปิดปริศนาตราประทับ'),details)
  const inside=element('div',null,details,'seal-content')
  const grid=element('div',null,inside,'seal-tiles')
  const reference=element('div',null,inside)
  reference.append(stampImage(state.provinceId,lang))
  element('p',t('Tap a tile to turn it clockwise. Match the stamp.','แตะแผ่นภาพเพื่อหมุนตามเข็มนาฬิกาให้ตรงกับตรา'),reference)
  state.seal??=[1,0,3,2].map((n,i)=>(n+Number(state.provinceId)+i*2)%4)
  const tiles=[]
  function show(){
    const solved=state.seal.every(n=>n===0)
    details.classList.toggle('solved',solved)
    if(solved){
      trigger.textContent=t('Stamp aligned','ต่อตราครบแล้ว')
      details.open=false
    }
    tiles.forEach(({tile,stamp},i)=>{
      const n=state.seal[i]
      stamp.style.transform='rotate('+n*90+'deg)'
      tile.setAttribute('aria-label',t('Tile ','ชิ้นที่ ')+(i+1)+' · '+n*90+'°')
      tile.disabled=solved
    })
  }
  for(let i=0;i<4;i++){
    const tile=button(grid,null,()=>{
      state.seal[i]=(state.seal[i]+1)%4
      show()
      if(!details.open){trigger.focus({preventScroll:true});sound?.('gold')}
      else sound?.('tap')
    })
    const stamp=stampImage(state.provinceId,lang)
    stamp.setAttribute('viewBox',(i%2*38)+' '+(i>1?38:0)+' 38 38')
    tile.append(stamp)
    tiles.push({tile,stamp})
  }
  show()
}
function readout(state,goal,t){
  if(state.missed||goal.order&&state.order&&!goal.order.startsWith(state.order.slice(0,goal.order.length))){
    return t('Finish for the stamp','เล่นจบเพื่อรับตรา')
  }
  if(state.kind==='light'||state.kind==='float'){
    const value=state.releaseFrom??state.position
    const target=state.kind==='light'?[82,91]:[62,65]
    return t('Position ','ตำแหน่ง ')+value+(value>=target[0]&&value<=target[1]?t(' · In gold',' · ตรงแถบทอง'):'')
  }
  if(state.kind==='shape')return t('Width ','ความกว้าง ')+(state.radii?.[state.band]??'–')
  if(state.kind==='lanta-stilts')return state.piles?.join(' · ')
  if(state.kind==='teak-joinery')return state.joints?.join(' · ')
  if(state.kind==='sun-view')return [state.aimX,state.aimY].join(' · ')
  if(state.kind==='na-dun-flame'&&state.shieldAngle!=null)return state.shieldAngle+'° → '+state.target+'°'
  if(state.kind==='fair-spotlight'&&state.target)return state.lightX+' → '+state.target.x+'  ·  '+state.lightWidth+' → '+state.target.width
  if(state.kind==='parasol-walk')return t('Parasol ','ร่ม ')+state.parasolX+' → '+state.target
  if(state.kind==='songkran-pour')return t('Aim ','เล็ง ')+state.aim
  if(state.kind==='dye')return t('Depth ','ความลึก ')+state.depth
  if(state.rotations!=null)return formatMeasure({unit:'turns',value:state.rotations},t)
  if(state.gap!=null)return formatMeasure({unit:'gap',value:state.gap},t)
  if(state.flips||state.placements)return formatMeasure({unit:'moves',value:(state.flips??0)+(state.placements??0)},t)
  if(state.order&&goal.order)return Math.min(state.order.length,goal.order.length)+' / '+goal.order.length
  return ''
}

export function mountGoal(panel,step,state,task,t,sound){
  const goal=masteryGoal(step,task.place.provinceId)
  const box=element('div',null,panel,'gold-goal')
  const head=element('div',null,box,'goal-heading')
  glyph(head,'medal')
  element('strong',task.hasGold()?t('Gold earned','ได้เหรียญทองแล้ว'):t('Optional gold','ชิงทองพิเศษ'),head)
  const live=element('span',null,head,'goal-readout')
  const swatches=[]
  if(goal.target){
    const marks=element('span',null,head,'requested-colors')
    marks.setAttribute('aria-hidden','true')
    for(const ink of goal.target){
      const mark=element('i',null,marks)
      mark.style.setProperty('--ink-color',palettes[state.kind][ink])
      swatches.push(mark)
    }
    live.setAttribute('aria-live','polite')
  }
  if(task.index>0&&!task.scores.every(s=>s.won)){
    box.classList.add('practice')
    element('span',t('Practice this step. Match every part on replay for gold.','ฝึกขั้นตอนนี้ได้ เล่นใหม่ให้ตรงทุกขั้นเพื่อรับทอง'),box)
  }else{
    element('span',t(...goal.text),box)
  }
  if(goal.seal)sealPuzzle(box,state,t,panel.lang,sound)
  return ()=>{
    if(goal.target){
      const colors=craftDesign(state)
      let matches=0
      swatches.forEach((mark,i)=>{
        const match=colors?.[i]===Number(goal.target[i])
        if(match)matches++
        mark.classList.toggle('matched',match)
      })
      const label=matches+' / '+goal.target.length
      if(live.textContent!==label)live.textContent=label
      box.classList.toggle('matched',matches===goal.target.length)
      return
    }
    const label=readout(state,goal,t)||''
    if(live.textContent!==label)live.textContent=label
    box.classList.toggle('missed',Boolean(state.missed))
  }
}

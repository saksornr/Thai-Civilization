import { icon } from './icons.js'

const effectsKey='thaiciv-sound-effects'
let enabled=true
export const effectsEnabled=()=>enabled
const melodies={
  tap:[490],depart:[392,587],part:[523,659],splash:[330,440,262],
  stamp:[330,392,523],gold:[440,659,784,880],
  postcard:[392,494,587,784,988,1175],
  night:[523,784,988],sun:[392,523,659],lit:[659,988],
}
// Each cue layers short transients on a quieter resonant sound. Use the
// effects bus for every voice so muting even silences a chime mid-note.
const strikes={
  meow:[[0,485,817,.165,.05],[.095,834,445,.26,.056],[.31,984,1320,.18,.019]],
  gallop:[[0,159,58,.095,.135],[.013,690,111,.032,.034],[.09,125,51,.11,.102]],
  shuttle:[[0,990,408,.042,.039],[.02,443,331,.09,.054],[.063,710,369,.05,.033]],
  brush:[[0,341,668,.095,.027],[.026,540,1115,.075,.019],[.042,880,878,.13,.021]],
  wood:[[0,611,198,.058,.056],[.005,245,156,.14,.049]],
  pottery:[[0,653,637,.14,.044],[.004,1024,1024,.24,.023]],
  cloth:[[0,403,196,.105,.037],[.015,680,322,.093,.019]],
  fold:[[0,912,222,.048,.034],[.034,655,320,.051,.026]],
  whistle:[[0,724,1180,.16,.043],[.09,1180,1352,.26,.022]],
}
function drumSample(context, deep) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate*.57), context.sampleRate)
  const samples = buffer.getChannelData(0)
  const root = deep ? 79 : 105
  const modes = [[1,.62,16],[1.61,.24,21],[2.14,.12,36],[2.93,.09,54],[4.19,.035,94]]
  let smooth = 0
  for (let i=0; i<samples.length; i++) {
    const time = i/context.sampleRate
    const phase = 2*Math.PI*root*(time+.19*(1-Math.exp(-55*time))/55)
    const skin = modes.reduce((sum,[ratio,amp,decay]) =>
      sum+amp*Math.sin(phase*ratio)*Math.exp(-decay*time),0)
    const noise = Math.random()*2-1
    smooth += .28*(noise-smooth)
    const slap = .31*(noise-smooth)*Math.exp(-91*time)
    const attack = Math.min(1,time*760)
    samples[i] = Math.tanh((skin+slap)*1.13)*attack
  }
  return buffer
}

export function createCultureAudio(audio, buttons) {
  let language = 'en'
  let playing = false
  let intent = 0
  let context, master
  const switches=document.querySelectorAll('[data-game-effects]')
  try{enabled=localStorage.getItem(effectsKey)!=='off'}catch{}
  function engine(){
    const AudioEngine=window.AudioContext||window.webkitAudioContext
    if(!AudioEngine||!enabled)return
    context??=new AudioEngine()
    if(!master){master=context.createGain();master.connect(context.destination)}
    if(context.state!=='running')context.resume().catch(()=>{})
    return context
  }
  function voice(hz,to,start,duration,volume,type){
    const tone=context.createOscillator()
    const envelope=context.createGain()
    tone.type=type
    tone.frequency.setValueAtTime(hz,start)
    if(hz!==to)tone.frequency.exponentialRampToValueAtTime(to,start+duration)
    envelope.gain.setValueAtTime(.0001,start)
    envelope.gain.exponentialRampToValueAtTime(volume,start+Math.min(.009,duration*.14))
    envelope.gain.exponentialRampToValueAtTime(.0001,start+duration)
    tone.connect(envelope).connect(master)
    tone.start(start)
    tone.stop(start+duration+.006)
    tone.onended=()=>{tone.disconnect();envelope.disconnect()}
  }
  function play(name){
    if(!enabled||document.hidden||(!melodies[name]&&!strikes[name]))return
    try{
      if(!engine())return
      if(strikes[name]){
        for(const [delay,from,to,duration,level] of strikes[name])
          voice(from,to,context.currentTime+delay+.003,duration,level,name==='gallop'||name==='whistle'?'sine':'triangle')
        return
      }
      const tap=name==='tap',water=name==='splash'
      const duration=tap?.072:water?.14:.49
      for(const [index,hz] of melodies[name].entries()){
        const start=context.currentTime+.007+index*(water?.028:.082)
        voice(hz,hz*(water?1.5:tap?.5:1),start,duration,tap?.027:water?.044:.059,tap?'triangle':'sine')
        if(!water&&!tap)voice(hz*2.01,hz*2,start,.22,.012,'sine')
      }
    }catch{} // A silent device still gets the visual and text cues.
  }
  function toggleEffects(){
    enabled=!enabled
    if(master)master.gain.value=enabled?1:0
    try{localStorage.setItem(effectsKey,enabled?'on':'off')}catch{}
    if(enabled)play('part')
    else document.dispatchEvent(new Event('thaiciv:mute'))
    render()
  }
  for(const button of switches)button.addEventListener('click',toggleEffects)
  const drums = new Map()
  audio.volume = .32

  function render() {
    for(const button of switches){
      button.title=language==='th'?'เสียงเอฟเฟกต์':'Sound effects'
      button.setAttribute('aria-label',button.title)
      button.setAttribute('aria-pressed',String(enabled))
      button.innerHTML=icon(enabled?'sound':'muted')
    }
    const title = language==='th' ? 'เพลงประกอบ' : 'Background music'
    for (const button of buttons) {
      button.lang = language
      button.title = title
      button.setAttribute('aria-label',title)
      button.setAttribute('aria-pressed',String(playing))
      button.querySelector('span').textContent = language==='th' ? 'เพลง' : 'Music'
    }
  }

  async function toggle() {
    const request = ++intent
    playing = !playing
    render()
    if (!playing) {
      audio.pause()
      return
    }
    try {
      await audio.play()
    } catch {
      if (request!==intent) return
      playing = false
      render()
    }
  }

  for (const button of buttons) button.addEventListener('click',toggle)
  render()

  return {
    play,
    setLanguage(next) {
      language = next
      render()
    },
    strikeDrum(provinceId) {
      try {
        if(!engine())return
        const deep = provinceId==='52'
        if (!drums.has(deep)) drums.set(deep,drumSample(context,deep))
        const source = context.createBufferSource()
        const level = context.createGain()
        source.buffer = drums.get(deep)
        source.playbackRate.value = .98+Math.random()*.04
        level.gain.value = .50
        source.connect(level).connect(master)
        source.start()
        source.onended=()=>{source.disconnect();level.disconnect()}
      } catch {
        // The activity remains playable when the current device cannot play sound.
      }
    },
  }
}

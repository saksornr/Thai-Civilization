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
  let context
  const drums = new Map()
  audio.volume = .50

  function render() {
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
    setLanguage(next) {
      language = next
      render()
    },
    strikeDrum(provinceId) {
      const AudioEngine = window.AudioContext || window.webkitAudioContext
      if (!AudioEngine) return
      try {
        context ??= new AudioEngine()
        // Resume from the player's tap in browsers that gate audio behind a gesture.
        if (context.state!=='running') context.resume().catch(()=>{})
        const deep = provinceId==='52'
        if (!drums.has(deep)) drums.set(deep,drumSample(context,deep))
        const source = context.createBufferSource()
        const level = context.createGain()
        source.buffer = drums.get(deep)
        source.playbackRate.value = .98+Math.random()*.04
        level.gain.value = .50
        source.connect(level).connect(context.destination)
        source.start()
        source.onended=()=>{source.disconnect();level.disconnect()}
      } catch {
        // The activity remains playable when the current device cannot play sound.
      }
    },
  }
}

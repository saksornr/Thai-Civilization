// Original map miniatures informed by the provincial field references.
const gold = '#e4b65a'
const ivory = '#e9d9b9'
const stone = '#b89975'
const brick = '#ad6446'
const wood = '#86573d'
const red = '#a54d38'
const dark = '#50443e'
const green = '#658b65'
const water = '#4c9594'

function gable(m, x, y, z, width, depth, rise, color = red) {
  const a = x-width/2, b = x+width/2, front = z+depth/2, back = z-depth/2
  m.quad([a,y,front],[x,y+rise,front],[x,y+rise,back],[a,y,back],color)
  m.quad([x,y+rise,front],[b,y,front],[b,y,back],[x,y+rise,back],color)
  for (const end of [front,back]) {
    m.tri([a,y,end],[b,y,end],[x,y+rise,end],wood)
    m.beam([a,y,end],[x,y+rise,end],.055,.05,gold,4)
    m.beam([b,y,end],[x,y+rise,end],.055,.05,gold,4)
  }
}

function stairs(m, x, y, z, width, steps, color) {
  for (let step=0;step<steps;step++) {
    m.box(x,y,z-step*.26,width,.18*(step+1),.27,color)
  }
}

function hall(m, x, y, z, style) {
  const lanna = ['lanna-wat','shan-wat','cruciform-wat'].includes(style)
  const height = lanna ? .95 : 1.3
  m.box(x,y,z,3.7,.18,2.8,stone)
  m.box(x,y+.18,z,2.8,height,1.85,lanna?wood:ivory)
  for (const side of [-1,1]) {
    m.box(x+side*.89,y+.18,z+.945,.33,.73,.07,dark)
    m.box(x+side*1.35,y+.18,z+1,.09,height,.09,gold)
  }
  m.box(x,y+.18,z+.96,.39,.96,.06,dark)
  gable(m,x,y+height+.18,z,3.57,2.66,.83,lanna?'#7d4a39':red)
  if (lanna || style === 'gold-prang') {
    gable(m,x,y+height+.54,z-.27,2.7,2.13,.82)
    gable(m,x,y+height+.92,z-.42,1.9,1.55,.77)
  }
}

function stupa(m, x, y, z, style) {
  const finish = style === 'brick-stupa' ? brick :
    style === 'gold-stupa' || style === 'gold-prang' ? gold : ivory
  m.box(x,y,z,2.9,.27,2.9,stone)
  m.box(x,y+.27,z,2.5,.29,2.5,finish)
  if (style === 'tiered-stupa' || style === 'white-spire') {
    for (let tier=0;tier<6;tier++) {
      const span=2.42-tier*.36
      m.box(x,y+.55+tier*.41,z,span,.37,span,finish)
      m.box(x,y+.89+tier*.41,z,span+.11,.07,span+.11,gold)
    }
    m.profile(x,y+3,z,[[0,.31],[.29,.18],[1,.005]],gold,8)
    return
  }
  const rings = style === 'brick-stupa'
    ? [[0,1.25],[.23,1.25],[.26,1.12],[.6,1.12],[.64,.94],[1.05,.94],[1.08,.75],[1.44,.7],[1.48,.51],[1.85,.38],[2.14,.3],[2.47,.02]]
    : [[0,1.28],[.16,1.25],[.36,1.04],[.45,1.13],[.73,1.08],[1.24,.82],[1.79,.44],[1.85,.31],[2.03,.42],[2.11,.36],[2.22,.33],[2.61,.19],[3.32,.014]]
  m.profile(x,y+.56,z,rings,finish,style==='brick-stupa'?8:16)
}

function pointedArch(m, x, y, z, width, height, color) {
  const half=width/2
  const shoulder=y+height*.52
  const apex=y+height
  const profile = [[x-half,y,z],[x-half,shoulder,z],[x-half*.72,shoulder+height*.23,z],
    [x-half*.35,apex-height*.09,z],[x,apex,z],[x+half*.35,apex-height*.09,z],
    [x+half*.72,shoulder+height*.23,z],[x+half,shoulder,z],[x+half,y,z]]
  for(let n=1;n<profile.length-1;n++)m.tri(profile[0],profile[n],profile[n+1],color)
  for(let n=0;n<profile.length-1;n++){
    const a=profile[n], b=profile[n+1]
    m.beam(a,b,.045,.045,'#b78060',4)
  }
}

function brickMosque(m) {
  const walls='#a37055'
  m.box(0,.14,0,4.91,2.37,2.69,walls)
  m.box(0,.14,0,5.04,.17,2.83,'#b89975')
  const archX=[-1.22,0,1.22]
  for(const x of archX)pointedArch(m,x,.19,1.357,.98,1.83,'#3b2c24')
  for(const x of [-2.04,2.04])pointedArch(m,x,1.02,1.36,.45,.73,'#49342a')
  for(const x of [-1.82,-.61,.61,1.82])m.box(x,.17,1.345,.1,2.17,.13,'#96674f')
  for(let row=0;row<8;row++){
    const y=.37+row*.25
    for(const [x,span] of [[-2.14,.42],[-.61,.11],[.61,.11],[2.14,.42]])
      m.box(x,y,1.357,span,.026,.03,row%2?'#8b5e47':'#bd8a63')
  }
  for(const [x,width] of [[-1.81,.65],[-.7,1.56],[1.08,1.83],[2.19,.46]]){
    m.box(x,2.51,1.29,width,.17+(Math.abs(x)%1)*.13,.21,'#ab7b62')
  }
  for(let n=0;n<18;n++){
    const x=(n-8.5)*.29
    const post=n%4===0
    m.box(x,.04,1.94,post?.19:.07,post?.67:.48,.13,post?brick:ivory)
  }
  m.box(0,.45,1.94,5.36,.075,.13,ivory)
}

function southernPrecinct(m) {
  const plaster='#f0e9d2'
  m.box(0,0,-.15,4.9,.25,3.11,plaster)
  m.profile(0,.26,-.25,[[0,1.37],[.19,1.33],[.23,1.04],[.48,1.02],
    [.78,.88],[1.06,.63],[1.19,.45],[1.25,.34],[1.48,.34]],plaster,18)
  m.profile(0,1.73,-.25,[[0,.38],[.13,.36],[.15,.30],[.2,.33],
    [.36,.28],[.64,.2],[1.03,.11],[1.49,.01]],plaster,15)
  m.profile(0,3.13,-.25,[[0,.075],[.48,.006]],gold,8)
  for(const side of [-1,1]){
    m.place(side*2,.02,1.04,0,.43,()=>hall(m,0,0,0,'river-wat'))
    for(const z of [-1.09,.94])m.place(side*1.47,0,z,0,.34,()=>stupa(m,0,0,0,'white-stupa'))
  }
  m.box(0,.07,1.77,4.33,.45,.125,plaster)
  m.box(0,.39,1.77,4.44,.09,.16,gold)
}

function tower(m,x,z,height,color) {
  m.box(x,0,z,1.7,.38,1.65,stone)
  m.box(x,.38,z,1.33,height*.59,1.22,color)
  m.box(x,.38,z+.62,.48,height*.42,.1,dark)
  m.profile(x,height*.56,z,[[0,.99],[.19,.93],[.34,.88],[.53,.69],[.74,.61],[.9,.38],[1.1,.13],[1.2,.018]],color,8)
}

function house(m,x,z,style,palette) {
  const raised=style==='stilt-street'||style==='pottery-island'
  const arcade=style==='arcade-street'
  const floor=raised?.49:.04
  const walls=palette
  if(raised)for(const xOffset of [-.55,.55])for(const zOffset of [-.49,.49]) {
    m.box(x+xOffset,0,z+zOffset,.11,floor,.11,wood)
  }
  m.box(x,floor,z,1.39,1.35,1.33,walls)
  m.box(x,floor+.08,z+.67,.52,.87,.06,dark)
  for(const side of [-1,1]) {
    m.box(x+side*.48,floor+.92,z+.69,.25,.33,.06,arcade?'#40766f':ivory)
    if(arcade)m.box(x+side*.59,0,z+.92,.12,1.15,.12,ivory)
  }
  if(arcade){
    m.box(x,1.12,z+.75,1.4,.09,.51,ivory)
    m.box(x,1.27,z+.61,1.43,.16,.16,ivory)
  }
  gable(m,x,floor+1.35,z,1.57,1.58,.46)
}

const streetMaterials = {
  '12':['#88ada9','#aa7858','#9d663d','#887358'],
  '21':['#78573e','#af8a5e','#96634e','#b89d72'],
  '22':['#5d5643','#c6ac83','#67796e','#8b603e'],
  '42':['#967555','#805738','#a77c4f','#9c6245'],
  '52':['#674b3b','#c3a57f','#896040','#bbad81'],
  '75':['#466f55','#c9b484','#978354','#d8d3b5'],
  '81':['#a37448','#6f774c','#a98467','#897050'],
  '82':['#d2a95f','#cfa970','#e2c89a','#be9e78'],
  '83':['#dfb075','#eaa7a8','#97b4a3','#e8cc83'],
  '90':['#adaf9b','#caab86','#d1d3ba','#a69b80'],
  '92':['#b9bda4','#b2b59c','#e2cb9d','#99b1a1'],
}

export function buildProvincialLandmark(m, style, provinceId) {
  m.box(0,0,0,6,.13,4,stone)
  m.place(0,.13,0,0,1,()=>{
    if (provinceId==='14') {
      m.box(-.22,0,-.09,5.32,.21,3.13,brick)
      tower(m,-1.25,-.55,2.8,'#a97454')
      for(let i=0;i<6;i++){
        m.box(i*.55-1.39,.21,1.05,.54,.39+i%3*.26,.52,brick)
        m.box(i*.55-1.39,.21,-1.17,.54,.51+(i+1)%3*.17,.44,'#a47353')
      }
      stupa(m,1.35,.21,-.4,'brick-stupa')
    } else if (provinceId==='62') {
      for(const x of [-1.68,1.58]){
        m.box(x,0,-.19,1.5,.39,2.95,'#976d55')
        for(let n=0;n<5;n++)m.box(x,.39,-1.37+n*.55,.63,.3+(n%3)*.32,.29,'#9a6956')
      }
      m.place(0,0,-.71,0,.8,()=>stupa(m,0,0,0,'brick-stupa'))
    } else if (provinceId==='64') {
      m.box(0,0,1.09,5.63,.06,1.77,water)
      m.place(0,.05,-.29,0,.88,()=>stupa(m,0,0,0,'brick-stupa'))
      m.profile(0,2.63,-.29,[[0,.18],[.17,.31],[.43,.26],[.64,.02]],brick,12)
      for(const x of [-1.71,1.71]){
        m.box(x,.07,-.45,1.18,.29,1.22,brick)
        m.profile(x,.32,-.45,[[0,.5],[.25,.45],[.64,.19],[1.36,.02]],stone,8)
      }
    } else if (style==='triple-prang'||style==='prang'||style==='sandstone-sanctuary'||style==='gold-prang') {
      const finish=style==='sandstone-sanctuary'?'#987051':style==='gold-prang'?gold:brick
      const span=style==='triple-prang'?1.79:1.95
      const height=style==='brick-park'?1.9:3.7
      tower(m,0,-.42,height,finish)
      for(const side of [-1,1])tower(m,side*span,.02,height*.72,finish)
      stairs(m,0,0,1.86,1.25,4,stone)
    } else if (provinceId==='24') {
      // The riverside complex has a tall central spire above long white galleries.
      m.box(0,.03,0,5.69,.67,2.95,ivory)
      m.box(0,.7,-.1,2.7,1.18,2.2,'#e5ddcc')
      gable(m,0,1.88,-.1,2.82,2.46,.86,'#b7aa8d')
      for(const x of [-1.84,1.84]){
        gable(m,x,1.02,-.04,1.8,2.44,.62,'#bab19a')
        m.profile(x,1.43,-.33,[[0,.26],[.34,.21],[.89,.026]],ivory,8)
      }
      m.profile(0,1.98,-.21,[[0,.53],[.24,.49],[.52,.38],[.72,.29],[.98,.22],[1.26,.16],[1.62,.09],[2.1,.01]],ivory,10)
      m.profile(0,3.95,-.21,[[0,.12],[.4,.004]],gold,8)
      stairs(m,0,0,1.79,1.48,5,ivory)
    } else if (provinceId==='40') {
      // The photograph shows a square stack of gilded roofs rather than a bell-shaped chedi.
      m.box(0,.07,0,3.8,.69,3.6,ivory)
      for(let n=0;n<9;n++){
        const span=3.5-n*.36, y=.71+n*.34
        m.box(0,y,0,span,.25,span,n%2?red:'#7b4635')
        m.profile(0,y+.25,0,[[0,span*.78],[.1,span*.78],[.27,span*.58]],gold,4,Math.PI/4)
      }
      m.profile(0,3.91,0,[[0,.22],[.32,.16],[.68,.01]],gold,8)
    } else if (provinceId==='50') {
      const weathered='#a3654d'
      for(let n=0;n<7;n++){
        const span=4.38-n*.41
        m.box(0,n*.38,0,span,.37,span,n%3?weathered:brick)
      }
      for(const x of [-1.39,1.39]){
        m.box(x,.83,1.73,.46,.58,.39,stone)
        m.beam([x,1.16,1.92],[x,.85,2.08],.1,.062,stone,6)
      }
      stairs(m,0,0,2.28,1,8,stone)
    } else if (style==='southern-stupa') {
      southernPrecinct(m)
    } else if (style.endsWith('stupa')||style==='white-spire') {
      stupa(m,.35,0,-.26,style)
      m.place(-1.65,.02,1.16,Math.PI/2,.52,()=>hall(m,0,0,0,'river-wat'))
    } else if (style.endsWith('-wat')||style==='coastal-shrine'||style==='pillar-shrine'||style==='hill-palace') {
      const hill=style==='hill-wat'||style==='hill-palace'
      if(hill){
        m.profile(0,0,0,[[0,2.65],[.5,2.51],[.94,1.88],[1.12,1.48]],'#908760',10)
        stairs(m,0,0,2.25,1.15,6,ivory)
        m.place(0,1.11,-.25,0,.77,()=>hall(m,0,0,0,style))
      }else if(style==='cruciform-wat'){
        hall(m,0,0,0,style)
        m.place(0,0,0,Math.PI/2,1,()=>hall(m,0,0,0,style))
      }else{
        hall(m,-.47,0,.2,style)
        if(style==='reclining-wat'){
          m.box(1.55,.1,.79,1.67,.22,.48,stone)
          m.beam([.93,.44,.8],[2.21,.44,.8],.21,.14,gold,8)
          m.profile(.86,.39,.8,[[0,.12],[.22,.23],[.37,.15]],gold,9)
        }else if(style==='shan-wat')stupa(m,1.9,0,-.5,'white-stupa')
        else if(style==='isan-wat'||style==='river-wat')m.place(2,.02,-.76,0,.46,()=>stupa(m,0,0,0,'gold-stupa'))
      }
    } else if (provinceId==='95') {
      m.box(0,.1,0,3.91,1.79,2.69,ivory)
      for(const x of [-1.13,0,1.13])pointedArch(m,x,.7,1.36,.63,1,dark)
      m.profile(0,1.88,-.26,[[0,1.05],[.28,1.06],[.53,.87],[.78,.48],[1,.022]],'#438379',16)
      m.profile(2.3,.14,-.67,[[0,.39],[2.74,.28],[2.85,.42],[3.06,.31],[3.38,.11],[3.59,.01]],ivory,12)
      stairs(m,0,.1,1.89,2.05,6,stone)
    } else if (style==='brick-mosque') {
      brickMosque(m)
    } else if (style==='domed-mosque') {
      m.box(0,.14,0,3.6,1.6,2.62,ivory)
      for(const x of [-1.14,0,1.14])pointedArch(m,x,.27,1.32,.57,1.24,dark)
      m.profile(0,1.72,0,[[0,1.04],[.28,1.06],[.52,.86],[.78,.47],[.97,.04]],'#368575',14)
      for(const x of [-2.04,2.04])m.profile(x,0,-.8,[[0,.29],[2.68,.23],[2.76,.33],[3.03,.16],[3.3,0]],ivory,10)
    } else if (style.endsWith('bridge')) {
      m.box(0,.06,0,5.97,.04,1.4,water)
      for(const x of [-2.52,0,2.52]) m.box(x,.05,0,.26,1.33,.85,style==='rail-bridge'?stone:red)
      m.box(0,.58,0,5.89,.18,.84,dark)
      for(const edge of [-.45,.45]){
        m.box(0,1.1,edge,5.7,.07,.07,style==='rail-bridge'?dark:red)
        for(let n=0;n<6;n++){
          const x=-2.54+n*.86
          m.beam([x,.73,edge],[x+.76,1.13,edge],.045,.047,dark,4)
        }
        if(style==='suspension-bridge'){
          const cable=x=>[x,.86+.082*x*x,edge]
          for(let span=0;span<8;span++){
            const x=-2.72+span*.68
            m.beam(cable(x),cable(x+.68),.045,.045,ivory,5)
            m.beam([x,.73,edge],cable(x),.022,.022,ivory,4)
          }
        }
      }
    } else if (['seated-buddha','standing-buddha','monument','city-gate'].includes(style)) {
      m.box(0,0,0,2.25,.42,1.86,ivory)
      m.box(0,.42,0,1.7,.21,1.36,brick)
      if(style==='city-gate')for(const x of [-1.93,1.93]){
        m.box(x,.06,.02,1.6,1.62,1.82,ivory)
        gable(m,x,1.67,.02,1.8,2,.85)
      }
      const seated=style==='seated-buddha'||provinceId==='37'
      const standing=style==='standing-buddha'
      const finish=provinceId==='37'?'#bba47d':seated||standing?gold:'#63736b'
      const body=seated?1.28:1.85
      m.profile(0,.63,0,[[0,seated?1.17:.38],[.24,seated?1.15:.36],[.57,.52],[body,.39]],finish,12)
      m.profile(0,.63+body,0,[[0,.21],[.23,.36],[.51,.31],[.65,.12],[.86,0]],finish,12)
      for(const side of [-1,1])m.beam([side*.3,body+.52,.07],[side*(seated?.56:.42),seated?1.18:.91,.24],.14,.1,finish,8)
    } else if (['wood-street','arcade-street','stilt-street','pottery-island','cathedral-street','rail-market','teak-mansion','mansion'].includes(style)){
      const colors=streetMaterials[provinceId] || ['#e4bc8a','#90ad9e','#d6a599','#ead8aa']
      if(style==='cathedral-street'){
        // The Tha Rae photograph shows a tall prow-like corner and slender ribs.
        const plaster='#ece4cc', rib='#ffefd3'
        m.box(0,.11,0,4.22,.36,2.85,stone)
        m.box(0,.45,-.48,3.45,1.41,1.96,plaster)
        for(const side of [-1,1]){
          const x=side*1.5
          m.box(x,.45,.13,1.29,1.3,1.82,plaster)
          pointedArch(m,x,.65,1.05,.56,.82,dark)
          m.quad([0,.47,1.72],[x,.47,-.62],[x,2.35,-.62],[0,3.63,1.72],plaster)
          for(let n=0;n<7;n++){
            const t=n/7, px=x*t+side*.055, pz=1.72-t*2.34, high=3.63-t*1.28
            m.beam([px,.48,pz],[px,high,pz],.044,.057,rib,4)
          }
          m.beam([0,3.61,1.72],[x,2.35,-.62],.078,.075,rib,5)
        }
        m.beam([0,3.61,1.72],[0,4.35,1.72],.045,.036,gold,5)
        m.beam([-.29,4.13,1.72],[.29,4.13,1.72],.041,.041,gold,5)
      }else if(style.endsWith('mansion')){
        const finish=provinceId==='91'?'#d9dfcf':provinceId==='85'?'#8c654b':'#be847e'
        m.box(0,.12,0,4.1,1.73,2.63,finish)
        for(const x of [-1.54,-.77,0,.77,1.54])m.box(x,.66,1.34,.28,.82,.07,dark)
        gable(m,0,1.85,0,4.45,2.95,.83)
        if(provinceId==='91'){
          m.box(0,.16,1.34,1.26,1.79,.32,'#cad6c7')
          pointedArch(m,0,.17,1.51,.79,.97,dark)
          gable(m,0,1.9,.76,1.71,1.61,.65,'#80a293')
        }else if(provinceId==='54'){
          for(let n=0;n<12;n++){
            const x=(n-5.5)*.31
            m.tri([x-.12,1.71,1.57],[x+.12,1.71,1.57],[x,1.48,1.57],ivory)
          }
          m.box(0,.69,1.5,3.85,.073,.62,'#e7bb9c')
        }
        stairs(m,0,.03,2,1.23,4,ivory)
      }else{
        for(let n=0;n<4;n++){
          const x=-2.18+n*1.45
          const scale=provinceId==='90'&&n===0?.83:1
          m.place(x,0,-.55+(n%2)*.09,0,scale,()=>house(m,0,0,style,colors[n]))
          if(['21','52','92'].includes(provinceId)){
            m.quad([x-.67,1.12,.09],[x+.67,1.12,.09],[x+.67,.83,.64],[x-.67,.83,.64],
              provinceId==='52'?'#ad663d':'#678174')
          }
        }
        if(provinceId==='83'){
          m.box(1.17,.68,-.68,.6,2,.58,'#daa46a')
          m.beam([1.17,2.29,-.39],[1.17,2.29,-.32],.2,.2,ivory,12)
          gable(m,1.17,2.67,-.68,.7,.71,.38,red)
        }
        if(provinceId==='81')m.box(0,.05,1.08,5.74,.095,.69,'#558f85')
        if(style==='rail-market'){
          for(const z of [1.05,1.53])m.box(0,.035,z,5.9,.09,.065,dark)
          for(let n=0;n<11;n++)m.box(n*.51-2.55,0,1.29,.12,.04,.72,wood)
        }
      }
    } else if (['civic-park','bird-park','twin-ponds','lake-pavilion','river-walk','fishing-port','mekong-market'].includes(style)) {
      const paired=style==='twin-ponds'
      m.profile(paired?-1.46:.45,.015,.08,[[0,paired?1.13:1.73],[.045,paired?1.13:1.73]],water,16)
      if(paired)m.profile(1.46,.014,.08,[[0,1.12],[.045,1.12]],water,16)
      else if(style==='lake-pavilion')m.place(-1.32,.03,.22,0,.64,()=>hall(m,0,0,0,'river-wat'))
      else if(style==='bird-park')for(const s of [-1,1]){
        m.beam([s*.91,.12,.36],[s*.98,.56,.36],.045,.041,gold,5)
        m.beam([s*1.27,.53,.36],[s*.88,.63,.36],.13,.1,ivory,6)
      }
      else for(const x of [-2.1,-.7,.7,2.1]){
        m.box(x,.05,1.6,.11,.64,.12,wood)
        m.box(x,.62,1.6,.32,.22,.27,ivory)
      }
    } else if (style==='archaeology') {
      m.box(-.75,0,-.37,3.3,.24,2.68,brick)
      m.box(-.75,.24,-.37,2.76,.19,2.11,brick)
      m.box(-.75,.43,-.37,1.89,.19,1.48,stone)
      m.profile(1.43,.025,.59,[[0,.87],[.045,.87]],water,12)
    } else {
      for(let n=0;n<3;n++)house(m,(n-1)*1.75,-.47,'wood-street',wood)
      if(style==='elephant-village'){
        m.beam([.65,.72,1.17],[1.45,.79,1.17],.35,.3,'#79756f',10)
        for(const x of [.74,1.35])for(const z of [.98,1.33])m.box(x,.02,z,.16,.69,.18,'#79756f')
        m.beam([1.49,.82,1.17],[1.86,.4,1.17],.16,.08,'#79756f',7)
      }
    }
  })
}

export function buildProvincialProp(m, kind, pose, dyes) {
  switch(kind) {
    case 'cloth':
      for(const side of [-1,1])m.box(.78*side,0,0,.05,1.37,.05,wood)
      if(dyes){
        m.box(0,1.23,0,1.69,.065,.08,gold)
        for(const [i,color] of dyes.entries()){
          const y=1.24-i*.232,z=pose*.024+i*.018
          m.quad([-.76,y,z],[.76,y,z],[.76,y-.232,z+.018],[-.76,y-.232,z+.018],color)
          m.box(0,y-.022,z+.01,1.5,.016,.014,ivory)
          for(const x of [-.54,-.27,0,.27,.54]){
            m.quad([x,y-.055,z+.02],[x+.061,y-.12,z+.023],
              [x,y-.19,z+.028],[x-.061,y-.12,z+.023],gold)
          }
        }
        for(let n=-5;n<=5;n++)m.box(n*.136,.205,pose*.024+.07,.037,.125,.025,ivory)
        break
      }
      m.quad([-.81,1.22,0],[.81,1.22,0],[.81,.91,.07],[0,.85,pose*.04],red)
      m.quad([-.81,1.22,0],[0,.85,pose*.04],[-.81,.9,.07],[-.84,.91,0],gold)
      break
    case 'sun-gate':
      m.box(0,.05,0,2.08,.18,.9,stone)
      for(const x of [-.64,.64])m.box(x,.22,0,.42,1.62,.51,brick)
      m.box(0,1.82,0,1.93,.29,.66,brick)
      m.profile(0,2.09,0,[[0,.79],[.24,.61],[.44,.42],[.71,.12]],brick,8)
      break
    case 'sunrise':
      m.beam([0,.45,-.09],[0,.45,.09],.37,.37,'#f5ce68',16)
      break
    case 'dove-cage':
      m.profile(0,.02,0,[[0,.35],[.06,.38]],wood,12)
      for(let n=0;n<12;n++){
        const a=n*Math.PI/6
        m.beam([Math.sin(a)*.32,.07,Math.cos(a)*.32],[Math.sin(a)*.32,.78,Math.cos(a)*.32],
          .022,.019,gold,4)
        m.beam([Math.sin(a)*.32,.78,Math.cos(a)*.32],[0,1.02,0],.022,.019,gold,4)
      }
      m.beam([-.14,.36,.02],[.11,.36,0],.10,.09,'#8b9390',7)
      break
    case 'salak-tower':
      for(let n=0;n<6;n++){
        const y=.15+n*.19, span=.52-n*.076
        m.profile(0,y,0,[[0,span],[.075,span],[.18,span*.58]],n%3===0?red:n%3===1?gold:green,8)
        for(const x of [-span,span])m.beam([x,y+.1,.18],[x,y-.035,.18],.036,.02,ivory,5)
      }
      m.profile(0,1.25,0,[[0,.11],[.36,.018]],gold,7)
      break
    case 'drum':
      m.profile(0,.15,0,[[0,.19],[.11,.28],[.5,.32],[.78,.42],[.84,.41]],wood,12)
      m.profile(0,.98,0,[[0,.41],[.041,.41]],ivory,12)
      m.beam([-.56,.88,.16],[-.2,1.18+pose*.12,.08],.043,.052,gold,5)
      break
    case 'star':
      m.box(0,0,0,.06,1.8,.07,wood)
      for(let n=0;n<5;n++){
        const a=n*Math.PI*2/5, d=Math.PI/5
        const tip=[Math.sin(a)*.81,1.6+Math.cos(a)*.81,.07]
        const left=[Math.sin(a-d)*.33,1.6+Math.cos(a-d)*.33,.05]
        const right=[Math.sin(a+d)*.33,1.6+Math.cos(a+d)*.33,.05]
        const center=[0,1.6,.24]
        m.tri(center,left,tip,dyes?.[n]??gold)
        m.tri(center,tip,right,dyes?.[n]??ivory)
        m.beam(tip,right,.015,.02,gold,4)
        m.beam(tip,left,.015,.02,gold,4)
        m.beam(center,tip,.019,.007,ivory,4)
      }
      break
    case 'lotus':
      m.profile(0,.03,0,[[0,.22],[.15,.29],[.2,.25]],green,8)
      m.profile(0,.19,0,[[0,.15],[.15,.32],[.26,.14],[.31,.025]],'#d5879b',8)
      break
    case 'offering':
      m.profile(0,.06,0,[[0,.15],[.13,.12],[.22,.4],[.25,.42]],gold,10)
      for(const x of [-.21,0,.21])m.profile(x,.32,0,[[0,.11],[.11,.13],[.16,.031]],x?'#e68950':'#cb4960',7)
      break
    case 'bird':
      m.beam([-.37,.56,0],[.33,.61,.01],.15,.19,'#cda464',8)
      m.beam([.23,.59,0],[.41,.87,0],.105,.071,gold,6)
      m.beam([.41,.87,0],[.58,.85,0],.077,.006,red,6)
      for(const z of [-.12,.12])m.beam([0,.58,z],[-.06,.08,z],.032,.024,wood,5)
      break
    case 'loom':
      m.box(0,.12,0,1.08,.14,.67,wood)
      for(const x of [-.49,.49])for(const z of [-.29,.29])m.box(x,0,z,.09,1.05,.09,wood)
      m.box(0,.95,0,1.02,.08,.59,wood)
      if(dyes){
        for(const [i,color] of dyes.entries()){
          const y=.94-i*.0975,z=-.19+i*.1075
          m.quad([-.45,y,z],[.45,y,z],[.45,y-.0975,z+.1075],[-.45,y-.0975,z+.1075],color)
          m.box(0,.73-i*.142,.344,.88,.144,.032,color)
          m.box(0,.85-i*.142,.363,.88,.012,.01,gold)
          for(let j=-2;j<=2;j++)m.box(j*.154,.785-i*.142,.363,.046,.046,.013,ivory)
        }
      }else m.quad([-.45,.94,-.19],[.45,.94,-.19],[.45,.55,.24],[-.45,.55,.24],'#a65070')
      for(const x of [-.34,-.14,.08,.31])m.beam([x,.945,-.19],[x,.55,.24],.015,.015,ivory,4)
      break
    case 'basket':
      m.profile(0,0,0,[[0,.18],[.13,.23],[.33,.27],[.43,.24]],'#c59d6b',10)
      for(const y of [.09,.19,.29,.4])m.profile(0,y,0,[[0,.18+y*.24],[.025,.18+y*.24]],wood,10)
      break
    case 'candle-tower':
      m.profile(0,0,0,[[0,.3],[.18,.42],[.26,.36],[.33,.45],[.41,.33],[.56,.35],[.63,.23],
        [1.08,.18],[1.38,.1],[1.49,.01]],gold,8)
      break
    default:
      throw new Error('Unknown provincial prop ' + kind)
  }
}

export function buildProvincialDetail(m, key) {
  const bowl = (x=0,z=0,color=gold) => m.profile(x,.13,z,[[0,.17],[.1,.25],[.22,.34],[.27,.32]],color,10)
  const loaf = (x,y,z,color,r=.13) => m.profile(x,y,z,[[0,r*.72],[r*.68,r],[r*1.35,r*.83],[r*1.75,.02]],color,8)
  const pointed = (x=0,z=0,finish=ivory) => {
    m.box(x,0,z,1.36,.16,1.16,stone)
    m.profile(x,.16,z,[[0,.52],[.16,.49],[.24,.39],[.63,.31],[.75,.16],[.88,.21],[1.08,.1],[1.52,.006]],finish,12)
  }
  const platform = (w=1.42,d=.94,f=stone) => m.box(0,0,0,w,.16,d,f)
  const posts = (w=1.3,y=1.02) => {
    for(const x of [-w/2,w/2])m.box(x,0,0,.1,y,.11,wood)
  }
  if(key==='cross'||key==='ribs'){
    platform(1.35,1.08)
    if(key==='cross'){
      m.box(0,.16,0,.088,1.46,.09,gold)
      m.box(0,1.19,0,.76,.078,.09,gold)
    }else{
      m.box(0,.14,.1,.96,1.18,.15,ivory)
      for(let n=0;n<5;n++)m.box((n-2)*.19,.14,.23,.052,1.21+n*.03,.11,'#faf0d7')
    }
    return
  }
  if(key==='dome'){
    platform()
    m.box(0,.17,0,1.08,.47,.88,ivory)
    m.profile(0,.63,0,[[0,.49],[.14,.48],[.32,.35],[.45,.01]],'#4b8c77',12)
    return
  }
  if(['white-chedi','lotus-chedi','gold-chedi','ochre-chedi','spire','brick-tower','twin-towers','tier'].includes(key)){
    const finish = {'brick-tower':brick,'ochre-chedi':'#c47f49','gold-chedi':gold,spire:gold}[key] || ivory
    if(key==='twin-towers'){pointed(-.51,0);pointed(.51,0)}
    else if(key==='tier')for(let i=0;i<5;i++)gable(m,0,.18+i*.24,0,1.48-i*.19,1.11-i*.12,.39,red)
    else pointed(0,0,finish)
    return
  }
  if(['arch','brick-arch','gate','city-wall','ruin','sandstone','clock','stone-marker','bridge-arch'].includes(key)){
    const finish=key==='arch'?ivory:key==='bridge-arch'?dark:key==='sandstone'?stone:brick
    platform(1.52,1.16)
    if(['clock','stone-marker','sandstone'].includes(key)){
      m.box(0,.16,0,.7,key==='clock'?1.49:.83,.46,finish)
      if(key==='clock'){
        m.profile(0,1.65,0,[[0,.43],[.4,.01]],red,8)
        m.beam([0,1.26,.22],[0,1.26,.255],.23,.23,ivory,12)
        m.beam([0,1.26,.26],[.13,1.36,.26],.021,.02,dark,4)
      }
    }else if(['ruin','city-wall'].includes(key)){
      for(let i=0;i<5;i++)for(let j=0;j<4-i%3;j++)
        m.box(i*.27-.54,.16+j*.18,-.06,.26,.175,.58,i%3===0?stone:finish)
    }else{
      for(const x of [-.48,.48])m.box(x,.16,0,.31,.92,.41,finish)
      m.beam([-.48,1.05,0],[0,1.4,0],.13,.15,finish,7)
      m.beam([0,1.4,0],[.48,1.05,0],.15,.13,finish,7)
    }
    return
  }
  if(['pavilion','shelter','gallery','gable','stilt-house','pillar','frame','awning','balcony','shutters','sign','filigree'].includes(key)){
    const high=key==='stilt-house'?.66:.18
    platform()
    posts(1.15,high+.68)
    if(key==='sign'||key==='shutters'||key==='filigree'||key==='balcony'){
      m.box(0,.48,-.04,1.23,.52,.17,key==='shutters'?'#50928c':wood)
      for(let n=0;n<6;n++)m.box((n-2.5)*.19,.49,.055,.055,.48,.038,ivory)
      m.box(0,1.02,-.02,1.37,.1,.26,stone)
    }else if(key==='awning'){
      m.quad([-.73,.98,-.4],[.73,.98,-.4],[.73,.73,.51],[-.73,.73,.51],'#48917c')
    }else{
      if(key==='stilt-house')m.box(0,high,0,1.1,.48,.73,wood)
      if(key==='pillar')m.profile(0,.18,0,[[0,.24],[.55,.16],[.78,.07]],gold,8)
      if(key==='frame')m.box(0,.83,0,1.18,.08,.14,wood)
      else gable(m,0,high+.61,0,1.58,1.11,.51,red)
    }
    return
  }
  if(['steps','stairs','causeway','terrace','plinth','rail','cable','pole','table'].includes(key)){
    platform(1.45,1.27)
    if(['steps','stairs','causeway','terrace'].includes(key)){
      stairs(m,0,.1,.52,1.26,key==='stairs'?5:3,stone)
    }else if(key==='plinth'){
      m.box(0,.16,0,1.16,.27,.94,ivory)
      m.box(0,.43,0,.72,.23,.64,stone)
    }else if(key==='rail'||key==='cable'){
      posts(1.31,key==='cable'?1.29:.52)
      m.box(0,.37,0,1.5,.055,.09,dark)
      if(key==='cable'){
        m.beam([-.66,1.27,0],[0,.55,0],.041,.037,ivory,5)
        m.beam([0,.55,0],[.66,1.27,0],.038,.04,ivory,5)
      }
    }else if(key==='table'){posts(1.1,.6);m.box(0,.57,0,1.59,.17,1.05,red)}
    else{posts(1.15,1.47);m.box(0,1.39,0,1.24,.08,.09,wood)}
    return
  }
  if(key==='dragon'){
    const spine = n=>[(n-4)*.31,.62+Math.sin(n*.93)*.23,Math.sin(n*.56)*.13]
    for(let n=0;n<8;n++){
      m.beam(spine(n),spine(n+1),.088+n*.008,.11+n*.006,n%2?gold:red,8)
      const [x,y,z]=spine(n)
      m.tri([x-.11,y+.1,z],[x+.06,y+.28,z],[x+.17,y+.1,z],gold)
      if(n%2===0)m.box(x,0,z,.045,y-.084,.05,wood)
    }
    const [x,y,z]=spine(8)
    m.beam([x-.1,y,z],[x+.44,y+.06,z],.21,.082,red,8)
    for(const side of [-1,1]){
      m.beam([x,y+.12,z+side*.09],[x-.13,y+.42,z+side*.16],.062,.008,gold,6)
      loaf(x+.14,y+.02,z+side*.17,ivory,.052)
    }
    return
  }
  if(['bronze','reclining','headrest','macaque','swan','eagle','fish'].includes(key)){
    const finish = {bronze:'#817d57',reclining:gold,headrest:gold,macaque:'#a48462',swan:ivory,eagle:'#926e4e',dragon:'#c16140',fish:'#789f9b'}[key]
    platform(1.55,1.04)
    if(key==='bronze'||key==='macaque'){
      m.profile(0,.16,0,[[0,.44],[.15,.41],[.62,.2],[.96,.18]],finish,12)
      loaf(0,1,0,finish,.25)
      for(const side of [-1,1])m.beam([side*.15,.93,0],[side*.32,.48,.1],.085,.072,finish,7)
      return
    }
    m.beam([-.58,.37,0],[.48,.4,0],.16,.24,finish,9)
    if(key==='fish')m.tri([-.48,.43,0],[-.86,.68,0],[-.86,.2,0],finish)
    else if(key==='reclining'||key==='headrest'){
      loaf(.59,.29,0,finish,.21)
      m.box(.58,.17,.02,.43,.13,.4,red)
    }else{
      m.beam([.4,.44,0],[.52,.89,0],.12,.09,finish,8)
      m.beam([.51,.9,0],[.71,.87,0],.095,.018,gold,7)
      if(key==='eagle')for(const side of [-1,1])
        m.tri([-.51,.45,0],[.35,.55,0],[.12,.75,side*.66],finish)
    }
    return
  }
  if(['hill','trees','palm','beds','paired-pools'].includes(key)){
    platform(1.58,1.13,'#718466')
    if(key==='hill'){
      m.profile(0,.14,0,[[0,.72],[.44,.68],[.57,.49],[.91,.4],[1.13,.22],[1.21,.04]],'#7f8571',9)
    }else if(key==='paired-pools'){
      for(const x of [-.39,.39])m.profile(x,.195,0,[[0,.31],[.033,.31]],water,12)
    }else if(key==='beds'){
      for(const x of [-.48,0,.48])for(const z of [-.26,.26])loaf(x,.17,z,x===0?gold:'#bb6f8c',.16)
    }else{
      for(const x of [-.49,.02,.47]){
        m.beam([x,.13,0],[x,.82,0],.064,.055,wood,5)
        if(key==='palm')for(const side of [-1,1])m.tri([x,.93,0],[x+side*.39,.72,-.24],[x+side*.34,.72,.25],green)
        else loaf(x,.68,0,green,.31)
      }
    }
    return
  }
  if(key==='rooster-bowl'){
    platform(1.45,1.35,wood)
    m.profile(0,.18,0,[[0,.24],[.09,.3],[.22,.48],[.38,.59],[.43,.59],[.43,.54],[.32,.5],[.13,.22]],ivory,20)
    const front=.51
    m.tri([-.16,.4,front],[-.04,.49,front],[.16,.4,front],red)
    m.tri([-.04,.49,front],[.071,.55,.57],[.10,.43,front],red)
    m.tri([.09,.45,front],[.24,.54,.57],[.3,.48,.56],dark)
    return
  }
  if(['bowl','mortar','coconut','rice','dye','eggs','fruit','wax','paint','flowers','incense','tribute'].includes(key)){
    const base=key==='dye'?'#445886':key==='mortar'?'#797679':key==='coconut'?wood:gold
    bowl(0,0,base)
    if(key==='incense'||key==='tribute'){
      for(const x of [-.14,0,.14])m.beam([x,.33,0],[x,.96,.08],.021,.017,red,4)
    }else if(key==='flowers'){
      for(const x of [-.16,0,.16]){
        m.beam([x,.32,0],[x,.65,.14],.026,.017,green,4)
        loaf(x,.59,.14,'#d992ab')
      }
    }else{
      const color={eggs:ivory,rice:'#ffe7a8',fruit:'#c4643b',coconut:'#f0ddb7',dye:'#4b548c',wax:gold,paint:'#ac4858'}[key] || stone
      for(const x of [-.15,0,.15])loaf(x,.31,.08,color,.11)
    }
    return
  }
  if(['paddle','bamboo','straw','timber','yarn'].includes(key)){
    platform()
    for(let n=0;n<4;n++){
      const z=(n-1.5)*.18, color=key==='yarn'?[red,ivory,'#4a607e',gold][n]:key==='bamboo'?green:wood
      m.beam([-.69,.24,z],[.68,.41,z],key==='paddle'?.037:.071,.053,color,6)
      if(key==='paddle')m.beam([.28,.37,z],[.67,.40,z],.08,.09,color,6)
    }
    return
  }
  if(['mat','leaf','hide','mosaic','mural','brocade','hat','parasol','fireworks'].includes(key)){
    const high=['mosaic','mural','hide','brocade'].includes(key)
    platform()
    if(high){
      posts(1.2,1.21)
      m.box(0,.35,0,1.26,.8,.12,key==='hide'?'#c58b68':key==='brocade'?'#9c4054':wood)
      for(let i=0;i<5;i++)for(let j=0;j<3;j++)
        m.box((i-2)*.2,.48+j*.19,.068,.115,.10,.025,[gold,ivory,red,green][(i+j)%4])
    }else if(key==='parasol'||key==='hat'){
      m.beam([0,0,0],[0,.94,0],.04,.04,wood,5)
      m.profile(0,key==='hat'?.44:.83,0,[[0,.61],[.09,.53],[.42,.04]],key==='hat'?gold:red,12)
    }else if(key==='fireworks'){
      for(let j=0;j<9;j++){
        const a=j*Math.PI*2/9
        m.beam([0,.89,0],[Math.sin(a)*.71,.89+Math.cos(a)*.71,.042],.019,.041,j%2?gold:red,5)
      }
    }else{
      m.box(0,.2,0,1.17,.065,.73,key==='leaf'?green:gold)
      for(let n=0;n<5;n++)m.box((n-2)*.23,.266,0,.033,.023,.72,wood)
    }
    return
  }
  throw new Error('Unknown provincial scene detail: ' + key)
}

import { palettes } from './mastery.js'

// Illustrated local souvenirs. One instance may appear both in a closed
// journal and the active game, so the SVG paint servers need distinct IDs.
const scene=`<svg aria-hidden="true" class="tc-print" viewBox="0 0 260 228" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="tc-day" x2="0" y2="1"><stop stop-color="#86b7b3"/><stop offset=".72" stop-color="#f6dfae"/></linearGradient>
    <linearGradient id="tc-evening" x2=".3" y2="1"><stop stop-color="#153f4c"/><stop offset="1" stop-color="#327465"/></linearGradient>
    <pattern id="tc-straw" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path fill="none" stroke="#fff2b9" stroke-width="1.7" opacity=".38" d="M1 0v13M0 5h13"/></pattern>
    <path id="tc-cap" d="M67 38Q128 21 193 38L173 91Q127 102 87 91Z"/>
    <g id="tc-palm">
      <path d="M0 38Q4 18 0 0" stroke="#37594b" fill="none" stroke-width="3"/>
      <path d="M0 1Q-13-9-23 7Q-10 2 0 3Q-11 6-9 19L1 4Q10 5 17 14Q15 3 4 1Q14-3 21 1Q14-10 2-2Q1-13-12-13Z" fill="#28584b"/>
    </g>
    <g id="tc-star" fill="#ffe7a0"><path d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9"/></g>
  </defs>
  <g class="tc-race">
    <path fill="url(#tc-day)" d="M0 0h260v228H0z"/>
    <circle cx="167" cy="64" r="38" fill="#fff0ba"/>
    <path fill="#f8f0cc" opacity=".83" d="M-8 40h32q4-10 15-7 14-16 29 0 14 0 19 7h26l-28 2H0m127 12h44q10-9 17-5 13-22 34 1l46 4Z"/>
    <path fill="#8aaba0" d="M0 113L29 78 61 93 106 68 145 87 165 80 209 99 237 77 260 88V128H0"/>
    <path fill="#4d796c" d="M0 93L43 107 95 94 122 101 168 91 190 97 233 87 260 85V138H0"/>
    <path fill="#ecbc77" d="M35 106h60v27H35zM164 111h42v22h-42z"/>
    <path fill="#a34d35" d="M23 108l19-17h40l19 17zm134 4 12-13h27l15 13z"/>
    <path fill="#356255" d="M0 120Q18 104 49 123Q73 110 130 121Q190 117 230 109L260 105V143H0Z"/>
    <use href="#tc-palm" transform="translate(21 59) scale(1.7)"/><use href="#tc-palm" transform="translate(49 84) scale(-.8 .8)"/><use href="#tc-palm" transform="translate(252 68) scale(1.55)"/>
    <path fill="#ce8250" d="M0 129L260 116v112H0Z"/>
    <path stroke="#ffdc9d" fill="none" stroke-width="2.8" d="M0 146L260 131M0 212L260 181"/>
    <path fill="#9f5b3c" d="M0 218l260-29v39H0Z"/>
    <path stroke="#67482c" stroke-width="4" d="M220 157V35"/>
    <path class="tc-flag" d="M219 38c-23-13-30 9-51 1l12 12-9 11c17 8 32-14 48-2z"/>
    <circle fill="#ffda83" stroke="#805133" stroke-width="1.5" cx="220" cy="34" r="4"/>
    <path fill="none" stroke="#4d3d32" stroke-width="2" d="M-5 5Q128 40 265 6"/>
    <path fill="#b55136" d="M28 12l14 3-9 14zM96 21l13 1-7 15zM169 22l13-1-6 15zM232 13l14-3-4 15z"/>
    <path fill="#ffdd84" d="M61 18l14 2-9 15zM132 23l14-.4-7 16zM201 18l14-2-5 17z"/>
    <ellipse fill="#754730" opacity=".48" cx="123" cy="177" rx="77" ry="7"/>
    <g fill="#f6c886"><path d="M-5 184Q10 169 29 174Q9 156 40 158L94 176Q63 190 0 195Z"/><circle cx="40" cy="148" r="4"/><circle cx="24" cy="143" r="2"/><circle cx="15" cy="152" r="5"/></g>
    <g stroke-linecap="round" stroke-linejoin="round">
      <path fill="none" stroke="#2c3539" stroke-width="9" d="M93 135L69 150 40 151M139 138l-4 20 13 14"/>
      <path d="M85 123Q51 109 52 129Q45 140 34 131" fill="none" stroke="#354149" stroke-width="4"/>
      <path fill="#39434a" d="M67 129Q77 106 108 111L155 110 179 116 163 145Q161 151 120 150L85 151Q59 147 67 129Z"/>
      <path fill="#5b6a70" d="M69 127Q73 107 112 111L154 109 171 117Q150 115 132 125L88 130Z"/>
      <path d="M89 140l-11 23-16 10M154 141l24 13 13-4" stroke="#39434a" stroke-width="10" fill="none"/>
      <path d="M159 112Q149 95 141 104Q147 117 161 117" fill="#29383b"/>
      <path d="M169 112Q155 107 150 91Q161 102 177 102M180 106Q199 100 200 89Q207 107 183 112" fill="#ffedbf" stroke="#5c5140" stroke-width="1.2"/>
      <path fill="#475860" d="M157 116Q170 98 185 109L193 120 203 124 200 136 181 137 155 134Z"/>
      <ellipse cx="194" cy="131" rx="12" ry="7" fill="#7c8280"/>
      <circle cx="179" cy="116" r="2" fill="#fff1cb"/><circle cx="199" cy="130" r="2" fill="#292e32"/>
      <path d="M186 126Q151 140 134 105" stroke="#dda847" stroke-width="2" fill="none"/>
      <path fill="#1b4140" d="M107 111L127 108 140 118 125 136 118 131 126 120 104 120Z"/>
      <path d="M115 111L138 91 149 104" fill="none" stroke="#894831" stroke-width="6"/>
      <path d="M100 109Q108 87 126 85L134 96 120 115Z" fill="#b74f37"/>
      <path d="M127 96L131 106 148 106" fill="none" stroke="#b46944" stroke-width="5.5"/>
      <path d="M122 84L129 90 136 87 139 75 129 70 120 75Z" fill="#955035"/>
      <path d="M118 82Q118 64 134 69L139 76 130 75 125 83Z" fill="#2e3e40"/>
      <path d="M139 74L120 78 101 71 115 84 139 78Z" fill="#f6bd53"/>
      <path d="M103 93L74 87 92 99 77 101 106 102 124 88Z" fill="#d86d42"/>
    </g>
  </g>
  <g class="tc-mask">
    <path fill="url(#tc-evening)" d="M0 0h260v228H0z"/>
    <circle cx="130" cy="112" r="88" fill="#f4d48a" opacity=".12"/>
    <circle cx="130" cy="112" r="94" fill="none" stroke="#ffe3ae" stroke-dasharray="2 6" opacity=".4"/>
    <path d="M-10 25Q120 89 280 10M-10 154Q120 213 280 134" stroke="#e3c282" fill="none"/>
    <path fill="#e99450" d="M16 36l27 9-20 24zm185-1 22-6-2 30zM27 166l20 4-18 24zM200 155l25-7-4 32z"/>
    <path fill="#e5c676" d="M39 44l24 6-16 19zm185-14 19-7-1 27zM5 159l21 6-16 21zM227 149l24-6-7 26z"/>
    <g stroke="#442f28" stroke-linejoin="round" stroke-width="2.5">
      <use href="#tc-cap" class="tc-hat"/>
      <use href="#tc-cap" fill="url(#tc-straw)"/>
      <path d="M80 72Q133 86 182 72L172 96Q130 104 89 95Z" fill="#ecad4c"/>
      <path d="M84 83l12 9 12-7 11 9 12-7 12 8 11-10 11 7 11-11" stroke="#994731" stroke-width="3" fill="none"/>
      <path d="M87 93Q130 104 173 93L180 135Q164 153 130 146Q90 154 80 135Z" class="tc-eyes"/>
      <path d="M81 133Q100 147 130 142Q161 146 180 133Q178 174 130 203Q85 178 81 133Z" class="tc-mouth"/>
      <path d="M88 110l20 1 14 10-25-3zm84 0-20 1-14 10 25-3z" fill="#f7dca2"/>
      <path d="M91 125q15-8 26 5-13 5-26-5zm78 0q-15-8-26 5 13 5 26-5zM96 150q34 19 68 0-32 51-68 0z" fill="#3a2825"/>
      <path fill="none" stroke="#ffedbb" stroke-width="6" d="M107 157l2 6m8-3 2 8m6-6v8m10-8v8m7-10-1 7m11-10-2 6"/>
      <path d="M124 125Q130 116 136 125L138 179 129 188 123 180Z" fill="#dc8736"/>
      <path d="M130 129L131 176" stroke="#ffd278"/>
    </g>
    <path class="tc-trim" d="M79 51l10 19 41 5 42-6 8-20-26 14-24-18-23 18Z"/>
    <use href="#tc-star" x="43" y="119"/><use href="#tc-star" x="210" y="75"/><use href="#tc-star" x="231" y="103"/>
  </g>
  <g class="tc-glint"><use href="#tc-star" x="73" y="67"/><use href="#tc-star" x="153" y="45"/><use href="#tc-star" x="195" y="80"/></g>
</svg>`
// Woodblock souvenir illustrations. Pigments come from the same palette as
// the workshop, so a custom design remains recognizable after a replay.
function textile(inks){
  const bands=inks.map((ink,row)=>`
    <g transform="translate(58 ${57+row*30})">
      <path fill="${ink}" d="M0 0h144v30H0z"/>
      <path stroke="#ffe4aa" fill="none" d="M0 1h144M0 28h144M4 0v29M140 0v29"/>
      ${Array.from({length:6},(_,n)=>`
        <g transform="translate(${12+24*n} 15)">
          <path fill="#ffe6ae" d="M-12 0l12-12L12 0 0 12z"/>
          <path fill="${ink}" d="M-9 0l9-9 9 9-9 9z"/>
          <path fill="#ffffdb" d="M0-6l2 4L6 0 2 2 0 6-2 2-6 0-2-2z"/>
        </g>`).join('')}
    </g>`).join('')
  return `
  <rect width="260" height="228" fill="url(#tc-day)"/>
  <path fill="#699078" d="M0 93L40 62 93 76 121 49 163 51 207 82 260 52v133H0z"/>
  <path fill="#305e50" d="M0 91Q25 80 60 110T163 95T260 109v60H0Z"/>
  <path fill="#e49e5a" d="M0 153h260v75H0z"/>
  <path stroke="#83442e" stroke-width="1.7" d="M0 164h260M0 185h260M0 216h260M38 185l-9 31M201 185l11 31"/>
  <path d="M50 196h163" stroke="#563325" opacity=".48" stroke-width="10"/>
  <g fill="#7a4532">
    <path d="M26 29h13v153H26zm195 0h13v153h-13z"/>
    <path d="M15 38h230v12H15zM18 168h224v13H18z"/>
  </g>
  <path fill="#c47c41" d="M21 34h220v9H21zM18 164h224v8H18z"/>
  <path stroke="#ffdc8f" stroke-width="3" d="M33 50v104M227 50v104M20 35h219M23 167h212"/>
  <path fill="#1c5655" d="M58 34h144v155H58z"/>
  <path d="M61 39h138M61 45h138M61 49h138M61 183h138" stroke="#ffdc97" stroke-width="2"/>
  ${bands}
  <rect x="58" y="34" width="144" height="150" fill="url(#tc-straw)" opacity=".3"/>
  <path stroke="#ffebba" stroke-width="3" d="${Array.from({length:24},(_,i)=>'M'+(60+i*6)+' 188v'+(8+i%3*3)).join('')}"/>
  <g transform="translate(34 199) rotate(6)">
    <path fill="#784229" d="M-20 0Q11-24 46 0Q13 18-20 0"/>
    <path fill="#ffe1a2" d="M-14 0Q12-16 40 0Q11 12-14 0"/>
    <path fill="${inks[2]}" d="M-3-5h29v9H-3z"/>
  </g>`
}

function paperStar(inks){
  const points=inks.map((ink,i)=>`
    <g transform="rotate(${i*72})">
      <path fill="${ink}" d="M0 0L-21-29 0-93 21-29Z" stroke="#ffedb6" stroke-width="2.8"/>
      <path fill="#fff5ce" opacity=".33" d="M0 0L-21-29 0-93Z"/>
      <path d="M-14-31 0-73 14-31 0-10Z" fill="none" stroke="#ffe8ba" stroke-width="1.3"/>
      <circle cy="-53" r="2.9" fill="#fff6bf"/>
      <use href="#tc-star" y="-34"/>
    </g>`).join('')
  return `
    <rect width="260" height="228" fill="url(#tc-evening)"/>
    <circle cx="189" cy="46" r="26" fill="#fff3c4"/>
    <circle cx="181" cy="40" r="25" fill="#1d4f52"/>
    <path fill="#143940" d="M0 132l28 24 26-13 20 21 32-24 32-4 31 26 60-43 31 41v68H0z"/>
    <path fill="#052930" d="M0 177l23-9v-33l10-24 10 24v31l27 7 21-20 61 20 10 9 25-27v-18l10-28 10 28v17l8 11 11-14 26 26v51H0z"/>
    <g stroke="#ffbe59" stroke-width="4">
      <path d="M32 140v18m166-19v13m-7 19v12m14-11v11m-150-3v14m175-11v11"/>
    </g>
    <path fill="#e69d3f" d="M126 123h8v105h-8z"/>
    <g transform="translate(130 110)">${points}
      <circle r="17" fill="#ffdd75" stroke="#fff4c0" stroke-width="3"/>
      <use href="#tc-star"/>
    </g>
    <g fill="#ffcf6a">${Array.from({length:19},(_,i)=>`<circle cx="${i*14}" cy="${202+Math.sin(i*.74)*6}" r="${i%2?2:3.5}"/>`).join('')}</g>
    <use href="#tc-star" x="50" y="39"/><use href="#tc-star" x="38" y="60"/><use href="#tc-star" x="223" y="64"/>`
}

function paintedBoat(inks){
  return `
    <rect width="260" height="228" fill="url(#tc-day)"/>
    <circle cx="152" cy="61" r="33" fill="#fff4bf"/>
    <path fill="#eaf0ce" d="M0 50h24q10-15 22-4 16-11 26 4h30v4H0M121 70h63q12-13 21-6 5-9 16-6 10-7 23 8h16v7H121"/>
    <path fill="#559487" d="M0 132 0 84l37 9 34 17 19-4 20 5 38-24 24 13 63-9 25-24v65Z"/>
    <use href="#tc-palm" transform="translate(40 57) scale(1.69)"/>
    <use href="#tc-palm" transform="translate(85 85) scale(-.95 1.2)"/>
    <path fill="#316754" d="M0 112Q40 91 80 109L104 124H0"/>
    <path d="M0 119h260v109H0z" fill="#388b91"/>
    <path d="M0 147l173-23-76 34 163-18v88H0z" fill="#1a6172"/>
    <path d="M17 183h216m-142 21h92M90 135h43M0 195h32m159 23h45" stroke="#428d8e" stroke-width="4"/>
    <path fill="#13343c" d="M22 111Q63 144 153 135Q212 131 233 60L229 111Q224 165 165 177H62Z"/>
    <path fill="#dfa651" d="M16 90Q40 126 111 130Q225 138 234 43Q255 99 219 135Q196 161 71 168Q21 155 16 90"/>
    <path d="M27 111Q53 142 162 136T235 68Q245 123 191 147Q142 162 65 162Q34 149 27 111" fill="#103f4a"/>
    <path d="M20 108Q55 153 166 139Q224 131 235 65" fill="none" stroke="#ffdf84" stroke-width="3"/>
    <g stroke-linecap="round" stroke-width="6.5" fill="none">
      <path d="M35 127Q44 155 81 154Q97 142 69 144" stroke="${inks[0]}"/>
      <path d="M96 151q7-9 15 0t15 0q11-11 18-2t15-2" stroke="${inks[1]}"/>
      <path d="M168 144Q211 141 232 90" stroke="${inks[2]}"/>
    </g>
    <path fill="#ef5549" d="M230 56Q210 71 216 92L226 79 235 57M229 56Q234 30 246 28L248 48Z"/>
    <path fill="#ffedd4" d="M25 177Q51 165 91 173Q117 181 186 170T245 163Q214 187 116 183Q38 182 25 177Z"/>
    <path stroke="#a4ded4" fill="none" stroke-width="2.7" d="M16 185q44 7 79 0m25 3q38 8 98-7M43 198h17m28 0h42m78-5 42-5"/>
    <path fill="none" stroke="#2c5e63" stroke-width="2.7" d="M83 49q9-2 14 5 3-10 12-11m-7-6q7-3 9 4 2-8 9-9"/>
    `
}

const designs={weave:textile,decorate:paperStar,'kolae-paint':paintedBoat}


let nextId=0
export function vignette(parent, id, gold, colors, craft) {
  const race=id==='chon-buri-buffalo'
  const design=colors&&designs[craft]
  if(!race&&id!=='dan-sai-phi-ta-khon'&&!design)return
  const box=document.createElement('div')
  box.className='local-souvenir'
  const drawing=design?scene.slice(0,scene.indexOf('<g class="tc-race">'))+
    design(colors.map(i=>palettes[craft][i]))+scene.slice(scene.indexOf('<g class="tc-glint">')):scene
  box.innerHTML=drawing.replaceAll('id="tc-', 'id="scene'+nextId+'-').replaceAll('#tc-', '#scene'+nextId+'-')
  nextId++
  if(!design)box.querySelector(race?'.tc-mask':'.tc-race').remove()
  if(!gold)box.querySelector('.tc-glint').remove()
  if(race)box.querySelector('.tc-flag').setAttribute('fill',gold?'#ffce51':'#bf482e')
  else if(!design){
    const palette=palettes.paint
    for(const [i,part] of ['hat','eyes','mouth'].entries()){
      box.querySelector('.tc-'+part).setAttribute('fill',palette[colors?.[i]??[3,1,0][i]])
    }
    if(!gold)box.querySelector('.tc-trim').remove()
  }
  parent.append(box)
}

import { gameFile } from './game-files.js'
import { createDiscover } from './discover.js';
import { createAtlasHud } from './atlas-hud.js';
import {lensDefinitions as lenses, formatMetric, sectorInfo} from './atlas-metrics.js';
import { createOverview } from './overview.js';
import { getConditions } from './live.js';
import { createExpeditions } from './expeditions.js';
import { createExplorer } from './explorer.js';
import { icon, fillIcons } from './icons.js';
import { adventureLandmarks } from './adventure-routes.js';
import { createAdventure } from './adventure.js';
import { createElephantTroop } from './elephant-troop.js';
import { culturePlaces } from './culture-places.js';
import { combineProvincialPlaces } from './provincial-culture.js';
import { createCulturePassport } from './culture-passport.js';
import { createCultureFieldwork } from './culture-fieldwork.js';
import { createAtlasJournal } from './atlas-journal.js';
import { createCultureAudio } from './culture-audio.js';

const $ = id => document.getElementById(id);
const format = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 });
const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' });
const datedTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const regions = {North:'Northern',Northeast:'Northeastern',South:'Southern',Central:'Central',East:'Eastern',West:'Western'};
const layers = {labels:'Place names',grid:'Hex grid',borders:'Boundaries',relief:'Terrain symbols',rivers:'Rivers',heritage:'Heritage sites',culture:'Culture'};
const credits = [
 {title:'Rivers and lake centerlines',publisher:'Natural Earth',date:'1:10m, v5.0.0',url:'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/',license:'Public domain',method:'Generalized river courses.'},
 {title:'World Heritage sites',publisher:'UNESCO World Heritage Centre',date:'World Heritage List, November 2026',url:'https://whc.unesco.org/en/statesparties/th',method:'One location per inscribed property. Serial properties use a representative component.'},
 {title:'Bangkok landmark',publisher:'Tourism Authority of Thailand',url:'https://www.tourismthailand.org/Promotions/65/wat-arun-or-temple-of-dawn-is-located-along-with-chao-phraya-river',method:'Wat Arun and its riverfront location. The dossier artwork is an original illustration.'},
 {title:'Current weather',publisher:'Open-Meteo',url:'https://open-meteo.com/en/docs',license:'CC BY 4.0',method:'Temperature, wind and weather code are model estimates at the provincial capital. Current weather uses 15-minute time steps.'},
 {title:'Current air quality',publisher:'Copernicus Atmosphere Monitoring Service via Open-Meteo',url:'https://open-meteo.com/en/docs/air-quality-api',license:'CC BY 4.0',method:'CAMS Global supplies modeled particulate matter and U.S. AQI estimates on a roughly 45 km grid.'},
 {title:'Lang Suan and Ping River reaches',publisher:'OpenStreetMap contributors',url:'https://www.openstreetmap.org/copyright',license:'ODbL 1.0',method:'The Lang Suan race and the Loi Krathong scene follow mapped river reaches.'}
];
let provinces=[], geo, dataset, heritage=[], map, overview, expeditions, explorer, selected, lens='terrain';
let rivers=[], places=[], discover, visiting=null, mapRequest=0;
let mode='canvas', initialized=false, discovered=null, pinLanguage='en';
let troop, adventure, passport, fieldwork, taskProgress=null, trailPins=null;
let awards=new Map(), itinerary;
function publishProgress(){
 map?.setFieldProgress({...taskProgress,awards,itinerary});
}
const layerState=Object.fromEntries(Object.keys(layers).map(key=>[key,true]));
let requestSequence=0, conditions=null, dialogMode='';
const modal=$('atlas-dialog');
modal.setAttribute('aria-labelledby','dialog-title');
fillIcons();
function escapeHtml(value){return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function num(n){return Number.isFinite(n)?format.format(n):'—';}
function short(n){return Number.isFinite(n)?compact.format(n):'—';}
function link(url,name){return '<a href="'+escapeHtml(url)+'" rel="noopener" target="_blank">'+escapeHtml(name)+'</a>';}
function stamp(){ $('ict-clock').textContent=localTime.format(new Date()); }
stamp();setInterval(stamp,30000);
function showDialog(title,kicker,html,mode=''){
 dialogMode=mode;$('dialog-title').textContent=title;$('dialog-kicker').textContent=kicker;$('dialog-content').innerHTML=html;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
$('dialog-close').onclick=()=>modal.close();
modal.addEventListener('click',event=>{if(event.target===modal){const r=modal.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();}});
function sourcePanel(){
 const tabs='<div class="modal-group"><button data-source-tab="data">Datasets</button><button data-source-tab="sites">Heritage register</button></div>';
 function render(which){
  const rows=which==='sites'?heritage.map(s=>'<div class="source-row">'+link(s.url,s.name)+'<p>'+s.category+' · Inscribed '+s.year+' · '+num(s.coordinates[1])+'° N, '+num(s.coordinates[0])+'° E</p></div>').join(''):[...(dataset?.sources||[]),...(geo?.sources||[]),...credits].map(s=>'<div class="source-row">'+link(s.url,s.title)+'<p>'+escapeHtml([s.publisher,s.date,s.license].filter(Boolean).join(' · '))+'</p><p>'+escapeHtml(s.method)+'</p></div>').join('');
  showDialog('Atlas sources','Field library',tabs+rows);
  modal.querySelectorAll('[data-source-tab]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.sourceTab===which));b.onclick=()=>render(b.dataset.sourceTab);});
 }
 render('data');
}
$('sources').onclick=sourcePanel;
function table(rows){return '<table class="fact-table"><tbody>'+rows.map(([k,v])=>'<tr><th scope="row">'+escapeHtml(k)+'</th><td>'+escapeHtml(v)+'</td></tr>').join('')+'</tbody></table>';}
function yieldInfo(){
 showDialog('How yields work','Province yields','<p>Each yield translates a published measurement into a strategy-game resource.</p>'+table([
 ['Citizens','Residents in the 2025 preliminary census'],['Gold','2024 gross provincial product in baht'],['Food','Share of land classified as rice paddy in 2013'],['Land','Provincial area in km²']])+
 '<p class="source-note">Food measures the area of paddy fields. Harvest tonnage varies with the season and is a different measure. Gold uses current-market-price output for one year.</p>');
}
$('yield-help').onclick=yieldInfo;
function liveTable(){
 const w=conditions?.weather,a=conditions?.air;
 if(!conditions)return '<p class="source-note">Fetching the latest model times…</p>';
 function time(f){return f?.time?datedTime.format(new Date(f.time))+' ICT · '+f.status:'Unavailable';}
 return table([['Weather',w.description||'Unavailable'],['Air temperature',w.temperature==null?'Unavailable':num(w.temperature)+' °C'],['Relative humidity',w.humidity==null?'Unavailable':num(w.humidity)+'%'],['Wind speed',w.wind==null?'Unavailable':num(w.wind)+' km/h'],['Weather model time',time(w)],['U.S. AQI',a.aqi==null?'Unavailable':num(a.aqi)],['PM₂.₅',a.pm25==null?'Unavailable':num(a.pm25)+' µg/m³'],['Air-quality model time',time(a)]]);
}
function details(){
 if(!selected)return;
 const p=selected,cover=p.coverPct;
 showDialog(p.name,'Province dossier · TH-'+p.id,
 '<figure class="detail-landscape"><img alt="'+escapeHtml($('province-art').alt)+'" src="'+escapeHtml($('province-art').getAttribute('src'))+'"></figure>'+
 '<p class="detail-meta"><span lang="th">'+escapeHtml(p.thai)+'</span> · '+escapeHtml(regions[p.region])+' Thailand</p><p>'+escapeHtml(blurb(p))+'</p>'+table([
 ['2025 census population',num(p.population)+' residents'],['2010–2025 annual population growth',formatMetric('growthRate',p.growthRate)],['Largest industry by 2024 GPP',sectorInfo(p.leadingSector).title],
 ['Mean monthly household income',formatMetric('income',p.income)],['Tertiary attainment, age 25+',formatMetric('education',p.education)],['Q4 2025 unemployment',formatMetric('unemployment',p.unemployment)],['Area',num(p.area)+' km²'],['Population density',num(p.density)+' residents/km²'],
 ['2024 gross provincial product','฿'+num(p.gpp)+' million'],['2024 GPP per capita','฿'+num(p.gppPerCapita)],['Capital coordinates',p.capital[1].toFixed(4)+'° N, '+p.capital[0].toFixed(4)+'° E']])+
 '<h3>Landscape</h3>'+table([['Rice paddy',num(cover.paddy)+'%'],['Forest',num(cover.forest)+'%'],['Other cropland',num(cover.cropland)+'%'],['Urban',num(cover.urban)+'%']])+
 '<p class="source-note">Selected land-cover classes from 2013 MODIS satellite observations. The percentages refer to provincial land area.</p>'+
 '<div class="live-header"><h3>Conditions at the capital</h3><button id="refresh-live" class="tool" title="Refresh field conditions" aria-label="Refresh field conditions">'+icon('refresh')+'</button></div><div id="weather" role="status">'+liveTable()+'</div><p class="source-note">Weather by '+link(credits[3].url,'Open-Meteo')+'. Air quality by '+link(credits[4].url,'CAMS via Open-Meteo')+'.</p>','details');
 $('refresh-live').onclick=()=>updateConditions(true);
 $('refresh-live').disabled=!conditions;
}
$('dossier-btn').onclick=details;
let hud, journal, gameView, lensRange=null;
function setRange(range){
 lensRange=range;
 map?.setLens(lens,range);
 overview?.setLens(lens,range);
}
function setLens(key){
 if(!lenses.some(item=>item.key===key))return;
 if(lens!==key)lensRange=null;
 lens=key;
 setRange(lensRange);
 hud?.updateLens(key);
 document.body.classList.toggle('statistical-lens',key!=='terrain');
 writeSelection();
}
function setLayer(key,enabled){
 if(!(key in layerState))return;
 layerState[key]=enabled;
 map?.setLayer(key,enabled);
 hud?.updateLayers(layerState);
}
$('lightweight-btn').onclick=()=>{const next=mode==='webgl'?'canvas':'webgl';activateMap(next,true);};
for(const [id,action] of Object.entries({
 'orbit-left':()=>map?.orbit?.(-18),'orbit-right':()=>map?.orbit?.(18),
 'tilt-camera':()=>map?.orbit?.(0,map.getState().pitch<49?22:-22),'north-reset':()=>map?.north?.()
})){if($(id))$(id).onclick=action;}
if($('discover-nav'))$('discover-nav').onclick=()=>discover?.open();
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!fieldwork?.active()&&!e.ctrlKey&&!e.metaKey&&!document.querySelector('dialog[open]')&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){
  e.preventDefault();hud?.closePanels();journal?.openFinder();
 }
});
$('zoom-in').onclick=()=>map?.zoomBy(1.32);$('zoom-out').onclick=()=>map?.zoomBy(1/1.32);$('zoom-reset').onclick=fitCountry;
function fitCountry(){
 fieldwork?.back();
 if(visiting){
  const saved=visiting;visiting=null;discover?.ended();
  choose(saved.selected,{reveal:saved.picked});setLens(saved.lens);
  map.setLayer('relief',layerState.relief);map.setLayer('culture',layerState.culture);map.reset();
 }else map?.fitCountry();
}
function nationalHome(){
 fieldwork?.back();
 troop?.select(false);
 visiting=null;discover?.ended();setPlaces(null);
 document.body.dataset.provincePicked='false';
 map?.setLayer('relief',layerState.relief);
 map?.setLayer('culture',layerState.culture);
 if(selected)map?.select(selected.id);
 writeSelection();map?.reset();document.querySelector('#map canvas')?.focus({preventScroll:true});
}
$('map-nav').onclick=nationalHome;
function renderTroopStatus(){
 const state=troop.snapshot();
 const orders=$('elephant-orders');
 orders.hidden=!state.selected;
 if(orders.textContent!==state.message) orders.textContent=state.message;
 $('elephants-btn').setAttribute('aria-pressed',String(state.selected));
 map?.refreshTroop();
 adventure?.changed(state);
}
function selectTroop(recenter=false){
 if(!troop || (expeditions?.state().active && !adventure?.active()))return;
 if(recenter && visiting)returnVisit();
 troop.select();
 if(recenter)map?.flyTo(...troop.snapshot().point,true);
 document.querySelector('#map canvas')?.focus({preventScroll:true});
}
$('elephants-btn').onclick=()=>selectTroop(true);
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')){
  fieldwork?.dismiss();
  troop?.select(false);
 }
});
$('map').addEventListener('keydown',e=>{
 if(fieldwork?.active())return;
 if(e.ctrlKey || e.metaKey || !['Home','End'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 if(e.key==='Home')nationalHome();else fitCountry();
},{capture:true});
$('index-nav').onclick=$('search-btn').onclick=()=>explorer?.open();
$('exp-nav').onclick=$('mission-open').onclick=()=>{if(!adventure?.active())expeditions?.open();};
const compactCard = matchMedia('(max-width: 680px), (max-height: 540px)');
function setCardExpanded(expanded){
 const button=$('card-toggle');
 $('dossier-content').classList.toggle('compact',!expanded);
 $('card-stats').hidden=!expanded;
 button.setAttribute('aria-expanded',String(expanded));
 button.title=expanded?'Collapse province card':'Expand province card';
 button.setAttribute('aria-label',button.title);
}
setCardExpanded(!compactCard.matches);
compactCard.addEventListener('change',()=>setCardExpanded(!compactCard.matches));
$('card-toggle').onclick=()=>setCardExpanded($('card-toggle').getAttribute('aria-expanded')!=='true');
function mission(s){
 const walking=adventure?.active();
 document.body.toggleAttribute('data-walking',Boolean(walking));
 if(walking)s={...s,active:false};
 if(s.active)troop?.select(false);
 $('elephants-btn').disabled=s.active;
 $('exp-nav').disabled=Boolean(walking);
 map?.setExpedition(s);
 $('mission-strip').hidden=!s.active;$('mission-count').textContent=s.routeTitle+' · Stop '+s.stop+'/'+s.total;
 $('mission-text').textContent=s.feedback||s.hint||s.clue;

}
function blurb(p){
 if(p.id==='10')return 'The Chao Phraya runs through Thailand’s capital, past the riverfront spires of Wat Arun.';
 const all=[...provinces].sort((a,b)=>b.population-a.population);
 const rank=all.findIndex(x=>x.id===p.id)+1;
 return p.name+' ranks '+rank+' of '+all.length+' provinces by census population, with '+num(p.density)+' residents per square kilometre.';
}
function drawYields(p){
 const cells=[['population','people','Citizens',short(p.population),''],['coins','coins','GPP','฿'+short(p.gpp*1e6),''],['rice','people','Paddy',num(p.paddy),'%'],['area','area','Land',num(p.area),'km²']];
 $('yields').innerHTML=cells.map(([i,c,l,v,u])=>'<div class="yield-cell"><div class="yield-label"><span class="'+c+'">'+icon(i)+'</span>'+l+'</div><div class="yield-value">'+v+(u?' <small>'+u+'</small>':'')+'</div></div>').join('');
}
function renderConditions(){
 if(!modal.open||dialogMode!=='details')return;
 $('weather').innerHTML=liveTable();
 $('refresh-live').disabled=!conditions;
}
async function updateConditions(force=false){
 if(!selected)return;
 lastLiveCheck=Date.now();
 const p=selected,seq=++requestSequence;
 conditions=null;
 renderConditions();
 try {
  const result=await getConditions(p.capital[1],p.capital[0],{force});
  if(seq!==requestSequence)return;
  conditions=result;
  renderConditions();
 } catch {
  if(seq!==requestSequence)return;
  conditions={weather:{},air:{}};
  renderConditions();
 }
}
let lastLiveCheck=Date.now();
function refreshVisibleConditions(){
 if(!document.hidden && selected && Date.now()-lastLiveCheck>=600000)updateConditions();
}
setInterval(refreshVisibleConditions,60000);
document.addEventListener('visibilitychange',refreshVisibleConditions);
function choose(name,{focus=false,guess=false,reveal=focus||guess}={}){
 const p=provinces.find(x=>x.name===name||x.id===name);if(!p)return;
 document.body.dataset.provincePicked=String(reveal);
 selected=p;map?.select(p.id,{focus});writeSelection();
 $('province-name').textContent=p.name;$('thai').textContent=p.thai;$('region').textContent=regions[p.region]+' Thailand';
 $('art-tag').innerHTML=icon(p.id==='10'?'star':'pin')+(p.id==='10'?'National capital':'Selected province');
 const asset=p.id==='10'?'bangkok':p.region.toLowerCase();$('province-art').src=gameFile('./assets/art/'+asset+'.webp');
 $('province-art').alt=p.id==='10'?'Illustration of Wat Arun on the Chao Phraya River in Bangkok':'Illustrated landscape of '+regions[p.region]+' Thailand';
 if(reveal)$('coordinates').textContent=p.capital[1].toFixed(2)+'° N, '+p.capital[0].toFixed(2)+'° E';
 drawYields(p);journal?.note();updateConditions();
 if(guess&&!adventure?.active()&&expeditions?.state().active)expeditions.guess(p.id);
}
async function readJson(file){const r=await fetch(gameFile('./data/'+file+'.json'));if(!r.ok)throw Error('Missing '+file);return r.json();}
function writeSelection(){
 if(!initialized || !selected)return;
 const state=new URLSearchParams();
 if(document.body.dataset.provincePicked==='true')state.set('province',selected.id);
 if(lens!=='terrain')state.set('lens',lens);
 const hash=state.toString();
 if(location.hash.slice(1)!==hash)history.replaceState(null,'',location.pathname+location.search+(hash?'#'+hash:''));
}
function shareUrl(){
 const url=new URL(location.href), hash=new URLSearchParams(url.hash.slice(1));
 const view=map?.getState();
 if(view && !view.fittingCountry){
  const pose=[...view.center,view.zoom];
  if(Number.isFinite(view.pitch) && Number.isFinite(view.yaw))pose.push(view.pitch,view.yaw);
  hash.set('view',pose.map(n=>Number(n.toFixed(5))).join(','));
 }else hash.delete('view');
 url.hash=hash.toString();
 return url.href;
}
function readLocation(){
 fieldwork?.back();
 const h=new URLSearchParams(location.hash.slice(1));
 const p=provinces.find(item=>item.id===h.get('province'));
 const key=lenses.find(item=>item.key===h.get('lens'))?.key||'terrain';
 if(initialized && visiting){visiting=null;discover?.ended();map.setLayer('relief',layerState.relief);map.setLayer('culture',layerState.culture);map.reset();}
 choose(p?.id||'10',{focus:!!p});setLens(key);
 const raw=h.get('view');
 const pose=raw && raw.split(',').map(Number);
 if(pose && [3,5].includes(pose.length) && pose.every(Number.isFinite) &&
    pose[0]>=88 && pose[0]<=116 && pose[1]>=-1 && pose[1]<=27 && pose[2]>0 && pose[2]<=10){
  map.setGeographicView({center:pose.slice(0,2),zoom:pose[2],pitch:pose[3],yaw:pose[4]});
 }else if(initialized && !p)map.reset();
}
function setPlaces(list,{language='en'}={}){
 discovered=list;pinLanguage=language;applyPlacePins();
 $('discover-nav')?.classList.toggle('active',!!list);
 $('map-nav').classList.toggle('active',!list);
}
function applyPlacePins(){
 map?.setPlaces(trailPins?.list ?? discovered,trailPins?.language ?? pinLanguage);
}
function startVisit(place){
 if(!map||!place)return;
 fieldwork?.back();
 if(!visiting)visiting={pose:map.capture(),view:map.getState(),mode,selected:selected.id,lens,picked:document.body.dataset.provincePicked==='true'};
 visiting.place=place;
 if(place.provinceId)choose(String(place.provinceId),{reveal:true});
 setLens('terrain');if(place.model)map.setLayer('relief',true);if(place.activity||place.direction)map.setLayer('culture',true);map.visit(place);
}
function returnVisit(){
 fieldwork?.back();
 if(!visiting)return;
 const saved=visiting;visiting=null;
 choose(saved.selected,{reveal:saved.picked});setLens(saved.lens);map.setLayer('relief',layerState.relief);map.setLayer('culture',layerState.culture);
 if(saved.mode===mode)map.restore(saved.pose);else map.setGeographicView(saved.view);
 discover?.ended();
}
function preferredMode(){
 try{return localStorage.getItem('thaiciv-renderer')==='canvas'?'canvas':'webgl';}catch{return 'webgl';}
}
function publishView(view){
 const tier=view.tier || (view.fittingCountry || view.distance>1150 ? 'Country' : view.distance>250 ? 'Region' : 'Local');
 if(document.body.dataset.mapTier!==tier.toLowerCase())document.body.dataset.mapTier=tier.toLowerCase();
 const point=document.body.dataset.provincePicked==='true' ? selected?.capital : view.center;
 if(point){
  const label=point[1].toFixed(2)+'° N, '+point[0].toFixed(2)+'° E';
  if($('coordinates').textContent!==label)$('coordinates').textContent=label;
  const title=document.body.dataset.provincePicked==='true'?'Selected provincial capital':'Map center';
  if($('coordinates').title!==title)$('coordinates').title=title;
 }
 overview?.update(view);
 const tierLabel=$('world-tier'),tierName=mode==='canvas'?'Lightweight map':({Country:'Country view',Region:'Regional view',Local:'Local view'}[tier]||'3D world');
 if(tierLabel&&tierLabel.textContent!==tierName)tierLabel.textContent=tierName;
}
async function activateMap(requested,saveChoice=false,reason=''){
 const request=++mapRequest,previous=map;
 const previousView=previous?.getState();
 const options={geo,provinceData:provinces,heritage,rivers,places,selected:selected?.id||'10',
  troop,onTroopSelect:selectTroop,
  onPlace:id=>{if(!fieldwork?.active()&&!adventure?.openLandmark(id))discover?.showPlace(id);},
  onView:publishView,onZoom:zoom=>{
   const label=$('zoom-value'),value=Math.round(zoom*100)+'%';
   if(label.textContent!==value)label.textContent=value;
  },
  onSelect:(n,id)=>{if(!fieldwork?.active())choose(id||n,{guess:true});},
  onLost:()=>{if(mode==='webgl')activateMap('canvas',false,'context-lost');}
 };
 $('lightweight-btn').disabled=true;
 let next,unavailable=reason==='context-lost';
 if(requested==='webgl'){
  try{
   const {createWorldMap}=await import('./world-map.js');
   if(request!==mapRequest)return;
   next=createWorldMap($('map'),options);
  }catch(e){unavailable=true;console.warn('3D world unavailable; opening the lightweight map.',e);}
 }
 if(!next){
  const {createMap}=await import('./map.js');if(request!==mapRequest)return;
  next=createMap($('map'),options);
 }
 if(request!==mapRequest){next.destroy();return;}
 previous?.destroy();map=next;mode=next.kind;
 document.body.dataset.mapMode=mode;
 $('lightweight-btn').disabled=false;$('lightweight-btn').textContent=mode==='webgl'?'Use lightweight map':'Use 3D world';
 $('renderer-status').textContent=unavailable?'3D graphics unavailable. Lightweight map active.':(mode==='webgl'?'3D world active':'Lightweight map active');
 for(const id of ['orbit-left','orbit-right','tilt-camera','north-reset'])if($(id))$(id).disabled=mode!=='webgl';
 if(saveChoice && !unavailable)try{localStorage.setItem('thaiciv-renderer',mode);}catch{}
 for(const [key,on] of Object.entries(layerState))if(!on)map.setLayer(key,on);
 if(selected)map.select(selected.id);
 if(previousView)map.setGeographicView(previousView);
 map.setLens(lens,lensRange);if(expeditions)mission(expeditions.state());
 applyPlacePins();
 if(gameView)showGameScene(gameView.place);
 else if(visiting?.place){if(visiting.place.model)map.setLayer('relief',true);if(visiting.place.activity||visiting.place.direction)map.setLayer('culture',true);map.visit(visiting.place);}
 publishProgress();
 publishView(map.getState());discover?.modeChanged?.();
}
function showGameScene(place){
 map.setLens('terrain',null);
 map.setLayer('culture',true);
 map.setLayer('relief',true);
 gameView.framed=null;
 requestAnimationFrame(frameGame);
}
// Keep the festival in the open part of the map when the phone rotates,
// the instructions change language, or the result replaces the controls.
function frameGame(){
 if(!gameView||!fieldwork.active())return;
 const pane=document.querySelector('.fieldwork-panel');
 const board=pane.querySelector('.workshop-board')?.getBoundingClientRect();
 const split=board?.width>0;
 const desk=split?board:pane.getBoundingClientRect();
 const viewing=document.body.dataset.fieldwork==='festival';
 if(!desk.width&&!viewing)return;
 const area=$('map').getBoundingClientRect();
 const beside=desk.right<area.right-100;
 const guide=split&&pane.querySelector('.workshop-guide').getBoundingClientRect();
 const frame=viewing?{dx:0,dy:-9,width:area.width,height:area.height-68,...taskProgress?.venue?.camera}:split
  ? {dx:(desk.right-area.left)/2,dy:(guide.top-area.bottom)/2+8,width:area.right-desk.right,height:guide.top-area.top}
  :beside
  ? {dx:(desk.right-area.left)/2,dy:0,width:area.right-desk.right,height:area.height}
  : {dx:0,dy:(desk.top-area.bottom)/2+12,width:area.width,height:Math.max(90,desk.top-area.top)};
 const prior=gameView.framed;
 if(prior&&['yaw','pitch','zoom'].every(k=>prior[k]===frame[k])&&['dx','dy','width','height'].every(k=>Math.abs(prior[k]-frame[k])<16))return;
 gameView.framed=frame;
 map.visit(gameView.place,frame);
}
async function start(){
 let baseRivers,basePlaces,cultureRivers,provincialCulture;
 [dataset,geo,heritage,baseRivers,basePlaces,cultureRivers,provincialCulture]=await Promise.all([readJson('provinces'),readJson('geo'),readJson('heritage'),readJson('rivers').catch(()=>[]),readJson('places').catch(()=>[]),readJson('culture-waterways').catch(()=>[]),readJson('provincial-culture')]);
 rivers=[...baseRivers,...cultureRivers];
 troop=createElephantTroop(geo,renderTroopStatus);
 const geoIndex=new Map(geo.provinces.map(p=>[p.id,p]));provinces=dataset.provinces.map(p=>{const coverPct=geoIndex.get(p.id)?.coverPct||{};return {...p,coverPct,paddy:coverPct.paddy};});
 const placeProvinces=new Map(provinces.map(p=>[p.id,p]));
 places=combineProvincialPlaces([...basePlaces,...[...culturePlaces,...adventureLandmarks].map(place=>{
  const province=placeProvinces.get(place.provinceId);
  return {...place,locality:province.name,localityTh:province.thai};
 })],provincialCulture).map(place=>{
  const province=placeProvinces.get(place.provinceId);
  return {...place,provinceName:province?.name,provinceNameTh:province?.thai};
 });
 hud=createAtlasHud({dataset,provinces,credits:[...(geo.sources||[]),...credits],layerState,onLens:setLens,onRange:setRange,onLayer:setLayer,
  onProvince:id=>choose(id,{focus:true}),getShareUrl:shareUrl});
 await activateMap(preferredMode());
 overview=createOverview($('kingdom-overview'),{geo,provinces,onCenter:(lon,lat)=>map.flyTo(lon,lat)});overview.update(map.getState());
 explorer=createExplorer({provinces,onSelect:name=>choose(name,{focus:true,guess:true})});expeditions=createExpeditions({onChange:mission});mission(expeditions.state());
 adventure=createAdventure({onLanguageChange:next=>passport?.setLanguage(next),troop,places,focus:point=>map.flyTo(...point,true),
  frameWalk:points=>map.fitPlaces(points.map(coordinates=>({coordinates}))),
  openExpeditions:()=>expeditions.open(),
  renderWalkScene:async result=>{
   const {renderWalkScene}=await import('./adventure-scene.js');
   return renderWalkScene({geo,rivers},result);
  },
  mark:(list,language)=>{trailPins=list?{list,language}:null;applyPlacePins();},
  onActivity:walking=>{if(walking){fieldwork?.back();if(visiting)returnVisit();}mission(expeditions.state());}});
 $('adventure-open').disabled=false;
 discover=createDiscover({onLanguageChange:next=>passport?.setLanguage(next),places,onFit:list=>map.fitPlaces(list),onFilter:setPlaces,onVisit:startVisit,
  onReturn:()=>returnVisit(),getMode:()=>mode,onFieldNote:(id,language)=>passport?.takeNote(id,language)});
 const audio=createCultureAudio($('passport-soundtrack'),document.querySelectorAll('[data-passport-music]'));
 document.querySelector('.passport-music-map').hidden=false;
 fieldwork=createCultureFieldwork({
  mapElement:$('map'),placeById:new Map(places.map(place=>[place.id,place])),
  regionFor:id=>provinces.find(p=>p.id===id)?.region,
  reframe:frameGame,takePhoto:venue=>map.festivalPhoto(venue),
  progress:state=>{taskProgress=state;publishProgress();},
  strikeDrum:audio.strikeDrum,sound:audio.play,
 });
 const gameLayout=new ResizeObserver(frameGame);
 gameLayout.observe($('map'));
 gameLayout.observe(document.querySelector('.fieldwork-panel'));
 journal=createAtlasJournal({provinces,getProvince:()=>selected,passport:()=>passport,choose:id=>choose(id,{focus:true,guess:true})});
 passport=createCulturePassport({catalogue:provincialCulture,provinces,fieldwork,
  followRoute:nationalHome,sound:audio.play,
  onProgress:(earned,route,next)=>{
   awards=earned;
   itinerary={
    points:route.groups.map(group=>{
     const played=group.games.find(g=>earned.has(g.id));
     const stop=played??(group.province.id===next?.province.id?next:group.games[0]);
     return {coordinates:stop.coordinates,earned:Boolean(played),id:stop.id};
    }),
    next:next?.id,play:trigger=>passport.play(next.id,trigger),
   };
   publishProgress();journal.note();
  },
  enterGame:id=>{
   const place=places.find(place=>place.id===id);
   if(!gameView)gameView={pose:map.capture(),view:map.getState(),mode,place};
   else gameView.place=place;
   troop.select(false);
   hud.closePanels();
   showGameScene(place);
  },
  leaveGame:()=>{
   if(!gameView)return;
   const saved=gameView;gameView=null;
   map.setLens(lens,lensRange);
   map.setLayer('relief',saved.view.layers.relief);
   map.setLayer('culture',saved.view.layers.culture);
   if(saved.mode===mode)map.restore(saved.pose,visiting?.place);
   else map.setGeographicView(saved.view,visiting?.place);
  },
  visitPlace:id=>discover.showPlace(id),
  focusMap:()=>$('map').querySelector('canvas[tabindex="0"]'),
  onLanguageChange:language=>{pinLanguage=language;applyPlacePins();journal.setLanguage(language);adventure.setLanguage(language);discover.setLanguage(language);audio.setLanguage(language);},
 });
 $('minigames-open').disabled=false;
 readLocation();initialized=true;adventure.openChallenge();
 window.addEventListener('hashchange',readLocation);
 $('map-loading').hidden=true;$('coverage').textContent=provinces.length+' provinces';
 // Read-only geographic and rendering measurements for browser verification.
 window.thaiCiv=Object.freeze({
  state:()=>map.getState(),diagnostics:()=>map.diagnostics?.()||{renderer:'Canvas2D'},
  troop:()=>structuredClone(troop.snapshot()),
  project:(lon,lat,h)=>map.projectGeographic?.(lon,lat,h),groundAt:(x,y)=>map.groundAt?.(x,y),
  projectWorld:(lon,lat,h)=>map.projectWorld?.(lon,lat,h)
 });
}
start().catch(error=>{console.error(error);$('map-loading').innerHTML='The atlas could not load.<br><button id="retry-atlas" class="outline-btn">Reload atlas</button>';$('retry-atlas').onclick=()=>location.reload();});

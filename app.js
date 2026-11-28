import { createDiscover } from './discover.js';
import { createOverview } from './overview.js';
import { getConditions } from './live.js';
import { createExpeditions } from './expeditions.js';
import { createExplorer } from './explorer.js';
import { icon, fillIcons } from './icons.js';

const $ = id => document.getElementById(id);
const format = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 });
const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' });
const datedTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const lenses = [
 {key:'terrain', title:'Terrain', icon:'mountain'},
 {key:'population', title:'Population', icon:'population'},
 {key:'gpp', title:'Economy', icon:'coins'},
 {key:'paddy', title:'Paddy', icon:'layers'},
 {key:'density', title:'Density', icon:'density'}
];
const regions = {North:'Northern',Northeast:'Northeastern',South:'Southern',Central:'Central',East:'Eastern',West:'Western'};
const layers = {labels:'Place names',grid:'Hex grid',borders:'Boundaries',relief:'Terrain symbols',rivers:'Rivers',heritage:'Heritage sites'};
const credits = [
 {title:'Rivers and lake centerlines',publisher:'Natural Earth',date:'1:10m, v5.0.0',url:'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/',license:'Public domain',method:'Generalized river courses.'},
 {title:'World Heritage sites',publisher:'UNESCO World Heritage Centre',date:'World Heritage List, November 2026',url:'https://whc.unesco.org/en/statesparties/th',method:'One location per inscribed property. Serial properties use a representative component.'},
 {title:'Bangkok landmark',publisher:'Tourism Authority of Thailand',url:'https://www.tourismthailand.org/Promotions/65/wat-arun-or-temple-of-dawn-is-located-along-with-chao-phraya-river',method:'Wat Arun and its riverfront location. The dossier artwork is an original illustration.'},
 {title:'Current weather',publisher:'Open-Meteo',url:'https://open-meteo.com/en/docs',license:'CC BY 4.0',method:'Temperature, wind and weather code are model estimates at the provincial capital. Current weather uses 15-minute time steps.'},
 {title:'Current air quality',publisher:'Copernicus Atmosphere Monitoring Service via Open-Meteo',url:'https://open-meteo.com/en/docs/air-quality-api',license:'CC BY 4.0',method:'CAMS Global supplies modeled particulate matter and U.S. AQI estimates on a roughly 45 km grid.'}
];
let provinces=[], geo, dataset, heritage=[], map, overview, expeditions, explorer, selected, lens='terrain';
let rivers=[], places=[], discover, visiting=null, mapRequest=0;
let mode='canvas', initialized=false, discovered=null, pinLanguage='en';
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
function guide(){
 showDialog('Field guide','Playing the atlas',
 '<h3>Survey Thailand</h3><p>Select a province or city on the map to open its dossier. Drag to pan, scroll or pinch to zoom, and use the crosshair to fit the whole country. Choose World map to return to the national atlas. Click the country overview to travel to another part of the map. On a keyboard, focus the map, use the arrow keys to pan, + or − to zoom, Enter to select the center, End to fit Thailand and Home to return to the national atlas. In the 3D world, right-drag or use Q and E to orbit, and R to face north. Map layers includes the lightweight map.</p>'+
 '<h3>Read the map</h3><p>Switch lenses to compare provinces. The 3D world combines measured elevation and land cover with original illustrative models of Thai settlements, forests and fields. Discover offers bilingual visitor picks and two river temples you can inspect up close. Select a province to see its yields. The other lenses divide provinces into five groups by their reported values. The layers control toggles boundaries, hexes, names, landmarks and relief.</p>'+
 '<h3>Follow an expedition</h3><p>Choose a route, read the first clue and select your answer on the map or in the province index. Hints and extra attempts reduce the points for that stop. Your journal and best scores are saved in this browser.</p>'+
 '<h3>Explore the data</h3><p>Press / to search in English or Thai. The province index links its sortable table and population–economy chart to the map. Open Data sources for dates, methods and credits.</p>');
}
$('help-btn').onclick=guide;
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
 ['2025 census population',num(p.population)+' residents'],['Area',num(p.area)+' km²'],['Population density',num(p.density)+' residents/km²'],
 ['2024 gross provincial product','฿'+num(p.gpp)+' million'],['2024 GPP per capita','฿'+num(p.gppPerCapita)],['Capital coordinates',p.capital[1].toFixed(4)+'° N, '+p.capital[0].toFixed(4)+'° E']])+
 '<h3>Landscape</h3>'+table([['Rice paddy',num(cover.paddy)+'%'],['Forest',num(cover.forest)+'%'],['Other cropland',num(cover.cropland)+'%'],['Urban',num(cover.urban)+'%']])+
 '<p class="source-note">Selected land-cover classes from 2013 MODIS satellite observations. The percentages refer to provincial land area.</p>'+
 '<div class="live-header"><h3>Conditions at the capital</h3><button id="refresh-live" class="tool" title="Refresh field conditions" aria-label="Refresh field conditions">'+icon('refresh')+'</button></div><div id="weather" role="status">'+liveTable()+'</div><p class="source-note">Weather by '+link(credits[3].url,'Open-Meteo')+'. Air quality by '+link(credits[4].url,'CAMS via Open-Meteo')+'.</p>','details');
 $('refresh-live').onclick=()=>updateConditions(true);
 $('refresh-live').disabled=!conditions;
}
$('dossier-btn').onclick=details;
function setLens(key){
 const next=lenses.find(l=>l.key===key);if(!next)return;lens=key;map?.setLens(key);writeSelection();
 document.body.classList.toggle('statistical-lens',key!=='terrain');
 $('lenses').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===key)));
 const colors=[['Lowland','#b3b465'],['Forest','#658850'],['Highland','#a09671'],['Water','#438d96']];
 $('legend').innerHTML=key==='terrain'?'<span class="legend-title">Terrain</span>'+colors.map(([n,c])=>'<span class="legend-item"><span class="swatch" style="background:'+c+'"></span>'+n+'</span>').join(''):'<span class="legend-title">'+next.title+' · Quintiles</span><span class="legend-item">Low <span class="ramp"></span> High</span>';
}
$('lenses').innerHTML=lenses.map(l=>'<button class="lens-btn" data-key="'+l.key+'" title="'+l.title+' lens" aria-label="'+l.title+'">'+icon(l.icon)+'<span>'+l.title+'</span></button>').join('');
$('lenses').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b)setLens(b.dataset.key);});
setLens(lens);
const layerMenu=$('layer-menu'),layerButton=$('layers-btn');
layerMenu.innerHTML='<b>Map layers</b>'+Object.entries(layers).map(([k,n])=>'<label><input type="checkbox" data-layer="'+k+'" checked>'+n+'</label>').join('');
layerMenu.insertAdjacentHTML('beforeend','<button type="button" id="lightweight-btn" class="renderer-choice">Use lightweight map</button><small id="renderer-status" role="status"></small>');
layerMenu.addEventListener('change',e=>{
 const key=e.target.dataset.layer;if(!(key in layerState))return;
 layerState[key]=e.target.checked;map?.setLayer(key,e.target.checked);
});
$('lightweight-btn').onclick=()=>{const next=mode==='webgl'?'canvas':'webgl';activateMap(next,true);};
for(const [id,action] of Object.entries({
 'orbit-left':()=>map?.orbit?.(-18),'orbit-right':()=>map?.orbit?.(18),
 'tilt-camera':()=>map?.orbit?.(0,map.getState().pitch<49?22:-22),'north-reset':()=>map?.north?.()
})){if($(id))$(id).onclick=action;}
if($('discover-nav'))$('discover-nav').onclick=()=>discover?.open();
function toggleLayers(open){layerMenu.hidden=!open;layerButton.setAttribute('aria-expanded',String(open));}
layerButton.onclick=()=>toggleLayers(layerMenu.hidden);
document.addEventListener('click',e=>{if(!layerMenu.contains(e.target)&&!layerButton.contains(e.target))toggleLayers(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!layerMenu.hidden){toggleLayers(false);layerButton.focus();}if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!document.querySelector('dialog[open]')&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();explorer?.open();}});
$('zoom-in').onclick=()=>map?.zoomBy(1.32);$('zoom-out').onclick=()=>map?.zoomBy(1/1.32);$('zoom-reset').onclick=fitCountry;
function fitCountry(){
 if(visiting){
  const saved=visiting;visiting=null;discover?.ended();
  choose(saved.selected,{reveal:saved.picked});setLens(saved.lens);
  map.setLayer('relief',layerState.relief);map.reset();
 }else map?.fitCountry();
}
function nationalHome(){
 visiting=null;discover?.ended();setPlaces(null);
 document.body.dataset.provincePicked='false';
 map?.setLayer('relief',layerState.relief);
 if(selected)map?.select(selected.id);
 writeSelection();map?.reset();document.querySelector('#map canvas')?.focus({preventScroll:true});
}
$('map-nav').onclick=nationalHome;
$('map').addEventListener('keydown',e=>{
 if(e.ctrlKey || e.metaKey || !['Home','End'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 if(e.key==='Home')nationalHome();else fitCountry();
},{capture:true});
$('index-nav').onclick=$('search-btn').onclick=()=>explorer?.open();
$('exp-nav').onclick=$('play-btn').onclick=$('mission-open').onclick=()=>expeditions?.open();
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
 map?.setExpedition(s);
 $('mission-strip').hidden=!s.active;$('mission-count').textContent=s.routeTitle+' · Stop '+s.stop+'/'+s.total;
 $('mission-text').textContent=s.feedback||s.hint||s.clue;$('play-btn').querySelector('span').textContent=s.active?'Expedition log':'Start expedition';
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
 const asset=p.id==='10'?'bangkok':p.region.toLowerCase();$('province-art').src='./assets/art/'+asset+'.webp';
 $('province-art').alt=p.id==='10'?'Illustration of Wat Arun on the Chao Phraya River in Bangkok':'Illustrated landscape of '+regions[p.region]+' Thailand';
 if(reveal)$('coordinates').textContent=p.capital[1].toFixed(2)+'° N, '+p.capital[0].toFixed(2)+'° E';
 drawYields(p);updateConditions();
 if(guess&&expeditions?.state().active)expeditions.guess(p.id);
}
async function readJson(file){const r=await fetch('./data/'+file+'.json');if(!r.ok)throw Error('Missing '+file);return r.json();}
function writeSelection(){
 if(!initialized || !selected)return;
 const state=new URLSearchParams();
 if(document.body.dataset.provincePicked==='true')state.set('province',selected.id);
 if(lens!=='terrain')state.set('lens',lens);
 const hash=state.toString();
 if(location.hash.slice(1)!==hash)history.replaceState(null,'',location.pathname+location.search+(hash?'#'+hash:''));
}
function readLocation(){
 const h=new URLSearchParams(location.hash.slice(1));
 const p=provinces.find(item=>item.id===h.get('province'));
 const key=lenses.find(item=>item.key===h.get('lens'))?.key||'terrain';
 if(initialized && visiting){visiting=null;discover?.ended();map.setLayer('relief',layerState.relief);map.reset();}
 choose(p?.id||'10',{focus:!!p});setLens(key);
 if(initialized && !p)map.reset();
}
function setPlaces(list,{language='en'}={}){
 discovered=list;pinLanguage=language;map?.setPlaces?.(list,language);
 $('discover-nav')?.classList.toggle('active',!!list);
 $('map-nav').classList.toggle('active',!list);
}
function startVisit(place){
 if(!map||!place)return;
 if(!visiting)visiting={pose:map.capture(),view:map.getState(),mode,selected:selected.id,lens,picked:document.body.dataset.provincePicked==='true'};
 visiting.place=place;
 if(place.provinceId)choose(String(place.provinceId),{reveal:true});
 setLens('terrain');if(place.model)map.setLayer('relief',true);map.visit(place);
}
function returnVisit(){
 if(!visiting)return;
 const saved=visiting;visiting=null;
 choose(saved.selected,{reveal:saved.picked});setLens(saved.lens);map.setLayer('relief',layerState.relief);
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
  $('coordinates').title=document.body.dataset.provincePicked==='true'?'Selected provincial capital':'Map center';
 }
 overview?.update(view);
 if($('world-tier'))$('world-tier').textContent=mode==='canvas'?'Lightweight map':({Country:'Country view',Region:'Regional view',Local:'Local view'}[tier]||'3D world');
}
async function activateMap(requested,saveChoice=false,reason=''){
 const request=++mapRequest,previous=map;
 const previousView=previous?.getState();
 const options={geo,provinceData:provinces,heritage,rivers,places,selected:selected?.id||'10',
  onPlace:id=>discover?.showPlace(id),
  onView:publishView,onZoom:zoom=>{$('zoom-value').textContent=Math.round(zoom*100)+'%';},
  onSelect:(n,id)=>choose(id||n,{guess:true}),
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
 map.setLens(lens);if(expeditions)map.setExpedition(expeditions.state());
 if(discovered)map.setPlaces(discovered,pinLanguage);
 if(visiting?.place){if(visiting.place.model)map.setLayer('relief',true);map.visit(visiting.place);}
 publishView(map.getState());discover?.modeChanged?.();
}
async function start(){
 [dataset,geo,heritage,rivers,places]=await Promise.all([readJson('provinces'),readJson('geo'),readJson('heritage'),readJson('rivers').catch(()=>[]),readJson('places').catch(()=>[])]);
 const geoIndex=new Map(geo.provinces.map(p=>[p.id,p]));provinces=dataset.provinces.map(p=>{const coverPct=geoIndex.get(p.id)?.coverPct||{};return {...p,coverPct,paddy:coverPct.paddy};});
 await activateMap(preferredMode());
 overview=createOverview($('kingdom-overview'),{geo,provinces,onCenter:(lon,lat)=>map.flyTo(lon,lat)});overview.update(map.getState());
 explorer=createExplorer({provinces,onSelect:name=>choose(name,{focus:true,guess:true})});expeditions=createExpeditions({onChange:mission});mission(expeditions.state());
 discover=createDiscover({places,onFit:list=>map.fitPlaces(list),onFilter:setPlaces,onVisit:startVisit,onReturn:returnVisit,getMode:()=>mode});
 readLocation();initialized=true;
 window.addEventListener('hashchange',readLocation);
 $('map-loading').hidden=true;$('coverage').textContent=provinces.length+' provinces';
 // Read-only geographic and rendering measurements for browser verification.
 window.thaiCiv=Object.freeze({
  state:()=>map.getState(),diagnostics:()=>map.diagnostics?.()||{renderer:'Canvas2D'},
  project:(lon,lat,h)=>map.projectGeographic?.(lon,lat,h),groundAt:(x,y)=>map.groundAt?.(x,y),
  projectWorld:(lon,lat,h)=>map.projectWorld?.(lon,lat,h)
 });
}
start().catch(error=>{console.error(error);$('map-loading').innerHTML='The atlas could not load.<br><button id="retry-atlas" class="outline-btn">Reload atlas</button>';$('retry-atlas').onclick=()=>location.reload();});

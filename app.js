import { createMap } from './map.js';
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
let provinces=[], geo, dataset, heritage=[], map, expeditions, explorer, selected, lens='terrain';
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
 '<h3>Survey Thailand</h3><p>Select a province or city on the map to open its dossier. Drag to pan, scroll or pinch to zoom, and use the crosshair to fit the whole country. Choose World map to restore the opening view. On a keyboard, focus the map, use the arrow keys to pan, + or − to zoom, and Home to reset.</p>'+
 '<h3>Read the map</h3><p>Switch lenses to compare provinces. Terrain combines elevation, land cover and rivers. The other lenses divide provinces into five groups by their reported values. The layers control toggles boundaries, hexes, names, landmarks and relief.</p>'+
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
 return table([['Air temperature',w.temperature==null?'Unavailable':num(w.temperature)+' °C'],['Relative humidity',w.humidity==null?'Unavailable':num(w.humidity)+'%'],['Wind speed',w.wind==null?'Unavailable':num(w.wind)+' km/h'],['Weather model time',time(w)],['U.S. AQI',num(a.aqi)],['PM₂.₅',a.pm25==null?'Unavailable':num(a.pm25)+' µg/m³'],['Air-quality model time',time(a)]]);
}
function details(){
 if(!selected)return;
 const p=selected,cover=p.coverPct;
 showDialog(p.name,'Province dossier · TH-'+p.id,
 '<p>'+escapeHtml(p.thai)+' · '+escapeHtml(regions[p.region])+' Thailand</p>'+table([
 ['2025 census population',num(p.population)+' residents'],['Area',num(p.area)+' km²'],['Population density',num(p.density)+' residents/km²'],
 ['2024 gross provincial product','฿'+num(p.gpp)+' million'],['2024 GPP per capita','฿'+num(p.gppPerCapita)],['Capital coordinates',p.capital[1].toFixed(4)+'° N, '+p.capital[0].toFixed(4)+'° E']])+
 '<h3>Landscape</h3>'+table([['Rice paddy',num(cover.paddy)+'%'],['Forest',num(cover.forest)+'%'],['Other cropland',num(cover.cropland)+'%'],['Urban',num(cover.urban)+'%']])+
 '<p class="source-note">Selected land-cover classes from 2013 MODIS satellite observations. The percentages refer to provincial land area.</p>'+
 '<h3>Conditions at the capital</h3><div id="modal-live">'+liveTable()+'</div><p class="source-note">Weather by '+link(credits[3].url,'Open-Meteo')+'. Air quality by '+link(credits[4].url,'CAMS via Open-Meteo')+'.</p>','details');
}
$('dossier-btn').onclick=details;
function setLens(key){
 const next=lenses.find(l=>l.key===key);if(!next)return;lens=key;map?.setLens(key);
 $('lenses').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===key)));
 $('lens-banner').textContent=next.title+' map';
 const colors=[['Lowlands','#b7ba72'],['Uplands','#7e9b60'],['Highlands','#a19a81'],['Water','#285969']];
 $('legend').innerHTML=key==='terrain'?'<span class="legend-title">Terrain</span>'+colors.map(([n,c])=>'<span class="legend-item"><span class="swatch" style="background:'+c+'"></span>'+n+'</span>').join(''):'<span class="legend-title">'+next.title+' · Quintiles</span><span class="legend-item">Low <span class="ramp"></span> High</span>';
}
$('lenses').innerHTML=lenses.map(l=>'<button class="lens-btn" data-key="'+l.key+'">'+icon(l.icon)+l.title+'</button>').join('');
$('lenses').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b)setLens(b.dataset.key);});
setLens(lens);
const layerMenu=$('layer-menu'),layerButton=$('layers-btn');
layerMenu.innerHTML='<b>Map layers</b>'+Object.entries(layers).map(([k,n])=>'<label><input type="checkbox" data-layer="'+k+'" checked>'+n+'</label>').join('');
layerMenu.addEventListener('change',e=>map?.setLayer(e.target.dataset.layer,e.target.checked));
function toggleLayers(open){layerMenu.hidden=!open;layerButton.setAttribute('aria-expanded',String(open));}
layerButton.onclick=()=>toggleLayers(layerMenu.hidden);
document.addEventListener('click',e=>{if(!layerMenu.contains(e.target)&&!layerButton.contains(e.target))toggleLayers(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!layerMenu.hidden){toggleLayers(false);layerButton.focus();}if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!document.querySelector('dialog[open]')&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();explorer?.open();}});
$('zoom-in').onclick=()=>map?.zoomBy(1.32);$('zoom-out').onclick=()=>map?.zoomBy(1/1.32);$('zoom-reset').onclick=()=>map?.fitCountry();
$('map-nav').onclick=()=>{map?.reset();document.querySelector('#map canvas')?.focus({preventScroll:true});};
$('index-nav').onclick=$('search-btn').onclick=()=>explorer?.open();
$('exp-nav').onclick=$('play-btn').onclick=$('mission-open').onclick=()=>expeditions?.open();
function mission(s){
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
 const cells=[['population','people','Citizens',short(p.population),''],['coins','coins','Gold · GPP','฿'+short(p.gpp*1e6),''],['layers','people','Food · paddy',num(p.paddy),'%'],['area','area','Land',num(p.area),'km²']];
 $('yields').innerHTML=cells.map(([i,c,l,v,u])=>'<div class="yield-cell"><div class="yield-label"><span class="'+c+'">'+icon(i)+'</span>'+l+'</div><div class="yield-value">'+v+(u?' <small>'+u+'</small>':'')+'</div></div>').join('');
}
async function updateConditions(force=false){
 if(!selected)return;lastLiveCheck=Date.now();const p=selected,seq=++requestSequence;conditions=null;
 $('refresh-live').disabled=true;$('weather').innerHTML='<p class="weather-loading">Checking conditions at the capital…</p>';
 try{const data=await getConditions(p.capital[1],p.capital[0],{force});if(seq!==requestSequence)return;conditions=data;const w=data.weather,a=data.air;
 const time=f=>f.time?datedTime.format(new Date(f.time))+' ICT':'';
 $('weather').innerHTML='<div class="weather-grid"><div class="weather-main">'+icon('weather')+'<strong>'+(w.temperature===null?'—':num(w.temperature)+'°C')+'</strong></div><div class="weather-detail">'+escapeHtml(w.description || 'Weather unavailable')+'<br>'+(a.aqi===null?'Air quality unavailable':'U.S. AQI '+num(a.aqi))+'</div></div>'+
 '<p class="weather-time">'+(w.time?'Weather · '+time(w)+' · '+w.status:'Weather feed unavailable')+'<br>'+(a.time?'Air · '+time(a)+' · '+a.status:'Air-quality feed unavailable')+'</p>';
 if(modal.open&&dialogMode==='details'&&$('modal-live'))$('modal-live').innerHTML=liveTable();
 }catch{if(seq===requestSequence)$('weather').textContent='Conditions unavailable. Use refresh to try again.';}
 finally{if(seq===requestSequence)$('refresh-live').disabled=false;}
}
$('refresh-live').onclick=()=>updateConditions(true);
let lastLiveCheck=Date.now();
function refreshVisibleConditions(){
 if(!document.hidden && selected && Date.now()-lastLiveCheck>=600000)updateConditions();
}
setInterval(refreshVisibleConditions,60000);
document.addEventListener('visibilitychange',refreshVisibleConditions);
function choose(name,{focus=false,guess=false}={}){
 const p=provinces.find(x=>x.name===name||x.id===name);if(!p)return;
 selected=p;map?.select(p.id,{focus});
 $('iso-code').textContent='TH–'+p.id;$('province-name').textContent=p.name;$('thai').textContent=p.thai;$('region').textContent=regions[p.region]+' Thailand';$('blurb').textContent=blurb(p);
 $('art-tag').innerHTML=icon(p.id==='10'?'star':'pin')+(p.id==='10'?'National capital':'Regional illustration');
 const asset=p.id==='10'?'bangkok':p.region.toLowerCase();$('province-art').src='./assets/art/'+asset+'.webp';
 $('province-art').alt=p.id==='10'?'Illustration of Wat Arun on the Chao Phraya River in Bangkok':'Illustrated landscape of '+regions[p.region]+' Thailand';
 $('coordinates').textContent=p.capital[1].toFixed(2)+'° N, '+p.capital[0].toFixed(2)+'° E';
 drawYields(p);$('dossier-content').scrollTop=0;updateConditions();
 if(guess&&expeditions?.state().active)expeditions.guess(p.id);
}
async function readJson(file){const r=await fetch('./data/'+file+'.json');if(!r.ok)throw Error('Missing '+file);return r.json();}
async function start(){
 [dataset,geo,heritage]=await Promise.all(['provinces','geo','heritage'].map(readJson));
 const geoIndex=new Map(geo.provinces.map(p=>[p.id,p]));provinces=dataset.provinces.map(p=>{const coverPct=geoIndex.get(p.id)?.coverPct||{};return {...p,coverPct,paddy:coverPct.paddy};});
 map=createMap($('map'),{geo,provinceData:provinces,heritage,selected:'Bangkok',onSelect:(n,id)=>choose(id||n,{guess:true})});
 explorer=createExplorer({provinces,onSelect:name=>choose(name,{focus:true,guess:true})});expeditions=createExpeditions({onChange:mission});mission(expeditions.state());
 choose('10');setLens(lens);$('map-loading').hidden=true;$('coverage').textContent=provinces.length+' provinces';
}
start().catch(error=>{console.error(error);$('map-loading').innerHTML='The atlas could not load.<br><button id="retry-atlas" class="outline-btn">Reload atlas</button>';$('retry-atlas').onclick=()=>location.reload();});

import { icon } from './icons.js';
import { lensDefinitions, headlineDefinitions, formatMetric, nationalValue } from './atlas-metrics.js';
import { createReports, escapeHtml as esc, sourceLine } from './atlas-reports.js';
import { createLegend } from './atlas-legend.js';

const $=id=>document.getElementById(id);
const mapLayers=[
  ['labels','Place names','pin'],['grid','Hex grid','grid'],['borders','Boundaries','boundaries'],
  ['relief','Terrain symbols','mountain'],['rivers','Rivers','river'],['culture','Culture','lotus'],
];
const quickKeys=['terrain','population','income','education'];
const chapters=['About this map','Yields','Provinces','Terrain','Lenses','Heritage','Sources'];

function modalEvents(dialog) {
  dialog.querySelector('[data-modal-close]').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)dialog.close();
  });
}

function buildAlmanac(dataset,provinces,credits) {
  const dialog=$('hud-almanac'),nav=$('almanac-chapters'),article=$('almanac-article');
  nav.innerHTML=chapters.map((name,i)=>'<button type="button" data-chapter="'+i+'">'+name+'</button>').join('');
  const sources=[...(dataset.sources || []),...(credits || [])].filter((source,i,list)=>
    list.findIndex(other=>other.url===source.url && other.title===source.title)===i);
  function render(name) {
    if(!chapters.includes(name))name=chapters[0];
    nav.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(chapters[i]===name)));
    const sections={
      'About this map':'<p>Explore Thailand’s '+provinces.length+' provinces as a three-dimensional strategy map. Each province banner links its capital to the people, industries and landscapes around it.</p>'+
        '<h3>Reading the map</h3><p>Zoom from the country view into a settlement to see its leading industry and local figures. Select a banner for the province dossier. The minimap follows your camera as you travel.</p>'+
        '<h3>Exploring Thailand</h3><p>The province index compares the country in a table or chart. Discover places opens a bilingual field guide to destinations. Expeditions turn the same map into a geography challenge.</p>',
      'Yields':'<p>The national bar summarizes the published population, economic output and employment measures. Select a figure to compare provinces and regions.</p>'+
        headlineDefinitions.map(item=>'<h3>'+icon(item.icon)+esc(item.title)+'</h3><p>'+esc(item.description)+'</p>').join(''),
      'Provinces':'<p>Thailand’s '+provinces.length+' provincial areas include Bangkok. Select a nameplate or search by its English or Thai name to open the provincial dossier.</p>'+
        '<h3>Regions</h3><p>'+esc(dataset.regionMethod || 'Provinces are grouped into six regions.')+'</p>'+
        '<div class="almanac-regions">'+[...new Set(provinces.map(p=>p.region))].sort().map(r=>'<div><b>'+esc(r)+'</b><span>'+provinces.filter(p=>p.region===r).length+' provinces</span></div>').join('')+'</div>',
      'Terrain':'<p>Measured elevation and land cover shape the map. Illustrative models show settlements, forests, hills, temples and cultivated land.</p><h3>Map layers</h3><p>Use Map in the bottom toolbar to change place names, hexes, boundaries, terrain symbols and rivers. The same menu switches between the 3D world and the lightweight map.</p>',
      'Lenses':'<p>Each statistical lens colors provinces by the selected measure. The legend shows the distribution of reported provincial values. Use the histogram or its two range controls to isolate part of that distribution.</p>'+
        lensDefinitions.filter(l=>l.key!=='terrain').map(l=>'<h3>'+icon(l.icon)+esc(l.title)+'</h3><p>'+esc(l.description)+'</p>').join(''),
      'Heritage':'<p>Heritage symbols mark Thailand’s UNESCO World Heritage properties. Select Heritage on the bottom bar to show or hide their locations.</p><h3>Places to visit</h3><p>Open Discover places to browse river temples, historic towns and landscapes, then travel to a destination on the map.</p>',
      'Sources':sources.map(s=>'<div class="hud-source-entry"><h3>'+esc(s.title || s.name)+'</h3><p>'+esc(s.method || s.description || '')+'</p>'+sourceLine({...s,title:s.publisher || s.name || s.title})+'</div>').join(''),
    };
    article.innerHTML='<h2>'+icon('book')+esc(name)+'</h2>'+sections[name];
    article.scrollTop=0;
  }
  nav.onclick=e=>{const b=e.target.closest('[data-chapter]');if(b)render(chapters[+b.dataset.chapter]);};
  // The utility buttons have their own existing actions. Close this dialog before the next one opens.
  $('atlas-tools').addEventListener('click',e=>{if(e.target.closest('button'))dialog.close();},true);
  modalEvents(dialog);
  return section=>{render(section || chapters[0]);if(!dialog.open)dialog.showModal();};
}

export function createAtlasHud({dataset,provinces,onLens,onRange,onProvince,onLayer,layerState={},getShareUrl=()=>location.href,credits=[]}) {
  const top=$('atlas-topbar'),totals=$('national-totals'),dock=$('atlas-dock'),picker=$('lens-picker');
  const legend=$('legend'),layers=$('layer-menu'),report=$('metric-report'),council=$('council-panel'),share=$('share-panel');
  const almanac=buildAlmanac(dataset,provinces,credits);
  const histogram=createLegend(legend,dataset,provinces,onRange);
  const panels=[picker,layers,report,share];
  let activePanel=null,trigger=null,lensKey=null,legendClosed=false,currentLayers={...layerState};

  const reports=createReports({dataset,provinces,report,council,onProvince,onLens,closePanels});
  const help=$('hud-help');
  const guide=[
    ['Camera',[['Drag','Pan the map'],['Scroll / pinch / + / −','Zoom'],['Arrow keys','Pan the focused map'],['Q / E or right-drag','Orbit in 3D'],['R','Face north in 3D'],['End','Fit Thailand']]],
    ['Atlas',[['/','Find a province'],['Enter','Select the center of the focused map'],['Home','Return to the national atlas'],['L','Cycle map lenses'],['?','Open the field guide'],['Esc','Close the active panel']]],
    ['Elephant troop',[['Elephants','Center and select the troop'],['Click / tap','Move to a hex on Thai land or up to two hexes offshore'],['Enter','Move to the hex at the center of the focused map'],['Esc','Deselect the troop']]],
  ];
  help.querySelector('.hud-guide-body').innerHTML=guide.map(([section,rows])=>'<section><h3>'+section+'</h3><dl>'+
    rows.map(([keys,action])=>'<div><dt><kbd>'+keys+'</kbd></dt><dd>'+action+'</dd></div>').join('')+'</dl></section>').join('');
  modalEvents(help);

  totals.innerHTML=headlineDefinitions.map(item=>{
    const v=nationalValue(dataset,provinces,item.key);
    const value=Number.isFinite(v)?formatMetric(item.key,v,true):'—';
    return '<button type="button" data-national-stat="'+esc(item.key)+'" aria-expanded="false" aria-controls="metric-report" aria-label="'+esc(item.title+', '+value)+'" title="'+esc(item.title)+'" style="--stat:'+esc(item.color)+'">'+icon(item.icon)+'<strong>'+esc(value)+'</strong></button>';
  }).join('');
  totals.hidden=false;
  const lensButton=l=>'<button type="button" class="lens-btn" data-key="'+esc(l.key)+'" aria-label="'+esc(l.title)+'" title="'+esc(l.title)+' lens" aria-pressed="false">'+icon(l.icon)+'<span>'+esc(l.title)+'</span></button>';
  $('lenses').innerHTML=quickKeys.map(key=>lensDefinitions.find(l=>l.key===key)).filter(Boolean).map(lensButton).join('');
  picker.innerHTML='<div class="hud-panel-title"><h2>Choose a lens</h2><button type="button" class="hud-close" data-dismiss aria-label="Close lens picker">×</button></div>'+
    '<div class="hud-lens-grid">'+[...new Set(lensDefinitions.map(l=>l.group))].map(group=>{
      const items=lensDefinitions.filter(l=>l.group===group);
      return '<section><h3>'+icon(items[0].icon)+esc(group)+'</h3><div>'+items.map(l=>
        '<button type="button" class="hud-lens-tile" data-key="'+esc(l.key)+'" aria-pressed="false"><span class="hud-mini-coin">'+icon(l.icon)+'</span>'+esc(l.title)+
        '<i style="background:linear-gradient(90deg,'+l.colors.join(',')+')"></i></button>').join('')+'</div></section>';
    }).join('')+'</div>';
  $('map-switches').innerHTML=mapLayers.map(([key,title,symbol])=>
    '<label class="hud-switch">'+icon(symbol)+'<span>'+title+'</span><input type="checkbox" role="switch" data-layer="'+key+'"></label>').join('');

  function updateLayers(state) {
    currentLayers={...currentLayers,...state};
    for(const input of layers.querySelectorAll('[data-layer]'))input.checked=!!currentLayers[input.dataset.layer];
    const count=mapLayers.filter(([key])=>currentLayers[key]).length;
    $('layer-count').textContent=count;
    $('layers-btn').dataset.on=String(count>0);
    $('layers-btn').title='Map layers · '+count+' enabled';
    $('heritage-btn').setAttribute('aria-pressed',String(!!currentLayers.heritage));
  }
  function setLayer(key,on) {onLayer(key,on);updateLayers({[key]:on});}
  $('heritage-btn').onclick=()=>setLayer('heritage',!currentLayers.heritage);
  layers.addEventListener('change',e=>{if(e.target.dataset.layer)setLayer(e.target.dataset.layer,e.target.checked);});

  let layoutFrame=0;
  function notifyLayout() {
    if(layoutFrame)return;
    layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;document.dispatchEvent(new Event('atlas:hud-layout'));});
  }
  function displayLegend() {legend.hidden=lensKey==='terrain' || !lensKey || legendClosed || activePanel===picker || activePanel===layers;notifyLayout();}
  function positionTopPanel() {
    if(![report,share].includes(activePanel)||!trigger)return;
    const anchor=trigger.getBoundingClientRect(),rect=activePanel.offsetParent.getBoundingClientRect(),width=activePanel.offsetWidth;
    const x=activePanel===share?anchor.right-width:anchor.left-12;
    activePanel.style.left=Math.max(8,Math.min(x-rect.left,rect.width-width-8))+'px';
  }
  function closeLegend() {
    legendClosed=true;histogram.clear();legend.replaceChildren();displayLegend();
    (dock.querySelector('[aria-pressed=true][data-key]') || $('all-lenses-btn')).focus({preventScroll:true});
  }
  function closeTransient(restore=false) {
    const previous=trigger;
    panels.forEach(panel=>panel.hidden=true);
    trigger?.setAttribute('aria-expanded','false');
    activePanel=null;trigger=null;displayLegend();
    if(restore && previous?.isConnected)previous.focus({preventScroll:true});
  }
  function closeCouncil(restore=false) {
    council.hidden=true;document.body.classList.remove('council-open');notifyLayout();
    $('council-btn').setAttribute('aria-expanded','false');
    if(restore)$('council-btn').focus({preventScroll:true});
  }
  function closePanels() {closeTransient();closeCouncil();}
  function openPanel(panel,button) {
    if(!council.hidden && matchMedia('(max-width: 680px), (orientation: landscape) and (max-height: 540px)').matches)closeCouncil();
    const same=activePanel===panel&&button===trigger;closeTransient(same);
    if(same)return false;
    activePanel=panel;trigger=button;panel.hidden=false;
    trigger.setAttribute('aria-expanded','true');displayLegend();positionTopPanel();
    return true;
  }
  function updateLens(key) {
    const lens=lensDefinitions.find(l=>l.key===key);
    if(!lens)return;
    const changed=key!==lensKey;
    lensKey=key;legendClosed=false;
    for(const b of [...dock.querySelectorAll('[data-key]'),...picker.querySelectorAll('[data-key]')])b.setAttribute('aria-pressed',String(b.dataset.key===key));
    if(changed || !legend.childElementCount)histogram.draw(lens);
    displayLegend();
  }
  function useLens(key,focusButton) {
    closeTransient();onLens(key);updateLens(key);
    focusButton?.focus({preventScroll:true});
  }
  const toolbarButtons=[...dock.querySelectorAll('button')];
  function toolbarFocus(button) {
    for(const item of toolbarButtons)item.tabIndex=item===button?0:-1;
  }
  toolbarFocus(toolbarButtons[0]);
  dock.addEventListener('focusin',e=>{if(toolbarButtons.includes(e.target))toolbarFocus(e.target);});
  dock.addEventListener('keydown',e=>{
    const index=toolbarButtons.indexOf(e.target);
    if(index<0)return;
    const last=toolbarButtons.length-1;
    const next={ArrowRight:(index+1)%(last+1),ArrowLeft:(index+last)%(last+1),Home:0,End:last}[e.key];
    if(next===undefined)return;
    e.preventDefault();toolbarButtons[next].focus();
  });
  dock.onclick=e=>{const b=e.target.closest('[data-key]');if(b)useLens(b.dataset.key,b);};
  $('all-lenses-btn').onclick=e=>{
    const b=e.currentTarget;
    if(openPanel(picker,b))picker.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  };
  picker.addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b)useLens(b.dataset.key,$('all-lenses-btn'));});
  $('layers-btn').onclick=e=>{if(openPanel(layers,e.currentTarget))layers.querySelector('input')?.focus({preventScroll:true});};
  totals.onclick=e=>{
    const button=e.target.closest('[data-national-stat]');if(!button)return;
    if(openPanel(report,button)){reports.openReport(button.dataset.nationalStat);positionTopPanel();report.focus({preventScroll:true});}
  };
  $('council-btn').onclick=()=>{
    closeTransient();
    if(!council.hidden){closeCouncil(true);return;}
    reports.openAdvisor();council.hidden=false;document.body.classList.add('council-open');notifyLayout();
    $('council-btn').setAttribute('aria-expanded','true');council.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  };
  $('share-btn').onclick=e=>{
    if(!openPanel(share,e.currentTarget))return;
    $('share-url').value=getShareUrl();$('share-message').textContent='';
    $('copy-link').focus({preventScroll:true});
  };
  $('copy-link').onclick=async()=>{
    try{await navigator.clipboard.writeText($('share-url').value);$('share-message').textContent=document.documentElement.lang==='th'?'คัดลอกลิงก์แล้ว':'Link copied.';}
    catch{$('share-url').select();$('share-message').textContent=document.documentElement.lang==='th'?'เลือกแล้วคัดลอกลิงก์นี้':'Select and copy this link.';}
  };
  const openAlmanac=section=>{closeTransient();almanac(section);};
  const openHelp=()=>{closeTransient();if(!help.open)help.showModal();};
  $('almanac-btn').onclick=()=>openAlmanac();$('help-btn').onclick=openHelp;
  for(const panel of [...panels,council,legend]){
    panel.addEventListener('click',e=>{
      if(!e.target.closest('[data-dismiss]'))return;
      if(panel===council)closeCouncil(true);
      else if(panel===legend)closeLegend();
      else closeTransient(true);
    });
  }
  document.addEventListener('pointerdown',e=>{
    if(activePanel&&!activePanel.contains(e.target)&&!top.contains(e.target)&&!dock.contains(e.target))closeTransient();
  });
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||document.body.dataset.fieldwork||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){
      if(activePanel){e.preventDefault();closeTransient(true);}
      else if(!council.hidden){e.preventDefault();closeCouncil(true);}
      else if(!legend.hidden){e.preventDefault();closeLegend();}
      return;
    }
    if(e.target.closest('input,textarea,select,[contenteditable=true]'))return;
    if(e.key==='?'){e.preventDefault();openHelp();}
    else if(e.key.toLowerCase()==='l'){
      e.preventDefault();const i=lensDefinitions.findIndex(l=>l.key===lensKey);
      useLens(lensDefinitions[(i+1)%lensDefinitions.length].key);
    }
  });
  window.addEventListener('resize',positionTopPanel);
  totals.addEventListener('scroll',positionTopPanel,{passive:true});
  updateLayers(layerState);updateLens('terrain');
  return {updateLens,updateLayers,closePanels,openAlmanac,openHelp};
}

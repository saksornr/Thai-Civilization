import { icon } from './icons.js';
import { headlineDefinitions, lensDefinitions, metricValue, formatMetric, nationalValue, metricSource, sectorInfo } from './atlas-metrics.js';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

const esc = escapeHtml;
const present = Number.isFinite;
const close = label => '<button type="button" class="hud-close" data-dismiss aria-label="Close '+label+'">×</button>';
const definitions = new Map([...lensDefinitions, ...headlineDefinitions].map(item => [item.key, item]));

function definition(key) {
  if (definitions.has(key)) return definitions.get(key);
  const sector = sectorInfo(key.replace(/^sector-/, ''));
  return { key, title: sector.title, icon: sector.icon, color:'#e3b654', unit:'Current-price output',
    description: 'Value added by this industry in the provincial economic accounts.' };
}

export function sourceLine(source) {
  if (!source) return '';
  const label = [source.title, source.date].filter(Boolean).join(' · ');
  return '<p class="hud-source">'+(source.url ? '<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>' : esc(label))+'</p>';
}

function stats(provinces, key) {
  return provinces.map(p => ({name:p.name, value:metricValue(p,key), id:p.id, region:p.region}))
    .filter(row => present(row.value)).sort((a,b) => b.value-a.value || a.name.localeCompare(b.name));
}

function rankedRows(rows, key, action, maxValue, valueLabel = null) {
  if (!rows.length) return '<p class="hud-empty">No reported values for this selection.</p>';
  return '<div class="hud-rank-list">'+rows.map((row,i) => {
    const width = maxValue > 0 ? Math.min(100, 100*row.value/maxValue) : 0;
    const label = valueLabel ? valueLabel(row.value) : formatMetric(key,row.value,true);
    return '<button type="button" class="hud-rank" data-'+action+'="'+esc(row.id)+'"><span class="hud-rank-number">'+(i+1)+'</span>'+
      '<span class="hud-rank-name">'+esc(row.name)+'</span><strong>'+esc(label)+'</strong>'+
      '<span class="hud-rank-track"><i style="width:'+width+'%"></i></span></button>';
  }).join('')+'</div>';
}

function switches(options, active, dataKey, groupLabel) {
  return '<div class="hud-switches" role="group" aria-label="'+esc(groupLabel)+'">'+options.map(([key,label]) =>
    '<button type="button" data-'+dataKey+'="'+esc(key)+'" aria-pressed="'+(key===active)+'">'+esc(label)+'</button>').join('')+'</div>';
}

export function createReports({dataset,provinces,report,council,onProvince,onLens,closePanels}) {
  let reportKey='population', grouping='provinces', order='highest', region=null;
  let advisor='home', advisorMetric=null, industry=null;
  const regions = [...new Set(provinces.map(p=>p.region).filter(Boolean))].sort();
  const advisors = [
    {key:'economy',title:'Economy',role:'Treasurer',icon:'landmark',metric:'gpp',text:'Provincial output, leading industries and their shares of the Thai economy.'},
    {key:'people',title:'People',role:'Keeper of the census',icon:'population',metric:'population',text:'Compare provincial populations and the places with the highest density.'},
    {key:'income',title:'Household income',role:'Steward of the household',icon:'coins',metric:'income',text:'Compare reported household incomes across provinces.'},
    {key:'education',title:'Education',role:'Royal scholar',icon:'book',metric:'education',text:'Explore provincial differences in educational attainment.'},
    {key:'land',title:'Land & agriculture',role:'Surveyor',icon:'rice',metric:'paddy',text:'Compare provincial land areas and the share covered by paddy.'}
  ].filter(a => definitions.has(a.metric));
  const sectors = Object.entries(dataset.national?.sectors || {}).filter(([,v])=>present(v))
    .map(([key,value])=>({id:key,name:sectorInfo(key).title,value})).sort((a,b)=>b.value-a.value);
  function compareRows(key) {
    const rows = stats(provinces, key);
    const additive = key==='population' || key==='gpp' || key==='area' || key.startsWith('sector-');
    const regionRows = regions.map(name => {
      const members=rows.filter(row=>row.region===name);
      const sum=members.reduce((n,p)=>n+p.value,0);
      return { id:name,name,value:members.length ? (additive ? sum : sum/members.length) : null };
    }).filter(row=>present(row.value)).sort((a,b)=>b.value-a.value);
    return {rows,regionRows,additive};
  }
  function reportBody() {
    const key=reportKey, info=definition(key), {rows,regionRows,additive}=compareRows(key);
    const total=nationalValue(dataset,provinces,key);
    const unit=key==='unemployment'?'of the labour force':info.unit==='million baht'?'baht at current prices':info.unit;
    const visible=grouping==='regions' ? regionRows : rows.filter(p=>!region || p.region===region);
    const missing=grouping==='provinces' ? provinces.filter(p=>(!region||p.region===region)&&!present(metricValue(p,key)))
      .sort((a,b)=>a.name.localeCompare(b.name)) : [];
    const entries=order==='highest' ? visible : [...visible].reverse();
    const range=rows.length ? formatMetric(key,rows.at(-1).value,true)+' – '+formatMetric(key,rows[0].value,true) : '—';
    report.style.setProperty('--measure',info.color || '#d6bb7b');
    report.innerHTML='<div class="hud-report-head"><span class="hud-medallion">'+icon(info.icon)+'</span><div><small>National report</small><h2 id="report-title">'+esc(info.title)+'</h2></div>'+close('national report')+'</div>'+
      '<div class="hud-reading"><div class="hud-national-value"><strong>'+esc(present(total)?formatMetric(key,total,true):'—')+'</strong><div><p>'+esc(unit || info.title)+'</p><p>'+rows.length+' provinces reporting</p></div></div>'+
      '<p>'+esc(info.description)+'</p>'+sourceLine(metricSource(dataset,key))+
      '<h3 class="hud-rule">Provincial spread</h3><p class="hud-note">'+esc(range)+'</p>'+
      '<h3 class="hud-rule">Leaderboards</h3><div class="hud-report-switches">'+
      switches([['provinces','Provinces'],['regions','Regions']],grouping,'grouping','Geography')+
      switches([['highest','Highest'],['lowest','Lowest']],order,'order','Sort direction')+'</div>'+
      (region && grouping==='provinces'?'<button type="button" class="hud-back" data-reset-region>‹ Regions · '+esc(region)+'</button>':'')+
      (grouping==='regions'?'<p class="hud-note">'+(additive?'Total of reporting provinces in each region.':'Mean of reporting province values in each region.')+'</p>':'')+
      rankedRows(entries,key,grouping==='regions'?'region':'province',visible[0]?.value)+
      (missing.length?'<h3 class="hud-rule">Unavailable · '+missing.length+'</h3><div class="hud-unranked">'+missing.map(p=>
        '<button type="button" data-province="'+esc(p.id)+'">'+esc(p.name)+'</button>').join('')+'</div>':'')+
      (lensDefinitions.some(item=>item.key===key)?'<button type="button" class="hud-action hud-related" data-open-lens="'+esc(key)+'">'+icon('layers')+' View '+esc(info.title)+' lens</button>':'')+'</div>';
  }
  function openReport(key) {
    reportKey=key;grouping='provinces';order='highest';region=null;reportBody();report.scrollTop=0;
  }
  function openProvince(id) {
    closePanels();
    onProvince(id);
    const action=document.getElementById('dossier-btn');
    const target=action?.getClientRects().length ? action : document.querySelector('#map canvas');
    target?.focus({preventScroll:true});
  }
  function changeReport(event) {
    const button=event.target.closest('button');
    if(!button || button.hasAttribute('data-dismiss')) return;
    if(button.dataset.province){openProvince(button.dataset.province);return;}
    if(button.dataset.openLens){closePanels();onLens(button.dataset.openLens);return;}
    let nextFocus;
    if(button.dataset.grouping){grouping=button.dataset.grouping;region=null;}
    else if(button.dataset.order)order=button.dataset.order;
    else if(button.dataset.region){region=button.dataset.region;grouping='provinces';nextFocus='[data-reset-region]';}
    else if(button.hasAttribute('data-reset-region')){
      nextFocus='[data-region="'+CSS.escape(region)+'"]';region=null;grouping='regions';
    }
    else return;
    const attribute=[...button.attributes].find(attr=>attr.name.startsWith('data-'));
    reportBody();
    if(!nextFocus && attribute)nextFocus='['+attribute.name+'="'+CSS.escape(attribute.value)+'"]';
    report.querySelector(nextFocus)?.focus({preventScroll:true});
  }
  report.addEventListener('click',changeReport);

  function advisorTabs() {
    return '<div class="hud-advisor-tabs" role="group" aria-label="Choose advisor">'+
      [{key:'home',title:'All advisors',icon:'population'},...advisors].map(a=>
      '<button type="button" class="hud-coin" data-advisor="'+a.key+'" aria-label="'+esc(a.title)+'" title="'+esc(a.title)+'" aria-pressed="'+(a.key===advisor)+'">'+icon(a.icon)+'</button>').join('')+close('Council')+'</div>';
  }
  function openAdvisor(key='home') {
    advisor=advisors.some(a=>a.key===key)?key:'home';industry=null;advisorMetric=advisors.find(a=>a.key===advisor)?.metric;
    renderCouncil();council.scrollTop=0;
  }
  function renderCouncil() {
    const a=advisors.find(item=>item.key===advisor);
    if(!a){
      council.innerHTML=advisorTabs()+'<header class="hud-advisor-hero"><div><small>Your council</small><h2>Advisors</h2><p>Choose an advisor to explore Thailand’s provinces and open a place on the map.</p></div></header>'+
        '<div class="hud-advisor-body">'+advisors.map(a=>'<button class="hud-advisor-card" data-advisor="'+a.key+'"><span class="hud-medallion">'+icon(a.icon)+'</span><span><small>'+esc(a.role)+'</small><strong>'+esc(a.title)+'</strong><span>'+esc(a.text)+'</span></span></button>').join('')+'</div>';
      return;
    }
    const key=industry?'sector-'+industry:advisorMetric;
    const info=definition(key);
    const rows=stats(provinces,key);
    const national=nationalValue(dataset,provinces,key);
    const options=({economy:['gpp'],people:['population','density'],income:['income'],education:['education'],land:['paddy','area']})[advisor].filter(k=>definitions.has(k));
    let body='<div class="hud-kpis"><div><small>'+esc(info.title)+'</small><strong>'+esc(present(national)?formatMetric(key,national,true):'—')+'</strong><span>Thailand</span></div>'+
      (rows.length?'<div><small>Highest province</small><strong>'+esc(rows[0].name)+'</strong><span>'+esc(formatMetric(key,rows[0].value,true))+'</span></div>':'')+'</div>';
    if(advisor==='economy' && sectors.length && !industry){
      const gdp=nationalValue(dataset,provinces,'gpp');
      body+='<h3 class="hud-rule">Output by industry</h3><p class="hud-note">Select an industry to see its leading provinces.</p>'+
        rankedRows(sectors,'gpp','industry',sectors[0].value,v=>formatMetric('gpp',v,true)+(gdp>0?' · '+(100*v/gdp).toFixed(1)+'%':''));
    } else if(industry)body+='<button class="hud-back" data-advisor="economy">‹ All industries</button>';
    if(options.length>1) body+=switches(options.map(k=>[k,definition(k).title]),advisorMetric,'advisor-metric','Advisor measure');
    body+='<h3 class="hud-rule">'+esc(industry?sectorInfo(industry).title:info.title)+' by province</h3>'+
      rankedRows(rows,key,'province',rows[0]?.value)+sourceLine(metricSource(dataset,key));
    council.innerHTML=advisorTabs()+'<header class="hud-advisor-hero"><span class="hud-medallion">'+icon(a.icon)+'</span><div><small>'+esc(a.role)+'</small><h2>'+esc(a.title)+'</h2><p>'+esc(a.text)+'</p></div></header><div class="hud-advisor-body">'+body+'</div>';
  }
  council.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.province){openProvince(b.dataset.province);return;}
    if(b.dataset.advisor){openAdvisor(b.dataset.advisor);council.querySelector('[data-advisor="'+advisor+'"]')?.focus({preventScroll:true});}
    else if(b.dataset.industry){industry=b.dataset.industry;renderCouncil();council.scrollTop=0;council.querySelector('.hud-back')?.focus({preventScroll:true});}
    else if(b.dataset.advisorMetric){advisorMetric=b.dataset.advisorMetric;renderCouncil();council.querySelector('[data-advisor-metric="'+advisorMetric+'"]')?.focus({preventScroll:true});}
  });
  return {openReport,openAdvisor};
}

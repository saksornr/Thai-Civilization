import { createLensScale, formatMetric, unavailableColor, metricSource, metricValue } from './atlas-metrics.js';
import { icon } from './icons.js';
import { escapeHtml as esc, sourceLine } from './atlas-reports.js';

export function createLegend(panel, dataset, provinces, onRange) {
  let cleanup=()=>{};
  let range=null;
  function clear() {
    cleanup();cleanup=()=>{};
    if(range!==null)onRange(null);
    range=null;
  }
  function draw(lens) {
    clear();
    if(lens.key==='terrain'){panel.hidden=true;return;}
    const key=lens.key;
    const values=provinces.map(p=>metricValue(p,key)).filter(Number.isFinite).sort((a,b)=>a-b);
    const scale=createLensScale(provinces,key);
    panel.innerHTML='<div class="hud-panel-title"><span class="hud-mini-coin">'+icon(lens.icon)+'</span><h2>'+esc(lens.title)+'</h2><button type="button" class="hud-close" data-dismiss aria-label="Close legend">×</button></div>'+
      '<div class="hud-legend-body"><p>'+esc(lens.description)+'</p><div class="hud-histogram" aria-hidden="true"></div><div class="hud-legend-ramp" aria-hidden="true"></div><div class="hud-range-ticks"></div>'+
      '<fieldset class="hud-ranges"><legend class="visually-hidden">Filter '+esc(lens.title)+' values</legend><label>Min <input type="range" aria-label="Minimum '+esc(lens.title)+'"></label><label>Max <input type="range" aria-label="Maximum '+esc(lens.title)+'"></label></fieldset>'+
      '<div class="hud-range-readout"><output aria-live="polite"></output><button type="button" class="hud-back">Clear</button></div>'+
      (values.length<provinces.length?'<div class="hud-missing"><i style="background:'+unavailableColor+'"></i>Unavailable · '+(provinces.length-values.length)+' provinces</div>':'')+
      '<p class="hud-lens-unit">'+esc(lens.unit==='million baht'?'Baht at current prices':lens.unit)+'</p>'+sourceLine(metricSource(dataset,key))+'</div>';
    const chart=panel.querySelector('.hud-histogram');
    const ticks=panel.querySelector('.hud-range-ticks'),ramp=panel.querySelector('.hud-legend-ramp');
    const [lowInput,highInput]=panel.querySelectorAll('input');
    const output=panel.querySelector('output'),reset=panel.querySelector('.hud-back');
    if(!values.length){
      chart.hidden=true;ramp.hidden=true;panel.querySelector('fieldset').hidden=true;reset.hidden=true;
      output.textContent='No provincial values reported.';return;
    }
    const count=30,minimum=values[0],maximum=values.at(-1);
    const at=f=>minimum+(maximum-minimum)*f;
    const cuts=[minimum,...scale.thresholds,maximum];
    const percentage=v=>maximum===minimum?0:(v-minimum)/(maximum-minimum)*100;
    const stops=scale.colors.map((color,i)=>color+' '+percentage(cuts[i])+'% '+percentage(cuts[i+1])+'%');
    ramp.style.background='linear-gradient(90deg,'+stops.join(',')+')';
    const bucket=v=>maximum===minimum?0:Math.min(count-1,Math.floor((v-minimum)/(maximum-minimum)*count));
    const bins=Array.from({length:count},()=>0);
    for(const v of values)bins[bucket(v)]++;
    const tallest=Math.max(...bins,1);
    const barNodes=bins.map((n,i)=>{
      const node=document.createElement('i');
      node.style.setProperty('--bar-height',(100*n/tallest)+'%');
      node.style.setProperty('--bar-color',scale.color(at((i+.5)/count)));
      chart.append(node);return node;
    });
    for(const f of [0,.5,1]){
      const tick=document.createElement('span');tick.textContent=formatMetric(key,at(f),true);ticks.append(tick);
    }
    let selected=[0,count-1],dragStart=null;
    function apply(bounds,temporary=false) {
      if(!temporary)selected=bounds;
      const [a,b]=bounds,all=a===0&&b===count-1;
      range=all?null:[at(a/count),at((b+1)/count)];
      onRange(range);
      barNodes.forEach((bar,i)=>bar.classList.toggle('outside',i<a||i>b));
      const low=at(a/count),high=at((b+1)/count);
      output.textContent=all?values.length+' provinces':formatMetric(key,low,true)+' – '+formatMetric(key,high,true);
      reset.hidden=all;
      if(!temporary){
        lowInput.value=a;highInput.value=b;
        lowInput.setAttribute('aria-valuetext',formatMetric(key,low));
        highInput.setAttribute('aria-valuetext',formatMetric(key,high));
      }
    }
    for(const field of [lowInput,highInput]){field.min=0;field.max=count-1;field.step=1;}
    apply(selected);
    function pointerBucket(e){
      const rect=chart.getBoundingClientRect();
      return Math.max(0,Math.min(count-1,Math.floor((e.clientX-rect.left)*count/rect.width)));
    }
    function drag(e){
      const b=pointerBucket(e);
      if(dragStart!=null)apply([Math.min(b,dragStart),Math.max(b,dragStart)],true);
      else if(e.pointerType==='mouse')apply([b,b],true);
    }
    chart.onpointerdown=e=>{if(e.button!==0)return;dragStart=pointerBucket(e);chart.setPointerCapture(e.pointerId);drag(e);};
    chart.onpointermove=drag;
    chart.onpointerup=e=>{if(dragStart==null)return;const b=pointerBucket(e);const bounds=[Math.min(b,dragStart),Math.max(b,dragStart)];dragStart=null;apply(bounds);};
    chart.onpointerleave=()=>{if(dragStart==null)apply(selected);};
    chart.onpointercancel=()=>{dragStart=null;apply(selected);};
    lowInput.oninput=()=>apply([Math.min(+lowInput.value,selected[1]),selected[1]]);
    highInput.oninput=()=>apply([selected[0],Math.max(+highInput.value,selected[0])]);
    reset.onclick=()=>{apply([0,count-1]);lowInput.focus();};
    cleanup=()=>{dragStart=null;};
  }
  return {draw,clear};
}

// One motion vocabulary for the desktop renderer. All content is usable without it.
const ease='cubic-bezier(.16,1,.3,1)';
const preference=matchMedia('(prefers-reduced-motion: reduce)');
const running=new Set();
const effectsByNode=new WeakMap();
const reduced=()=>preference.matches||document.body.classList.contains('reduce-motion');
let previous=null,tiltFrame=0,tiltTarget=null;
const visitedViews=new Set(),settledMeasurements=new Map();
const tweens=new Set();
let pageGhost=null;
let themeTransition=null;
let pendingThemeApply=null;
function animate(element,frames,options={}){
 if(!element||reduced()||document.hidden)return null;
 effectsByNode.get(element)?.cancel();
 const animation=element.animate(frames,{duration:240,easing:ease,...options});
 effectsByNode.set(element,animation);running.add(animation);animation.finished.catch(()=>{}).finally(()=>running.delete(animation));return animation;
}
function stop(){themeTransition?.skipTransition();for(const cancel of tweens)cancel();tweens.clear();pageGhost?.remove();pageGhost=null;for(const animation of running)animation.cancel();running.clear();cancelAnimationFrame(tiltFrame);resetTilt()}
function resetTilt(){if(tiltTarget){tiltTarget.style.removeProperty('--tilt-x');tiltTarget.style.removeProperty('--tilt-y');tiltTarget=null}}
preference.addEventListener('change',()=>{if(reduced())stop()});
new MutationObserver(()=>{if(reduced())stop()}).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('motion-suspended',document.hidden);if(document.hidden)stop()});
let resizeFrame=0;
window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{
 for(const [parentSelector,targetSelector,markSelector] of [['.desktop-navigation','.active','.rail-selection'],['.desktop-section-tabs','[aria-pressed=true]','.tab-selection']]){
  const parent=document.querySelector(parentSelector),target=parent?.querySelector(targetSelector),mark=parent?.querySelector(markSelector);if(!mark||!target)continue;
  const box=target.getBoundingClientRect(),base=parent.getBoundingClientRect();
  Object.assign(mark.style,{left:box.left-base.left+parent.scrollLeft+'px',top:box.top-base.top+parent.scrollTop+'px',width:box.width+'px',height:box.height+'px'});
 }
})},{passive:true});
function rect(selector){const node=document.querySelector(selector);return node?node.getBoundingClientRect():null}
function marker(selector,active,className,old){
 const parent=document.querySelector(selector),target=parent?.querySelector(active);if(!target)return;
 const box=target.getBoundingClientRect(),base=parent.getBoundingClientRect();
 const mark=document.createElement('span');mark.className=className;mark.setAttribute('aria-hidden','true');
 Object.assign(mark.style,{left:box.left-base.left+parent.scrollLeft+'px',top:box.top-base.top+parent.scrollTop+'px',width:box.width+'px',height:box.height+'px'});parent.prepend(mark);
 if(old)animate(mark,[{transform:`translate(${old.left-box.left}px,${old.top-box.top}px) scale(${old.width/box.width},${old.height/box.height})`},{transform:'none'}],{duration:300});
}
// Preserve spatial relationships across the synchronous renderer without delaying actions.
function captureFolders(){return new Map([...document.querySelectorAll('#main .local-folder-shelf .shelf-project')].map(n=>[n.dataset.id,{art:n.querySelector('.folder-art')?.getBoundingClientRect(),label:n.querySelector('.shelf-name')?.getBoundingClientRect()}]))}
function flip(node,old,duration=540){
 if(!node||!old||!old.width)return;const now=node.getBoundingClientRect();if(!now.width)return;
 const zoom=Number.parseFloat(getComputedStyle(node).zoom)||1,x=(old.left-now.left)/zoom,y=(old.top-now.top)/zoom;
 if(Math.abs(x)+Math.abs(y)<2&&Math.abs(old.width-now.width)<2)return;
 animate(node,[{transformOrigin:'0 0',transform:`translate(${x}px,${y}px) scale(${old.width/now.width},${old.height/now.height})`},{transformOrigin:'0 0',transform:'none'}],{duration});
}
function tween(duration,draw,done){
 if(reduced()||document.hidden){draw(1);done?.();return}
 let frame=0,start=null,ended=false;
 const cancel=()=>{if(ended)return;ended=true;cancelAnimationFrame(frame);draw(1);done?.();tweens.delete(cancel)};
 tweens.add(cancel);
 function step(time){if(start===null)start=time;const t=Math.min(1,(time-start)/duration);draw(1-Math.pow(1-t,4));if(t<1)frame=requestAnimationFrame(step);else cancel()}
 frame=requestAnimationFrame(step);
}
function ringPath(start,sweep){
 const gap=Math.min(.8,sweep/4),a=start+gap,b=start+Math.max(.001,sweep)-gap;
 const point=(r,deg)=>[200+r*Math.cos((deg-90)*Math.PI/180),200+r*Math.sin((deg-90)*Math.PI/180)];
 return `M${point(143,a)}A143,143 0 ${b-a>180?1:0} 1 ${point(143,b)}L${point(99,b)}A99,99 0 ${b-a>180?1:0} 0 ${point(99,a)}Z`;
}
function evolveDial(dial,changed){
 if(!dial)return;const target=Number(dial.dataset.ratio),old=previous?.ratio;
 const used=dial.querySelector('.used path'),free=dial.querySelector('.free path');
 if(used&&free&&(changed||old!==target||previous?.drive!==dial.dataset.drive)){
  const originalUsed=used.getAttribute('d'),originalFree=free.getAttribute('d');
  const from=!changed&&Number.isFinite(old)&&previous?.drive?old:0;
  tween(760,t=>{if(!used.isConnected)return;const ratio=from+(target-from)*t;used.setAttribute('d',ringPath(0,Math.max(.001,ratio*360)));free.setAttribute('d',ringPath(ratio*360,Math.max(.001,(1-ratio)*360)))},()=>{used.setAttribute('d',originalUsed);free.setAttribute('d',originalFree)});
 }
 if(changed){
  animate(dial.querySelector('.atlas-guide'),[{opacity:0,transform:'rotate(-18deg)'},{opacity:.14,transform:'none'}],{duration:640});
  animate(dial.querySelector('.atlas-graduations'),[{opacity:0,transform:'rotate(-12deg)'},{opacity:1,transform:'none'}],{duration:600,delay:60,fill:'backwards'});
 }
 if(previous?.sector!==dial.querySelector('.atlas-sector.selected')?.dataset.id)dial.querySelectorAll('.atlas-sector').forEach(n=>animate(n.querySelector('path'),[{opacity:n.dataset.id===previous?.sector?1:.65},{opacity:n.classList.contains('selected')?1:.8}],{duration:400}));
 // Keep numerals and labels upright while the measured arcs transform.
 if(dial.textContent!==previous?.dial)animate(dial.querySelector('.atlas-center'),[{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:350});
}
function captureDeparture(nextRoute){
 pageGhost?.remove();pageGhost=null;
 const page=document.querySelector('#main>.page');
 if(!page||nextRoute===document.body.dataset.page||reduced()||document.hidden)return;
 const box=page.getBoundingClientRect(),top=Math.max(window.claraDesktop?46:0,box.top),ghost=document.createElement('div');ghost.className='motion-page-ghost';ghost.inert=true;ghost.setAttribute('aria-hidden','true');
 Object.assign(ghost.style,{left:box.left+'px',top:top+'px',width:box.width+'px',height:Math.max(0,innerHeight-top-32)+'px'});
 const copy=page.cloneNode(true);copy.style.marginTop=Math.min(0,box.top-top)+'px';copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));ghost.append(copy);document.body.append(ghost);pageGhost=ghost;
}
// Count only displayed measurements; never invent readings when Windows has none.
function measurement(text){
 const match=text?.trim().match(/^(\d(?:[\d\s\u00a0\u202f]*\d)?(?:,\d+)?)(.*)$/);
 if(!match)return null;
 return {value:Number(match[1].replace(/\s/g,'').replace(',','.')),suffix:match[2],digits:(match[1].split(',')[1]||'').length};
}
function countMeasurement(node,oldText,entering){
 const final=node.textContent,target=measurement(final),old=measurement(oldText);
 if(!target||(!entering&&oldText===final))return;
 const from=old?.suffix===target.suffix&&!entering?old.value:0;
 const label=node.getAttribute('aria-label');
 node.setAttribute('aria-label',final);
 const formatter=new Intl.NumberFormat('pt-PT',{minimumFractionDigits:target.digits,maximumFractionDigits:target.digits});
 tween(780,t=>{if(node.isConnected)node.textContent=formatter.format(from+(target.value-from)*t)+target.suffix},()=>{
  node.textContent=final;if(label===null)node.removeAttribute('aria-label');else node.setAttribute('aria-label',label);
 });
}
function enterComposition(page,direction,first){
 animate(page?.querySelector('.page-heading'),[{opacity:.6,transform:`translateY(${direction*5}px)`},{opacity:1,transform:'none'}],{duration:first?280:180});
 // Connected surfaces settle in reading order; the folder objects carry the expression.
 const groups=page?.querySelectorAll(':scope > section,:scope > .clara-overview-top > *,:scope > .system-ribbon,:scope > .atelier-collection,:scope > .desktop-resource-sheet,:scope > .local-backup-layout > *,:scope > .table-wrap,:scope > .diagnostic-list');
 [...(groups||[])].forEach((node,index)=>animate(node,[
  {opacity:.4,transform:`translateY(${direction*9}px)`},
  {opacity:1,transform:'none'}
 ],{duration:first?380:240,delay:Math.min(index*(first?36:12),first?108:36),fill:'backwards'}));
}
function meterKey(meter){
 return meter.dataset.motionMeter||meter.closest('button')?.querySelector('[data-motion-value]')?.dataset.motionValue||'volume:'+meter.closest('article')?.querySelector('header strong')?.textContent;
}
export const motion={
 reflow(update){
  const nodes=[...document.querySelectorAll('#main .page-heading,#main .atlas-visual,#main .atlas-context,#main .clara-overview-actions,#main .system-ribbon,#main .atelier-collection,#main .desktop-resource-sheet')];
  const before=nodes.map(node=>({node,box:node.getBoundingClientRect()}));
  for(const {node} of before)effectsByNode.get(node)?.cancel();
  update();
  if(reduced()||document.hidden){window.dispatchEvent(new Event('resize'));return}
  for(const {node,box} of before){
   const after=node.getBoundingClientRect();if(!after.width||!after.height||!box.width||!box.height)continue;
   const dx=box.left-after.left,dy=box.top-after.top,sx=box.width/after.width,sy=box.height/after.height;
   if(Math.abs(dx)+Math.abs(dy)+Math.abs(box.width-after.width)+Math.abs(box.height-after.height)<2)continue;
   animate(node,[{transformOrigin:'0 0',transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`},{transformOrigin:'0 0',transform:'none'}],{duration:420});
  }
  window.dispatchEvent(new Event('resize'));
 },
 changeTheme(update,origin){
  if(themeTransition){pendingThemeApply?.();themeTransition.skipTransition();update();return}
  if(reduced()||document.hidden||!document.startViewTransition){update();return}
  const box=origin?.getBoundingClientRect(),x=box?box.left+box.width/2:innerWidth/2,y=box?box.top+box.height/2:64;
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  document.documentElement.classList.add('theme-reveal');
  let applied=false;
  const apply=()=>{if(!applied){applied=true;update()}};
  pendingThemeApply=apply;
  try{
   const transition=document.startViewTransition(apply);themeTransition=transition;
   transition.ready.then(()=>{
    if(reduced()||document.hidden){transition.skipTransition();return}
    const effect=animate(document.documentElement,[
     {clipPath:`circle(0px at ${x}px ${y}px)`},
     {clipPath:`circle(${radius}px at ${x}px ${y}px)`}
    ],{duration:680,pseudoElement:'::view-transition-new(root)'});
    return effect?.finished.catch(()=>{});
   }).catch(()=>{});
   transition.finished.catch(()=>{}).finally(()=>{if(themeTransition===transition){themeTransition=null;pendingThemeApply=null;document.documentElement.classList.remove('theme-reveal')}});
  }catch{themeTransition=null;pendingThemeApply=null;document.documentElement.classList.remove('theme-reveal');apply()}
 },
 beforeRender(nextRoute){
  hideRailTip();
  document.querySelectorAll('.motion-page-ghost').forEach(n=>n.remove());
  // Finish interrupted numeric/geometry interpolation before taking the next snapshot.
  for(const cancel of tweens)cancel();
  const dial=document.querySelector('.atlas-chart');
  previous={route:document.body.dataset.page,tab:document.querySelector('.desktop-section-tabs [aria-pressed=true]')?.dataset.id,nav:rect('.rail-selection')||rect('.desktop-navigation .active'),pill:rect('.tab-selection')||rect('.desktop-section-tabs [aria-pressed=true]'),dial:dial?.textContent,ratio:dial?Number(dial.dataset.ratio):null,drive:dial?.dataset.drive,sector:document.querySelector('.atlas-sector.selected')?.dataset.id,view:document.querySelector('.local-folder-shelf')?.dataset.view,folders:captureFolders(),folderSelection:document.querySelector('.shelf-project[aria-expanded=true]')?.dataset.id,meters:new Map([...document.querySelectorAll('#main .ribbon-meter i,#main .volume-map-used,#main .instrument-track>i')].map(n=>[meterKey(n),n.getBoundingClientRect().width])),values:new Map([...document.querySelectorAll('#main [data-motion-value]')].map(n=>[n.dataset.motionValue,n.textContent]))};
  captureDeparture(nextRoute);resetTilt();
 },
 afterRender(){
  if(!document.body.classList.contains('desktop-workspace')){pageGhost?.remove();return}
  const page=document.querySelector('#main .page'),tab=document.querySelector('.desktop-section-tabs [aria-pressed=true]')?.dataset.id;
  const routeChanged=previous?.route!==document.body.dataset.page,changed=routeChanged||previous?.tab!==tab;
  const currentNav=rect('.desktop-navigation .active'),direction=currentNav&&previous?.nav?Math.sign(currentNav.top-previous.nav.top)||1:1;
  marker('.desktop-navigation','.active','rail-selection',previous?.nav);
  marker('.desktop-section-tabs','[aria-pressed=true]','tab-selection',previous?.pill);
  if(pageGhost){const ghost=pageGhost;const effect=animate(ghost,[{opacity:.4,transform:'none'},{opacity:0,transform:`translateY(${-direction*5}px)`}],{duration:140});if(effect)effect.finished.catch(()=>{}).finally(()=>ghost.remove());else ghost.remove();pageGhost=null}
  if(changed){
   const viewKey=document.body.dataset.page+':'+(tab||'');enterComposition(page,direction,!visitedViews.has(viewKey));visitedViews.add(viewKey);
   const rows=page?.querySelectorAll('.diagnostic-row,.local-records>article,.settings-group,.data-table tbody tr,.volume-list>div');
   [...(rows||[])].slice(0,12).forEach((n,i)=>animate(n,[{opacity:.3,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:340,delay:Math.min(i*18,100)}));
  }
  evolveDial(document.querySelector('.atlas-chart'),changed);
  for(const node of document.querySelectorAll('#main [data-motion-value]')){
   const key=document.body.dataset.page+':'+(tab||'')+':'+node.dataset.motionValue,prior=previous?.values.get(node.dataset.motionValue)??settledMeasurements.get(key),final=node.textContent;
   countMeasurement(node,prior,changed&&prior===undefined);settledMeasurements.set(key,final);
  }
  for(const meter of document.querySelectorAll('#main .ribbon-meter i,#main .volume-map-used,#main .instrument-track>i')){
   const key=meterKey(meter),old=previous?.meters.get(key),width=meter.getBoundingClientRect().width;
   if(!changed&&width===0&&old>0&&!reduced()&&!document.hidden){
    const original=meter.style.width;meter.style.width=old+'px';
    const effect=animate(meter,[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:650});
    const settle=()=>{meter.style.width=original};if(effect)effect.finished.catch(()=>{}).finally(settle);else settle();
   }else if(changed||old!==width)animate(meter,[{transform:`scaleX(${changed?0:width?(old??width)/width:1})`},{transform:'scaleX(1)'}],{duration:650});
  }
  const selectedFolder=document.querySelector('.shelf-project[aria-expanded=true]')?.dataset.id;
  if(selectedFolder&&selectedFolder!==previous?.folderSelection)animate(document.querySelector('.atelier-folder-detail'),[{opacity:.2,transform:'translateY(-8px)',clipPath:'inset(0 0 35% 0 round 14px)'},{opacity:1,transform:'none',clipPath:'inset(0 0 0% 0 round 14px)'}],{duration:360});
  const view=document.querySelector('.local-folder-shelf')?.dataset.view,viewChanged=!routeChanged&&previous?.view!==view;
  document.querySelectorAll('#main .local-folder-shelf .shelf-project').forEach((node,i)=>{
   if(viewChanged){const old=previous?.folders.get(node.dataset.id);flip(node.querySelector('.folder-art'),old?.art);flip(node.querySelector('.shelf-name'),old?.label,460)}
   else if(changed)animate(node,[{opacity:.2,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:500,delay:Math.min(i,5)*40});
  });
  for(const button of document.querySelectorAll('button[disabled]'))if(/A (ler|consultar|analisar|medir)/.test(button.textContent))button.setAttribute('aria-busy','true');
 }
};
// The folder follows the pointer by a few degrees; keyboard focus opens its papers too.
document.addEventListener('pointermove',event=>{
 if(reduced()||event.pointerType!=='mouse')return;
 const target=event.target.closest('.shelf-project');if(!target){resetTilt();return}
 const art=target.querySelector('.folder-art');if(!art)return;
 cancelAnimationFrame(tiltFrame);tiltFrame=requestAnimationFrame(()=>{
  if(!art.isConnected)return;if(tiltTarget!==art)resetTilt();tiltTarget=art;
  const b=target.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(event.clientX-b.left)/b.width*2-1)),y=Math.max(-1,Math.min(1,(event.clientY-b.top)/b.height*2-1));
  art.style.setProperty('--tilt-x',`${-y*5}deg`);art.style.setProperty('--tilt-y',`${x*7}deg`);
 });
},{passive:true});
document.addEventListener('pointerout',event=>{if(tiltTarget&&!event.relatedTarget?.closest?.('.shelf-project')){cancelAnimationFrame(tiltFrame);resetTilt()}},{passive:true});
document.addEventListener('toggle',event=>{if(event.target.matches('details[open]'))for(const child of event.target.children)if(child.tagName!=='SUMMARY')animate(child,[{opacity:.4,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],{duration:180})},true);
const panelAnimations=new WeakMap();
export function revealPanel(panel,open){
 panelAnimations.get(panel)?.cancel();
 panel.hidden=false;panel.inert=!open;
 const effect=animate(panel,open?[{opacity:.2,transform:'translateX(24px) scale(.985)',transformOrigin:'right center'},{opacity:1,transform:'none',transformOrigin:'right center'}]:[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(14px)'}],{duration:open?420:180});
 if(open)panel.querySelectorAll('.assistant-emblem,.assistant-context,.assistant-suggestions,.assistant-composer').forEach((child,index)=>{
  animate(child,[{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:340,delay:45+index*35});
 });
 if(!effect){panel.hidden=!open;return}
 panelAnimations.set(panel,effect);
 effect.finished.then(()=>{if(panelAnimations.get(panel)===effect&&!open)panel.hidden=true}).catch(()=>{if(panelAnimations.get(panel)===effect&&panel.inert)panel.hidden=true});
}

// A short tactile acknowledgement; keyboard actions receive the same icon response.
function acknowledge(target){
 const control=target.closest('button,a.nav-link,summary');if(!control||control.matches(':disabled')||reduced())return;
 const glyph=control.querySelector(':scope > svg.icon');
 if(glyph)animate(glyph,[{transform:'scale(.84)'},{transform:'scale(1.08)',offset:.65},{transform:'none'}],{duration:330});
}
document.addEventListener('pointerdown',event=>{if(event.button===0)acknowledge(event.target)},{passive:true});
document.addEventListener('keydown',event=>{if(!event.repeat&&(event.key==='Enter'||event.key===' '))acknowledge(event.target)});

// Utility labels float beside the compact rail, for pointer and keyboard alike.
const railTip=document.createElement('div');railTip.className='rail-tooltip';railTip.hidden=true;railTip.setAttribute('aria-hidden','true');document.body.append(railTip);
let tipTarget=null;
function hideRailTip(){railTip.hidden=true;tipTarget=null}
function showRailTip(target){
 const control=target.closest('.desktop-global > [aria-label],.desktop-navigation > [aria-label]');
 if(!control){hideRailTip();return}if(control===tipTarget)return;
 const label=control.querySelector('.nav-text');if(label&&getComputedStyle(label).display!=='none'){hideRailTip();return}
 tipTarget=control;railTip.textContent=control.getAttribute('aria-label');railTip.hidden=false;
 const box=control.getBoundingClientRect();railTip.style.left=box.right+14+'px';railTip.style.top=Math.max(8,Math.min(innerHeight-42,box.top+(box.height-34)/2))+'px';
 animate(railTip,[{opacity:0,transform:'translateX(-5px)'},{opacity:1,transform:'none'}],{duration:170});
}
document.addEventListener('pointerover',e=>showRailTip(e.target),{passive:true});
document.addEventListener('focusin',e=>showRailTip(e.target));
document.addEventListener('pointerout',e=>{if(tipTarget&&!tipTarget.contains(e.relatedTarget))hideRailTip()},{passive:true});
document.addEventListener('focusout',hideRailTip);
document.addEventListener('pointerdown',hideRailTip,{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideRailTip()});
window.addEventListener('scroll',hideRailTip,{passive:true,capture:true});
window.addEventListener('resize',hideRailTip,{passive:true});

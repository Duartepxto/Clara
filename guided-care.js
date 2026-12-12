import {avatar} from './monogram.js';

// «Otimizar tudo»: one clear step at a time. Every step reuses the reviewed
// endpoints of the rest of the app; nothing runs without the user's click,
// and changes to Windows still ask for the native confirmation.
const steps=[
 ['scan','Analisar','search'],
 ['clean','Limpar','clean'],
 ['startup','Arranque','rocket'],
 ['space','Espaço','disk'],
 ['done','Pronto','checkCircle']
];

export function createGuidedCare({icon,esc,request,render,getRoute,notify,acceptReadings,navigate}){
 let current='scan',busy='',error='',first=null,last=null,cleanPlan=null,startup=null;
 const done=new Map(); // step -> short result line
 const desktop=()=>Boolean(window.claraDesktop);
 const draw=()=>{if(getRoute()==='care')render()};
 const mb=b=>b>=1024**3?(b/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:1})+' GB':(b/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:b<10*1024**2?1:0})+' MB';
 const index=id=>steps.findIndex(s=>s[0]===id);
 const go=id=>{current=id;error='';draw();document.querySelector('.care-card')?.focus({preventScroll:true})};
 const next=()=>go(steps[Math.min(steps.length-1,index(current)+1)][0]);

 function facts(snapshot){
  const r=snapshot?.report,mem=r?.memory,vol=(r?.volumes||[]).filter(v=>v.totalBytes>0).sort((a,b)=>(a.drive||'').localeCompare(b.drive||''))[0];
  const memory=mem?.totalBytes?Math.round(100*(1-mem.freeBytes/mem.totalBytes)):null;
  const free=vol?Math.round(100*vol.freeBytes/vol.totalBytes):null;
  const temp=snapshot?.temporary?.available?snapshot.temporary.candidateBytes:null;
  return {memory,free,drive:vol?.drive||'C:',freeBytes:vol?.freeBytes,temp,startup:snapshot?.startup?.items?.length??null};
 }
 function tile(label,value,tone,hint,ico){return `<div class="care-fact" data-tone="${tone}"><span class="care-fact-icon">${icon(ico)}</span><span class="care-fact-label">${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(hint)}</small></div>`}
 function scanFacts(){
  const f=facts(last);
  return `<div class="care-facts">
   ${tile('Memória',f.memory==null?'—':f.memory+'%',f.memory>=85?'wn':'ok',f.memory>=85?'Muito ocupada':'Normal','memory')}
   ${tile('Espaço livre '+f.drive,f.free==null?'—':f.free+'%',f.free!=null&&f.free<10?'er':f.free!=null&&f.free<20?'wn':'ok',f.free!=null&&f.free<20?'Pouco espaço':'Suficiente','disk')}
   ${tile('Temporários',f.temp==null?'—':mb(f.temp),f.temp>500*1024**2?'wn':'ok',f.temp>500*1024**2?'Vale a pena limpar':'Pouco a limpar','clean')}
   ${tile('Abrem com o Windows',f.startup==null?'—':String(f.startup),f.startup>8?'wn':'ok',f.startup>8?'Muitas apps':'Razoável','rocket')}
  </div>`;
 }
 function actions(primary,{skip=true,back=true}={}){
  return `<div class="care-actions">${back&&index(current)>0?`<button type="button" class="btn btn-secondary care-back" data-care="back">${icon('chevron')}Voltar</button>`:''}<span class="care-actions-gap"></span>${skip?`<button type="button" class="btn btn-secondary" data-care="skip" ${busy?'disabled':''}>Saltar este passo</button>`:''}${primary}</div>`;
 }
 const primary=(label,action,ico='arrow',disabled=false)=>`<button type="button" class="btn btn-primary care-primary" data-care="${action}" ${busy||disabled?'disabled':''} ${busy===action?'aria-busy="true"':''}>${icon(ico)}${busy===action?'A trabalhar…':label}</button>`;

 function scanStep(){
  if(!last)return card('search','Vamos ver como está o teu PC','Demora uns segundos. Não altera nada.','',actions(primary('Analisar o PC','scan','search'),{skip:false}));
  return card('search','Isto é o que encontrámos','Agora vamos tratar do que pode ser melhorado, um passo de cada vez.',scanFacts(),actions(primary('Continuar','next','arrow'),{skip:false}));
 }
 function cleanStep(){
  const temp=facts(last).temp;
  if(!desktop())return card('clean','Limpar ficheiros temporários',temp?`Tens cerca de ${mb(temp)} em ficheiros temporários antigos.`:'Ficheiros que as apps deixam para trás.','',actions(primary('Abrir a limpeza do Windows','windows-clean','clean')+`<button type="button" class="btn btn-secondary" data-care="mark-next" data-note="Limpeza do Windows aberta">Já limpei</button>`,{skip:true}));
  if(!cleanPlan)return card('clean','Limpar ficheiros temporários',temp?`Encontrámos cerca de ${mb(temp)} que já não são usados há mais de uma semana.`:'Ficheiros que as apps deixam para trás.','<p class="care-note">Vão para a Reciclagem: se precisares, podes recuperá-los.</p>',actions(primary('Procurar ficheiros','clean-review','search')));
  const total=cleanPlan.items.reduce((s,f)=>s+f.bytes,0);
  if(!cleanPlan.items.length)return card('clean','Nada para limpar','Não há temporários antigos para mover agora.','',actions(primary('Continuar','next')));
  return card('clean',`${cleanPlan.items.length} ficheiros · ${mb(total)}`,'Todos têm mais de uma semana sem uso. O Windows vai pedir confirmação.',`<details class="care-details"><summary>Ver a lista</summary><ul>${cleanPlan.items.slice(0,60).map(f=>`<li><span>${esc(f.name)}</span><span>${mb(f.bytes)}</span></li>`).join('')}</ul></details>`,actions(primary('Mover para a Reciclagem','clean-run','clean')));
 }
 function startupStep(){
  if(!startup)return card('rocket','Escolher o que abre com o Windows','Menos apps a abrir sozinhas = o PC fica pronto mais depressa.','',actions(primary('Ver as apps','startup-load','rocket')));
  const own=startup.filter(i=>i.manageable).sort((a,b)=>Number(b.enabled)-Number(a.enabled)||a.label.localeCompare(b.label,'pt-PT'));
  const can=desktop();
  return card('rocket','Desliga o que não precisas logo ao ligar o PC','Não desinstala nada: a app continua a abrir quando a quiseres.',
   own.length?`<ul class="care-startup">${own.map(i=>`<li>${avatar(i.label,'catalog-avatar')}<strong>${esc(i.label)}</strong><button type="button" class="clara-switch" role="switch" aria-checked="${i.enabled}" aria-label="${esc(i.label)} abre com o Windows" data-care="startup-toggle" data-id="${esc(i.id)}" ${!can||busy?'disabled':''}></button></li>`).join('')}</ul>${can?'':'<p class="care-note">Para mudar, abre a aplicação Windows da Clara.</p>'}`:'<p class="care-note">Não há apps deste utilizador a abrir com o Windows.</p>',
   actions(primary('Continuar','startup-done','arrow'),{skip:false}));
 }
 function spaceStep(){
  const f=facts(last),low=f.free!=null&&f.free<20;
  return card('disk',low?`O disco ${f.drive} tem pouco espaço`:`O disco ${f.drive} está bem`,low?'Apps que já não usas e pastas grandes são os maiores culpados.':'Se quiseres, ainda podes rever o que ocupa mais.',
   `<div class="care-choices"><a class="care-choice" href="#apps">${icon('grid')}<strong>Apps pouco usadas</strong><small>Ver e desinstalar pelo Windows</small></a><a class="care-choice" href="#storage">${icon('disk')}<strong>O que ocupa espaço</strong><small>Mapa das pastas maiores</small></a></div>`,
   actions(primary('Continuar','next','arrow')));
 }
 function doneStep(){
  const before=facts(first),after=facts(last);
  const lines=steps.slice(0,4).map(([id,label])=>`<li data-done="${done.has(id)}">${icon(done.has(id)?'checkCircle':'info')}<strong>${label}</strong><span>${esc(done.get(id)||'Saltado')}</span></li>`).join('');
  const compare=first&&last&&first!==last&&before.memory!=null&&after.memory!=null?`<p class="care-note">Memória: ${before.memory}% → ${after.memory}% · Espaço livre: ${before.free}% → ${after.free}%</p>`:'';
  return card('checkCircle','Pronto! O teu PC está mais arrumado','Reinicia o PC para as mudanças no arranque terem efeito.',`<ul class="care-summary">${lines}</ul>${compare}`,
   `<div class="care-actions"><button type="button" class="btn btn-secondary" data-care="restart-flow">${icon('refresh')}Começar de novo</button><span class="care-actions-gap"></span><button type="button" class="btn btn-secondary" data-care="rescan" ${busy?'disabled':''}>${icon('search')}${busy==='rescan'?'A analisar…':'Comparar com o início'}</button><a class="btn btn-primary" href="#history">${icon('clock')}Ver o que mudou</a></div>`);
 }
 function card(ico,title,text,body,footer){
  return `<section class="care-card overview-panel" tabindex="-1" aria-live="polite"><span class="care-card-icon" aria-hidden="true">${icon(ico)}</span><h2>${esc(title)}</h2><p class="care-lead">${esc(text)}</p>${error?`<p class="care-error" role="alert">${esc(error)}</p>`:''}${body}${footer}</section>`;
 }
 function stepper(){
  const at=index(current);
  return `<ol class="care-steps" aria-label="Passos">${steps.map(([id,label,ico],i)=>(()=>{const state=i===at?'current':done.has(id)?'done':i<at?'skipped':'todo';return `<li data-state="${state}"><button type="button" data-care="goto" data-id="${id}" ${state==='todo'?'disabled':''} ${i===at?'aria-current="step"':''} ${state==='skipped'?'title="Saltado"':''}><span class="care-step-dot">${state==='done'?icon('check'):i+1}</span><span>${label}</span></button></li>`})()).join('')}</ol>`;
 }
 function page(){
  const body={scan:scanStep,clean:cleanStep,startup:startupStep,space:spaceStep,done:doneStep}[current]();
  return `<div class="page-heading"><div><h1>Otimizar tudo</h1><p>Segue os passos. Nada muda sem confirmares.</p></div></div>${stepper()}<div class="care-stage">${body}</div>`;
 }
 async function work(name,task){busy=name;error='';draw();try{await task()}catch(e){error=e.message}finally{busy='';draw()}}
 document.addEventListener('click',async event=>{
  const t=event.target.closest('[data-care]');if(!t||getRoute()!=='care')return;
  const a=t.dataset.care;
  if(a==='goto'){go(t.dataset.id);return}
  if(a==='back'){go(steps[Math.max(0,index(current)-1)][0]);return}
  if(a==='next'){if(current==='scan')done.set('scan','PC analisado');if(current==='space')done.set('space','Espaço revisto');next();return}
  if(a==='skip'){next();return}
  if(a==='mark-next'){done.set(current,t.dataset.note||'Feito');next();return}
  if(a==='restart-flow'){done.clear();first=null;last=null;cleanPlan=null;startup=null;go('scan');return}
  if(busy)return;
  if(a==='scan'||a==='rescan')await work(a,async()=>{const result=await request('/api/maintenance',{});acceptReadings?.(result);last=result;if(!first)first=result;if(a==='scan')done.set('scan','PC analisado')});
  if(a==='windows-clean')await work(a,async()=>{await request('/api/windows-settings',{page:'storage'});notify?.('A limpeza do Windows foi aberta. Volta aqui quando terminares.')});
  if(a==='clean-review')await work(a,async()=>{cleanPlan=await request('/api/temporary/review',{})});
  if(a==='clean-run')await work(a,async()=>{
   const result=await request('/api/temporary/recycle',{planId:cleanPlan.id,ids:cleanPlan.items.map(f=>f.id)});
   if(result.cancelled)return;
   const moved=result.items.filter(f=>f.state==='recycled');
   done.set('clean',`${moved.length} ficheiros · ${mb(moved.reduce((s,f)=>s+f.bytes,0))} na Reciclagem`);
   notify?.('Temporários enviados para a Reciclagem.');cleanPlan=null;current='startup';
  });
  if(a==='startup-load')await work(a,async()=>{startup=(await request('/api/startup-entries',{})).items});
  if(a==='startup-toggle'){const item=startup?.find(i=>i.id===t.dataset.id);if(!item)return;await work(a,async()=>{const result=await request('/api/startup-entries/set',{id:item.id,enabled:!item.enabled});if(result.items)startup=result.items;if(result.action)done.set('startup','Arranque ajustado')})}
  if(a==='startup-done'){if(!done.has('startup'))done.set('startup',`${(startup||[]).filter(i=>i.enabled).length} apps continuam a abrir`);next()}
 });
 return {page,open:()=>{if(getRoute()!=='care')navigate?.('care')}};
}

import {avatar} from './monogram.js';
// Cleaning, personal files, app updates and PC health. The arc is the page's
// instrument: light travels along it while Clara reads, it splits into the
// chosen categories, and it empties as space is freed. During work only the
// numbers and the arc change; the page is drawn again when a phase ends.
const groups=[['windows','Windows','monitor'],['browsers','Navegadores','search'],['apps','Apps','grid'],['dev','Programação','code']];
const kinds=[['all','Tudo'],['video','Vídeos'],['image','Imagens'],['audio','Áudio'],['archive','Comprimidos'],['installer','Instaladores'],['other','Outros']];
const kindIcon={video:'film',image:'file',audio:'music',archive:'layers',installer:'download',other:'file'};
export const formatSize=n=>!Number.isFinite(n)?'—':n>=1024**3?(n/1024**3).toLocaleString('pt-PT',{minimumFractionDigits:1,maximumFractionDigits:1})+' GB':n>=1024**2?(n/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:0})+' MB':n>0?'menos de 1 MB':'0 MB';

export function createCareDesk({icon,esc,request,render,getRoute,notify,refreshHistory}){
 const desktop=()=>Boolean(window.claraDesktop),still=()=>document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clean={job:null,items:null,planId:null,chosen:new Set(),result:null,history:[],error:'',asked:false};
 const files={job:null,data:null,chosen:new Set(),kind:'all',error:'',asked:false};
 const ups={items:null,job:null,chosen:new Set(),busy:'',error:'',asked:false};
 const sys={parts:null,job:null,chosen:new Set(),error:''};
 const pc={data:null,busy:false,error:''};
 let timers={},shown=0,frame=0,entered='';
 const visible=route=>getRoute()===route||route==='clean'&&getRoute()==='care';
 const redraw=route=>{if(visible(route))render()};
 const btn=(label,act,{kind='primary',ico='arrow',disabled=false,extra=''}={})=>`<button type="button" class="btn btn-${kind}" data-desk="${act}" ${disabled?'disabled':''} ${extra}>${icon(ico)}<span>${label}</span></button>`;
 const alertBox=text=>text?`<p class="care-error" role="alert">${esc(text)}</p>`:'';
 const plural=(n,one,many)=>`${n.toLocaleString('pt-PT')} ${n===1?one:many}`;
 const chosenItems=()=>(clean.items||[]).filter(i=>clean.chosen.has(i.id)&&!i.open);
 const sum=list=>list.reduce((n,i)=>n+i.bytes,0);

 // ---- Arc -------------------------------------------------------------
 const path='M30 200A170 170 0 0 1 370 200';
 function arc(state){return `<div class="desk-arc" data-state="${state}"><svg viewBox="0 0 400 226" aria-hidden="true"><defs><linearGradient id="desk-light" x1="0" x2="1"><stop offset="0" stop-color="#2a6bff"/><stop offset=".6" stop-color="#7fd0ff"/><stop offset="1" stop-color="#ffb547"/></linearGradient></defs><path class="desk-arc-track" d="${path}"/>${groups.map(([id])=>`<path class="desk-arc-part ghost" data-arc="${id}" pathLength="100" d="${path}" stroke-dasharray="0 200"/>`).join('')}${groups.map(([id])=>`<path class="desk-arc-part" data-arc="${id}" pathLength="100" d="${path}" stroke-dasharray="0 200"/>`).join('')}<path class="desk-arc-beam" pathLength="100" d="${path}"/><g class="desk-arc-star"><circle cx="30" cy="200" r="15"/><circle cx="30" cy="200" r="6"/></g></svg><div class="desk-arc-text"><strong data-desk-total>0 MB</strong><span data-desk-caption></span></div></div>`}
 function number(to){
  const el=document.querySelector('[data-desk-total]');if(!el)return;cancelAnimationFrame(frame);const from=shown;
  if(still()||document.hidden||from===to){shown=to;el.textContent=formatSize(to);return}
  const start=performance.now(),step=t=>{const k=Math.min(1,(t-start)/700),v=from+(to-from)*(1-(1-k)**3);shown=v;el.textContent=formatSize(v);if(k<1)frame=requestAnimationFrame(step);else shown=to};frame=requestAnimationFrame(step);
 }
 function paintClean(){
  const host=document.querySelector('.desk-arc');if(!host)return;
  const caption=document.querySelector('[data-desk-caption]'),job=clean.job,running=job?.phase==='running',chosen=chosenItems(),total=sum(clean.items||[]);
  if(running&&job.kind==='scan'){number(job.bytes);caption.textContent=job.label?'A ver: '+job.label:'A começar…';return}
  // Chosen space first, then a faint trace of what stays; the light marks the limit.
  let at=0,limit=0;const left=running?Math.max(0,1-job.bytes/Math.max(1,sum(chosen))):1;
  for(const ghost of [false,true]){
   for(const [id] of groups){
    const part=host.querySelector(`.desk-arc-part${ghost?'.ghost':':not(.ghost)'}[data-arc="${id}"]`);
    let bytes=sum((clean.items||[]).filter(i=>i.group===id&&chosen.includes(i)!==ghost));if(clean.result||running&&ghost)bytes=0;if(!ghost)bytes*=left;
    const width=total?bytes/total*100:0;part.setAttribute('stroke-dasharray',`${Math.max(0,width-(width>1.6?.9:0))} 200`);part.setAttribute('stroke-dashoffset',String(-at));part.style.opacity=width>.15?(ghost?.26:1):0;at+=width;
   }
   if(!ghost)limit=at;
  }
  host.style.setProperty('--at',limit);
  if(running){number(job.bytes);caption.textContent='A limpar: '+job.label}
  else if(clean.result){number(clean.result.bytes);caption.textContent='libertados'}
  else if(clean.items){number(sum(chosen));caption.textContent=`de ${formatSize(total)} encontrados`}
  else {number(0);caption.textContent='Ainda por analisar'}
  const go=document.querySelector('[data-desk="clean-run"]');if(go){go.disabled=!desktop()||!chosen.length;go.querySelector('span').textContent=chosen.length?`Limpar ${formatSize(sum(chosen))}`:'Escolhe o que limpar'}
 }
 function cleanRows(){
  return groups.map(([id,label,ico])=>{const list=clean.items.filter(i=>i.group===id).sort((a,b)=>b.bytes-a.bytes);if(!list.length)return '';
   return `<section class="desk-group" data-group="${id}"><h2><i aria-hidden="true"></i>${label}<span>${formatSize(sum(list))}</span></h2><ul>${list.map(i=>`<li data-open="${i.open}"><label><input type="checkbox" data-desk-clean="${i.id}" ${clean.chosen.has(i.id)&&!i.open?'checked':''} ${i.open?'disabled':''}><span class="desk-check" aria-hidden="true">${icon('check')}</span><span class="desk-row-text"><strong>${esc(i.label)}</strong><small>${i.open?'Está aberto. Fecha-o para poder limpar.':esc(i.note)}</small></span><b>${formatSize(i.bytes)}</b></label>${i.open&&desktop()?btn('Fechar','clean-close',{kind:'secondary',ico:'close',extra:`data-id="${i.id}" aria-label="Fechar ${esc(i.label)}"`}):''}</li>`).join('')}</ul></section>`}).join('');
 }
 // Shared by the page and by the step inside «Otimizar tudo».
 function cleanBody(){
  if(!clean.asked){clean.asked=true;queueMicrotask(loadClean)}
  queueMicrotask(()=>requestAnimationFrame(paintClean));
  const job=clean.job,running=job?.phase==='running',state=running?job.kind:clean.result?'freed':clean.items?'ready':'idle';
  let side;
  if(running)side=`<div class="desk-say"><h2>${job.kind==='scan'?'A procurar o que está a mais':'A limpar'}</h2><p>${job.kind==='scan'?'Só estou a ler. Não apago nada.':'Podes continuar a usar o PC.'}</p>${btn('Parar','clean-cancel',{kind:'secondary',ico:'close'})}</div>`;
  else if(clean.result){const r=clean.result,open=r.items.filter(i=>i.state==='open'),left=r.items.reduce((n,i)=>n+(i.state==='open'?0:i.skipped),0);side=`<div class="desk-say"><h2>${r.bytes?'Feito. O disco respira melhor.':'Não foi possível libertar espaço'}</h2><p>${plural(r.files,'ficheiro apagado','ficheiros apagados')}.${Number.isFinite(r.freeAfter)?` Tens agora ${formatSize(r.freeAfter)} livres.`:''}${left?` ${plural(left,'ficheiro ficou','ficheiros ficaram')} por estarem em uso.`:''}${open.length?` Por limpar, porque estão abertos: ${esc(open.map(i=>i.label).join(', '))}.`:''}</p><ul class="desk-receipt">${r.items.filter(i=>i.bytes).map(i=>`<li><span>${esc(i.label)}</span><b>${formatSize(i.bytes)}</b></li>`).join('')}</ul>${btn('Analisar outra vez','clean-scan',{kind:'secondary',ico:'refresh'})}</div>`}
  else if(clean.items)side=clean.items.length?`<div class="desk-say"><h2>Escolhe o que sai</h2><p>Já marquei o que se pode apagar sem dares por isso. O resto é contigo.</p><div class="desk-buttons">${btn('Limpar','clean-run',{ico:'clean'})}${btn('Analisar outra vez','clean-scan',{kind:'secondary',ico:'refresh'})}</div>${desktop()?'':'<p class="desk-hint">Nesta pré-visualização só dá para analisar. Limpa na aplicação Windows.</p>'}</div>`:`<div class="desk-say"><h2>Está limpo</h2><p>Não encontrei nada que valha a pena apagar.</p>${btn('Analisar outra vez','clean-scan',{kind:'secondary',ico:'refresh'})}</div>`;
  else {const last=clean.history[0];side=`<div class="desk-say"><h2>Quanto espaço tens preso?</h2><p>Vejo caches, temporários e restos de falhas. Depois escolhes o que sai.</p>${btn('Analisar','clean-scan',{ico:'search'})}${last?`<p class="desk-hint">Última limpeza: ${new Date(last.at).toLocaleDateString('pt-PT',{day:'numeric',month:'long'})}, ${formatSize(last.bytes)}.</p>`:''}</div>`}
  return `${alertBox(clean.error)}<section class="desk-stage" data-state="${state}">${arc(state)}${side}</section>${state==='ready'&&clean.items.length?`<div class="desk-groups">${cleanRows()}</div>`:''}`;
 }
 const head=(title,sub)=>`<div class="page-heading"><div><h1>${title}</h1><p>${sub}</p></div></div>`;
 const cleanPage=()=>head('Limpeza','Vê o que ocupa espaço sem precisares e escolhe o que apagar.')+cleanBody()+systemPanel();
 // Windows' own leftovers need administrator rights, so they get a separate step.
 function systemPanel(){
  if(!desktop())return '';if(!sys.parts){queueMicrotask(async()=>{if(sys.parts)return;sys.parts=[];try{const v=await request('/api/system-clean/status');Object.assign(sys,v);if(v.job?.phase==='running')watchSystem()}catch(e){sys.error=e.message}redraw('clean')});return ''}
  const job=sys.job,running=job?.phase==='running',said=running?'A limpar. Pode demorar uns minutos.':job?.phase==='complete'?(job.bytes?`Feito. ${formatSize(job.bytes)} libertados.`:'Feito. Não havia quase nada para apagar.'):job?.phase==='cancelled'?'O Windows não teve a tua permissão. Não apaguei nada.':job?.phase==='error'?job.error:'';
  return `<section class="desk-system" data-busy="${running}"><header>${icon('shield')}<div><h2>Do próprio Windows</h2><p>Precisa de permissão de administrador. O espaço exato só se sabe no fim.</p></div></header>${alertBox(sys.error)}<ul>${sys.parts.map(p=>`<li><label><input type="checkbox" data-desk-system="${p.id}" ${sys.chosen.has(p.id)?'checked':''} ${running?'disabled':''}><span class="desk-check" aria-hidden="true">${icon('check')}</span><span class="desk-row-text"><strong>${esc(p.label)}</strong><small>${esc(p.note)}</small></span></label></li>`).join('')}</ul><footer>${btn(running?'A limpar…':'Limpar estes','system-run',{kind:'secondary',ico:'shield',disabled:running||!sys.chosen.size})}<p role="status">${esc(said)}</p></footer></section>`;
 }
 function watchSystem(){setTimeout(async()=>{try{sys.job=(await request('/api/system-clean/status')).job;if(sys.job?.phase==='running')return watchSystem();sys.chosen.clear();refreshHistory?.()}catch(e){sys.error=e.message}redraw('clean')},1200)}

 function takeClean(job){
  clean.job=job;if(!job||job.phase==='running')return;
  if(job.phase==='error')clean.error=job.error||'Não foi possível concluir.';
  if(job.phase==='complete'&&job.kind==='scan'){clean.items=job.result.items;clean.planId=job.result.planId;clean.result=null;clean.chosen=new Set(clean.items.filter(i=>i.recommended).map(i=>i.id))}
  if(job.phase==='complete'&&job.kind==='clean'){clean.result=job.result;clean.items=null;clean.planId=null;refreshHistory?.();window.dispatchEvent(new CustomEvent('clara:cleaned',{detail:job.result}))}
  if(job.phase==='cancelled'&&job.kind==='clean'){clean.items=null;clean.planId=null;notify?.(`Limpeza interrompida. ${formatSize(job.bytes)} já tinham sido apagados.`)}
 }
 async function loadClean(){try{const v=await request('/api/clean/status');clean.history=v.history||[];if(clean.job)return;takeClean(v.job);if(v.job?.phase==='running')follow('clean');redraw('clean')}catch(e){clean.error=e.message;redraw('clean')}}
 // One poll per kind of work; it keeps going when another page is open.
 function follow(kind){
  clearTimeout(timers[kind]);
  timers[kind]=setTimeout(async()=>{
   try{
    const v=await request(`/api/${kind==='files'?'personal':kind}/status`),job=v.job,running=job?.phase==='running';
    if(kind==='clean'){if(running){clean.job=job;if(visible('clean'))paintClean()}else{clean.history=v.history||[];takeClean(job);redraw('clean')}}
    if(kind==='files'){const had=files.data?.duplicates.length??-1;files.job=job;takeFiles(job);if(running&&(files.data?.duplicates.length??-1)===had)paintFiles();else if(running)redraw('files');else{takeFiles(job);redraw('files')}}
    if(kind==='updates'){const before=JSON.stringify(ups.job?.items);ups.job=job;if(!running)finishUpdates();else if(before!==JSON.stringify(job.items))redraw('updates')}
    if(running)follow(kind);
   }catch(e){({clean,files,updates:ups})[kind].error=e.message;if(kind==='clean')clean.job=null;if(kind==='files')files.job=null;redraw(kind)}
  },kind==='updates'?1200:320);
 }

 // ---- Personal files --------------------------------------------------
 function takeFiles(job){if(job?.result)files.data=job.result;if(job?.phase==='error')files.error=job.error}
 function paintFiles(){const j=files.job,el=document.querySelector('[data-desk-files]');if(!el||!j)return;el.querySelector('strong').textContent=j.files.toLocaleString('pt-PT');el.querySelector('span').textContent=j.label+comparing(j);}
 const comparing=j=>j.total&&j.label==='A comparar cópias'?` · ${j.done} de ${j.total} conjuntos · ${formatSize(j.compared)} lidos`:'';
 const age=iso=>{const m=Math.floor((Date.now()-Date.parse(iso))/2629800000);return m<1?'usado este mês':m<12?`sem alterações há ${m} ${m===1?'mês':'meses'}`:`sem alterações há ${plural(Math.floor(m/12),'ano','anos')}`};
 function fileRow(f,max){const place=f.folder.split('\\').slice(3).join(' › ')||f.folder;return `<li class="desk-file"><label><input type="checkbox" data-desk-file="${f.id}" ${files.chosen.has(f.id)?'checked':''}><span class="desk-check" aria-hidden="true">${icon('check')}</span><span class="desk-file-icon">${icon(kindIcon[f.kind]||'file')}</span><span class="desk-row-text"><strong title="${esc(f.path)}">${esc(f.name)}</strong><small>${esc(place)} · ${age(f.modifiedAt)}</small></span><b>${formatSize(f.bytes)}</b></label><i class="desk-file-bar" style="--w:${Math.max(1,f.bytes/max*100)}%" aria-hidden="true"></i><button type="button" class="icon-btn" data-desk="reveal" data-id="${esc(f.path)}" aria-label="Mostrar ${esc(f.name)} na pasta" title="Mostrar na pasta">${icon('folder')}</button></li>`}
 const allFiles=()=>{const m=new Map();for(const f of files.data?.big||[])m.set(f.id,f);for(const g of files.data?.duplicates||[])for(const f of g.files)m.set(f.id,f);return m};
 const basket=()=>{const all=allFiles();return [...files.chosen].map(id=>all.get(id)).filter(Boolean)};
 function filesPage(tab='large'){
  if(!files.asked){files.asked=true;queueMicrotask(async()=>{try{const v=await request('/api/personal/status');if(files.job)return;files.job=v.job;takeFiles(v.job);if(v.job?.phase==='running')follow('files');if(v.job)redraw('files')}catch{}})}
  const title=head('Ficheiros','Os maiores e os repetidos nas tuas pastas pessoais.'),running=files.job?.phase==='running';
  if(running&&!files.data)return title+`<section class="desk-search"><div class="desk-lens" aria-hidden="true">${[...Array(12)].map((_,i)=>`<i style="--i:${i}"></i>`).join('')}</div><div data-desk-files><strong>${files.job.files.toLocaleString('pt-PT')}</strong><span>${esc(files.job.label)}</span></div>${btn('Parar','files-cancel',{kind:'secondary',ico:'close'})}</section>`;
  if(!files.data)return title+alertBox(files.error)+`<section class="desk-search idle"><div class="desk-lens" aria-hidden="true">${[...Array(12)].map((_,i)=>`<i style="--i:${i}"></i>`).join('')}</div><div><h2>O que está a ocupar o disco?</h2><p>Procuro ficheiros com mais de 100 MB e cópias exatas. Os ficheiros das apps ficam de fora.</p></div>${btn('Procurar','files-scan',{ico:'search'})}</section>`;
  const watch=running?`<div class="desk-comparing" data-desk-files><i aria-hidden="true"></i><strong hidden></strong><span>${esc(files.job.label+comparing(files.job))}</span>${btn('Parar','files-cancel',{kind:'secondary',ico:'close'})}</div>`:'';
  let body;
  if(tab==='duplicates'){const list=files.data.duplicates;body=list.length?`<p class="desk-hint">Conteúdo igual byte a byte. Fica sempre pelo menos uma cópia. Em projetos, uma cópia pode fazer falta: confirma a pasta.</p>${list.map(g=>`<section class="desk-pair"><header><strong>${g.files.length} cópias iguais</strong><span>${formatSize(g.wasted)} a mais</span></header><ul class="desk-files">${g.files.map(f=>fileRow(f,g.bytes)).join('')}</ul></section>`).join('')}`:`<p class="desk-empty">${running?'As cópias aparecem aqui à medida que as confirmo.':'Não encontrei cópias exatas com mais de 2 MB.'}</p>`}
  else{const list=files.data.big.filter(f=>files.kind==='all'||f.kind===files.kind),max=files.data.big[0]?.bytes||1;body=`<div class="clara-segments desk-kinds" role="group" aria-label="Tipo de ficheiro">${kinds.filter(([id])=>id==='all'||files.data.big.some(f=>f.kind===id)).map(([id,label])=>`<button type="button" data-desk="files-kind" data-id="${id}" aria-pressed="${files.kind===id}">${label}</button>`).join('')}</div>${list.length?`<ul class="desk-files">${list.map(f=>fileRow(f,max)).join('')}</ul>`:'<p class="desk-empty">Não há ficheiros com mais de 100 MB.</p>'}`}
  return title+alertBox(files.error)+`<div class="desk-files-page">${watch}${body}<p class="desk-again" ${running?'hidden':''}>${btn('Procurar outra vez','files-scan',{kind:'secondary',ico:'refresh'})}</p></div>${basketBar()}`;
 }
 function basketBar(){const list=basket();return `<div class="desk-basket" data-on="${list.length>0}" role="status"><span><strong>${plural(list.length,'ficheiro','ficheiros')}</strong> · ${formatSize(sum(list))}</span>${btn('Largar','files-clear',{kind:'secondary',ico:'close'})}${btn('Mover para a Reciclagem','files-remove',{ico:'trash',disabled:!desktop()||!list.length})}</div>`}
 function paintBasket(){const old=document.querySelector('.desk-basket');if(!old)return;const list=basket();old.dataset.on=String(list.length>0);old.querySelector('span').innerHTML=`<strong>${plural(list.length,'ficheiro','ficheiros')}</strong> · ${formatSize(sum(list))}`;old.querySelector('[data-desk="files-remove"]').disabled=!desktop()||!list.length}

 // ---- Updates ---------------------------------------------------------
 function finishUpdates(){const list=ups.job?.items||[],ok=list.filter(i=>i.state==='done').length;ups.items=(ups.items||[]).filter(i=>!list.some(x=>x.id===i.id&&x.state==='done'));ups.chosen.clear();if(list.length)notify?.(`${ok} de ${list.length} apps atualizadas.`);redraw('updates')}
 const states={waiting:'Na fila',running:'A atualizar…',done:'Atualizada',failed:'Não atualizou',stopped:'Não começou'};
 function updatesPage(){
  if(!ups.asked){ups.asked=true;queueMicrotask(async()=>{try{const v=await request('/api/updates/status');ups.job=v.job;if(v.job?.phase==='running'){follow('updates');redraw('updates')}else checkUpdates()}catch(e){ups.error=e.message;redraw('updates')}})}
  const title=head('Atualizações','Versões novas das apps que tens instaladas, através do WinGet.'),running=ups.job?.phase==='running',job=running||ups.job?.items?.some(i=>i.state==='failed')?ups.job:null;
  const progress=job?`<section class="desk-updates running"><header><h2>${running?`A atualizar ${Math.min(job.done+1,job.items.length)} de ${job.items.length}`:'Última atualização'}</h2>${running?btn(job.stop?'A parar depois desta…':'Parar depois desta','updates-stop',{kind:'secondary',ico:'pause',disabled:job.stop}):''}</header><ul>${job.items.map(i=>`<li data-state="${i.state}">${avatar(i.name,'catalog-avatar')}<span class="desk-row-text"><strong>${esc(i.name)}</strong><small>${esc(i.current)} → ${esc(i.available)}</small></span><b>${states[i.state]}</b></li>`).join('')}</ul>${job.items.some(i=>i.state==='failed')?'<p class="desk-hint">Quando uma app não atualiza, normalmente está aberta ou o instalador pede permissões. Fecha-a e tenta de novo, ou atualiza dentro da própria app.</p>':''}</section>`:'';
  if(running)return title+progress;
  if(ups.busy||!ups.items)return title+alertBox(ups.error)+(ups.busy||!ups.error?`<section class="desk-wait"><span class="desk-comet" aria-hidden="true"></span><p>A perguntar ao WinGet por versões novas…</p></section>`:btn('Tentar de novo','updates-check',{ico:'refresh'}));
  const n=ups.chosen.size;
  return title+alertBox(ups.error)+progress+(ups.items.length?`<section class="desk-updates"><header><div><h2>${plural(ups.items.length,'app tem','apps têm')} versão nova</h2><p>Escolhe as que queres. A Clara trata de uma de cada vez.</p></div><div class="desk-buttons">${btn(n===ups.items.length?'Nenhuma':'Escolher todas','updates-all',{kind:'secondary',ico:'check'})}${btn(n?`Atualizar ${n}`:'Atualizar','updates-start',{ico:'download',disabled:!n||!desktop()})}</div></header><ul>${ups.items.map(i=>`<li><label><input type="checkbox" data-desk-update="${esc(i.id)}" ${ups.chosen.has(i.id)?'checked':''}><span class="desk-check" aria-hidden="true">${icon('check')}</span>${avatar(i.name,'catalog-avatar')}<span class="desk-row-text"><strong>${esc(i.name)}</strong><small>${esc(i.current)} → ${esc(i.available)}</small></span></label></li>`).join('')}</ul></section>`:`<section class="desk-wait"><p><strong>Está tudo em dia.</strong></p></section>`)+`<p class="desk-again">${btn('Procurar outra vez','updates-check',{kind:'secondary',ico:'refresh'})}</p>`;
 }
 async function checkUpdates(){if(ups.busy)return;ups.busy='check';ups.error='';redraw('updates');try{ups.items=(await request('/api/updates/check',{})).items;ups.chosen.clear()}catch(e){ups.error=e.message}finally{ups.busy='';redraw('updates')}}

 // ---- Health ----------------------------------------------------------
 async function loadHealth(){if(pc.busy)return;pc.busy=true;pc.error='';redraw('overview');try{pc.data=await request('/api/health',{})}catch(e){pc.error=e.message}finally{pc.busy=false;redraw('overview')}}
 const tag={bad:'Trata disto',warn:'Vê isto',unknown:'Sem leitura',ok:'Bem'};
 function healthPanel(){
  if(!pc.data&&!pc.busy&&!pc.error)queueMicrotask(loadHealth);
  const rows=pc.data?.checks||[],todo=rows.filter(r=>r.state==='bad'||r.state==='warn'),fine=rows.filter(r=>r.state==='ok'),first=!entered;if(rows.length)entered='1';
  const title=!pc.data?(pc.error?'Não consegui ver o estado do PC':'A ver como está o teu PC'):todo.length?(todo.length===1?'Há uma coisa para ver':`Há ${todo.length} coisas para ver`):'O teu PC está bem';
  const beads=rows.length?rows:[...Array(9)].map(()=>({state:'wait'}));
  return `<section class="desk-health" data-busy="${pc.busy}" data-first="${first&&rows.length>0}"><div class="desk-horizon" aria-hidden="true">${beads.map((r,i)=>{const a=Math.PI*(1-(i+.5)/beads.length);return `<i data-state="${r.state}" style="--x:${(50+46*Math.cos(a)).toFixed(2)}%;--y:${(96-88*Math.sin(a)).toFixed(2)}%;--i:${i}"></i>`}).join('')}<svg viewBox="0 0 200 100" preserveAspectRatio="none"><path d="M8 96A92 88 0 0 1 192 96" vector-effect="non-scaling-stroke"/></svg><b>${rows.length?`${fine.length}<small>de ${rows.length} bem</small>`:''}</b></div><div class="desk-health-body"><h2>${title}</h2>${pc.error?alertBox(pc.error):''}<ul>${todo.map(r=>`<li data-state="${r.state}">${icon(r.icon)}<span class="desk-row-text"><strong>${esc(r.title)}</strong><small>${esc(r.detail)}</small></span>${r.action?r.action.tab?`<button type="button" class="btn btn-secondary" data-desktop="open-tab" data-route="${r.action.route}" data-id="${r.action.tab}">${esc(r.action.label)}</button>`:r.action.route?`<a class="btn btn-secondary" href="#${r.action.route}">${esc(r.action.label)}</a>`:btn(esc(r.action.label),'settings',{kind:'secondary',ico:'arrow',extra:`data-id="${r.action.settings}"`}):`<em>${tag[r.state]}</em>`}</li>`).join('')}</ul>${rows.length?`<details><summary>${todo.length?'Ver o que está bem':'Ver tudo o que verifiquei'}</summary><ul>${rows.filter(r=>!todo.includes(r)).map(r=>`<li data-state="${r.state}">${icon(r.icon)}<span class="desk-row-text"><strong>${esc(r.title)}</strong><small>${esc(r.detail)}</small></span><em>${tag[r.state]}</em></li>`).join('')}</ul></details>`:''}<div class="desk-buttons"><a class="btn btn-primary" href="#care">${icon('bolt')}Otimizar tudo</a>${btn(pc.busy?'A ver…':'Ver outra vez','health',{kind:'secondary',ico:'refresh',disabled:pc.busy})}</div></div></section>`;
 }

 // ---- Actions ---------------------------------------------------------
 document.addEventListener('change',e=>{
  const c=e.target.closest('[data-desk-clean]'),f=e.target.closest('[data-desk-file]'),u=e.target.closest('[data-desk-update]');
  const flip=(set,id,on)=>on?set.add(id):set.delete(id);
  const w=e.target.closest('[data-desk-system]');if(w){flip(sys.chosen,w.dataset.deskSystem,w.checked);document.querySelector('[data-desk="system-run"]').disabled=!sys.chosen.size}
  if(c){flip(clean.chosen,c.dataset.deskClean,c.checked);paintClean()}
  if(f){flip(files.chosen,f.dataset.deskFile,f.checked);const g=files.data.duplicates.find(g=>g.files.every(x=>files.chosen.has(x.id)));if(f.checked&&g){files.chosen.delete(f.dataset.deskFile);f.checked=false;notify?.('Deixa pelo menos uma cópia deste ficheiro.')}document.querySelectorAll(`[data-desk-file="${f.dataset.deskFile}"]`).forEach(x=>x.checked=f.checked);paintBasket()}
  if(u){flip(ups.chosen,u.dataset.deskUpdate,u.checked);const n=ups.chosen.size,go=document.querySelector('[data-desk="updates-start"]');if(go){go.disabled=!n||!desktop();go.querySelector('span').textContent=n?`Atualizar ${n}`:'Atualizar'}}
 });
 const actions={
  async 'clean-scan'(){clean.error='';clean.items=null;clean.result=null;shown=0;clean.job=await request('/api/clean/scan',{});follow('clean');redraw('clean')},
  async 'clean-run'(){const v=await request('/api/clean/run',{planId:clean.planId,ids:chosenItems().map(i=>i.id)});if(v.cancelled)return;clean.error='';clean.job=v;shown=0;document.querySelector('.desk-groups')?.classList.add('leaving');follow('clean');setTimeout(()=>{if(clean.job?.phase==='running')redraw('clean')},still()?0:260)},
  async 'system-run'(){const v=await request('/api/system-clean/start',{ids:[...sys.chosen]});if(v.cancelled)return;sys.error='';sys.job=v;watchSystem();redraw('clean')},
  async 'clean-cancel'(){await request('/api/clean/cancel',{})},
  async 'clean-close'(t){const item=clean.items.find(i=>i.id===t.dataset.id),name={chrome:'chrome',edge:'msedge',brave:'brave',firefox:'firefox',discord:'Discord',slack:'slack',vscode:'Code',adobe:'Adobe Premiere Pro',gradle:'java'}[item.id];const v=await request('/api/running-apps/close',{name,label:item.label});if(v.cancelled)return;if(v.left)notify?.(`O ${item.label} ainda está aberto. Fecha-o tu e analisa outra vez.`);else{item.open=false;if(item.recommended)clean.chosen.add(item.id);redraw('clean')}},
  async 'files-scan'(){files.error='';files.data=null;files.chosen.clear();files.job=await request('/api/personal/scan',{});follow('files');redraw('files')},
  async 'files-cancel'(){await request('/api/personal/cancel',{})},
  'files-kind'(t){files.kind=t.dataset.id;redraw('files')},
  'files-clear'(){files.chosen.clear();document.querySelectorAll('[data-desk-file]').forEach(x=>x.checked=false);paintBasket()},
  async 'files-remove'(){const v=await request('/api/personal/remove',{planId:files.data.planId,ids:basket().map(f=>f.id)});if(v.cancelled)return;files.data={planId:files.data.planId,...v.result};files.chosen.clear();const bad=v.items.filter(i=>i.state!=='recycled').length;notify?.(`${formatSize(v.bytes)} na Reciclagem.${bad?` ${plural(bad,'ficheiro não foi movido','ficheiros não foram movidos')}.`:' Esvazia-a na Limpeza para libertar o espaço.'}`);redraw('files')},
  reveal:t=>request('/api/reveal',{path:t.dataset.id}),
  settings:t=>request('/api/windows-settings',{page:t.dataset.id}),
  health:loadHealth,
  'updates-check':checkUpdates,
  'updates-all'(){ups.chosen=ups.chosen.size===ups.items.length?new Set():new Set(ups.items.map(i=>i.id));redraw('updates')},
  async 'updates-start'(){const v=await request('/api/updates/start',{ids:[...ups.chosen]});if(v.cancelled)return;ups.job=v;ups.error='';follow('updates');redraw('updates')},
  async 'updates-stop'(){ups.job=await request('/api/updates/stop',{});redraw('updates')}
 };
 let acting=false;
 document.addEventListener('click',async e=>{const t=e.target.closest('[data-desk]');if(!t||!Object.hasOwn(actions,t.dataset.desk))return;if(acting&&!/cancel|stop/.test(t.dataset.desk))return;acting=true;try{await actions[t.dataset.desk](t)}catch(err){notify?.(err.message)}finally{acting=false}});
  // Lets the guided flow measure what can be cleaned and wait for the answer.
 async function measure(){if(!clean.items){if(clean.job?.phase!=='running'){clean.asked=true;await actions['clean-scan']()}while(clean.job?.phase==='running')await new Promise(r=>setTimeout(r,200))}return clean.items?sum(clean.items):null}
 return {format:formatSize,measure,cleanPage,cleanBody,filesPage,updatesPage,healthPanel,cleanResult:()=>clean.result,cleanBusy:()=>clean.job?.phase==='running'};
}

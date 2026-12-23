import {avatar as monogramAvatar} from './monogram.js';
export function createLiveMonitor({request,isReal,icon,esc}){
 const WINDOW=60000,series={cpu:[],memory:[],gpu:[],disk:[],network:[]},base=Date.now();
 let sample=null,windowsAt='',inspecting=null,frozenAt=0,glide=0,timer=null,inFlight=false,paused=false,failure='',query='',sort='cpu',direction=-1,activeMetric='cpu',closable=null,stubborn=new Set();
 const pct=n=>Number.isFinite(n)?n.toLocaleString('pt-PT',{maximumFractionDigits:1})+'%':'—';
 const size=n=>!Number.isFinite(n)?'—':n<1024**2?(n/1024).toLocaleString('pt-PT',{maximumFractionDigits:1})+' KB':n<1024**3?(n/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:1})+' MB':(n/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:1})+' GB';
 const duration=n=>{if(!Number.isFinite(n))return '—';const days=Math.floor(n/86400),h=Math.floor(n%86400/3600),m=Math.floor(n%3600/60),s=Math.floor(n%60);return (days?days+' d ':'')+[h,m,s].map(v=>String(v).padStart(2,'0')).join(':')};
 function readings(){const w=sample?.windows,fresh=sample&&!sample.windowsStale,gpus=fresh&&Array.isArray(w?.gpus)?w.gpus:[],disks=fresh&&Array.isArray(w?.disks)?w.disks:[],net=fresh&&Array.isArray(w?.network)?w.network:[];return {cpu:sample?.cpu?.percent??null,memory:sample?.memory?.percent??null,gpu:gpus.length?Math.max(...gpus.map(g=>g.percent)):null,disk:disks.length?Math.max(...disks.map(d=>d.activePercent)):null,network:net.length?net.reduce((n,v)=>n+v.receivedBytesPerSec+v.sentBytesPerSec,0):null,uptime:sample?.uptimeSeconds??null}}
 const avatar=name=>monogramAvatar(name,'live-avatar');
 const metrics=[['cpu','CPU','cpu'],['memory','Memória','memory'],['gpu','GPU','monitor'],['disk','Discos','disk'],['network','Rede','activity'],['uptime','Tempo ligado','clock']];
 const value=(key,r)=>key==='memory'?size(sample?.memory?.usedBytes):key==='network'?r.network==null?'—':size(r.network)+'/s':key==='uptime'?duration(r.uptime):pct(r[key]);
 // Each chart is a fixed one-minute window that glides with the clock. Samples
 // keep their own time, and the right edge waits for the next one to arrive.
 const slow=key=>key!=='cpu'&&key!=='memory',lag=key=>slow(key)?1900:1300,clock=()=>frozenAt||Date.now(),edge=key=>clock()-lag(key);
 const still=()=>document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 function ceiling(key){if(key!=='network')return 100;let max=65536;const top=Math.max(0,...series.network.map(p=>p.v));while(max<top*1.1)max*=2;return max}
 // Monotone cubic: smooth between samples without inventing peaks.
 function curve(p){
  if(p.length<3)return p.map((q,i)=>(i?'L':'M')+q.x.toFixed(2)+','+q.y.toFixed(2)).join('');
  const d=p.slice(1).map((q,i)=>(q.y-p[i].y)/(q.x-p[i].x)),m=p.map((_,i)=>i===0?d[0]:i===p.length-1?d.at(-1):d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return p.reduce((out,q,i)=>{if(!i)return `M${q.x.toFixed(2)},${q.y.toFixed(2)}`;const o=p[i-1],h=(q.x-o.x)/3;return out+`C${(o.x+h).toFixed(2)},${(o.y+m[i-1]*h).toFixed(2)} ${(q.x-h).toFixed(2)},${(q.y-m[i]*h).toFixed(2)} ${q.x.toFixed(2)},${q.y.toFixed(2)}`},'');
 }
 function shapes(key,compact){
  const max=ceiling(key),top=compact?6:4,height=compact?38:40,runs=[];let run=null,before=0;
  for(const p of series[key]){if(!run||p.at-before>9000)runs.push(run=[]);run.push({x:(p.at-base)/WINDOW*240,y:top+height-Math.min(max,p.v)/max*height});before=p.at}
  return runs.map(p=>{const line=curve(p);return p.length<2?'':`<path class="live-fill" fill="url(#live-area-${key}${compact?'':'-large'})" d="${line}L${p.at(-1).x.toFixed(2)},48L${p[0].x.toFixed(2)},48Z"/><path class="live-line" d="${line}"/>`}).join('');
 }
 function place(){
  document.querySelectorAll('[data-live-chart]').forEach(el=>el.setAttribute('transform',`translate(${(240-(edge(el.dataset.liveChart)-base)/WINDOW*240).toFixed(3)} 0)`));
  if(inspecting){const {svg,point}=inspecting,x=100-(edge(svg.dataset.liveMetric)-point.at)/WINDOW*100;if(!svg.isConnected||x<0)endInspection();else svg.closest('.live-metric').style.setProperty('--inspect-x',Math.min(100,x)+'%')}
 }
 // Redraws only when the line has moved half a pixel, so watching costs little.
 function run(){glide=0;if(document.hidden||frozenAt||still())return;const charts=document.querySelectorAll('[data-live-chart]');if(!charts.length)return;place();const widest=Math.max(200,...[...charts].map(el=>el.parentElement.clientWidth));glide=setTimeout(()=>{glide=requestAnimationFrame(run)},WINDOW/widest/2)}
 function record(next){
  const r=readings(),at=Date.parse(next.capturedAt),w=next.windows,add=(key,when)=>{const list=series[key];if(Number.isFinite(r[key])&&when>(list.at(-1)?.at||0))list.push({at:when,v:r[key]});while(list.length&&list[0].at<Date.now()-WINDOW-12000)list.shift()};
  add('cpu',at);add('memory',at);if(w&&!next.windowsStale&&w.capturedAt!==windowsAt){windowsAt=w.capturedAt;for(const key of ['gpu','disk','network'])add(key,Date.parse(w.capturedAt))}
 }
 function chart(key,interactive=false){return `<svg data-live-metric="${key}" ${interactive?'tabindex="0" role="group" aria-label="Histórico de utilização. Usa as setas para explorar as amostras."':'data-live-area aria-hidden="true"'} class="live-spark" viewBox="0 0 240 48" preserveAspectRatio="none"><defs><linearGradient id="live-area-${key}${interactive?'-large':''}" x2="0%" y2="100%"><stop stop-color="currentColor" stop-opacity="${interactive?'.26':'.32'}"/><stop offset="100%" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>${interactive?'<path class="live-spark-grid" d="M0 4H240M0 14H240M0 24H240M0 34H240M0 44H240"/>':''}<g data-live-chart="${key}"></g></svg>`}
 const chooseMetric=key=>{if(metrics.some(([id])=>id===key&&id!=='uptime'))activeMetric=key;};
 function performancePanel(){
  const [key,label,ico]=metrics.find(([id])=>id===activeMetric);
  return `<section class="overview-panel resources-chart live-metric live-${key}" tabindex="-1"><header class="overview-panel-header"><span class="live-metric-icon">${icon(ico)}</span><h2>${label}</h2><span class="overview-live" data-live-status data-live-compact></span><strong data-live-value="${key}">—</strong></header>${chart(key,true)}<output class="live-inspection" aria-live="polite" hidden></output><p class="resources-chart-detail" data-live-detail="${key}"></p><div class="resources-stats" data-live-stats="${key}"></div>${key==='cpu'?'<div class="resources-cores" data-live-cores aria-label="Utilização por processador lógico"></div>':''}</section>`;
 }
 function summaryMetric(key,label,ico){
  const destination=key==='disk'?'Armazenamento':key==='uptime'?'Diagnóstico':'Recursos';
  return `<button type="button" class="overview-metric live-${key}" data-desktop="open-metric" data-id="${key}" aria-label="${label} · Abrir ${destination}"><span class="overview-metric-label"><span class="live-metric-icon">${icon(ico)}</span>${label}<span class="overview-metric-arrow">${icon('chevron')}</span></span><strong data-overview-value="${key}"><span>—</span><small></small></strong><span class="overview-metric-detail" ${key==='uptime'?'':'data-live-detail="'+key+'"'}>${key==='uptime'?'Desde o arranque do Windows':''}</span>${key==='uptime'?'<span class="overview-metric-foot"></span>':chart(key)}</button>`;
 }
 function status(){return paused?'Em pausa':document.hidden?'Em segundo plano':failure?'Ligação interrompida':!sample?'A ligar ao Windows…':sample.windowsStale?'A aguardar contadores do Windows…':'Em direto'}
 function controls(){return `<div class="live-controls"><span class="live-status" data-live-status>${esc(status())}</span><button class="text-action" data-live-action="pause">${paused?'Retomar':'Pausar'}</button><time class="live-last-update" data-live-time></time></div>`}
 function summary(){return `<section class="overview-metrics" aria-label="Recursos com atualização automática">${metrics.map(m=>summaryMetric(...m)).join('')}</section>`}
 function processPanel(compact=false){
  const columns=compact?[['name','Nome'],['cpu','CPU'],['memory','Memória']]:[['name','Processo'],['pid','PID'],['cpu','CPU'],['memory','Memória']];
  const search=`${icon('search')}<input ${compact?'':'class="input"'} id="live-process-query" aria-label="Pesquisar processos" placeholder="Pesquisar processo" value="${esc(query)}">`;
  const table=`<table class="${compact?'overview-process-table':'data-table live-process-table'}"><thead><tr>${columns.map(([key,label])=>`<th data-live-sort-heading="${key}" ${sort===key?'aria-sort="'+(direction===1?'ascending':'descending')+'"':''}><button type="button" data-live-sort="${key}">${label}<span data-live-sort-arrow="${key}">${sort===key?(direction===1?'↑':'↓'):''}</span></button></th>`).join('')}</tr></thead><tbody data-live-processes ${compact?'data-limit="8"':''}></tbody></table>`;
  if(compact)return `<section class="overview-panel overview-processes"><header class="overview-panel-header"><h2>Processos</h2><span class="overview-live" data-live-status data-live-compact></span><label class="overview-search">${search}</label></header>${table}<footer class="overview-process-footer"><span data-live-process-count></span><button type="button" data-desktop="open-resources" class="btn btn-secondary">Ver em Recursos</button></footer></section>`;
  return `<section class="live-processes handoff-card"><header class="atelier-section-heading"><div><h2>Processos <span data-live-process-count></span></h2><p>CPU relativa à capacidade total · memória de trabalho</p></div><label class="input-wrap">${search}</label></header><div class="table-wrap">${table}</div><p class="live-caption" data-live-error></p><p class="live-caption">As percentagens usam amostras e métodos diferentes dos do Gestor de Tarefas e podem divergir. GPU: motor mais ocupado dos adaptadores disponíveis. Rede inclui interfaces virtuais.</p></section>`;
 }
 function page(){
  return `<div class="page-heading"><div><h1>Recursos</h1><p>Utilização do PC e processos com atualização automática.</p></div>${controls()}</div>
   <div class="resources-metric-switch" role="group" aria-label="Recurso a acompanhar">${metrics.filter(([id])=>id!=='uptime').map(([id,label,ico])=>`<button type="button" data-live-resource="${id}" aria-pressed="${id===activeMetric}">${icon(ico)}${label}</button>`).join('')}</div>
   <div class="live-performance resources-performance"><div data-live-resource-chart>${performancePanel()}</div><div class="resources-side"><section class="overview-panel resources-top"><header class="overview-panel-header"><h2>Quem mais consome</h2><span class="resources-top-unit" data-live-top-unit></span></header><ol class="resources-top-list" data-live-top></ol></section><section class="overview-panel resources-slow"><header class="overview-panel-header"><h2>Está lento?</h2></header><p>Começa pelo sintoma e a Clara mostra a evidência do Windows.</p><div class="resources-slow-actions"><a class="btn btn-primary" href="#diagnostics">Diagnosticar lentidão</a><a class="btn btn-secondary" href="#care">Otimizar tudo</a></div></section><aside class="overview-panel resources-readings"><header class="overview-panel-header"><h2>Leituras do sistema</h2></header><dl>${metrics.map(([id,label])=>`<div><dt>${label}</dt><dd data-live-value="${id}">—</dd></div>`).join('')}</dl><div class="live-hardware" data-live-hardware></div></aside></div></div>${processPanel()}`;
 }
 function updateProcesses(){
  const body=document.querySelector('[data-live-processes]');if(!body)return;
  const items=sample&&!sample.windowsStale?sample.windows?.processes||[]:[],compact=Boolean(body.dataset.limit);
  const needle=query.toLocaleLowerCase('pt-PT');
  const filtered=items.filter(p=>(p.name+' '+p.pid).toLocaleLowerCase('pt-PT').includes(needle)).sort((a,b)=>{const key={cpu:'cpuPercent',memory:'memoryBytes',pid:'pid',name:'name'}[sort];const x=a[key],y=b[key];if(x==null)return y==null?0:1;if(y==null)return -1;return direction*(typeof x==='string'?x.localeCompare(y,'pt-PT'):x-y)||a.pid-b.pid});
  const shown=compact?filtered.slice(0,Number(body.dataset.limit)):filtered;
  const meter=(label,level)=>`<span class="overview-process-value">${label}<i aria-hidden="true" style="--usage:${Math.max(0,Math.min(100,level||0))}%"></i></span>`;
  body.innerHTML=shown.map(p=>compact?`<tr><td><span class="overview-process-name">${avatar(p.name)}<span title="${esc(p.name)}">${esc(p.name)}</span></span></td><td>${meter(pct(p.cpuPercent),p.cpuPercent)}</td><td>${meter(size(p.memoryBytes),sample?.memory?.totalBytes>0?100*p.memoryBytes/sample.memory.totalBytes:0)}</td></tr>`:`<tr><td><span class="overview-process-name">${avatar(p.name)}<span title="${esc(p.name)}">${esc(p.name)}</span></span></td><td>${p.pid}</td><td>${pct(p.cpuPercent)}</td><td>${size(p.memoryBytes)}</td></tr>`).join('')||`<tr><td class="overview-process-empty" colspan="${compact?3:4}">${!sample?(failure?'Leitura indisponível.':'À espera da primeira leitura…'):sample.windowsStale?'A aguardar uma leitura de processos atualizada.':items.length?'Nenhum processo corresponde à pesquisa.':'O Windows não disponibilizou processos nesta leitura.'}</td></tr>`;
  document.querySelector('[data-live-process-count]').textContent=items.length?(compact?'A mostrar ':'· ')+shown.length+' de '+items.length+(compact?' processos':''):'';
 }
 function update(){
  const r=readings(),streaming=sample&&!sample.windowsStale&&!paused&&!document.hidden&&!failure;
  document.querySelectorAll('[data-live-value]').forEach(el=>el.textContent=value(el.dataset.liveValue,r));
  document.querySelectorAll('[data-overview-value]').forEach(el=>{
   const key=el.dataset.overviewValue;const reading=value(key,r);const parts=reading.match(/^(.+?)\s*(%|[KMG]B(?:\/s)?)$/);
   el.firstElementChild.textContent=parts?.[1]??reading;el.lastElementChild.textContent=parts?.[2]??'';
  });
  document.querySelectorAll('[data-live-status]').forEach(el=>{el.textContent=el.hasAttribute('data-live-compact')&&streaming?'Em direto':status();el.dataset.state=failure?'error':paused?'paused':streaming?'active':'waiting'});
  document.querySelectorAll('[data-live-action="pause"]').forEach(el=>{el.textContent=paused?'Retomar':'Pausar';el.setAttribute('aria-pressed',String(paused))});
  document.querySelectorAll('[data-live-chart]').forEach(el=>{el.innerHTML=shapes(el.dataset.liveChart,el.parentElement.hasAttribute('data-live-area'))});
  place();if(!glide)glide=requestAnimationFrame(run);
  const gpuNames=(sample?.windows?.gpuNames||[]).join(' · ');
  const details={cpu:sample?.cpu?.name||'A aguardar leitura',memory:sample?size(sample.memory.totalBytes)+' no total · '+pct(r.memory):'A aguardar leitura',gpu:r.gpu==null?'Contadores indisponíveis ou a iniciar':gpuNames||'Motor mais ocupado',disk:'Maior atividade entre os discos físicos',network:'Soma das interfaces reportadas pelo Windows'};document.querySelectorAll('[data-live-detail]').forEach(el=>el.textContent=details[el.dataset.liveDetail]||'');
  const pc={cpu:sample?.cpu?.name,memory:sample?.memory?size(sample.memory.totalBytes):null,gpu:gpuNames,time:sample?new Date(sample.capturedAt).toLocaleTimeString('pt-PT'):null};
  for(const [key,reading] of Object.entries(pc)){const field=document.querySelector(`[data-overview-${key}]`);if(field&&reading)field.textContent=reading;}
  const hardware=document.querySelector('[data-live-hardware]');if(hardware){const w=!sample?.windowsStale?sample?.windows:null;hardware.innerHTML=[...(w?.disks||[]).map(d=>`<span><strong>Disco ${esc(d.name)}</strong> ${pct(d.activePercent)} · ↓ ${size(d.readBytesPerSec)}/s · ↑ ${size(d.writeBytesPerSec)}/s</span>`),...(w?.network||[]).filter(n=>n.receivedBytesPerSec+n.sentBytesPerSec>0).map(n=>`<span><strong>${esc(n.name)}</strong> ↓ ${size(n.receivedBytesPerSec)}/s · ↑ ${size(n.sentBytesPerSec)}/s</span>`)].join('')}
  document.querySelectorAll('[data-live-time]').forEach(el=>{el.textContent=sample?'Leitura às '+new Date(sample.capturedAt).toLocaleTimeString('pt-PT'):'';if(sample)el.dateTime=sample.capturedAt});const error=document.querySelector('[data-live-error]');if(error)error.textContent=failure||sample?.readerError||(sample?.windows?.notes||[]).join(' ');updateProcesses();updateInsights(r);
 }
 function updateInsights(r){
  const w=sample&&!sample.windowsStale?sample.windows:null,procs=w?.processes||[];
  const stats=document.querySelector('[data-live-stats]');
  if(stats){
   const key=stats.dataset.liveStats,gpus=w?.gpus||[],disks=w?.disks||[],net=w?.network||[];
   const ghz=sample?.cpu?.speedMHz?(sample.cpu.speedMHz/1000).toLocaleString('pt-PT',{maximumFractionDigits:2})+' GHz':'—';
   const sum=(list,field)=>list.reduce((n,v)=>n+(Number(v[field])||0),0);
   const rows={
    cpu:[['Utilização',pct(r.cpu)],['Velocidade base',ghz],['Processadores lógicos',sample?.cpu?.logicalCores??'—'],['Processos',w?.processCount??(procs.length||'—')]],
    memory:[['Em uso',size(sample?.memory?.usedBytes)],['Disponível',sample?size(sample.memory.totalBytes-sample.memory.usedBytes):'—'],['Total',size(sample?.memory?.totalBytes)],['Utilização',pct(r.memory)]],
    gpu:[['Motor mais ocupado',pct(r.gpu)],['Adaptadores',gpus.length||'—'],['Nome',(w?.gpuNames||[])[0]||'—']],
    disk:[['Maior atividade',pct(r.disk)],['Leitura',w?size(sum(disks,'readBytesPerSec'))+'/s':'—'],['Escrita',w?size(sum(disks,'writeBytesPerSec'))+'/s':'—'],['Discos físicos',disks.length||'—']],
    network:[['Total',r.network==null?'—':size(r.network)+'/s'],['Recebido',w?size(sum(net,'receivedBytesPerSec'))+'/s':'—'],['Enviado',w?size(sum(net,'sentBytesPerSec'))+'/s':'—'],['Interfaces ativas',w?net.filter(n=>n.receivedBytesPerSec+n.sentBytesPerSec>0).length:'—']]
   }[key]||[];
   stats.innerHTML=rows.map(([label,value])=>`<div><span>${esc(label)}</span><strong title="${esc(String(value))}">${esc(String(value))}</strong></div>`).join('');
  }
  const cores=document.querySelector('[data-live-cores]');
  if(cores){const list=sample?.cpu?.cores||[];cores.innerHTML=list.length?list.map((v,i)=>`<span title="Processador ${i+1} · ${pct(v)}"><i style="--usage:${Math.max(3,Math.min(100,v||0))}%"></i><small>${i+1}</small></span>`).join(''):'<p>A medir os processadores lógicos…</p>'}
  const top=document.querySelector('[data-live-top]');
  if(top){
   const byMemory=activeMetric==='memory',field=byMemory?'memoryBytes':'cpuPercent';
   const apps=new Map();for(const p of procs){const key=p.name.replace(/#\d+$/,''),row=apps.get(key)||{name:key,cpuPercent:0,memoryBytes:0,count:0};row.cpuPercent+=p.cpuPercent||0;row.memoryBytes+=p.memoryBytes||0;row.count++;apps.set(key,row)}
   const list=[...apps.values()].filter(a=>a[field]>=(byMemory?1:.1)).sort((a,b)=>b[field]-a[field]).slice(0,8);
   if(!closable&&window.claraDesktop){closable=new Map();request('/api/running-apps',{}).then(v=>{closable=new Map(v.apps.map(a=>[a.name.toLowerCase(),a]));update()}).catch(()=>{})}
   if(top.contains(document.activeElement)&&document.activeElement.matches('[data-live-close]'))return;
   const unit=document.querySelector('[data-live-top-unit]');if(unit)unit.textContent=byMemory?'Memória':'CPU';
   top.innerHTML=list.map(p=>`<li><span class="overview-process-name">${avatar(p.name)}<span title="${esc(p.name)}">${esc(closable?.get(p.name.toLowerCase())?.title||p.name)}</span></span><strong>${byMemory?size(p.memoryBytes):pct(p.cpuPercent)}</strong>${closable?.has(p.name.toLowerCase())?`<button type="button" class="live-close ${stubborn.has(p.name)?'force':''}" data-live-close="${esc(p.name)}">${stubborn.has(p.name)?'Forçar':'Fechar'}</button>`:''}</li>`).join('')||`<li class="resources-top-empty">${sample?'A aguardar uma leitura de processos.':'À espera da primeira leitura…'}</li>`;
  }
 }
 async function poll(){clearTimeout(timer);timer=null;if(inFlight||paused||document.hidden||!isReal())return;inFlight=true;try{const next=await request('/api/telemetry');if(!isReal())return;sample=next;failure='';record(next);update()}catch(e){failure=e.message;update()}finally{inFlight=false;if(isReal()&&!paused&&!document.hidden)timer=setTimeout(poll,1000)}}
 function sync(){update();if(!isReal()||document.hidden||paused){clearTimeout(timer);timer=null;return}if(!timer&&!inFlight)poll()}
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{clearTimeout(timer);timer=null});
 document.addEventListener('input',e=>{if(e.target.id==='live-process-query'){query=e.target.value;updateProcesses()}});
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-live-resource]');if(!button||button.dataset.liveResource===activeMetric)return;
  chooseMetric(button.dataset.liveResource);
  document.querySelectorAll('[data-live-resource]').forEach(control=>control.setAttribute('aria-pressed',String(control.dataset.liveResource===activeMetric)));
  document.querySelector('[data-live-resource-chart]').innerHTML=performancePanel();update();
 });
 document.addEventListener('click',e=>{const pause=e.target.closest('[data-live-action="pause"]');if(pause){paused=!paused;frozenAt=paused?Date.now():0;sync()}const button=e.target.closest('[data-live-sort]');if(button){const key=button.dataset.liveSort;direction=sort===key?-direction:key==='name'||key==='pid'?1:-1;sort=key;document.querySelectorAll('[data-live-sort-heading]').forEach(el=>{if(el.dataset.liveSortHeading===sort)el.setAttribute('aria-sort',direction===1?'ascending':'descending');else el.removeAttribute('aria-sort')});document.querySelectorAll('[data-live-sort-arrow]').forEach(el=>el.textContent=el.dataset.liveSortArrow===sort?(direction===1?'↑':'↓'):'');updateProcesses()}});
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-live-close]');if(!b||b.disabled)return;const name=b.dataset.liveClose,force=stubborn.has(name);b.disabled=true;b.textContent='A fechar…';
  try{const v=await request('/api/running-apps/close',{name,label:closable?.get(name.toLowerCase())?.title||name,force});if(!v.cancelled){if(v.left)stubborn.add(name);else{stubborn.delete(name);closable?.delete(name.toLowerCase())}}}catch(err){failure=err.message}
  finally{b.blur();update()}});
 function endInspection(){if(!inspecting)return;const metric=inspecting.svg.closest('.live-metric');inspecting=null;metric?.classList.remove('has-inspection');const out=metric?.querySelector('.live-inspection');if(out)out.hidden=true}
 function inspectChart(svg,point){const key=svg.dataset.liveMetric,metric=svg.closest('.live-metric'),output=metric?.querySelector('.live-inspection');if(!point||!output)return endInspection();inspecting={svg,point};output.textContent=new Date(point.at).toLocaleTimeString('pt-PT')+' · '+(key==='network'?size(point.v)+'/s':pct(point.v));output.hidden=false;metric.classList.add('has-inspection');place()}
 const shownPoints=key=>series[key].filter(p=>p.at>=edge(key)-WINDOW&&p.at<=edge(key));
 document.addEventListener('pointermove',e=>{const svg=e.target.closest('.live-performance .live-spark');if(!svg)return;const box=svg.getBoundingClientRect(),key=svg.dataset.liveMetric,at=edge(key)-(1-(e.clientX-box.left)/box.width)*WINDOW;inspectChart(svg,shownPoints(key).reduce((a,b)=>!a||Math.abs(b.at-at)<Math.abs(a.at-at)?b:a,null))});
 document.addEventListener('pointerout',e=>{const svg=e.target.closest('.live-performance .live-spark');if(!svg||svg.contains(e.relatedTarget)||document.activeElement===svg)return;endInspection()});
 document.addEventListener('keydown',e=>{const svg=e.target.closest('.live-performance .live-spark');if(!svg||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const list=shownPoints(svg.dataset.liveMetric);let k=inspecting?list.indexOf(inspecting.point):list.length-1;k=e.key==='Home'?0:e.key==='End'?list.length-1:k+(e.key==='ArrowLeft'?-1:1);inspectChart(svg,list[Math.max(0,Math.min(list.length-1,k))])});
 return {summary,page,processPanel,chooseMetric,sync,snapshot:()=>sample};
}

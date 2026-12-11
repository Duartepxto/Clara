export function createLiveMonitor({request,isReal,icon,esc}){
 let sample=null,history=[],timer=null,inFlight=false,paused=false,failure='',query='',sort='cpu',direction=-1,activeMetric='cpu';
 const pct=n=>Number.isFinite(n)?n.toLocaleString('pt-PT',{maximumFractionDigits:1})+'%':'—';
 const size=n=>!Number.isFinite(n)?'—':n<1024**2?(n/1024).toLocaleString('pt-PT',{maximumFractionDigits:1})+' KB':n<1024**3?(n/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:1})+' MB':(n/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:1})+' GB';
 const duration=n=>{if(!Number.isFinite(n))return '—';const days=Math.floor(n/86400),h=Math.floor(n%86400/3600),m=Math.floor(n%3600/60),s=Math.floor(n%60);return (days?days+' d ':'')+[h,m,s].map(v=>String(v).padStart(2,'0')).join(':')};
 function readings(){const w=sample?.windows,fresh=sample&&!sample.windowsStale,gpus=fresh&&Array.isArray(w?.gpus)?w.gpus:[],disks=fresh&&Array.isArray(w?.disks)?w.disks:[],net=fresh&&Array.isArray(w?.network)?w.network:[];return {cpu:sample?.cpu?.percent??null,memory:sample?.memory?.percent??null,gpu:gpus.length?Math.max(...gpus.map(g=>g.percent)):null,disk:disks.length?Math.max(...disks.map(d=>d.activePercent)):null,network:net.length?net.reduce((n,v)=>n+v.receivedBytesPerSec+v.sentBytesPerSec,0):null,uptime:sample?.uptimeSeconds??null}}
 const metrics=[['cpu','CPU','cpu'],['memory','Memória','memory'],['gpu','GPU','monitor'],['disk','Discos','disk'],['network','Rede','activity'],['uptime','Tempo ligado','clock']];
 const value=(key,r)=>key==='memory'?size(sample?.memory?.usedBytes):key==='network'?r.network==null?'—':size(r.network)+'/s':key==='uptime'?duration(r.uptime):pct(r[key]);
 function points(key,compact=false){const available=history.filter(v=>Number.isFinite(v[key]));const max=key==='network'?Math.max(1024,...available.map(v=>v[key])):100;const offset=compact?60-history.length:0;const points=[];history.forEach((v,i)=>{if(i&&v.at-history[i-1].at>7000)points.push(null);points.push(Number.isFinite(v[key])?`${((offset+i)/59*240).toFixed(2)},${(44-Math.min(max,v[key])/max*40).toFixed(2)}`:null)});return points}
 function chart(key,interactive=false){return `<svg data-live-metric="${key}" ${interactive?'tabindex="0" role="group" aria-label="Histórico de utilização. Usa as setas para explorar as amostras."':'data-live-area aria-hidden="true"'} class="live-spark" viewBox="0 0 240 48" preserveAspectRatio="none">${interactive?'<path class="live-spark-grid" d="M0 4H240M0 24H240M0 44H240"/>':`<defs><linearGradient id="live-area-${key}" x2="0%" y2="100%"><stop stop-color="currentColor" stop-opacity=".32"/><stop offset="100%" stop-color="currentColor" stop-opacity=".035"/></linearGradient></defs>`}<g data-live-chart="${key}"></g></svg>`}
 const chooseMetric=key=>{if(metrics.some(([id])=>id===key&&id!=='uptime'))activeMetric=key;};
 function performancePanel(){
  const [key,label,ico]=metrics.find(([id])=>id===activeMetric);
  return `<section class="overview-panel resources-chart live-metric live-${key}" tabindex="-1"><header class="overview-panel-header"><span class="live-metric-icon">${icon(ico)}</span><h2>${label}</h2><strong data-live-value="${key}">—</strong></header>${chart(key,true)}<output class="live-inspection" aria-live="polite" hidden></output><p data-live-detail="${key}"></p></section>`;
 }
 function summaryMetric(key,label,ico){
  const destination=key==='disk'?'Armazenamento':key==='uptime'?'Diagnóstico':'Recursos';
  return `<button type="button" class="overview-metric live-${key}" data-desktop="open-metric" data-id="${key}" aria-label="${label} · Abrir ${destination}"><span class="overview-metric-label"><span class="live-metric-icon">${icon(ico)}</span>${label}<span class="overview-metric-arrow">${icon('chevron')}</span></span><strong data-overview-value="${key}"><span>—</span><small></small></strong><span class="overview-metric-detail" ${key==='uptime'?'':'data-live-detail="'+key+'"'}>${key==='uptime'?'Desde o arranque do Windows':''}</span>${key==='uptime'?'<span class="overview-metric-foot"></span>':chart(key)}</button>`;
 }
 function status(){return paused?'Em pausa':document.hidden?'Em segundo plano':failure?'Ligação interrompida':!sample?'A ligar ao Windows…':sample.windowsStale?'A aguardar contadores do Windows…':'Atualização automática · ~2 s'}
 function controls(){return `<div class="live-controls"><span class="live-status" data-live-status>${esc(status())}</span><button class="text-action" data-live-action="pause">${paused?'Retomar':'Pausar'}</button><time class="live-last-update" data-live-time></time></div>`}
 function summary(){return `<section class="overview-metrics" aria-label="Recursos com atualização automática">${metrics.map(m=>summaryMetric(...m)).join('')}</section>`}
 function processPanel(compact=false){
  const columns=compact?[['name','Nome'],['cpu','CPU'],['memory','Memória']]:[['name','Processo'],['pid','PID'],['cpu','CPU'],['memory','Memória']];
  const search=`${icon('search')}<input ${compact?'':'class="input"'} id="live-process-query" aria-label="Pesquisar processos" placeholder="Pesquisar processo" value="${esc(query)}">`;
  const table=`<table class="${compact?'overview-process-table':'data-table live-process-table'}"><thead><tr>${columns.map(([key,label])=>`<th data-live-sort-heading="${key}" ${sort===key?'aria-sort="'+(direction===1?'ascending':'descending')+'"':''}><button type="button" data-live-sort="${key}">${label}<span data-live-sort-arrow="${key}">${sort===key?(direction===1?'↑':'↓'):''}</span></button></th>`).join('')}</tr></thead><tbody data-live-processes ${compact?'data-limit="8"':''}></tbody></table>`;
  if(compact)return `<section class="overview-panel overview-processes"><header class="overview-panel-header"><h2>Processos</h2><span class="overview-live" data-live-status data-live-compact></span><label class="overview-search">${search}</label></header>${table}<footer class="overview-process-footer"><span data-live-process-count></span><button type="button" data-desktop="open-resources" class="btn btn-secondary">Ver em Recursos</button></footer></section>`;
  return `<section class="live-processes handoff-card"><header class="atelier-section-heading"><div><h2>Processos <span data-live-process-count></span></h2><p>CPU relativa à capacidade total · memória de trabalho</p></div><label class="input-wrap">${search}</label></header><div class="table-wrap">${table}</div><p class="live-caption" data-live-error></p><p class="live-caption">As percentagens usam amostras e métodos diferentes dos do Gestor de Tarefas e podem divergir. GPU: motor mais ocupado dos adaptadores disponíveis. Rede inclui interfaces virtuais. Esta vista não termina processos.</p></section>`;
 }
 function page(){
  return `<div class="page-heading"><div><h1>Recursos</h1><p>Utilização do PC e processos com atualização automática.</p></div>${controls()}</div>
   <div class="resources-metric-switch" role="group" aria-label="Recurso a acompanhar">${metrics.filter(([id])=>id!=='uptime').map(([id,label,ico])=>`<button type="button" data-live-resource="${id}" aria-pressed="${id===activeMetric}">${icon(ico)}${label}</button>`).join('')}</div>
   <div class="live-performance resources-performance"><div data-live-resource-chart>${performancePanel()}</div><aside class="overview-panel resources-readings"><header class="overview-panel-header"><h2>Leituras do sistema</h2></header><dl>${metrics.map(([id,label])=>`<div><dt>${label}</dt><dd data-live-value="${id}">—</dd></div>`).join('')}</dl><div class="live-hardware" data-live-hardware></div></aside></div>${processPanel()}`;
 }
 function updateProcesses(){
  const body=document.querySelector('[data-live-processes]');if(!body)return;
  const items=sample&&!sample.windowsStale?sample.windows?.processes||[]:[],compact=Boolean(body.dataset.limit);
  const needle=query.toLocaleLowerCase('pt-PT');
  const filtered=items.filter(p=>(p.name+' '+p.pid).toLocaleLowerCase('pt-PT').includes(needle)).sort((a,b)=>{const key={cpu:'cpuPercent',memory:'memoryBytes',pid:'pid',name:'name'}[sort];const x=a[key],y=b[key];if(x==null)return y==null?0:1;if(y==null)return -1;return direction*(typeof x==='string'?x.localeCompare(y,'pt-PT'):x-y)||a.pid-b.pid});
  const shown=compact?filtered.slice(0,Number(body.dataset.limit)):filtered;
  const meter=(label,level)=>`<span class="overview-process-value">${label}<i aria-hidden="true" style="--usage:${Math.max(0,Math.min(100,level||0))}%"></i></span>`;
  body.innerHTML=shown.map(p=>compact?`<tr><td><span class="overview-process-name"><i aria-hidden="true">${esc(Array.from(p.name)[0]?.toLocaleUpperCase('pt-PT')||'')}</i><span title="${esc(p.name)}">${esc(p.name)}</span></span></td><td>${meter(pct(p.cpuPercent),p.cpuPercent)}</td><td>${meter(size(p.memoryBytes),sample?.memory?.totalBytes>0?100*p.memoryBytes/sample.memory.totalBytes:0)}</td></tr>`:`<tr><td>${esc(p.name)}</td><td>${p.pid}</td><td>${pct(p.cpuPercent)}</td><td>${size(p.memoryBytes)}</td></tr>`).join('')||`<tr><td class="overview-process-empty" colspan="${compact?3:4}">${!sample?(failure?'Leitura indisponível.':'À espera da primeira leitura…'):sample.windowsStale?'A aguardar uma leitura de processos atualizada.':items.length?'Nenhum processo corresponde à pesquisa.':'O Windows não disponibilizou processos nesta leitura.'}</td></tr>`;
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
  document.querySelectorAll('[data-live-chart]').forEach(el=>{
   const key=el.dataset.liveChart,compact=el.parentElement.hasAttribute('data-live-area');
   const segments=[];let segment=[];for(const point of points(key,compact)){if(point)segment.push(point);else if(segment.length){segments.push(segment);segment=[]}}if(segment.length)segments.push(segment);
   el.innerHTML=segments.map(s=>{
    const line=`<polyline points="${s.join(' ')}"/>`;
    if(!compact)return line;
    const [start,y]=s[0].split(','),end=s.at(-1).split(',')[0];
    return s.length<2?`<circle cx="${start}" cy="${y}" r="2" fill="currentColor"/>`:`<polygon fill="url(#live-area-${key})" points="${start},48 ${s.join(' ')} ${end},48"/>${line}`;
   }).join('');
  });
  const gpuNames=(sample?.windows?.gpuNames||[]).join(' · ');
  const details={cpu:sample?.cpu?.name||'A aguardar leitura',memory:sample?size(sample.memory.totalBytes)+' no total · '+pct(r.memory):'A aguardar leitura',gpu:r.gpu==null?'Contadores indisponíveis ou a iniciar':gpuNames||'Motor mais ocupado',disk:'Maior atividade entre os discos físicos',network:'Soma das interfaces reportadas pelo Windows'};document.querySelectorAll('[data-live-detail]').forEach(el=>el.textContent=details[el.dataset.liveDetail]||'');
  const pc={cpu:sample?.cpu?.name,memory:sample?.memory?size(sample.memory.totalBytes):null,gpu:gpuNames,time:sample?new Date(sample.capturedAt).toLocaleTimeString('pt-PT'):null};
  for(const [key,reading] of Object.entries(pc)){const field=document.querySelector(`[data-overview-${key}]`);if(field&&reading)field.textContent=reading;}
  const hardware=document.querySelector('[data-live-hardware]');if(hardware){const w=!sample?.windowsStale?sample?.windows:null;hardware.innerHTML=[...(w?.disks||[]).map(d=>`<span><strong>Disco ${esc(d.name)}</strong> ${pct(d.activePercent)} · ↓ ${size(d.readBytesPerSec)}/s · ↑ ${size(d.writeBytesPerSec)}/s</span>`),...(w?.network||[]).filter(n=>n.receivedBytesPerSec+n.sentBytesPerSec>0).map(n=>`<span><strong>${esc(n.name)}</strong> ↓ ${size(n.receivedBytesPerSec)}/s · ↑ ${size(n.sentBytesPerSec)}/s</span>`)].join('')}
  document.querySelectorAll('[data-live-time]').forEach(el=>{el.textContent=sample?'Leitura às '+new Date(sample.capturedAt).toLocaleTimeString('pt-PT'):'';if(sample)el.dateTime=sample.capturedAt});const error=document.querySelector('[data-live-error]');if(error)error.textContent=failure||sample?.readerError||(sample?.windows?.notes||[]).join(' ');updateProcesses();
 }
 async function poll(){clearTimeout(timer);timer=null;if(inFlight||paused||document.hidden||!isReal())return;inFlight=true;try{const next=await request('/api/telemetry');if(!isReal())return;sample=next;failure='';const r=readings();history.push({...r,at:Date.parse(next.capturedAt)});history=history.slice(-60);update()}catch(e){failure=e.message;update()}finally{inFlight=false;if(isReal()&&!paused&&!document.hidden)timer=setTimeout(poll,2000)}}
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
 document.addEventListener('click',e=>{const pause=e.target.closest('[data-live-action="pause"]');if(pause){paused=!paused;sync()}const button=e.target.closest('[data-live-sort]');if(button){const key=button.dataset.liveSort;direction=sort===key?-direction:key==='name'||key==='pid'?1:-1;sort=key;document.querySelectorAll('[data-live-sort-heading]').forEach(el=>{if(el.dataset.liveSortHeading===sort)el.setAttribute('aria-sort',direction===1?'ascending':'descending');else el.removeAttribute('aria-sort')});document.querySelectorAll('[data-live-sort-arrow]').forEach(el=>el.textContent=el.dataset.liveSortArrow===sort?(direction===1?'↑':'↓'):'');updateProcesses()}});
 function inspectChart(svg,index){const item=history[index],key=svg.dataset.liveMetric,output=svg.closest('.live-metric')?.querySelector('.live-inspection');if(!item||!output||!Number.isFinite(item[key])){if(output)output.hidden=true;return}svg.dataset.inspectIndex=String(index);output.textContent=new Date(item.at).toLocaleTimeString('pt-PT')+' · '+(key==='network'?size(item[key])+'/s':pct(item[key]));output.hidden=false;svg.closest('.live-metric').style.setProperty('--inspect-x',index/59*100+'%');svg.closest('.live-metric').classList.add('has-inspection')}
 document.addEventListener('pointermove',e=>{const svg=e.target.closest('.live-performance .live-spark');if(!svg)return;const bounds=svg.getBoundingClientRect(),index=Math.round((e.clientX-bounds.left)/bounds.width*59);inspectChart(svg,index)});
 document.addEventListener('pointerout',e=>{const svg=e.target.closest('.live-performance .live-spark');if(!svg||svg.contains(e.relatedTarget)||document.activeElement===svg)return;const metric=svg.closest('.live-metric');metric.classList.remove('has-inspection');metric.querySelector('.live-inspection').hidden=true});
 document.addEventListener('keydown',e=>{const svg=e.target.closest('.live-performance .live-spark');if(!svg||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();let index=Number(svg.dataset.inspectIndex??history.length-1);index=e.key==='Home'?0:e.key==='End'?history.length-1:index+(e.key==='ArrowLeft'?-1:1);inspectChart(svg,Math.max(0,Math.min(history.length-1,index)))});
 return {summary,page,processPanel,chooseMetric,sync,snapshot:()=>sample};
}

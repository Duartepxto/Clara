import {createTuningView} from './tuning-view.js';
import {optimizationFindings} from './optimization-model.js';
import {avatar} from './monogram.js';

export function createOptimization(api){
 const tuning=createTuningView(api);
 const {icon,esc}=api;let snapshot=null,previous=null,busy=false,error='',notice='';
 let cleanupPlan=null,cleanupResult=null,cleanupBusy=false;
 const selectedFiles=new Set();
 let startup={items:null,loading:false,error:'',busyId:'',readOnly:false};
 const cleanupSize=bytes=>bytes>=1024**3?size(bytes):bytes>=1024**2?(bytes/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:2})+' MB':bytes>=1024?(bytes/1024).toLocaleString('pt-PT',{maximumFractionDigits:1})+' KB':bytes+' B';
 const size=n=>n==null?'—':new Intl.NumberFormat('pt-PT',{maximumFractionDigits:1}).format(n/1024**3)+' GB';
 const date=s=>s?new Date(s).toLocaleString('pt-PT'):'Ainda sem análise';
 function button(label,action,ico='arrow',id=''){return `<button class="btn btn-secondary" data-optimization="${action}" ${id?`data-id="${id}"`:''} ${busy?'disabled':''}>${icon(ico)}${label}</button>`}
 function reviewCard(item,value,label){
  return `<section class="overview-panel optimization-card optimization-card-${item.id}">
   <header class="overview-panel-header"><span class="optimization-card-icon" aria-hidden="true">${icon(item.icon)}</span><h2>${label}</h2></header>
   <strong>${esc(value)}</strong><p>${esc(item.detail)}</p>
   <button type="button" class="btn btn-secondary" data-optimization="section" data-id="${item.action}">${item.label}${icon('chevron')}</button>
  </section>`;
 }
 const scopeLabel={'user-run':'Este utilizador','user-folder':'Pasta Arranque','machine-run':'Todos os utilizadores','machine-run32':'Todos os utilizadores (32 bits)','machine-folder':'Pasta Arranque comum'};
 async function loadStartup(){
  if(startup.loading)return;startup.loading=true;startup.error='';api.render();
  try{const result=await api.request('/api/startup-entries',{});startup.items=result.items;startup.readOnly=Boolean(result.readOnly)}catch(e){startup.error=e.message}
  finally{startup.loading=false;api.render()}
 }
 function startupRows(limit=Infinity){
  const items=startup.items||[];
  const sorted=[...items].sort((a,b)=>Number(b.manageable)-Number(a.manageable)||Number(b.enabled)-Number(a.enabled)||a.label.localeCompare(b.label,'pt-PT'));
  const canChange=Boolean(window.claraDesktop)&&!startup.readOnly;
  return sorted.slice(0,limit).map(item=>`<li class="startup-row${item.enabled?'':' is-off'}">${avatar(item.label,'catalog-avatar')}<span class="startup-row-text"><strong title="${esc(item.name)}">${esc(item.label)}</strong><small title="${esc(item.command)}">${esc(scopeLabel[item.scope]||item.scope)}${item.manageable?'':' · gerida pelo Windows'}</small></span><button type="button" class="clara-switch" role="switch" aria-checked="${item.enabled}" aria-label="${esc(item.label)} inicia com o Windows" data-optimization="startup-toggle" data-id="${esc(item.id)}" ${!canChange||!item.manageable||startup.busyId?'disabled':''} ${startup.busyId===item.id?'aria-busy="true"':''}></button></li>`).join('');
 }
 function startupPanel(limit){
  const items=startup.items;
  if(!items&&!startup.loading&&!startup.error)queueMicrotask(loadStartup);
  const enabled=items?items.filter(i=>i.enabled).length:0;
  return `<section class="overview-panel optimization-startup-panel"><header class="overview-panel-header"><h2>Apps de arranque</h2>${items?`<span class="overview-alert-count">${enabled} ativas</span>`:''}<span class="startup-hint">Desativar não desinstala: só evita que abram sozinhas.</span><button type="button" class="btn btn-secondary" data-optimization="startup-refresh" ${startup.loading?'disabled':''}>${icon('refresh')}${startup.loading?'A ler…':'Atualizar'}</button></header>
   ${startup.error?`<p role="alert">${esc(startup.error)}</p>`:''}
   ${items?.length?`<ul class="startup-list">${startupRows(limit)}</ul>${items.length>limit?`<button type="button" class="btn btn-secondary startup-more" data-optimization="section" data-id="resources">Ver todas as ${items.length} entradas ${icon('chevron')}</button>`:''}`:`<p>${startup.loading?'A consultar o arranque do Windows…':items?'O Windows não devolveu entradas de arranque.':'Ainda por consultar.'}</p>`}
   ${!window.claraDesktop?'<p class="native-read-note">Na preview a lista é só de leitura. Abre a aplicação Windows para ativar ou desativar entradas.</p>':'<p class="native-read-note">Entradas de todos os utilizadores precisam das ferramentas do Windows com permissões de administrador.</p>'}
  </section>`;
 }
 function overview(){
  const [space,memory,startupFinding,temporary]=optimizationFindings(snapshot);
  const entries=snapshot?.startup?.items,temp=snapshot?.temporary;
  const partial=Boolean(snapshot?.failures?.length||temp?.partial);
  const available=!snapshot?'Ainda sem análise':partial?'Leitura parcial':'Leitura de '+date(snapshot.capturedAt);
  return `<section class="optimization-grid" aria-label="Resumo da análise">
   ${reviewCard(space,space.value===null?'—':space.value+' a rever','Armazenamento')}
   ${reviewCard(memory,memory.value===null?'—':memory.value+'%','Memória')}
   ${reviewCard(startupFinding,startup.items?startup.items.filter(i=>i.enabled).length+' apps':entries?String(entries.length):'—','Arranque')}
   ${reviewCard(temporary,temp?.available?cleanupSize(temp.candidateBytes):'—','Temporários')}
  </section>
  <div class="optimization-review-columns">
   ${startupPanel(7)}
   <section class="overview-panel optimization-reading-panel"><header class="overview-panel-header"><h2>Estado da análise</h2></header>
    <p role="status">${busy?'A reunir as leituras do PC…':esc(available)}</p>
    ${partial?`<ul>${(snapshot.failures||[]).map(item=>`<li>${esc(item)}</li>`).join('')}${temp?.partial?'<li>A leitura da pasta temporária ficou incompleta.</li>':''}</ul>`:''}
    <footer>${snapshot?button('Exportar análise','export','download'):''}<a class="btn btn-secondary" href="#apps">Rever aplicações ${icon('chevron')}</a></footer>
   </section>
  </div>`;
 }
 function cleanupSummary(){
  const files=(cleanupPlan?.items||[]).filter(file=>selectedFiles.has(file.id));
  return `${files.length} selecionados · ${cleanupSize(files.reduce((sum,file)=>sum+file.bytes,0))}`;
 }
 function cleanupReview(){
  const states={recycled:'Na Reciclagem',skipped:'Ignorado',failed:'Por mover'};
  if(!window.claraDesktop)return '<p class="native-read-note">Abre a aplicação Windows da Clara para selecionar e reciclar ficheiros. A preview mostra a análise.</p>';
  return `<section class="optimization-cleanup-review"><header><div><h2>Rever ficheiros para reciclar</h2><p>Até 60 ficheiros da pasta Temp do teu utilizador, sem alterações há pelo menos sete dias. Fecha as aplicações que possam precisar deles e seleciona só os que reconheces.</p></div><button type="button" class="btn btn-secondary" data-optimization="review-temp" ${busy||cleanupBusy?'disabled':''}>${icon('search')}${cleanupBusy?'A trabalhar…':cleanupPlan?'Atualizar revisão':'Procurar ficheiros'}</button></header>
  ${cleanupPlan?`<p class="native-read-note">${cleanupPlan.items.length} ficheiros revistos de ${cleanupPlan.candidateFiles} encontrados${cleanupPlan.partial?' numa pesquisa parcial':''}. Revisão válida até ${esc(date(cleanupPlan.expiresAt))}.</p>${cleanupPlan.items.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Selecionar ficheiro</th><th>Tamanho lógico</th><th>Última alteração</th></tr></thead><tbody>${cleanupPlan.items.map(file=>`<tr><td><label class="cleanup-select"><input type="checkbox" data-cleanup-file="${esc(file.id)}" ${selectedFiles.has(file.id)?'checked':''} ${cleanupBusy?'disabled':''}><span><strong>${esc(file.name)}</strong><small class="optimization-path">${esc(file.path)}</small></span></label></td><td>${cleanupSize(file.bytes)}</td><td>${esc(date(file.modifiedAt))}</td></tr>`).join('')}</tbody></table></div><div class="catalog-toolbar"><output id="cleanup-selection" aria-live="polite">${cleanupSummary()}</output><button type="button" class="btn btn-primary" data-optimization="recycle-temp" ${!selectedFiles.size||cleanupBusy||busy?'disabled':''}>${icon('clean')}Mover selecionados para a Reciclagem</button></div><p class="native-read-note">Os ficheiros podem continuar a ocupar espaço na Reciclagem. Podes restaurá-los a partir da Reciclagem do Windows.</p>`:'<p>Nenhum ficheiro elegível nesta revisão.</p>'}`:''}
  ${cleanupResult?`<h3>Resultado</h3><ul class="apps-list">${cleanupResult.items.map(file=>`<li><span><strong>${esc(file.name)}</strong><small>${states[file.state]}${file.reason?' · '+esc(file.reason):''}</small></span><span>${cleanupSize(file.bytes)}</span></li>`).join('')}</ul>`:''}</section>`;
 }
 function temporary(){
  const reading=snapshot?.temporary;
  return `<section class="optimization-temporary"><header><div><h2>Ficheiros temporários</h2><p>${reading?.available?(reading.partial?'Resultado parcial':'Análise concluída')+' · '+reading.files.toLocaleString('pt-PT')+' ficheiros lidos':'Executa a análise para medir os temporários.'}</p></div>${button('Abrir limpeza do Windows','settings','clean','storage')}</header>${reading?.available?`<dl class="optimization-facts"><div><dt>Temporários medidos</dt><dd>${cleanupSize(reading.totalBytes)}</dd></div><div><dt>Sem alterações há sete dias</dt><dd>${cleanupSize(reading.candidateBytes)}</dd></div><div><dt>Itens não lidos</dt><dd>${reading.skipped}</dd></div></dl><p class="path">${esc(reading.root)}</p>`:''}${cleanupReview()}</section>`;
 }
 function resources(){const r=snapshot?.report,processes=snapshot?.processes?.items||[];return `${startupPanel(Infinity)}<section class="optimization-resources"><header><h2>O que está a usar recursos</h2>${button('Abrir aplicações de arranque','settings','rocket','startup')}</header>${processes.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Processo</th><th>PID</th><th>Memória</th></tr></thead><tbody>${processes.slice(0,10).map(p=>`<tr><td><strong>${esc(p.name)}</strong></td><td>${p.pid}</td><td>${size(p.memoryBytes)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="native-read-note">Processos por consultar.</p>'}<p class="native-read-note">Ordenados por memória no instante da leitura. O consumo não identifica, por si só, uma aplicação desnecessária.</p>${previous?.report&&r?`<h2>Comparar as duas últimas análises</h2><div class="optimization-comparison"><span>Memória em uso</span><strong>${size(previous.report.memory?previous.report.memory.totalBytes-previous.report.memory.freeBytes:null)}</strong>${icon('arrow')}<strong>${size(r.memory?r.memory.totalBytes-r.memory.freeBytes:null)}</strong></div><p class="native-read-note">Variação entre leituras. Não estabelece a causa da mudança.</p>`:''}</section>`}
 function tools(){return `<section class="optimization-tools"><h2>Controlos do Windows</h2>${[['storage','Limpeza e armazenamento','Revê as categorias antes de remover ficheiros.','disk'],['startup','Aplicações de arranque','Escolhe o que queres iniciar com o Windows.','rocket'],['apps','Aplicações instaladas','Revê e desinstala aplicações através do Windows.','grid'],['power','Energia','Escolhe o comportamento adequado ao teu uso.','bolt'],['updates','Windows Update','Consulta atualizações e reinícios pendentes.','refresh']].map(([id,title,detail,ico])=>`<button data-optimization="settings" data-id="${id}">${icon(ico)}<span><strong>${title}</strong><small>${detail}</small></span>${icon('arrow')}</button>`).join('')}</section>`}
 function page(tab='review'){return `<div class="page-heading"><div><h1>Ferramentas</h1><p>Todas as ferramentas de otimização, para quem quer escolher cada detalhe.</p></div><button class="btn btn-primary" data-optimization="analyze" ${busy||cleanupBusy?'disabled aria-busy="true"':''}>${icon('refresh')}${busy?'A analisar…':snapshot?'Analisar novamente':'Analisar este PC'}</button></div>${error?`<div class="local-error" role="alert"><p>${esc(error)}</p></div>`:''}${notice?`<p class="optimization-notice" role="status">${esc(notice)}</p>`:''}${tab==='profiles'?tuning.page():tab==='temporary'?temporary():tab==='resources'?resources():tab==='tools'?tools():overview()}`}
 document.addEventListener('change',event=>{
  const id=event.target.dataset.cleanupFile;
  if(!id||cleanupBusy||!cleanupPlan?.items.some(file=>file.id===id))return;
  if(event.target.checked)selectedFiles.add(id);else selectedFiles.delete(id);
  document.querySelector('#cleanup-selection').textContent=cleanupSummary();
  document.querySelector('[data-optimization="recycle-temp"]').disabled=!selectedFiles.size||busy;
 });
 document.addEventListener('click',async event=>{const target=event.target.closest('[data-optimization]');if(!target||!api.isReal())return;const action=target.dataset.optimization;
  if(action==='section'){if(target.dataset.id==='storage'){api.revealStorage();api.navigate('storage');return}document.querySelector(`[data-desktop="tab"][data-id="${target.dataset.id==='startup'?'resources':target.dataset.id}"]`)?.click();return}
  if(action==='startup-refresh'){startup.items=null;loadStartup();return}
  if(action==='startup-toggle'){
   const item=startup.items?.find(i=>i.id===target.dataset.id);if(!item||startup.busyId)return;
   startup.busyId=item.id;startup.error='';api.render();
   try{const result=await api.request('/api/startup-entries/set',{id:item.id,enabled:!item.enabled});if(result.items)startup.items=result.items;if(result.action){const message=result.action.state==='applied'?`${item.label} ${result.action.after?'vai iniciar':'deixa de iniciar'} com o Windows. Podes reverter no Histórico.`:'O Windows não confirmou a alteração. Atualiza a lista.';api.notify?.(message)}}
   catch(e){startup.error=e.message}
   finally{startup.busyId='';api.render();document.querySelector(`[data-optimization="startup-toggle"][data-id="${CSS.escape(item.id)}"]`)?.focus({preventScroll:true})}
   return;
  }
  if(action==='export'&&snapshot){api.download('clara-otimizacao.json',snapshot);return}
  if(busy||cleanupBusy)return;error='';notice='';
  if(action==='review-temp'||action==='recycle-temp'){
   if(!window.claraDesktop)return;
   if(action==='recycle-temp'&&(!cleanupPlan||!selectedFiles.size))return;
   cleanupBusy=true;
   const planId=cleanupPlan?.id,ids=[...selectedFiles];
   if(action==='review-temp'){cleanupPlan=null;selectedFiles.clear();cleanupResult=null;}
   api.render();
   try{
    if(action==='review-temp')cleanupPlan=await api.request('/api/temporary/review',{});
    else{
     const result=await api.request('/api/temporary/recycle',{planId,ids});
     if(result.cancelled)notice='Operação cancelada.';
     else{
      cleanupResult=result;cleanupPlan=null;selectedFiles.clear();
      const count=result.items.filter(file=>file.state==='recycled').length;
      notice=`${count} de ${result.items.length} ficheiros enviados para a Reciclagem.`;
     }
    }
   }catch(e){error=e.message;}
   finally{cleanupBusy=false;api.render();document.querySelector('[data-optimization="review-temp"]')?.focus({preventScroll:true});}
   return;
  }
  if(action==='analyze'){busy=true;api.render();try{const result=await api.request('/api/maintenance',{});previous=snapshot;snapshot=result;api.acceptReadings(result)}catch(e){error=e.message}finally{busy=false;api.render();document.querySelector('[data-optimization="analyze"]')?.focus({preventScroll:true})}}
  if(action==='settings'){try{await api.request('/api/windows-settings',{page:target.dataset.id});notice='Foi pedido ao Windows para abrir as definições. As alterações são feitas nessa janela.'}catch(e){error=e.message}api.render()}
 });
 return {page,isBusy:()=>busy};
}

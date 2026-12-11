import {createTuningView} from './tuning-view.js';
import {optimizationFindings} from './optimization-model.js';

export function createOptimization(api){
 const tuning=createTuningView(api);
 const {icon,esc}=api;let snapshot=null,previous=null,busy=false,error='',notice='',focusedFinding='space';
 let cleanupPlan=null,cleanupResult=null,cleanupBusy=false;
 const selectedFiles=new Set();
 const cleanupSize=bytes=>bytes>=1024**3?size(bytes):bytes>=1024**2?(bytes/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:2})+' MB':bytes>=1024?(bytes/1024).toLocaleString('pt-PT',{maximumFractionDigits:1})+' KB':bytes+' B';
 const size=n=>n==null?'—':new Intl.NumberFormat('pt-PT',{maximumFractionDigits:1}).format(n/1024**3)+' GB';
 const date=s=>s?new Date(s).toLocaleString('pt-PT'):'Ainda sem análise';
 function button(label,action,ico='arrow',id=''){return `<button class="btn btn-secondary" data-optimization="${action}" ${id?`data-id="${id}"`:''} ${busy?'disabled':''}>${icon(ico)}${label}</button>`}
 function pane(){return `<section class="optimization-intro ${busy?'is-reading':''}"><div class="optimization-instrument" aria-hidden="true">${icon('sliders')}<i></i></div><div><h2 role="status" aria-live="polite">${busy?'A reunir as leituras do PC…':snapshot?'Escolhe o que merece atenção.':'Primeiro, perceber. Depois, ajustar.'}</h2><p>${snapshot?'Leitura de '+date(snapshot.capturedAt):'Espaço, memória, arranque e temporários reunidos numa análise local.'}</p><small>${busy?'A análise só lê informação. Podes continuar a navegar.':'As recomendações vêm das leituras disponíveis. Não atribuímos uma pontuação de saúde ao PC.'}</small></div>${snapshot?button('Exportar análise','export','download'):''}<a class="text-action" href="#apps">Rever aplicações ${icon('arrow')}</a></section>`}
 function findingEvidence(item){
  const r=snapshot?.report;if(item.id==='space')return `<div class="maintenance-capacity">${(r?.volumes||[]).map(v=>`<div><strong>${esc(v.drive)}</strong><span>${size(v.freeBytes)} livres de ${size(v.totalBytes)}</span><i style="--used:${v.totalBytes?Math.min(100,Math.max(0,(1-v.freeBytes/v.totalBytes)*100)):0}%"></i></div>`).join('')||'<p class="interaction-empty">Executa a análise para consultar os volumes.</p>'}</div>`;
  if(item.id==='memory')return `<div class="maintenance-reading"><strong>${r?.memory?size(r.memory.totalBytes-r.memory.freeBytes):'—'}</strong><span>memória em uso nesta leitura</span>${previous?.report?.memory?`<small>Leitura anterior: ${size(previous.report.memory.totalBytes-previous.report.memory.freeBytes)}. A diferença não estabelece a causa.</small>`:''}</div>`;
  if(item.id==='startup')return `<ul class="maintenance-startup">${(snapshot?.startup?.items||[]).slice(0,8).map(e=>`<li>${icon('grid')}<span>${esc(e.name)}</span><small>${esc(e.location)}</small></li>`).join('')||'<li>Entradas por consultar.</li>'}</ul>`;
  return `<div class="maintenance-reading"><strong>${snapshot?.temporary?.available?size(snapshot.temporary.candidateBytes):'—'}</strong><span>temporários sem alterações há sete dias, na área medida</span><small>${snapshot?.temporary?.partial?'Leitura parcial.':'Esta leitura não elimina ficheiros.'}</small></div>`;
 }
 function overview(){const items=optimizationFindings(snapshot),focused=items.find(i=>i.id===focusedFinding)||items[0];return `${pane()}<div class="maintenance-workbench"><nav aria-label="Áreas para rever">${items.map(item=>`<button data-optimization="focus" data-id="${item.id}" aria-pressed="${focused.id===item.id}">${icon(item.icon)}<span><strong>${item.title}</strong><small>${item.state==='unknown'?'Por consultar':item.state==='attention'?'A rever':'Leitura disponível'}</small></span>${icon('chevron')}</button>`).join('')}</nav><section class="maintenance-evidence"><span class="surface-eyebrow">${focused.state==='unknown'?'EVIDÊNCIA POR RECOLHER':'EVIDÊNCIA DA ÚLTIMA LEITURA'}</span><h2>${focused.title}</h2><p>${esc(focused.detail)}</p>${findingEvidence(focused)}<button class="btn btn-secondary" data-optimization="section" data-id="${focused.action}">${focused.label}${icon('arrow')}</button></section></div>${snapshot?.failures?.length?`<div class="local-error" role="status"><p>${snapshot.failures.map(esc).join(' ')}</p></div>`:''}<p class="native-read-note">Revê cada ação e confirma o que queres alterar.</p>`}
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
  return `${pane()}<section class="optimization-temporary"><header><div><h2>Temporários da sessão</h2><p>${reading?.available?(reading.partial?'Resultado parcial':'Análise concluída')+' · '+reading.files.toLocaleString('pt-PT')+' ficheiros lidos':'Executa a análise para medir os temporários.'}</p></div>${button('Abrir limpeza do Windows','settings','clean','storage')}</header>${reading?.available?`<dl class="optimization-facts"><div><dt>Temporários medidos</dt><dd>${cleanupSize(reading.totalBytes)}</dd></div><div><dt>Sem alterações há sete dias</dt><dd>${cleanupSize(reading.candidateBytes)}</dd></div><div><dt>Itens não lidos</dt><dd>${reading.skipped}</dd></div></dl><p class="path">${esc(reading.root)}</p>`:''}${cleanupReview()}</section>`;
 }
 function resources(){const r=snapshot?.report,processes=snapshot?.processes?.items||[],startup=snapshot?.startup?.items;return `${pane()}<section class="optimization-resources"><header><h2>O que está a usar recursos</h2>${button('Abrir aplicações de arranque','settings','rocket','startup')}</header>${processes.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Processo</th><th>PID</th><th>Memória</th></tr></thead><tbody>${processes.slice(0,10).map(p=>`<tr><td><strong>${esc(p.name)}</strong></td><td>${p.pid}</td><td>${size(p.memoryBytes)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="native-read-note">Processos por consultar.</p>'}<p class="native-read-note">Ordenados por memória no instante da leitura. O consumo não identifica, por si só, uma aplicação desnecessária.</p><h2>Arranque reportado</h2>${startup?`<ul class="optimization-startup">${startup.slice(0,20).map(item=>`<li><strong>${esc(item.name)}</strong><span>${esc(item.location)}</span></li>`).join('')||'<li>Nenhuma entrada nesta consulta.</li>'}</ul><p class="native-read-note">${startup.length} entradas reportadas. Serviços, tarefas agendadas e entradas desativadas podem não estar nesta consulta.</p>`:'<p class="native-read-note">Entradas de arranque por consultar.</p>'}${previous?.report&&r?`<h2>Comparar as duas últimas análises</h2><div class="optimization-comparison"><span>Memória em uso</span><strong>${size(previous.report.memory?previous.report.memory.totalBytes-previous.report.memory.freeBytes:null)}</strong>${icon('arrow')}<strong>${size(r.memory?r.memory.totalBytes-r.memory.freeBytes:null)}</strong></div><p class="native-read-note">Variação entre leituras. Não estabelece a causa da mudança.</p>`:''}</section>`}
 function tools(){return `${pane()}<section class="optimization-tools"><h2>Controlos do Windows, à mão</h2>${[['storage','Limpeza e armazenamento','Revê as categorias antes de remover ficheiros.','disk'],['startup','Aplicações de arranque','Escolhe o que queres iniciar com o Windows.','rocket'],['apps','Aplicações instaladas','Revê e desinstala aplicações através do Windows.','grid'],['power','Energia','Escolhe o comportamento adequado ao teu uso.','bolt'],['updates','Windows Update','Consulta atualizações e reinícios pendentes.','refresh']].map(([id,title,detail,ico])=>`<button data-optimization="settings" data-id="${id}">${icon(ico)}<span><strong>${title}</strong><small>${detail}</small></span>${icon('arrow')}</button>`).join('')}</section>`}
 function page(tab='review'){return `<div class="page-heading"><div><h1>Otimizar</h1><p>Uma revisão do PC, com decisões à tua medida.</p></div><button class="btn btn-primary" data-optimization="analyze" ${busy||cleanupBusy?'disabled aria-busy="true"':''}>${icon('refresh')}${busy?'A analisar…':snapshot?'Analisar novamente':'Analisar este PC'}</button></div>${error?`<div class="local-error" role="alert"><p>${esc(error)}</p></div>`:''}${notice?`<p class="optimization-notice" role="status">${esc(notice)}</p>`:''}${tab==='profiles'?tuning.page():tab==='temporary'?temporary():tab==='resources'?resources():tab==='tools'?tools():overview()}`}
 document.addEventListener('change',event=>{
  const id=event.target.dataset.cleanupFile;
  if(!id||cleanupBusy||!cleanupPlan?.items.some(file=>file.id===id))return;
  if(event.target.checked)selectedFiles.add(id);else selectedFiles.delete(id);
  document.querySelector('#cleanup-selection').textContent=cleanupSummary();
  document.querySelector('[data-optimization="recycle-temp"]').disabled=!selectedFiles.size||busy;
 });
 document.addEventListener('click',async event=>{const target=event.target.closest('[data-optimization]');if(!target||!api.isReal())return;const action=target.dataset.optimization;
  if(action==='focus'){focusedFinding=target.dataset.id;api.render();document.querySelector('[data-optimization="focus"][data-id="'+focusedFinding+'"]')?.focus({preventScroll:true});return}
  if(action==='section'){if(target.dataset.id==='storage'){api.navigate('storage');return}document.querySelector(`[data-desktop="tab"][data-id="${target.dataset.id==='storage'?'tools':target.dataset.id==='startup'?'resources':target.dataset.id}"]`)?.click();return}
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

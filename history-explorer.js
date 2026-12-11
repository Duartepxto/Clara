export function createHistoryExplorer({icon,esc,records}){
 let filter='all',query='';const date=value=>value?new Date(value).toLocaleString('pt-PT'):'Data não disponível';
 const size=n=>Number.isFinite(n)?(n/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:2})+' GB':'—';
 const phases={complete:['check','Conteúdo confirmado'],cancelled:['pause','Interrompida'],running:['activity','Em curso']};
 function list(){
  const all=records(),needle=query.trim().toLocaleLowerCase('pt-PT');
  const rows=all.filter(row=>{
   const state=(phases[row.phase]||['info','Por concluir'])[1];
   return (filter==='all'||(filter==='complete'?row.phase==='complete':row.phase!=='complete'))&&[row.source,row.target,row.stage,state].join(' ').toLocaleLowerCase('pt-PT').includes(needle);
  });
  return rows.map(row=>{
   const [glyph,state]=phases[row.phase]||['info','Por concluir'];
   return `<details class="history-event" data-phase="${esc(row.phase)}"><summary><span class="history-event-point" aria-hidden="true">${icon(glyph)}</span><span class="history-event-label"><strong>${esc(row.source?.split(/[\\/]/).filter(Boolean).pop()||'Cópia')}</strong><small>${esc(date(row.finishedAt||row.startedAt))}</small></span><span class="history-event-status">${state}</span>${icon('down')}</summary>
    <div class="history-event-body"><dl><div><dt>Origem</dt><dd>${esc(row.source||'—')}</dd></div><div><dt>Destino</dt><dd>${esc(row.target||'—')}</dd></div><div><dt>Ficheiros</dt><dd>${row.done??0} / ${row.files??0}</dd></div><div><dt>Conteúdo</dt><dd>${size(row.bytes)}</dd></div></dl>${row.error?`<p class="local-job-error">${esc(row.error)}</p>`:''}${row.phase==='complete'?'<p>A verificação refere-se aos ficheiros copiados nesta operação.</p>':''}${row.target?`<button class="btn btn-secondary" data-local="reveal" data-id="${esc(row.target)}">${icon('folder')}Mostrar destino no Explorador</button>`:''}</div></details>`;
  }).join('')||`<p class="history-empty">${all.length?'Nenhuma operação corresponde a esta seleção.':'Ainda não há cópias registadas neste PC.'}</p>`;
 }
 function page(){
  const rows=records(),completed=rows.filter(r=>r.phase==='complete').length;
  return `<div class="history-interaction-tools"><div class="clara-segments" role="group" aria-label="Estado da operação">${[['all','Todas',rows.length],['complete','Concluídas',completed],['unfinished','Por concluir',rows.length-completed]].map(([id,label,count])=>`<button type="button" data-history-filter="${id}" aria-pressed="${filter===id}">${label}<span>${count}</span></button>`).join('')}</div><label class="overview-search">${icon('search')}<input id="history-query" placeholder="Origem, destino ou estado…" aria-label="Pesquisar operações" value="${esc(query)}"></label></div>
   <section class="overview-panel history-list-panel"><header class="overview-panel-header"><h2>Cópias de ficheiros</h2></header><div class="history-timeline">${list()}</div></section>
   <section class="overview-panel history-related"><header class="overview-panel-header"><h2>Outros registos</h2></header><div><button type="button" class="btn btn-secondary" data-desktop="history-profiles">${icon('sliders')}Alterações de otimização</button><button type="button" class="btn btn-secondary" data-desktop="history-installs">${icon('grid')}Instalação de aplicações</button><button type="button" class="btn btn-secondary" data-desktop="assistant-cases">${icon('message')}Casos do assistente</button></div></section>`;
 }
 document.addEventListener('input',e=>{if(e.target.id==='history-query'){query=e.target.value;const listHost=document.querySelector('.history-timeline');if(listHost)listHost.innerHTML=list()}});
 document.addEventListener('click',e=>{const button=e.target.closest('[data-history-filter]');if(!button)return;filter=button.dataset.historyFilter;document.querySelectorAll('[data-history-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));const host=document.querySelector('.history-timeline');if(host)host.innerHTML=list()});
 return {page};
}

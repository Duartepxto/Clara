// Unified timeline: file copies, optimization profiles and startup changes.
// Reversible entries call the same reviewed and confirmed undo endpoints.
const profileNames={gaming:'Jogar',studio:'Trabalhar em 3D e vídeo',daily:'Uso diário',battery:'Poupar bateria'};
const tuningStates={applied:'Aplicada',reverted:'Revertida',unchanged:'Já correspondia',conflict:'Valor diferente',unavailable:'Indisponível',notApplied:'Não aplicada',pending:'Por confirmar',queued:'Na fila'};

export function createHistoryExplorer({icon,esc,records,request,render,getRoute,notify}){
 let filter='all',query='',extra={tuning:null,startup:null,clean:null,loading:false,error:'',busy:''};
 const date=value=>value?new Date(value).toLocaleString('pt-PT',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'Data não disponível';
 const size=n=>Number.isFinite(n)?(n/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:2})+' GB':'—';
 const desktop=()=>Boolean(window.claraDesktop);
 async function loadExtra(){
  if(extra.loading||!desktop())return;extra.loading=true;extra.error='';
  const [tuning,startup,clean]=await Promise.allSettled([request('/api/tuning/history'),request('/api/startup-entries/history'),request('/api/clean/status')]);
  extra.clean=clean.status==='fulfilled'?clean.value.history:[];
  extra.tuning=tuning.status==='fulfilled'?tuning.value.history:[];
  extra.startup=startup.status==='fulfilled'?startup.value.history:[];
  if(tuning.status==='rejected'||startup.status==='rejected')extra.error='Parte do histórico de alterações não pôde ser lida.';
  extra.loading=false;if(getRoute()==='history')render();
 }
 function events(){
  const copies=records().map(row=>({
   id:'copy:'+row.id,kind:'operation',at:row.finishedAt||row.startedAt,icon:'shield',
   title:'Cópia · '+(row.source?.split(/[\\/]/).filter(Boolean).pop()||'pasta'),
   detail:row.phase==='complete'?`${row.done??0} ficheiros · ${size(row.bytes)} confirmados`:row.error||row.stage||'Operação por concluir',
   status:row.phase==='complete'?['ok','Concluída']:row.phase==='running'?['ac','Em curso']:row.phase==='cancelled'?['wn','Cancelada']:['er','Erro'],
   body:`<dl><div><dt>Origem</dt><dd>${esc(row.source||'—')}</dd></div><div><dt>Destino</dt><dd>${esc(row.target||'—')}</dd></div></dl>${row.target?`<button class="btn btn-secondary" data-local="reveal" data-id="${esc(row.target)}">${icon('folder')}Mostrar destino</button>`:''}`
  }));
  const tuning=(extra.tuning||[]).map(batch=>{
   const applied=batch.items.filter(i=>i.state===(batch.kind==='undo'?'reverted':'applied')).length,problems=batch.items.some(i=>['conflict','unavailable','notApplied'].includes(i.state));
   return {id:'tuning:'+batch.id,kind:'change',at:batch.at,icon:'sliders',
    title:(batch.kind==='undo'?'Perfil revertido · ':'Perfil aplicado · ')+(profileNames[batch.profile]||batch.profile||'Otimização'),
    detail:`${applied} de ${batch.items.length} ${batch.items.length===1?'alteração':'alterações'}`,
    status:problems?['wn','Com avisos']:['ok','Concluído'],undo:batch.canUndo?{kind:'tuning',id:batch.id}:null,
    body:`<ul class="history-changes">${batch.items.map(i=>`<li><strong>${esc(i.title)}</strong><span>${esc(i.beforeLabel)} → ${esc(i.afterLabel)}</span><em>${esc(tuningStates[i.state]||i.state)}</em></li>`).join('')}</ul>`};
  });
  const startup=(extra.startup||[]).map(a=>({
   id:'startup:'+a.id,kind:'change',at:a.at,icon:'rocket',
   title:(a.kind==='undo'?'Arranque reposto · ':a.after?'Arranque ativado · ':'Arranque desativado · ')+a.label,
   detail:a.after?'Passa a iniciar com o Windows':'Deixa de iniciar com o Windows',
   status:a.state==='applied'?['ok','Concluído']:a.state==='pending'?['ac','Por confirmar']:['er','Não confirmado'],
   undo:a.canUndo?{kind:'startup',id:a.id}:null,body:''
  }));
  const mb=n=>n>=1024**3?size(n):Math.round(n/1024**2).toLocaleString('pt-PT')+' MB';
  const cleaned=(extra.clean||[]).map(c=>({id:'clean:'+c.id,kind:'operation',at:c.at,icon:'clean',title:'Limpeza · '+mb(c.bytes),detail:c.admin?'Ficheiros do Windows, com permissão de administrador':c.files.toLocaleString('pt-PT')+' ficheiros apagados',status:c.items.some(i=>i.state!=='done')?['wn','Com avisos']:['ok','Concluída'],
   body:`<ul class="history-changes">${c.items.map(i=>`<li><strong>${esc(i.label)}</strong><span>${i.bytes==null?'':mb(i.bytes)}</span><em>${i.state==='open'?'Estava aberta':i.skipped?i.skipped.toLocaleString('pt-PT')+' em uso':'Limpo'}</em></li>`).join('')}</ul>`}));
  return [...copies,...tuning,...startup,...cleaned].sort((x,y)=>Date.parse(y.at||0)-Date.parse(x.at||0));
 }
 const matches=(e,f)=>f==='all'||f==='operations'&&e.kind==='operation'||f==='changes'&&e.kind==='change'||f==='problems'&&['wn','er'].includes(e.status[0])||f==='undo'&&Boolean(e.undo);
 function list(){
  const all=events(),needle=query.trim().toLocaleLowerCase('pt-PT');
  const rows=all.filter(e=>matches(e,filter)&&[e.title,e.detail,e.status[1]].join(' ').toLocaleLowerCase('pt-PT').includes(needle));
  return rows.map(e=>`<article class="history-row" data-tone="${e.status[0]}"><span class="history-row-icon" aria-hidden="true">${icon(e.icon)}</span><div class="history-row-text"><strong>${esc(e.title)}</strong><small>${esc(date(e.at))}</small><p>${esc(e.detail)}</p>${e.body?`<details><summary>Detalhes</summary>${e.body}</details>`:''}</div><span class="history-badge" data-tone="${e.status[0]}">${esc(e.status[1])}</span>${e.undo?`<button type="button" class="btn btn-secondary" data-history-undo="${e.undo.kind}" data-id="${esc(e.undo.id)}" ${extra.busy?'disabled':''}>${icon('undo')}Reverter</button>`:''}</article>`).join('')
   ||`<p class="history-empty">${all.length?'Nenhum registo corresponde a esta seleção.':extra.loading?'A ler o histórico…':'Ainda não há operações nem alterações registadas neste PC.'}</p>`;
 }
 function page(){
  if(desktop()&&!extra.tuning&&!extra.loading)queueMicrotask(loadExtra);
  const all=events(),count=f=>all.filter(e=>matches(e,f)).length;
  return `<div class="history-interaction-tools"><div class="clara-segments" role="group" aria-label="Tipo de registo">${[['all','Tudo'],['operations','Operações'],['changes','Alterações'],['problems','Erros e avisos'],['undo','Reversíveis']].map(([id,label])=>`<button type="button" data-history-filter="${id}" aria-pressed="${filter===id}">${label}<span>${count(id)}</span></button>`).join('')}</div><label class="overview-search">${icon('search')}<input id="history-query" placeholder="Pesquisar no histórico…" aria-label="Pesquisar no histórico" value="${esc(query)}"></label></div>
   ${extra.error?`<p class="native-read-note" role="status">${esc(extra.error)}</p>`:''}
   <section class="overview-panel history-list-panel"><div class="history-timeline">${list()}</div></section>
   ${desktop()?'':'<p class="native-read-note">Na preview só aparecem as cópias. As alterações de otimização e de arranque ficam registadas na aplicação Windows.</p>'}
   <section class="overview-panel history-related"><header class="overview-panel-header"><h2>Outros registos</h2></header><div><button type="button" class="btn btn-secondary" data-desktop="history-installs">${icon('grid')}Instalação de aplicações</button><button type="button" class="btn btn-secondary" data-desktop="assistant-cases">${icon('message')}Casos do assistente</button></div></section>`;
 }
 const redraw=()=>{const host=document.querySelector('.history-timeline');if(host)host.innerHTML=list()};
 document.addEventListener('input',e=>{if(e.target.id==='history-query'){query=e.target.value;redraw()}});
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-history-filter]');
  if(button){filter=button.dataset.historyFilter;document.querySelectorAll('[data-history-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));redraw();return}
  const undo=e.target.closest('[data-history-undo]');if(!undo||extra.busy)return;
  extra.busy=undo.dataset.id;redraw();
  try{
   const result=await request(undo.dataset.historyUndo==='tuning'?'/api/tuning/undo':'/api/startup-entries/undo',{id:undo.dataset.id});
   if(!result.cancelled)notify?.('Alteração revertida. O resultado ficou registado no histórico.');
  }catch(err){notify?.(err.message)}
  finally{extra.busy='';extra.tuning=null;await loadExtra();if(getRoute()==='history')render()}
 });
 return {page,refresh:()=>{extra.tuning=null;extra.startup=null;extra.clean=null}};
}

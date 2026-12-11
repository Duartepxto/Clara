const profiles={
 gaming:['Jogar','Revê o plano de energia, o Modo de Jogo e o atalho da Game Bar no comando.','monitor'],
 studio:['Trabalhar em 3D e vídeo','Consulta a disponibilidade do plano Alto desempenho.','layers'],
 daily:['Uso diário','Propõe o plano Equilibrado do Windows, quando disponível.','sun'],
 battery:['Poupar bateria','Propõe Poupança de energia, quando disponível.','bolt']
};
const states={queued:'Disponível',unchanged:'Já corresponde',unavailable:'Indisponível',applied:'Aplicada',reverted:'Revertida',notApplied:'Por aplicar',conflict:'Valor diferente do esperado',pending:'Resultado por confirmar',unconfirmed:'Por confirmar'};

export function createTuningView({icon,esc,request,render,getRoute}){
 let profile='gaming',review=null,history=null,busy=false,error='',notice='';
 const selected=new Set();
 const draw=()=>{if(getRoute()==='cleanup')render();};
 const time=value=>new Date(value).toLocaleString('pt-PT');
 const button=(label,action,{primary=false,id,disabled=false}={})=>`<button type="button" class="btn btn-${primary?'primary':'secondary'}" data-tuning="${action}" ${id?`data-id="${esc(id)}"`:''} ${disabled||busy?'disabled':''}>${label}</button>`;

 function changes(){
  if(!review)return '<p>Revê o perfil para comparar as propostas com as definições atuais do Windows.</p>';
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Alteração</th><th>Atual</th><th>Proposta</th></tr></thead><tbody>${review.items.map(item=>`<tr><td><label class="cleanup-select"><input type="checkbox" data-tuning-key="${item.key}" ${selected.has(item.key)?'checked':''} ${item.state!=='queued'||busy?'disabled':''}><span><strong>${esc(item.title)}</strong><small class="optimization-path">${esc(item.effect)}</small></span></label></td><td>${esc(item.beforeLabel)}</td><td>${esc(item.afterLabel)}${item.state!=='queued'?`<small>${states[item.state]}</small>`:''}</td></tr>`).join('')}</tbody></table></div>
  <div class="catalog-toolbar"><output id="tuning-count" aria-live="polite">${selected.size} selecionadas</output>${button('Aplicar selecionadas','apply',{primary:true,disabled:!selected.size})}</div><p class="native-read-note">O Windows volta a pedir confirmação. Revisão válida até ${esc(time(review.expiresAt))}.</p>`;
 }
 function records(){
  return `<section class="optimization-cleanup-review"><header><div><h2>Histórico de alterações</h2><p>Consulta os valores anteriores e o resultado confirmado pelo Windows.</p></div>${button('Consultar histórico','history')}</header>
  ${history?.length?history.map((batch,index)=>`<details class="optimization-record" ${index===0?'open':''}><summary>${batch.kind==='undo'?'Reversão':'Aplicação'} · ${esc(profiles[batch.profile]?.[0]||'Perfil')} · ${esc(time(batch.at))}</summary><ul class="apps-list">${batch.items.map(item=>`<li><span><strong>${esc(item.title)}</strong><small>${esc(item.beforeLabel)} → ${esc(item.afterLabel)}</small></span><strong>${states[item.state]}</strong></li>`).join('')}</ul>${batch.canUndo?button('Rever reversão','undo',{id:batch.id}):''}</details>`).join(''):history?'<p>Sem alterações guardadas.</p>':''}</section>`;
 }
 function page(){
  return `<div class="optimization-grid tuning-profiles" role="group" aria-label="Objetivo da otimização">${Object.entries(profiles).map(([id,[label,detail,glyph]])=>`<button type="button" class="overview-panel optimization-card optimization-card-${id}" data-tuning="profile" data-id="${id}" aria-pressed="${id===profile}" ${busy?'disabled':''}><span class="optimization-card-icon" aria-hidden="true">${icon(glyph)}</span><strong>${label}</strong><span>${detail}</span></button>`).join('')}</div>
   <section class="tuning-workspace"><header class="overview-panel-header"><h2>Alterações para ${profiles[profile][0].toLocaleLowerCase('pt-PT')}</h2>${window.claraDesktop?button(busy?'A consultar…':'Rever alterações','review',{primary:true}):''}</header>
   ${error?`<p class="local-error" role="alert">${esc(error)}</p>`:''}${notice?`<p role="status">${esc(notice)}</p>`:''}
   ${window.claraDesktop?changes()+records():'<p>Abre a aplicação Windows da Clara para comparar e aplicar as alterações deste perfil.</p>'}</section>`;
 }
 async function act(action,id){
  const reviewId=review?.id;
  const keys=[...selected];
  busy=true;error='';notice='';draw();
  try{
   if(action==='review'){
    review=null;selected.clear();
    review=await request('/api/tuning/review',{profile});
   }else if(action==='history')history=(await request('/api/tuning/history')).history;
   else if(action==='apply'||action==='undo'){
    const result=action==='apply'?await request('/api/tuning/apply',{id:reviewId,keys}):await request('/api/tuning/undo',{id});
    history=result.history;
    if(result.cancelled)notice='Operação cancelada.';
    else{review=null;selected.clear();notice='Operação terminada. Consulta o resultado de cada definição no histórico.';}
   }
  }catch(err){error=err.message;}
  finally{busy=false;draw();document.querySelector('[data-tuning="'+(action==='undo'?'history':'review')+'"]')?.focus({preventScroll:true});}
 }
 document.addEventListener('change',event=>{
  const control=event.target;
  const key=control.dataset.tuningKey;
  if(!busy&&key&&review?.items.some(item=>item.key===key&&item.state==='queued')){
   if(control.checked)selected.add(key);else selected.delete(key);
   document.querySelector('#tuning-count').textContent=selected.size+' selecionadas';
   document.querySelector('[data-tuning="apply"]').disabled=!selected.size;
  }
 });
 document.addEventListener('click',event=>{
  const target=event.target.closest('[data-tuning]');
  if(!target||target.disabled||busy||getRoute()!=='cleanup')return;
  if(target.dataset.tuning==='profile'){
   const id=target.dataset.id;if(id===profile||!Object.hasOwn(profiles,id))return;
   profile=id;review=null;selected.clear();error='';notice='';draw();
   document.querySelector(`[data-tuning="profile"][data-id="${profile}"]`)?.focus({preventScroll:true});
   return;
  }
  void act(target.dataset.tuning,target.dataset.id);
 });
 return {page};
}

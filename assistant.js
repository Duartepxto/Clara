import {revealPanel,motion} from './motion.js';
import {makeHandoff,systemEvidence,references} from './assistant-context.js';

const draftKey='clara-assistant-draft';
const notesKey='clara-assistant-notes';
const casesKey='clara-assistant-cases-v1';
const MAX_CASES=12;

export function createAssistant({icon,esc,getSnapshot,getRoute,symptoms,drivers,activeTab}){
 let opened=false,opener=null;
 const panel=document.createElement('aside');
 panel.id='assistant-panel';panel.className='assistant-panel';panel.hidden=true;
 panel.setAttribute('aria-label','Assistente da Clara');
 panel.innerHTML=`<header class="assistant-header"><span>${icon('message')}Assistente</span><button type="button" class="icon-btn" data-assistant="close" aria-label="Fechar assistente">${icon('close')}</button></header>
 <div class="assistant-scroll"><h2>Preparar para o Codex</h2><p class="assistant-intro">Escolhe o que queres incluir, revê o texto e leva-o para a tua conversa no Codex.</p>
 <form id="assistant-handoff-form" class="assistant-composer"><label for="assistant-question">A tua pergunta</label><textarea id="assistant-question" rows="3" maxlength="2000" placeholder="Ex.: O Discord demora a abrir. O que devo verificar primeiro?"></textarea><label for="assistant-notes">O que já tentaste <small>(opcional)</small></label><textarea id="assistant-notes" rows="3" maxlength="1600" placeholder="Ex.: Cronometrei a abertura depois de reiniciar."></textarea>
 <div class="assistant-context" id="assistant-context"></div><div id="assistant-references"></div><button class="btn btn-primary" type="submit">${icon('search')}Rever texto</button></form>
 <section id="assistant-review" hidden><h3>Texto para partilhar</h3><label for="assistant-prompt" class="sr-only">Texto para o Codex</label><textarea id="assistant-prompt" spellcheck="false" readonly rows="10"></textarea><div><button type="button" class="btn btn-primary" data-assistant="copy">Copiar texto</button><button type="button" class="btn btn-secondary" data-assistant="export">Guardar Markdown</button><button type="button" class="btn btn-secondary" data-assistant="save-case">Guardar caso</button></div><p>Podes colar o texto numa conversa do Codex. A Clara não o envia por ti.</p></section><details id="assistant-cases"><summary>Casos guardados neste PC</summary><ul class="apps-list"></ul></details><p id="assistant-status" role="status"></p></div>`;
 document.body.append(panel);
 const question=panel.querySelector('#assistant-question'),notes=panel.querySelector('#assistant-notes'),output=panel.querySelector('#assistant-prompt');
 const review=panel.querySelector('#assistant-review'),status=panel.querySelector('#assistant-status');
 const selected=new Set();
 let current=null,contextMarkup='',referenceMarkup='',cases=[],restored=false,scopeKey='';
 try{
  const saved=JSON.parse(localStorage.getItem(casesKey)||'[]');
  if(Array.isArray(saved))cases=saved.filter(row=>typeof row?.title==='string'&&typeof row?.text==='string'&&row.text.length<=24000&&Number.isFinite(Date.parse(row.at))).slice(0,MAX_CASES);
 }catch{}
 function showCases(){
  panel.querySelector('#assistant-cases ul').innerHTML=cases.map((row,index)=>`<li><span><strong>${esc(row.title)}</strong><small>${esc(new Date(row.at).toLocaleString('pt-PT'))}</small></span><button type="button" class="text-action" data-assistant="open-case" data-id="${index}">Abrir</button><button type="button" class="text-action" data-assistant="remove-case" data-id="${index}">Retirar</button></li>`).join('')||'<li>Os casos que guardares aparecem aqui.</li>';
 }
 function saveCases(rows){
  try{localStorage.setItem(casesKey,JSON.stringify(rows));}
  catch{status.textContent='Não foi possível guardar os casos neste PC.';return false;}
  cases=rows;showCases();return true;
 }
 showCases();
 try{question.value=localStorage.getItem(draftKey)||'';notes.value=localStorage.getItem(notesKey)||'';}catch{}
 function invalidate(){restored=false;review.hidden=true;output.value='';status.textContent='';}
 function refresh(){
  const route=getRoute(),tab=activeTab(route);
  const scope=route+':'+(tab||'');
  if(scope!==scopeKey){scopeKey=scope;selected.clear();if(!restored)invalidate();}
  current={route,system:systemEvidence(getSnapshot().report),symptom:route==='diagnostics'&&tab==='plan'?symptoms.assistantEvidence():null,device:route==='diagnostics'&&tab==='drivers'?drivers.assistantEvidence():null};
  const sections=[['system','Leitura do PC',current.system],['symptom','Investigação do sintoma',current.symptom],['device','Dispositivo selecionado',current.device]];
  const markup=`<fieldset><legend>Evidência a incluir</legend>${sections.map(([key,label,value])=>`<label class="cleanup-select"><input type="checkbox" data-context-key="${key}" ${selected.has(key)&&value?'checked':''} ${!value?'disabled':''}> <span>${esc(label)}${value?.recolhidoEm?`<small> · ${esc(new Date(value.recolhidoEm).toLocaleString('pt-PT'))}</small>`:value?'':' <small> · por consultar</small>'}</span></label>`).join('')}</fieldset>`;
  if(markup!==contextMarkup){panel.querySelector('#assistant-context').innerHTML=markup;contextMarkup=markup;}
  const links=references[route]||[];
  const linkMarkup=links.length?`<details><summary>Referências oficiais</summary><ul>${links.map(link=>`<li><a href="${link.url}" target="_blank" rel="noreferrer">${esc(link.label)}</a></li>`).join('')}</ul></details>`:'';
  if(linkMarkup!==referenceMarkup){panel.querySelector('#assistant-references').innerHTML=linkMarkup;referenceMarkup=linkMarkup;}
  document.querySelectorAll('[data-desktop="assistant"]').forEach(button=>{button.setAttribute('aria-expanded',String(opened));button.setAttribute('aria-controls',panel.id);});
 }
 function setOpen(value,prompt){
  if(opened===value&&!prompt)return;
  if(value&&!opened)opener=document.activeElement;
  opened=value;
  motion.reflow(()=>{revealPanel(panel,value);document.body.classList.toggle('assistant-open',value);});
  if(prompt){question.value=prompt;invalidate();}
  refresh();
  if(value)question.focus({preventScroll:true});
  else (opener?.isConnected?opener:document.querySelector('[data-desktop="assistant"]'))?.focus({preventScroll:true});
 }
 panel.addEventListener('change',event=>{
  const id=event.target.dataset.contextKey;
  if(!id)return;
  if(event.target.checked)selected.add(id);else selected.delete(id);
  invalidate();
 });
 panel.addEventListener('input',event=>{
  if(event.target!==question&&event.target!==notes)return;
  invalidate();
  try{localStorage.setItem(draftKey,question.value);localStorage.setItem(notesKey,notes.value);}catch{}
 });
 panel.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();
  refresh();
  try{
   output.value=makeHandoff({...current,question:question.value,notes:notes.value,include:Object.fromEntries([...selected].map(key=>[key,true]))});
   restored=false;review.hidden=false;panel.querySelector('[data-assistant="save-case"]').disabled=false;status.textContent='Texto pronto. Revê os dados antes de copiar ou guardar.';output.focus({preventScroll:true});
  }catch(error){status.textContent=error.message;question.focus();}
 });
 panel.addEventListener('click',async event=>{
  const action=event.target.closest('[data-assistant]')?.dataset.assistant;
  if(action==='close'){setOpen(false);return;}
  if(action==='open-case'||action==='remove-case'){
   const index=Number(event.target.closest('[data-assistant]').dataset.id);
   const row=cases[index];
   if(!row)return;
   if(action==='remove-case'){
    if(saveCases(cases.filter((_,position)=>position!==index)))status.textContent='Caso retirado.';
   }else{
    restored=true;output.value=row.text;review.hidden=false;
    panel.querySelector('[data-assistant="save-case"]').disabled=true;
    status.textContent='A mostrar a versão guardada do caso.';
    output.focus({preventScroll:true});
   }
   return;
  }
  if(!output.value||review.hidden)return;
  if(action==='save-case'&&!restored){
   const row={title:question.value.trim().slice(0,120),at:new Date().toISOString(),text:output.value};
   if(saveCases([row,...cases.filter(item=>item.text!==row.text)].slice(0,MAX_CASES)))status.textContent='Caso guardado neste PC.';
  }
  if(action==='copy'){
   try{await navigator.clipboard.writeText(output.value);status.textContent='Texto copiado.';}
   catch{output.focus();output.select();status.textContent='Usa Ctrl+C para copiar o texto selecionado.';}
  }
  if(action==='export'){
   const url=URL.createObjectURL(new Blob([output.value],{type:'text/markdown;charset=utf-8'}));
   const link=document.createElement('a');link.download='clara-diagnostico.md';link.href=url;link.click();
   setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
 });
 panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();setOpen(false);}});
 return {toggle:()=>setOpen(!opened),open:prompt=>setOpen(true,prompt),refresh,close:()=>setOpen(false)};
}

import {revealPanel,motion} from './motion.js';
import {snapshotContext} from './workspace-model.js';

// UI for the planned Codex adapter. This module performs no inference or shell work.
export function createAssistant({icon,esc,getSnapshot,getRoute,navigate}){
 let opened=false;
 const panel=document.createElement('aside');panel.id='assistant-panel';panel.className='assistant-panel';
 panel.setAttribute('aria-label','Assistente da Clara');panel.hidden=true;
 panel.innerHTML=`<header class="assistant-header"><span>${icon('message')}Assistente</span><button class="icon-btn" data-assistant="close" aria-label="Fechar assistente">${icon('close')}</button></header>
 <div class="assistant-scroll"><div class="assistant-emblem" aria-hidden="true">${icon('message')}</div><div class="assistant-connection"><i></i>Codex por configurar</div><h2>Vamos perceber<br>o que se passa.</h2><p class="assistant-intro">Prepara uma pergunta com o contexto desta página. A ligação ao Codex ainda não está ativa.</p>
 <div class="assistant-context" id="assistant-context"></div><div class="assistant-suggestions"><button data-assistant="suggest" data-question="Ajuda-me a investigar porque está o PC lento.">O PC está lento ${icon('arrow')}</button><button data-assistant="suggest" data-question="O que devo rever antes de reinstalar o Windows?">Preparar o próximo Windows ${icon('arrow')}</button><button data-assistant="suggest" data-question="Ajuda-me a interpretar a última leitura do diagnóstico.">Entender o diagnóstico ${icon('arrow')}</button></div>
 <details class="assistant-next"><summary>Como vai funcionar ${icon('down')}</summary><ol><li>Ler a evidência escolhida</li><li>Investigar e propor um plano</li><li>Confirmar alterações e verificar o resultado</li></ol><button class="text-action" data-assistant="settings">Ver estado da integração ${icon('arrow')}</button></details></div>
 <form id="assistant-draft-form" class="assistant-composer"><label for="assistant-question">A tua pergunta</label><textarea id="assistant-question" rows="3" placeholder="O que queres tratar no teu PC?"></textarea><div><small>Rascunho local · Não enviado</small><button type="submit" aria-label="Guardar pergunta">${icon('file')}Guardar</button></div><p id="assistant-draft-status" role="status"></p></form>`;
 document.body.append(panel);
 const textarea=panel.querySelector('textarea');try{textarea.value=localStorage.getItem('clara-assistant-draft')||''}catch{}
 function refresh(){
  const context=snapshotContext(getSnapshot(),getRoute()),reading=context.capturedAt?new Date(context.capturedAt).toLocaleString('pt-PT'):'Ainda sem leitura';
  panel.querySelector('#assistant-context').innerHTML=`<header>${icon('layers')}Contexto disponível</header><dl><div><dt>Página</dt><dd>${esc(context.area)}</dd></div><div><dt>Leitura</dt><dd>${esc(reading)}</dd></div>${context.folder?`<div><dt>Pasta selecionada</dt><dd class="path">${esc(context.folder)}</dd></div>`:''}</dl><small>Nenhum dado foi enviado a um modelo.</small>`;
  document.querySelectorAll('[data-desktop="assistant"]').forEach(button=>{button.setAttribute('aria-expanded',String(opened));button.setAttribute('aria-controls',panel.id)});
 }
 function setOpen(value,question){const changed=opened!==value;opened=value;if(changed)motion.reflow(()=>{revealPanel(panel,value);document.body.classList.toggle('assistant-open',value)});if(question)textarea.value=question;refresh();if(value)textarea.focus({preventScroll:true});else document.querySelector('[data-desktop="assistant"]')?.focus({preventScroll:true})}
 document.addEventListener('click',event=>{const button=event.target.closest('[data-assistant]');if(!button)return;switch(button.dataset.assistant){case 'close':setOpen(false);break;case 'suggest':textarea.value=button.dataset.question;textarea.focus();break;case 'settings':navigate('settings');break}});
 panel.querySelector('form').addEventListener('submit',event=>{event.preventDefault();try{localStorage.setItem('clara-assistant-draft',textarea.value);panel.querySelector('#assistant-draft-status').textContent='Pergunta guardada. A ligação ao Codex ainda está por implementar.'}catch{panel.querySelector('#assistant-draft-status').textContent='Não foi possível guardar neste browser.'}});
 panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();setOpen(false)}});
 return {toggle:()=>setOpen(!opened),open:question=>setOpen(true,question),refresh,close:()=>setOpen(false)};
}

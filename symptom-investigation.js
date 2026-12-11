import {symptomEvidence} from './assistant-context.js';

const kinds={
 slow:{label:'Uma aplicação demora a abrir',next:'Mede quanto tempo demora a ficar utilizável. Compara após uma alteração de cada vez.'},
 crash:{label:'Uma aplicação fecha ou bloqueia',next:'Confirma a hora em que aconteceu e compara-a com os eventos recolhidos. Se for no browser, procura pelo nome do browser e anota o código de erro apresentado.'},
 device:{label:'Um dispositivo deixou de funcionar',next:'Confirma se o dispositivo é detetado e se houve uma alteração recente no Gestor de Dispositivos. Guarda o código de estado que o Windows apresentar.'},
 boot:{label:'O PC demora a arrancar',next:'Compara os arranques registados e revê as entradas que abrem com o Windows.'},
 other:{label:'Outro problema',next:'Anota o que estavas a fazer, o que esperavas e a hora em que voltou a acontecer.'}
};

const targets={slow:'overview',crash:'apps',device:null,boot:'overview',other:'cleanup'};
const symptomTiles={slow:['clock','App lenta a abrir'],crash:['activity','Falhas e bloqueios'],device:['monitor','Dispositivo com problemas'],boot:['rocket','Arranque lento'],other:['search','Outro problema']};
const normalized=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const time=value=>new Date(value).toLocaleString('pt-PT');

export function createSymptomInvestigation({icon,esc,request,getRoute,render,onRead}){
 let kind='slow',query='',report=null,devices=null,busy=false,error='',deviceError='',toolError='',timer=null;
 const measurements=[];
 function draw(){if(getRoute()==='diagnostics'&&document.querySelector('.symptom-workbench'))render();}
 function readings(){
  if(!report)return '<p>Consulta os eventos recentes para começar a investigação.</p>';
  const needle=normalized(query);
  const appEvents=report.applicationEvents||[];
  const matches=appEvents.filter(event=>!needle||normalized(event.app).includes(needle));
  const deviceIds=new Set((devices?.items||[]).filter(item=>normalized(item.name+' '+item.class).includes(needle)).map(item=>normalized(item.deviceId)).filter(Boolean));
  const systemEvents=report.systemEvents||[];
  const deviceEvents=systemEvents.filter(event=>deviceIds.has(normalized(event.device)));
  const events=(kind==='slow'||kind==='crash')?matches:kind==='device'?[...deviceEvents,...systemEvents.filter(event=>!deviceIds.has(normalized(event.device)))]:systemEvents.filter(event=>!needle||normalized(event.provider).includes(needle));
  const startup=(report.startup||[]).filter(entry=>normalized(entry.name).includes(needle));
  const notes=[...(report.notes||[])];
  if(report.applicationLogAvailable===false)notes.push('A consulta de falhas de aplicações ficou incompleta.');
  const failures=events.filter(event=>event.id===1000||event.id===1002).length;
  const scope=kind==='slow'||kind==='crash'?'aplicações':'sistema';
  return `<h2>Evidência recolhida</h2><p>${events.length} ${events.length===1?'registo encontrado':'registos encontrados'} na amostra de ${scope}${needle&&kind!=='device'?' para «'+esc(query)+'»':''}.</p>
  ${scope==='aplicações'&&events.length?`<p>${failures} registos de falha ou bloqueio. Podem existir vários registos para a mesma ocorrência.</p>`:''}
  ${kind==='device'?`<p>${deviceEvents.length} eventos associados pelo identificador do dispositivo. Os restantes dão contexto sobre o sistema.</p>`:''}
  ${kind==='boot'?`<p>${report.boots?.length||0} arranques disponíveis no separador Arranque e estabilidade.</p>`:''}
  ${kind==='slow'&&needle?`<p>${startup.length?esc(startup.map(entry=>entry.name).join(', '))+' aparece no inventário de arranque.':'Sem correspondência no inventário de arranque.'}</p>`:''}
  ${events.length?`<ul class="apps-list symptom-events">${events.slice(0,20).map(event=>`<li><span><strong>${esc(event.app||event.provider)}</strong><small>${deviceIds.has(normalized(event.device))?'Dispositivo correspondente · ':''}${esc(time(event.at))} · Evento ${esc(String(event.id))}</small></span></li>`).join('')}</ul>`:'<p>Há problemas que não ficam registados. Confirma a hora e tenta reproduzir o sintoma.</p>'}
  <p class="native-read-note">Amostra limitada aos últimos sete dias. Consulta de ${esc(time(report.capturedAt))}.</p>
  ${notes.length?`<details><summary>Limites da leitura</summary>${notes.map(note=>`<p>${esc(note)}</p>`).join('')}</details>`:''}`;
 }
 function deviceEvidence(){
  if(kind!=='device')return '';
  if(deviceError)return `<p role="alert" class="local-error">${esc(deviceError)}</p>`;
  if(!devices)return '';
  const needle=normalized(query);
  const matches=devices.items.filter(item=>normalized(item.name+' '+item.class).includes(needle));
  return `<section><h2>Dispositivos detetados</h2><p>${matches.length} correspondências${devices.partial?' em leitura parcial':''}. Um código de problema é um ponto de partida para investigar.</p>
  ${matches.length?`<ul class="apps-list symptom-events">${matches.slice(0,20).map(item=>`<li><span><strong>${esc(item.name)}</strong><small>${item.code==null?'Estado indisponível':item.code===0?'Sem código de problema':'Código '+esc(String(item.code))} · ${item.driver?.version?esc(`${item.driver.provider} ${item.driver.version}`):'Versão do driver indisponível'}</small></span></li>`).join('')}</ul>`:'<p>Experimenta o nome ou o tipo do dispositivo.</p>'}</section>`;
 }
 function driverChanges(){
  const log=devices?.installLog;
  if(kind!=='device'||!log)return '';
  if(!log.available)return '<section><h2>Instalações de dispositivos</h2><p>O registo de instalações do Windows não está acessível nesta sessão.</p></section>';
  const needle=normalized(query);
  const byId=new Map(devices.items.filter(item=>normalized(item.name+' '+item.class).includes(needle)).map(item=>[item.deviceId.toLowerCase(),item]));
  const installs=log.items.filter(entry=>byId.has(entry.deviceId.toLowerCase()));
  return `<section><h2>Instalações de dispositivos</h2><p>${installs.length} entradas correspondentes na parte consultada do registo${log.partial?' recente':''}.</p>
  ${installs.length?`<ul class="apps-list symptom-events">${installs.slice(0,15).map(entry=>`<li><span><strong>${esc(byId.get(entry.deviceId.toLowerCase()).name)}</strong><small>${esc(entry.at)} · ${esc(entry.status)}${entry.inf?' · '+esc(entry.inf):''}</small></span></li>`).join('')}</ul>`:''}<p class="native-read-note">Datas locais do registo de instalação. Uma instalação próxima de uma falha dá uma pista para investigar.</p></section>`;
 }
 function stopwatch(){
  if(kind!=='slow')return '';
  return `<section class="symptom-stopwatch"><h2>Medir a abertura</h2><p>Inicia a medição, abre a aplicação e termina quando estiver pronta a usar.</p><div class="catalog-toolbar"><button type="button" class="btn btn-secondary" data-symptom="measure">${timer===null?'Iniciar medição':'Terminar medição'}</button>${timer!==null?'<button type="button" class="text-action" data-symptom="discard">Descartar</button>':''}</div>
  ${measurements.length?`<ol aria-label="Medições manuais">${measurements.map(value=>`<li>${esc(value.name||'Aplicação')}: ${value.seconds.toLocaleString('pt-PT',{maximumFractionDigits:1})} s</li>`).join('')}</ol>`:''}</section>`;
 }
 function page(){
  const target=targets[kind];
  return `<div class="page-heading"><div><h1>Diagnóstico</h1><p>Investiga a partir do que está a acontecer.</p></div></div>
  <div class="symptom-choices" role="group" aria-label="O que estás a notar?">${Object.entries(symptomTiles).map(([id,[glyph,label]])=>`<button type="button" class="overview-panel symptom-choice" data-symptom="kind" data-id="${id}" aria-pressed="${id===kind}" ${busy?'disabled':''}><span class="optimization-card-icon" aria-hidden="true">${icon(glyph)}</span>${label}</button>`).join('')}</div>
  <div class="catalog-layout symptom-workbench"><section class="overview-panel symptom-evidence">
  <form id="symptom-form"><h2>${kinds[kind].label}</h2><div class="symptom-query-row">
  <label class="field"><span>${kind==='slow'||kind==='crash'?'Nome da aplicação (opcional)':kind==='device'?'Nome ou tipo do dispositivo (opcional)':'Filtrar pela origem (opcional)'}</span><input id="symptom-query" class="input" maxlength="120" value="${esc(query)}"></label>
  <button class="btn btn-primary" ${busy?'disabled aria-busy="true"':''}>${icon('search')}${busy?'A consultar…':'Consultar registos'}</button></div></form>
  ${error?`<p role="alert" class="local-error">${esc(error)}</p>`:''}${readings()}${deviceEvidence()}${driverChanges()}</section>
  <aside class="catalog-detail"><h2>Próximo passo</h2><p>${kinds[kind].next}</p>${kind==='slow'||kind==='boot'?`<button type="button" class="text-action" data-desktop="symptom-next" data-id="${kind}">${kind==='slow'?'Ver utilização de recursos':'Abrir arranque e estabilidade'} ${icon('arrow')}</button>`:target?`<a href="#${target}" class="text-action">${kind==='crash'?'Abrir As minhas apps':'Rever otimização'} ${icon('arrow')}</a>`:''}
  ${kind==='device'?'<button type="button" class="btn btn-secondary" data-desktop="open-drivers">Rever drivers e atualizações</button>':''}
  <button type="button" class="text-action" data-desktop="assistant-context" data-question="${esc(kinds[kind].label+(query.trim()?' — '+query.trim():'')+'. Ajuda-me a investigar.')}">Preparar pergunta para o Codex</button><button type="button" class="text-action" data-symptom="reliability">Abrir histórico de fiabilidade</button>${toolError?`<p role="alert">${esc(toolError)}</p>`:''}${stopwatch()}</aside></div>`;
 }
 document.addEventListener('input',event=>{if(event.target.id==='symptom-query')query=event.target.value;});
 document.addEventListener('submit',async event=>{
  if(event.target.id!=='symptom-form')return;
  event.preventDefault();if(busy)return;
  query=query.trim();busy=true;error='';deviceError='';draw();
  const needsDevices=kind==='device';
  const results=await Promise.allSettled([request('/api/investigate',{}),needsDevices?request('/api/devices',{}):null]);
  if(results[0].status==='fulfilled'){report=results[0].value;onRead(report);}
  else{report=null;error=results[0].reason.message;}
  if(needsDevices){
   if(results[1].status==='fulfilled')devices=results[1].value;
   else{devices=null;deviceError=results[1].reason.message;}
  }
  busy=false;draw();
 });
 document.addEventListener('click',async event=>{
  const target=event.target.closest('[data-symptom]');
  const action=target?.dataset.symptom;
  if(action==='kind'){
   const next=target.dataset.id;if(busy||next===kind||!Object.hasOwn(kinds,next))return;
   kind=next;query='';timer=null;error='';deviceError='';toolError='';draw();
   document.querySelector(`[data-symptom="kind"][data-id="${kind}"]`)?.focus({preventScroll:true});
   return;
  }
  if(action==='measure'){
   if(timer===null)timer={at:performance.now(),name:query.trim()};
   else{measurements.push({seconds:(performance.now()-timer.at)/1000,name:timer.name});if(measurements.length>10)measurements.shift();timer=null;}
  }else if(action==='discard')timer=null;
  else if(action==='reliability'||action==='devices'){
   toolError='';try{await request('/api/windows-tool',{tool:action});}catch(err){toolError=err.message;}
  }else return;
  draw();
 });
 return {page,assistantEvidence:()=>report||devices||measurements.length?symptomEvidence({kind,label:kinds[kind].label,report,devices,query,measurements}):null};
}

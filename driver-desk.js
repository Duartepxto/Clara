import {deviceEvidence} from './assistant-context.js';
import {associateDriverOffers,compareDeviceReadings} from './driver-evidence.js';

const BASELINE_KEY='clara-driver-reference-v1';
const codes={10:'O dispositivo não conseguiu iniciar',22:'O dispositivo está desativado',28:'O driver não está instalado',31:'O Windows não conseguiu carregar os drivers necessários',39:'O Windows não conseguiu carregar o driver',43:'O dispositivo reportou um problema'};
const guidance={
 10:'Confirma a ligação e testa o dispositivo depois de reiniciar. Se o problema apareceu após uma atualização, revê o histórico do driver.',
 22:'Confirma se desativaste o dispositivo de propósito. Se precisas dele, procura a opção Ativar no Gestor de Dispositivos.',
 28:'Consulta primeiro as atualizações opcionais. Se não aparecer uma oferta, usa o modelo exato do PC ou do dispositivo na página oficial de suporte.',
 31:'Revê as atualizações e a página oficial de suporte. Se começou após uma atualização, confirma no Gestor de Dispositivos se podes voltar ao driver anterior.',
 39:'Consulta o Gestor de Dispositivos e verifica se o fabricante tem instruções para este código antes de alterar o driver.',
 43:'Testa outra porta ou ligação, se for um periférico. Confirma se o código regressa e verifica o suporte do fabricante.'
};
const outcomes={missing:'O dispositivo não apareceu numa das leituras.',unknown:'Uma das leituras não trouxe o código de estado.',clear:'As duas leituras ficaram sem código de problema.',cleared:'O código deixou de aparecer na nova leitura. Experimenta repetir a tarefa que falhava.',same:'O código permanece na nova leitura.',changed:'O código mudou. Consulta o novo estado e volta a testar o dispositivo.'};
const normalize=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const at=value=>new Date(value).toLocaleString('pt-PT');
const reported=item=>item?.code==null?'Estado indisponível':item.code===0?'Sem código de problema':`Código ${item.code}${codes[item.code]?' · '+codes[item.code]:''}`;

export function createDriverDesk({icon,esc,request,getRoute,render}){
 let inventory=null,offers=null,baseline=null,query='',onlyProblems=false,selected=null;
 let busy='',inventoryError='',scanError='',actionError='',notice='';
 try{
  const saved=JSON.parse(localStorage.getItem(BASELINE_KEY)||'null');
  if(typeof saved?.deviceId==='string'&&typeof saved?.device?.name==='string'&&Number.isFinite(Date.parse(saved.at))){
   baseline=saved;
   selected=saved.deviceId;
  }
 }catch{ /* A reference can still be saved for this session. */ }
 function saveBaseline(value){
  baseline=value;
  try{
   if(value)localStorage.setItem(BASELINE_KEY,JSON.stringify(value));
   else localStorage.removeItem(BASELINE_KEY);
   return true;
  }catch{return false;}
 }
 let asked=false;
 const active=()=>getRoute()==='diagnostics'&&document.querySelector('.driver-desk');
 const draw=()=>{if(active())render();};
 const button=(label,action,{primary=false,disabled=false,id=null}={})=>`<button type="button" class="btn btn-${primary?'primary':'secondary'}" data-driver="${action}" ${id===null?'':`data-id="${id}"`} ${disabled||busy?'disabled':''}>${label}</button>`;
 const list=()=>inventory?.items||[];
 const current=()=>list().find(item=>item.deviceId===selected);

 function deviceList(){
  const needle=normalize(query.trim());
  const matches=list().map((device,index)=>({device,index})).filter(({device})=>{
   const fields=[device.name,device.class,device.manufacturer,...(device.hardwareIds||[])];
   return (!onlyProblems||device.code>0)&&fields.some(value=>normalize(value).includes(needle));
  });
  return matches.map(({device,index})=>`<button type="button" class="catalog-entry ${device.deviceId===selected?'selected':''}" data-driver="select" data-id="${index}" aria-pressed="${device.deviceId===selected}"><span class="catalog-monogram" aria-hidden="true">${icon('activity')}</span><span><strong>${esc(device.name)}</strong><small>${esc(device.class||'Dispositivo')} · ${esc(reported(device))}</small></span>${icon('chevron')}</button>`).join('')||'<p class="interaction-empty">Nenhum dispositivo corresponde a esta pesquisa.</p>';
 }
 function observation(device){
  if(baseline?.deviceId!==device.deviceId)return '';
  const before=baseline.device;
  const value=name=>name?.driver?.version||'Indisponível';
  const updated=baseline.at!==inventory.capturedAt;
  return `<section class="optimization-cleanup-review"><h3>Comparar leituras</h3><dl><div><dt>Referência · ${esc(at(baseline.at))}</dt><dd>${esc(value(before))} · ${esc(reported(before))}</dd></div><div><dt>Atual · ${esc(at(inventory.capturedAt))}</dt><dd>${esc(value(device))} · ${esc(reported(device))}</dd></div></dl><p>${updated?outcomes[compareDeviceReadings(before,device)]:'Atualiza o inventário depois de testar uma mudança no Windows.'}</p>${button('Retirar referência','clear-baseline')}</section>`;
 }
 function showOffers(device){
  if(!offers)return '';
  const matched=offers.items.filter(offer=>offer.matches.some(match=>match.deviceId===device.deviceId));
  return `<section class="optimization-cleanup-review"><h3>Ofertas associadas por ID</h3>${matched.length?`<ul class="apps-list">${matched.map(offer=>`<li><span><strong>${esc(offer.title)}</strong><small>${offer.matches.find(match=>match.deviceId===device.deviceId).kind==='hardware'?'ID de hardware':'ID compatível'}${offer.optional?' · Opcional':''}${offer.date?' · '+esc(offer.date):''}${offer.matches.length>1?' · ID partilhado por '+offer.matches.length+' dispositivos':''}</small></span></li>`).join('')}</ul>`:'<p>Não apareceram ofertas com um ID correspondente nesta pesquisa.</p>'}</section>`;
 }
 function detail(){
  const device=current();
  if(!device)return '<h2>Detalhe do dispositivo</h2><p>Seleciona um dispositivo para consultar o driver e as instalações registadas. Se o dispositivo desapareceu depois de uma alteração, procura-o no Gestor de Dispositivos.</p>';
  const driver=device.driver;
  const installations=(inventory.installLog?.items||[]).filter(row=>row.deviceId===device.deviceId);
  const next=guidance[device.code]||'Se o sintoma continuar, anota quando acontece e testa novamente depois de uma alteração de cada vez.';
  return `<h2>${esc(device.name)}</h2><dl><div><dt>Estado reportado</dt><dd>${esc(reported(device))}</dd></div><div><dt>Driver instalado</dt><dd>${driver?.version?esc(driver.version):'Versão indisponível'}${driver?.provider?' · '+esc(driver.provider):''}</dd></div><div><dt>Data do driver</dt><dd>${driver?.date?esc(driver.date):'Indisponível'}</dd></div><div><dt>Pacote INF</dt><dd>${driver?.inf?esc(driver.inf):'Indisponível'}</dd></div></dl>
  <h3>O que podes verificar</h3><p>${esc(next)}</p>${button('Guardar leitura para comparar','baseline')}${button('Copiar dados de suporte','copy')}
  ${inventory.installLog?.available?`<details class="optimization-record"><summary>Instalações registadas · ${installations.length}</summary>${installations.length?`<ul class="apps-list">${installations.map(row=>`<li><span><strong>${esc(row.at)}</strong><small>${esc(row.status)}${row.inf?' · '+esc(row.inf):''}</small></span></li>`).join('')}</ul>`:'<p>Sem entradas correspondentes na parte do registo consultada.</p>'}</details>`:'<p class="native-read-note">Registo de instalações indisponível nesta leitura.</p>'}
  <button type="button" class="text-action" data-desktop="assistant-context" data-question="${esc('Ajuda-me a rever o estado do dispositivo '+device.name+'.')}">Preparar pergunta para o Codex</button>${showOffers(device)}${observation(device)}`;
 }
 function allOffers(){
  if(!offers)return '';
  const unmatched=offers.items.filter(offer=>!offer.matches.length);
  return `<section class="optimization-cleanup-review"><h2>Pesquisa do Windows Update</h2><p>${offers.items.length} ofertas de drivers · ${esc(at(offers.capturedAt))}${offers.partial?' · Pesquisa parcial':''}. A lista depende da fonte configurada no PC. Confirma a oferta no Windows Update antes de avançar.</p>
  ${unmatched.length?`<details class="optimization-record"><summary>Ofertas sem correspondência no inventário · ${unmatched.length}</summary><ul class="apps-list">${unmatched.map(offer=>`<li><span><strong>${esc(offer.title)}</strong><small>${esc(offer.provider||offer.model||'Editor não indicado')}${offer.date?' · '+esc(offer.date):''}</small></span></li>`).join('')}</ul></details>`:''}</section>`;
 }
 function page(){
  if(!inventory&&!busy&&!asked){asked=true;queueMicrotask(()=>doAction('inventory'))}
  const computer=inventory?.computer;
  const missing=inventory&&baseline&&!list().some(item=>item.deviceId===baseline.deviceId);
  return `<div class="page-heading"><div><h1>Drivers</h1><p>Consulta o que está instalado e revê as ofertas do Windows Update.</p></div>${button(busy==='inventory'?'A ler dispositivos…':'Ler dispositivos','inventory',{primary:true})}</div>
  <div class="driver-desk"><div class="catalog-toolbar">${button(busy==='scan'?'A consultar Windows Update…':'Procurar drivers','scan',{disabled:!inventory})}${button('Abrir atualizações opcionais','updates')}${button('Abrir Gestor de Dispositivos','manager')}</div>
  ${[inventoryError,scanError,actionError].filter(Boolean).map(error=>`<p class="local-error" role="alert">${esc(error)}</p>`).join('')}${notice?`<p role="status">${esc(notice)}</p>`:''}
  ${inventory?`<p class="native-read-note">${computer?esc([computer.manufacturer,computer.model].filter(Boolean).join(' '))+' · ':''}${list().length} dispositivos detetados${inventory.partial?' numa leitura parcial':''} · ${esc(at(inventory.capturedAt))}</p>${missing?`<p class="local-error">${esc(baseline.device.name)} não apareceu na nova leitura${inventory.partial?' parcial':''}.</p>${button('Retirar referência','clear-baseline')}`:''}
  <div class="catalog-toolbar"><label class="input-wrap">${icon('search')}<input class="input" id="driver-search" aria-label="Pesquisar dispositivos" placeholder="Nome, categoria ou ID" value="${esc(query)}"></label><label class="apps-review-toggle"><input type="checkbox" id="driver-problems" ${onlyProblems?'checked':''}> Com código de problema</label></div>
  <div class="catalog-layout"><div class="catalog-entries" id="driver-entries">${deviceList()}</div><aside class="catalog-detail">${detail()}</aside></div>`:`<section class="desk-wait">${busy==='inventory'?'<span class="desk-comet" aria-hidden="true"></span><p>A ler os dispositivos do PC…</p>':'<p>Carrega em «Ler dispositivos» para tentar outra vez.</p>'}</section>`}${allOffers()}</div>`;
 }
 function refreshList(){const region=document.querySelector('#driver-entries');if(region)region.innerHTML=deviceList();}
 async function doAction(action,id){
  actionError='';notice='';
  if(action==='select'){
   const device=list()[id];
   if(device){selected=device.deviceId;draw();}
   return;
  }
  if(action==='baseline'){
   const device=current();
   if(device){
    const {name,code,driver}=device;
    const saved=saveBaseline({device:{name,code,driver:{version:driver?.version}},deviceId:device.deviceId,at:inventory.capturedAt});
    notice=saved?'Leitura de referência guardada neste PC.':'A leitura fica guardada durante esta sessão.';
    draw();
   }
   return;
  }
  if(action==='clear-baseline'){
   notice=saveBaseline(null)?'Referência retirada.':'A referência foi retirada desta sessão. A Clara não conseguiu atualizar o armazenamento local.';
   draw();return;
  }
  if(action==='copy'){
   const device=current();
   if(!device)return;
   const computer=[inventory.computer?.manufacturer,inventory.computer?.model].filter(Boolean).join(' ');
   try{
    await navigator.clipboard.writeText([computer,device.name,reported(device),device.driver?.provider,device.driver?.version,device.hardwareIds?.[0]].filter(Boolean).join('\n'));
    notice='Dados de suporte copiados.';
   }catch{actionError='Não foi possível copiar nesta janela.';}
   draw();return;
  }
  busy=action;draw();
  try{
   if(action==='inventory'){
    inventoryError='';
    const next=await request('/api/devices',{});
    if(offers)offers={...offers,items:associateDriverOffers(next.items,offers.items)};
    inventory=next;
    if(!current())selected=list()[0]?.deviceId||null;
   }else if(action==='scan'){
    scanError='';offers=null;
    const next=await request('/api/drivers/updates',{});
    offers={...next,items:associateDriverOffers(list(),next.offers)};
   }else if(action==='updates')await request('/api/windows-settings',{page:'optionalUpdates'});
   else if(action==='manager')await request('/api/windows-tool',{tool:'devices'});
  }catch(error){
   if(action==='inventory')inventoryError=error.message;
   else if(action==='scan')scanError='O Windows Update não concluiu a pesquisa. Tenta novamente mais tarde ou abre as atualizações opcionais.';
   else actionError=error.message;
  }finally{
   busy='';draw();
   if(active())document.querySelector(`[data-driver="${action}"]`)?.focus({preventScroll:true});
  }
 }
 document.addEventListener('input',event=>{if(event.target.id==='driver-search'){query=event.target.value;refreshList();}});
 document.addEventListener('change',event=>{if(event.target.id==='driver-problems'){onlyProblems=event.target.checked;refreshList();}});
 document.addEventListener('click',event=>{
  const target=event.target.closest('[data-driver]');
  if(target&&!target.disabled&&!busy&&active())void doAction(target.dataset.driver,Number(target.dataset.id));
 });
 return {page,assistantEvidence:()=>deviceEvidence({device:current(),inventory,updates:offers})};
}

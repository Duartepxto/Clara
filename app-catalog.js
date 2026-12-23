import {avatar as monogramAvatar} from './monogram.js';
const APPS_LIMIT=1000;
const FILE_LIMIT=1024**2;
const PROFILE_KEY='clara-apps-profile-v1';
const SEEN_KEY='clara-apps-observations-v1';

const appKey=app=>[app.publisher,app.name].map(value=>value.trim().toLowerCase()).join('\u001f');
const searchKey=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const packageKey=value=>value.toLowerCase();
const formatDate=value=>new Date(value).toLocaleString('pt-PT');
const localPath=value=>/^[a-z]:[\\/]/i.test(value||'');
const cleanPath=value=>String(value||'').replaceAll('/','\\').replace(/\\+$/,'').toLowerCase();
function specificLocation(value){
 if(!localPath(value))return false;
 const path=cleanPath(value);
 return path.split('\\').length>=3&&!/^[a-z]:\\windows(?:\\|$)/.test(path);
}
const formatSize=bytes=>bytes>=1024**3?`${(bytes/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:1})} GB`:`${(bytes/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:1})} MB`;

function validateProfile(input){
 // Older Clara plans can supply the app inventory and IDs without importing paths.
 if(input?.format==='clara-restart'&&input.version===2)input=input.environment;
 if(input?.format==='clara-environment'&&input.version===1){
  input={format:'clara-apps',version:1,apps:input.apps,packages:input.packages||[]};
 }
 if(input?.format!=='clara-apps'||input.version!==1||!Array.isArray(input.apps)||!Array.isArray(input.packages)||input.apps.length>3000||input.packages.length>APPS_LIMIT){
  throw Error('Escolhe um perfil de aplicações exportado pela Clara.');
 }
 const apps=new Map();
 for(const row of input.apps){
  if(typeof row?.name!=='string'||!row.name.trim()||row.name.length>300||typeof (row.publisher??'')!=='string'||(row.publisher??'').length>300)throw Error('O perfil tem uma aplicação inválida.');
  const app={name:row.name.trim(),publisher:(row.publisher||'').trim()};
  apps.set(appKey(app),app);
 }
 const packages=new Map();
 for(const id of input.packages){
  if(typeof id!=='string'||id.length>180||!/^[a-z0-9][a-z0-9._-]*\.[a-z0-9][a-z0-9._-]*$/i.test(id))throw Error('O perfil tem um identificador WinGet inválido.');
  packages.set(id.toLowerCase(),id);
 }
 const profile={format:'clara-apps',version:1,apps:[...apps.values()],packages:[...packages.values()]};
 if(new TextEncoder().encode(JSON.stringify(profile,null,2)).length>FILE_LIMIT)throw Error('O perfil excede 1 MB. Retira algumas aplicações e volta a exportar.');
 return profile;
}

export function createAppCatalog(api){
 const {icon,esc}=api;
 const tabs={installed:'Instaladas',saved:'Guardadas',review:'Rever espaço'};let asked=false,removal=null,watching=null;const leftovers=new Set();
 let tab='installed',inventory=null,folders=null,availablePackages=null,selected=null;
 let query='',usageFilter='all',sortMode='name',usageStatus=null,busy='',issue='',status='',storageIssue='';
 let profile={format:'clara-apps',version:1,apps:[],packages:[]};
 let observations={first:null,last:null,reads:0,apps:{}};
 const installSelection=new Set();
 const installationBlocked=()=>{
  const job=api.packageState();
  return job?.phase==='running'||job?.needsReview;
 };
 // A matching name is a suggestion. The user must confirm the exact catalog ID.
 function suggestions(app){
  const normalized=value=>searchKey(value).replace(/[^a-z0-9]/g,'');
  const name=normalized(app.name);
  if(name.length<3)return [];
  return (availablePackages||[]).filter(id=>{
   const [, ...parts]=id.split('.');
   return normalized(parts.join(''))===name;
  }).slice(0,4);
 }
 let reviewedPackages=null;
 try{
  const saved=localStorage.getItem(PROFILE_KEY);
  const legacy=localStorage.getItem('clara-environment-plan');
  if(saved||legacy)profile=validateProfile(JSON.parse(saved||legacy));
  const seen=JSON.parse(localStorage.getItem(SEEN_KEY)||'null');
  if(seen?.apps&&Number.isInteger(seen.reads))observations=seen;
 }catch{storageIssue='Alguns dados guardados localmente não puderam ser lidos.';}

 function draw(){if(api.getRoute()==='apps')api.render();}
 function remember(next){
  profile=validateProfile(next);
  try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));}
  catch{storageIssue='Não foi possível guardar a lista neste PC. Exporta o perfil para conservar a lista.';}
 }
 function observe(data){
  const running=(data.runningPaths||[]).map(cleanPath);
  const checkedAt=data.capturedAt;
  observations.first??=checkedAt;
  observations.last=checkedAt;
  observations.reads++;
  for(const app of data.apps){
   if(!specificLocation(app.location))continue;
   const location=cleanPath(app.location)+'\\';
   if(running.some(value=>value.startsWith(location)))observations.apps[appKey(app)]=checkedAt;
  }
  try{localStorage.setItem(SEEN_KEY,JSON.stringify(observations));}
  catch{storageIssue='As observações desta sessão não puderam ser guardadas neste PC.';}
 }
 const avatar=name=>monogramAvatar(name,'catalog-avatar');
 function action(id,label,extra='',kind='secondary'){
  return `<button type="button" class="btn btn-${kind}" data-catalog="${id}" ${extra}>${label}</button>`;
 }
 function installedRows(){
  const needle=searchKey(query);
  const rows=(inventory?.apps||[]).map((app,index)=>({app,index})).filter(({app})=>{
   if(usageFilter==='review'&&!app.usage?.review)return false;
   if(usageFilter==='observed'&&!app.usage?.lastSeen)return false;
   if(usageFilter==='unknown'&&app.usage?.observable&&app.usage.reads)return false;
   return searchKey(app.name+' '+app.publisher).includes(needle);
  });
  const seen=app=>app.usage?.lastSeen?Date.parse(app.usage.lastSeen):app.usage?.observable&&app.usage.reads?0:Infinity;
  if(sortMode==='size')rows.sort((a,b)=>(b.app.estimatedBytes||0)-(a.app.estimatedBytes||0));
  else if(sortMode==='least')rows.sort((a,b)=>seen(a.app)-seen(b.app)||(b.app.estimatedBytes||0)-(a.app.estimatedBytes||0));
  return rows.map(({app,index})=>`<button class="catalog-entry${selected===index?' selected':''}" data-catalog="select" data-id="${index}" aria-pressed="${selected===index}">${avatar(app.name)}<span class="catalog-entry-text"><strong>${esc(app.name)}</strong><small>${esc(app.publisher||'Editor não indicado')}${app.version?' · '+esc(app.version):''}</small></span>${app.usage?.review?'<span class="catalog-entry-badge">Pouco usada</span>':''}<span class="catalog-entry-size" ${app.estimatedBytes?'':'data-empty'}>${app.estimatedBytes?esc(formatSize(app.estimatedBytes)):'—'}</span>${icon('chevron')}</button>`).join('')||`<p class="interaction-empty">${usageFilter==='review'?'Ainda não há candidatas para rever nesta seleção. Confirma a cobertura de observação ou muda o filtro.':'Nenhuma aplicação corresponde à pesquisa.'}</p>`;
 }
 function appDetails(){
  const app=inventory?.apps[selected];
  if(!app)return '<h2>Detalhe da aplicação</h2><p>Seleciona uma aplicação para ver o que o Windows registou.</p>';
  const saved=profile.apps.some(row=>appKey(row)===appKey(app));
  const lastSeen=observations.apps[appKey(app)];
  const observed=app.usage;
  let usage='Localização insuficiente ou partilhada para associar processos';
  if(observed?.observable){
   const coverage=`${observed.reads} leituras em ${observed.days} dias nos últimos 30 dias`;
   usage=observed.lastSeen?`Último processo observado em ${formatDate(observed.lastSeen)} · ${coverage}`:observed.reads?`Sem processo observado · ${coverage}`:'Ainda sem leituras para esta aplicação';
  }else if(!observed&&lastSeen)usage=`Observação manual anterior em ${formatDate(lastSeen)}`;
  return `<div class="catalog-detail-head">${avatar(app.name)}<div><h2>${esc(app.name)}</h2><small>${esc(app.publisher||'Editor não indicado')}</small></div></div><dl><div><dt>Versão</dt><dd>${esc(app.version||'Não indicada')}</dd></div><div><dt>Editor</dt><dd>${esc(app.publisher||'Não indicado')}</dd></div><div><dt>Tamanho indicado pelo instalador</dt><dd>${app.estimatedBytes?esc(formatSize(app.estimatedBytes)):'Não indicado'}</dd></div><div><dt>Utilização observada</dt><dd>${esc(usage)}</dd></div></dl>
  ${localPath(app.location)?`<p class="path">${esc(app.location)}</p>${action('scan','Medir a pasta')}`:''}
  ${action('keep',saved?'Retirar das guardadas':'Guardar na minha lista',`aria-pressed="${saved}"`)}
  ${window.claraDesktop&&app.id?`<button type="button" class="btn btn-secondary catalog-remove" data-catalog="uninstall" ${removal?.phase==='running'?'disabled':''}>${icon('trash')}Desinstalar</button>`:action('windows','Abrir no Windows')}`;
 }
 // The app's own uninstaller does the work; Clara waits and then shows what stayed.
 function removalPanel(){
  const r=removal;if(!r)return '';
  if(r.phase==='running')return `<section class="desk-removal" role="status"><span class="desk-comet" aria-hidden="true"></span><div><h2>${r.step==='leftovers'?'A ver o que ficou':'A desinstalar «'+esc(r.name)+'»'}</h2><p>${r.step==='leftovers'?'Procuro pastas com o nome desta app.':'Continua na janela do desinstalador. Eu espero.'}</p></div></section>`;
  const close=action('removal-close','Fechar');
  if(r.phase==='error')return `<section class="desk-removal"><div><h2>Não foi possível desinstalar</h2><p>${esc(r.error||'')}</p>${close}</div></section>`;
  if(!r.removed)return `<section class="desk-removal"><div><h2>«${esc(r.name)}» continua instalada</h2><p>O desinstalador foi fechado antes do fim, ou continua aberto noutra janela. Quando acabar, atualiza a lista.</p>${close}</div></section>`;
  const items=r.leftovers?.items||[],chosen=items.filter(i=>leftovers.has(i.id));
  return `<section class="desk-removal done"><div><h2>«${esc(r.name)}» já saiu</h2>${items.length?`<p>Ficaram estas pastas. Podem ter definições tuas: escolhe só o que não queres guardar.</p><ul>${items.map(i=>`<li><label><input type="checkbox" data-leftover="${i.id}" ${leftovers.has(i.id)?'checked':''}><span class="desk-check" aria-hidden="true">${icon('check')}</span><span class="desk-row-text"><strong>${esc(i.path.split('\\').pop())}</strong><small>${esc(i.path)}</small></span><b>${esc(formatSize(i.bytes))}</b></label></li>`).join('')}</ul><div class="desk-buttons"><button type="button" class="btn btn-primary" data-catalog="leftovers" ${chosen.length?'':'disabled'}>${icon('trash')}Mover para a Reciclagem</button>${close}</div>`:`<p>Não encontrei pastas com o nome dela.</p>${close}`}</div></section>`;
 }
 async function readInventory(){inventory=await api.request('/api/apps',{});selected=null;usageStatus=inventory.usage||null;if(!inventory.usage)observe(inventory)}
 function watchRemoval(){clearTimeout(watching);watching=setTimeout(async()=>{try{const before=removal?.step;removal=(await api.request('/api/uninstall/status')).job;if(removal?.phase==='running'){if(before!==removal.step)draw();watchRemoval();return}draw();if(removal?.removed)await load('inventory',readInventory)}catch(e){issue=e.message;draw()}},1000)}
 function usageControls(){
  if(!window.claraDesktop)return `<section class="overview-panel catalog-usage"><div><h2>Observação de utilização</h2><p>Disponível na aplicação Windows. A lista de aplicações pode ser consultada nesta preview.</p></div></section>`;
  const value=usageStatus;
  const unavailable=!value||value.unreadable||value.loading;
  const observation=value?.unreadable||value?.issue?'Indisponível':!value||value.loading?'A consultar…':value.enabled?'Ativa':value.reads?'Pausada':'Desativada';
  return `<section class="overview-panel catalog-usage"><div><h2>Observação de utilização <span class="catalog-usage-state" data-enabled="${Boolean(value?.enabled&&!unavailable)}">${observation}</span></h2>
   <p>${value?.reads?`${value.reads} leituras em ${value.days} dias${value.last?' · última leitura em '+esc(value.last):''}.`:'Pode ajudar a encontrar aplicações que vale a pena rever.'} ${value?.issue?esc(value.issue):''}</p>
   <details><summary>Como funciona</summary><p>A Clara consulta os processos da sessão cerca de uma vez por minuto enquanto a janela está aberta. Guarda contagens e datas neste PC, até 90 dias.</p></details></div>
   <div class="catalog-usage-actions">${action(value?.enabled?'pause-usage':'enable-usage',value?.enabled?'Pausar observação':'Ativar observação',busy||unavailable?'disabled':'')}${value?.reads||value?.unreadable?action('clear-usage','Limpar histórico de utilização',busy?'disabled':''):''}</div></section>`;
 }
 function installed(){
  if(!inventory)return `<section class="desk-wait"><span class="desk-comet" aria-hidden="true"></span><p>${issue?'A lista não chegou. Tenta de novo.':'A perguntar ao Windows que apps tens…'}</p></section>`;
  return `<div class="catalog-toolbar handoff-catalog-toolbar"><label class="overview-search">${icon('search')}<input id="catalog-query" aria-label="Pesquisar aplicações" placeholder="Pesquisar apps" value="${esc(query)}"></label><div class="catalog-chips" role="group" aria-label="Filtrar por utilização">${Object.entries({all:'Todas',review:'Pouco usadas',observed:'Com uso observado',unknown:'Sem dados'}).map(([id,label])=>`<button type="button" data-catalog="usage-filter" data-filter="${id}" aria-pressed="${id===usageFilter}">${label}</button>`).join('')}</div><div class="clara-segments" role="group" aria-label="Ordenar">${[['name','Nome'],['size','Tamanho'],['least','Menos usadas']].map(([id,label])=>`<button type="button" data-catalog="sort" data-sort="${id}" aria-pressed="${id===sortMode}">${label}</button>`).join('')}</div></div>
  <p class="native-read-note">${inventory.apps.length} apps. As da Microsoft Store podem não aparecer aqui.</p>
  <div class="catalog-layout"><div class="catalog-entries">${installedRows()}</div><aside class="catalog-detail">${appDetails()}</aside></div>`;
 }
 function installProgress(){
  const job=api.packageState();
  if(!job)return '';
  const states={queued:'Na fila',running:'A instalar',complete:'Concluída',error:'Rever',skipped:'Por iniciar',unknown:'Resultado por confirmar',present:'Encontrada no inventário atual'};
  return `<h3>Último lote · ${job.processed}/${job.items.length} processadas</h3>${job.needsReview?`<p>O lote foi interrompido. Depois de os instaladores terminarem, consulta o inventário para rever o que ficou instalado.</p>${action('review-interrupted','Verificar lote interrompido')}`:''}${job.error?`<p role="alert">${esc(job.error)}</p>`:''}${job.reviewedAt?`<p>Inventário revisto em ${esc(formatDate(job.reviewedAt))}. Os resultados por confirmar continuam visíveis.</p>`:''}<ul>${job.items.map(item=>`<li><strong>${esc(item.id)}</strong> · ${states[item.status]||'Por confirmar'}${item.status==='error'&&item.output?`<details><summary>Detalhes do WinGet</summary><p>${esc(item.output)}</p></details>`:''}</li>`).join('')}</ul>${job.phase==='running'?action('stop',job.stopRequested?'A parar após a instalação atual':'Parar após a aplicação atual',job.stopRequested?'disabled':''):''}`;
 }
 function updateInstallProgress(){
  const region=document.querySelector('#catalog-install-progress');
  if(!region)return;
  const next=installProgress();
  if(region.dataset.markup!==next){const focused=region.contains(document.activeElement);region.innerHTML=next;region.dataset.markup=next;if(focused)(region.querySelector('button:not(:disabled)')||document.querySelector('[data-catalog="review-install"]'))?.focus({preventScroll:true});}
  const review=document.querySelector('[data-catalog="review-install"]');
  if(review)review.disabled=!installSelection.size||installationBlocked();
 }
 function saved(){
  const active=installationBlocked();
  return `<div class="catalog-toolbar">${action('load-packages',busy==='packages'?'A consultar WinGet…':'Ver pacotes do WinGet',busy?'disabled':'')}${action('import','Importar perfil',busy?'disabled':'')}${action('export','Exportar perfil',profile.apps.length||profile.packages.length?'':'disabled')}
  <input type="file" id="catalog-file" hidden accept=".json,application/json"></div>
  <div class="catalog-layout apps-saved-layout"><section><h2>Lista de referência</h2><p>Guarda nomes de aplicações para as reconhecer depois de reinstalar.</p>${profile.apps.length?`<ul class="apps-list">${profile.apps.map((app,index)=>`<li><span><strong>${esc(app.name)}</strong><small>${esc(app.publisher||'Editor não indicado')}</small>${suggestions(app).map(id=>profile.packages.some(value=>packageKey(value)===packageKey(id))?`<small>Pacote guardado: ${esc(id)}</small>`:action('suggestion',`Rever ${esc(id)}`,`data-id="${availablePackages.indexOf(id)}" data-app="${index}"`)).join('')}</span>${action('remove-app','Retirar',`data-id="${index}"`)}</li>`).join('')}</ul>`:'<p class="interaction-empty">Escolhe aplicações no separador Instaladas.</p>'}</section>
  <section class="catalog-detail"><h2>Pacotes para instalar</h2><p>Guarda os identificadores a partir da lista que o WinGet reconhece neste PC.</p>${availablePackages?`<details open><summary>${availablePackages.length} pacotes reconhecidos</summary><div class="apps-package-list">${availablePackages.map((id,index)=>`<label><input type="checkbox" id="catalog-save-package-${index}" data-save-package="${index}" ${profile.packages.some(value=>packageKey(value)===packageKey(id))?'checked':''}> ${esc(id)}</label>`).join('')}</div></details>`:''}
  ${profile.packages.length?`<div class="apps-package-list">${profile.packages.map((id,index)=>`<label><input type="checkbox" data-install-package="${index}" ${installSelection.has(packageKey(id))?'checked':''}> ${esc(id)}</label>`).join('')}</div>${action('select-all','Selecionar lote disponível',active?'disabled':'')}${action('review-install','Rever instalação',!installSelection.size||active?'disabled':'','primary')}${action('remove-packages','Retirar selecionados do perfil',!installSelection.size?'disabled':'')}`:'<p class="interaction-empty">Ainda não tens pacotes guardados.</p>'}
  <div id="catalog-install-progress" aria-live="polite">${installProgress()}</div></section></div>`;
 }
 function review(){
  const needle=searchKey(query);
  return `<p>Revê pastas de programas e dados do teu utilizador sem correspondência exata com os caminhos de instalação registados. Podem pertencer a aplicações em uso, incluindo aplicações portáteis.</p>
  <div class="catalog-toolbar">${action('read-folders',busy==='folders'?'A consultar pastas…':'Procurar pastas',busy?'disabled':'','primary')}
  ${folders?`<label class="input-wrap">${icon('search')}<input class="input" id="catalog-query" aria-label="Pesquisar pastas" placeholder="Pesquisar pastas" value="${esc(query)}"></label>`:''}</div>
  ${folders?`<div id="catalog-folders">${folderRows(needle)}</div>${folders.notes.map(note=>`<p class="native-read-note">${esc(note)}</p>`).join('')}`:''}
  <p class="native-read-note">Consulta o conteúdo e o tamanho no mapa antes de decidir o que fazer com uma pasta.</p>`;
 }
 function folderRows(needle){
  return `<ul class="apps-list">${folders.folders.map((folder,index)=>({folder,index})).filter(({folder})=>searchKey(folder.path).includes(needle)).map(({folder,index})=>`<li><span><strong>${esc(folder.name)}</strong><small>${esc(folder.kind)} · ${esc(folder.path)}</small></span>${action('reveal-folder','Abrir localização',`data-id="${index}"`)}${action('scan-folder','Medir',`data-id="${index}"`)}</li>`).join('')||'<li>Nenhuma pasta corresponde a esta leitura.</li>'}</ul>`;
 }
 function page(){
  if(!asked&&tab==='installed'){asked=true;queueMicrotask(async()=>{try{removal=(await api.request('/api/uninstall/status')).job;if(removal?.phase==='running')watchRemoval()}catch{}if(!inventory)await load('inventory',readInventory)})}
  return `<div class="page-heading"><div><h1>Apps</h1><p>Revê o que tens e escolhe o que queres levar para a próxima instalação.</p></div>${tab==='installed'?action('read',busy==='inventory'?'A ler…':'Atualizar lista',busy?'disabled':''):''}</div>
  ${tab==='installed'?removalPanel():''}
  ${issue?`<p class="local-error" role="alert">${esc(issue)}</p>`:''}${storageIssue?`<p class="local-error" role="alert">${esc(storageIssue)}</p>`:''}${status?`<p class="native-read-note" role="status">${esc(status)}</p>`:''}
  <section class="apps-workspace">${tab==='installed'?installed()+(inventory?usageControls():''):tab==='saved'?saved():review()}</section>`;
 }
 async function load(kind,task){
  if(busy)return;
  busy=kind;issue='';status='';draw();
  try{await task();}catch(error){issue=error.message;}finally{busy='';draw();}
 }
 document.addEventListener('input',event=>{
  if(event.target.id!=='catalog-query')return;
  query=event.target.value;
  const list=document.querySelector('.catalog-entries');
  if(tab==='installed'&&list)list.innerHTML=installedRows();
  const folderList=document.querySelector('#catalog-folders');
  if(tab==='review'&&folderList)folderList.innerHTML=folderRows(searchKey(query));
 });
 document.addEventListener('change',async event=>{
  const field=event.target;
  if(field.dataset.leftover){if(field.checked)leftovers.add(field.dataset.leftover);else leftovers.delete(field.dataset.leftover);document.querySelector('[data-catalog="leftovers"]').disabled=!leftovers.size;return}
  if(!field.closest('.apps-workspace'))return;
  if(field.hasAttribute('data-save-package')){
   const id=availablePackages?.[Number(field.dataset.savePackage)];
   if(!id)return;
   try{remember({...profile,packages:field.checked?[...profile.packages,id]:profile.packages.filter(value=>packageKey(value)!==packageKey(id))});}
   catch(error){issue=error.message;}
   if(!field.checked)installSelection.delete(packageKey(id));
   draw();
   document.getElementById(field.id)?.focus({preventScroll:true});
  }
  if(field.hasAttribute('data-install-package')){
   const id=profile.packages[Number(field.dataset.installPackage)];
   if(!id)return;
   if(field.checked)installSelection.add(packageKey(id));else installSelection.delete(packageKey(id));
   document.querySelector('[data-catalog="review-install"]').disabled=!installSelection.size||installationBlocked();
   document.querySelector('[data-catalog="remove-packages"]').disabled=!installSelection.size;
  }
  if(field.id==='catalog-file'&&field.files[0]){
   const file=field.files[0];
   if(file.size>FILE_LIMIT){issue='O perfil excede 1 MB.';draw();return;}
   await load('import',async()=>{
    let input;
    try{input=JSON.parse((await file.text()).replace(/^\uFEFF/,''));}
    catch{throw Error('O ficheiro não contém um perfil JSON válido.');}
    const imported=validateProfile(input);
    remember({...profile,apps:[...profile.apps,...imported.apps],packages:[...profile.packages,...imported.packages]});
    status='Perfil importado e adicionado à lista.';
   });
  }
 });
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-catalog]');
  if(!button||api.getRoute()!=='apps')return;
  const id=Number(button.dataset.id);
  const app=inventory?.apps[selected];
  try{
   switch(button.dataset.catalog){
    case 'tab':tab=button.dataset.id;query='';issue='';status='';draw();break;
    case 'read':await load('inventory',readInventory);break;
    case 'uninstall':{if(!app?.id)return;const v=await api.request('/api/uninstall/start',{id:app.id});if(v.cancelled)return;leftovers.clear();removal=v;draw();document.querySelector('.desk-removal')?.scrollIntoView({block:'center'});watchRemoval();break;}
    case 'leftovers':{const v=await api.request('/api/uninstall/recycle',{planId:removal.leftovers.planId,ids:[...leftovers]});if(v.cancelled)return;leftovers.clear();removal=v.job;const bad=v.items.filter(i=>i.state!=='recycled').length;status=bad?`${bad} de ${v.items.length} pastas não foram movidas. Podem estar em uso.`:'Pastas movidas para a Reciclagem.';draw();break;}
    case 'removal-close':removal=null;draw();break;
    case 'enable-usage':case 'pause-usage':
     await load('usage',async()=>{usageStatus=(await api.request('/api/app-usage/configure',{enabled:button.dataset.catalog==='enable-usage'})).usage;});break;
    case 'clear-usage':
     api.showDialog('Limpar histórico de utilização','<p>A Clara vai apagar as contagens e datas de observação guardadas neste PC.</p>',action('confirm-clear-usage','Limpar histórico','','primary'));break;
    case 'confirm-clear-usage':
     api.closeDialog();await load('usage',async()=>{
      usageStatus=(await api.request('/api/app-usage/clear',{})).usage;
      try{localStorage.removeItem(SEEN_KEY);}catch{storageIssue='Não foi possível apagar os dados de observação anteriores nesta janela.';}
      observations={first:null,last:null,reads:0,apps:{}};
      if(inventory)inventory={...inventory,apps:inventory.apps.map(app=>({...app,usage:null}))};
     });break;
    case 'select':selected=id;draw();break;
    case 'usage-filter':usageFilter=button.dataset.filter;document.querySelectorAll('[data-catalog="usage-filter"]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));document.querySelector('.catalog-entries').innerHTML=installedRows();break;
    case 'sort':sortMode=['size','least'].includes(button.dataset.sort)?button.dataset.sort:'name';document.querySelectorAll('[data-catalog="sort"]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));document.querySelector('.catalog-entries').innerHTML=installedRows();break;
    case 'keep':{
     if(!app)return;
     const key=appKey(app);
     const apps=profile.apps.some(item=>appKey(item)===key)?profile.apps.filter(item=>appKey(item)!==key):[...profile.apps,app];
     remember({...profile,apps});draw();break;
    }
    case 'remove-app':remember({...profile,apps:profile.apps.filter((_,index)=>index!==id)});draw();break;
    case 'load-packages':await load('packages',async()=>{availablePackages=(await api.request('/api/packages/export',{})).packages;});break;
    case 'import':document.querySelector('#catalog-file')?.click();break;
    case 'export':api.download('clara-minhas-apps.json',profile);status='Perfil exportado.';draw();break;
    case 'remove-packages':remember({...profile,packages:profile.packages.filter(value=>!installSelection.has(packageKey(value)))});installSelection.clear();draw();break;
    case 'select-all':{installSelection.clear();for(const id of profile.packages.slice(0,20))installSelection.add(packageKey(id));if(profile.packages.length>20)status='Foram selecionados os primeiros 20 pacotes. Revê os restantes num lote separado.';draw();break;}
    case 'review-install':{
     if(installationBlocked())return;
     if(installSelection.size>20){issue='Seleciona até 20 pacotes por lote.';draw();return;}
     if(!installSelection.size)return;
     const items=profile.packages.filter(id=>installSelection.has(packageKey(id)));
     reviewedPackages=items;
     api.showDialog('Rever instalação',`<p>O WinGet vai pedir as versões disponíveis destes pacotes. Os instaladores podem pedir confirmação.</p><ul>${items.map(value=>`<li>${esc(value)}</li>`).join('')}</ul>`,action('confirm-install','Instalar selecionadas','','primary'));
     break;
    }
    case 'confirm-install':{
     const packages=reviewedPackages;
     reviewedPackages=null;
     if(!packages?.length||installationBlocked())return;
     api.closeDialog();
     await load('install',async()=>{await api.request('/api/packages/start',{packages,confirmed:true});await api.watchPackages();});break;
    }
    case 'suggestion':{
     const app=profile.apps[Number(button.dataset.app)];
     const candidate=availablePackages?.[id];
     if(!app||!candidate||!suggestions(app).includes(candidate))return;
     api.showDialog('Confirmar pacote WinGet',`<p>O nome de <strong>${esc(app.name)}</strong> coincide com parte do identificador <strong>${esc(candidate)}</strong>. Confirma o editor e a aplicação antes de guardar o pacote.</p>`,action('confirm-suggestion','Guardar este pacote',`data-id="${id}"`,'primary'));
     break;
    }
    case 'confirm-suggestion':{
     const candidate=availablePackages?.[id];
     if(!candidate)return;
     remember({...profile,packages:[...profile.packages,candidate]});
     api.closeDialog();draw();break;
    }
    case 'review-interrupted':{
     const current=api.packageState();
     if(!current?.needsReview)return;
     api.showDialog('Verificar o último lote','<p>Confirma que as janelas de instalação anteriores já fecharam. A Clara vai consultar as aplicações atualmente instaladas e manter assinalados os resultados que não conseguir confirmar.</p>',action('confirm-interrupted','Os instaladores terminaram. Verificar',`data-id="${esc(current.id)}"`,'primary'));
     break;
    }
    case 'confirm-interrupted':{
     const current=api.packageState();
     if(!current?.needsReview||current.id!==button.dataset.id)return;
     api.closeDialog();
     await load('reconcile',async()=>{await api.request('/api/packages/reconcile',{id:current.id,confirmed:true});await api.watchPackages();});break;
    }
    case 'stop':{const current=api.packageState();if(current?.phase!=='running')return;await api.request('/api/packages/stop',{id:current.id});await api.watchPackages();break;}
    case 'windows':await api.request('/api/windows-settings',{page:'apps'});break;
    case 'read-folders':await load('folders',async()=>{folders=await api.request('/api/apps/folders',{});});break;
    case 'reveal-folder':if(folders?.folders[id])await api.request('/api/reveal',{path:folders.folders[id].path});break;
    case 'scan-folder':if(folders?.folders[id])api.scan(folders.folders[id].path);break;
    case 'scan':if(localPath(app?.location))api.scan(app.location);break;
   }
  }catch(error){issue=error.message;draw();}
 });
 async function syncUsage(){
  if(!window.claraDesktop||usageStatus!==null)return;
  usageStatus={enabled:false,loading:true};
  try{usageStatus=(await api.request('/api/app-usage/status')).usage;draw();}
  catch{usageStatus={enabled:false,issue:'Não foi possível consultar a observação nesta sessão.'};draw();}
 }
 return {page,updateInstallProgress,syncUsage,selectView(next){if(Object.hasOwn(tabs,next)&&tab!==next){tab=next;query='';issue='';status=''}}};
}

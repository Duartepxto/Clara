import {workspaceSections,sectionFor,routeLabel,tools,toolFor,defaultTab} from './workspace-model.js';
import {createAssistant} from './assistant.js';
import {createPageScenes} from './page-scenes.js';

export function createDesktop(api){
 const {icon,esc}=api,tabs=new Map();let baseline=null,libraryQuery='',libraryView='shelf',focusMetric='';
 try{libraryView=localStorage.getItem('clara-library-view')==='list'?'list':'shelf'}catch{}
 createPageScenes({icon,esc,snapshot:api.snapshot,scanVolume(source){tabs.set('storage','map');api.scanStorage(source)}});
 const selected=route=>tabs.get(route)||defaultTab(route);
 const assistant=createAssistant({...api,getSnapshot:api.snapshot,activeTab:selected});
 const button=(label,id,ico='arrow',extra='')=>{const loading=id==='refresh'&&api.snapshot().busy==='diagnose';return `<button class="btn btn-secondary" data-desktop="${id}" ${extra} ${loading?'disabled aria-busy="true"':''}>${icon(ico)}${loading?'A ler o Windows…':label}</button>`};
 const title=(heading,sub)=>`<div class="page-heading"><div><h1>${heading}</h1><p>${sub}</p></div></div>`;
 const gb=n=>n==null?'—':(n/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:1})+' GB';
 function pcPage(tab){
  return api.monitor.page();
 }
 function comparePage(){const current=api.snapshot().report,rows=[['CPU',r=>r.cpu?.loadPercent,v=>v==null?'—':Math.round(v)+'%'],['Memória em uso',r=>r.memory?r.memory.totalBytes-r.memory.freeBytes:null,gb]];
  return title('Diagnóstico','Compara duas leituras e mantém o contexto do que mudou.')+`<section class="comparison-sheet"><header><h2>Antes e depois.</h2>${button(baseline?'Substituir referência':'Guardar leitura como referência','baseline','file',current?'':'disabled')}</header><p>Guarda uma leitura, faz a alteração que decidires e volta a consultar o Windows. A comparação mostra diferenças, sem concluir por si só que o problema foi resolvido.</p><table class="data-table"><thead><tr><th>Recurso</th><th>Referência</th><th>Última leitura</th></tr></thead><tbody>${rows.map(([label,read,format])=>`<tr><td>${label}</td><td>${baseline?format(read(baseline)):'Por guardar'}</td><td>${current?format(read(current)):'Sem leitura'}</td></tr>`).join('')}</tbody></table><footer><span>${baseline?'Referência: '+new Date(baseline.capturedAt).toLocaleString('pt-PT'):'A referência fica apenas nesta sessão.'}</span>${button('Ler novamente','refresh','refresh')}</footer></section>`;
 }
 // Every tool behind one page, so the menu stays short.
 function toolsPage(){return title('Ferramentas','Para quando queres ir ao detalhe.')+`<div class="desk-tools">${tools.map((t,i)=>`<button type="button" data-desktop="open-tab" data-route="${t.route}" data-id="${t.tab}" style="--i:${i}"><span class="desk-tool-arc" aria-hidden="true"><svg viewBox="0 0 80 46"><path d="M8 40A32 32 0 0 1 72 40"/><path pathLength="100" d="M8 40A32 32 0 0 1 72 40"/></svg>${icon(t.icon)}</span><strong>${t.label}</strong><small>${t.text}</small></button>`).join('')}</div>`}
 function page(route){if(!api.isReal())return null;const tab=selected(route);if(route==='cleanup'&&tab==='home')return toolsPage();if(route==='apps')api.selectAppView(tab);if(route==='files')return api.care.filesPage(tab);if(route==='cleanup')return api.optimization(tab);if(route==='resources')return pcPage(tab);if(route==='storage')return api.storage(tab);if(route==='backups'&&tab==='history')return api.records();if(route==='diagnostics'&&tab==='boot')return api.boot.page();if(route==='diagnostics'&&tab==='plan')return api.symptoms.page();if(route==='diagnostics'&&tab==='drivers')return api.drivers.page();if(route==='diagnostics'&&tab==='comparison')return comparePage();return null}
 function filterLibrary(){const pending=selected('projects')==='pending',known=api.folders();let visible=0;document.querySelectorAll('.local-folder-shelf .shelf-project').forEach(el=>{const folder=known.find(f=>f.source===el.dataset.id),matches=(el.textContent+' '+(el.dataset.id||'')).toLocaleLowerCase('pt-PT').includes(libraryQuery.toLocaleLowerCase('pt-PT'));el.hidden=!matches||!!(pending&&folder?.backed);if(!el.hidden)visible++});const empty=document.querySelector('#library-empty');if(empty)empty.hidden=visible>0}
 function enhance(route){
  if(!api.isReal()){const toolbar=document.querySelector('#toolbar');toolbar.hidden=false;toolbar.classList.remove('workspace-titlebar');document.body.classList.remove('desktop-workspace','assistant-open');assistant.close();return}
  document.body.classList.add('desktop-workspace');document.body.dataset.page=route;
  const sidebar=document.querySelector('#sidebar');
  const here=sectionFor(route)?.route||route,sideLink=(id,label,ico)=>`<a class="nav-link ${here===id?'active':''}" href="#${id}" data-section="${id}" aria-label="${label}" ${here===id?'aria-current="page"':''}>${icon(ico)}<span class="nav-text">${label}</span></a>`;
  sidebar.innerHTML=`
   <a class="brand" href="#overview" aria-label="Clara — Visão geral"><span class="brand-orbit"><img class="clara-brand-image" src="assets/clara-handoff-mark.svg" alt=""></span><span class="desktop-brand-name">Clara</span></a>
   <nav class="desktop-navigation" aria-label="Principal">${workspaceSections.map(item=>sideLink(item.route,item.label,item.icon)).join('')}</nav>
   <div class="desktop-sidebar-actions"><button class="nav-link" data-desktop="assistant" aria-label="Abrir assistente">${icon('message')}<span class="nav-text">Assistente</span></button></div>
   <div class="desktop-global">${sideLink('history','Histórico','clock')}${sideLink('settings','Definições','settings')}
    <button class="sidebar-command" data-notch-action="toggle" aria-label="Ações rápidas">${icon('sliders')}<span class="nav-text">Ações rápidas</span></button>
    <div class="sidebar-context"><span>${icon('lock')}Ligação local</span><small>Windows</small></div>
   </div>`;
  const toolbar=document.querySelector('#toolbar');
  toolbar.hidden=false;
  toolbar.classList.add('workspace-titlebar');
  toolbar.innerHTML=`<div class="handoff-breadcrumb"><a href="#overview">Clara</a><span aria-hidden="true">/</span><strong>${esc(routeLabel(route))}</strong></div><div class="handoff-toolbar-actions"><button class="handoff-search" data-action="search" aria-label="Pesquisar ações" title="Pesquisar (Ctrl+K)">${icon('search')}</button><button class="btn btn-secondary" data-desktop="assistant">${icon('message')}Assistente</button></div>`;
  toolbar.setAttribute('aria-label','Barra de navegação');
  const section=sectionFor(route),tool=toolFor(route,selected(route)),heading=document.querySelector('.page-heading h1'),sub=document.querySelector('.page-heading p'),view=section?.tabs?.find(t=>t[0]===selected(route));
  if(tool&&heading){heading.textContent=tool.label;if(sub)sub.textContent=tool.text;heading.insertAdjacentHTML('beforebegin',`<button type="button" class="desk-back" data-desktop="open-tab" data-route="cleanup" data-id="home">${icon('chevron')}Ferramentas</button>`)}
  else if(view&&heading){heading.textContent=section.label;if(sub)sub.textContent=view[3]}
  if(section?.tabs){const nav=document.createElement('nav');nav.className='desktop-section-tabs';nav.setAttribute('aria-label','Vistas de '+section.label);nav.innerHTML=section.tabs.map(([id,label,to])=>`<button data-desktop="open-tab" data-route="${to}" data-id="${id}" aria-pressed="${selected(route)===id}">${label}</button>`).join('');document.querySelector('.page-heading')?.insertAdjacentElement('afterend',nav)}
  if(route==='projects'){const collection=document.querySelector('.atelier-collection');collection?.insertAdjacentHTML('beforebegin',`<div class="library-toolbar"><div class="input-wrap">${icon('search')}<input class="input" id="library-query" aria-label="Pesquisar pastas acompanhadas" placeholder="Encontrar uma pasta…" value="${esc(libraryQuery)}"></div><div class="library-view-switch" aria-label="Apresentação das pastas"><button data-desktop="library-view" data-id="shelf" aria-pressed="${libraryView==='shelf'}">${icon('folder')}Prateleira</button><button data-desktop="library-view" data-id="list" aria-pressed="${libraryView==='list'}">${icon('layers')}Lista</button></div><span>${api.folders().length} pastas acompanhadas</span></div>`);collection?.insertAdjacentHTML('beforeend',`<p id="library-empty" class="desktop-filter-note" hidden>Nenhuma pasta nesta seleção. Experimenta outro nome ou o separador Todas as pastas.</p>`);if(selected(route)==='pending')collection?.insertAdjacentHTML('beforeend','<p class="desktop-filter-note">Pastas sem uma cópia concluída nesta Clara. Os ficheiros podem ter mudado desde a última cópia.</p>');filterLibrary();const shelf=document.querySelector('.local-folder-shelf');if(shelf)shelf.dataset.view=libraryView}
  document.title=routeLabel(route)+' — Clara';assistant.refresh();
  if(route==='resources'&&focusMetric){
   const target=focusMetric==='processes'?document.querySelector('#live-process-query'):document.querySelector(`.live-performance .live-${focusMetric}`);
   focusMetric='';target?.focus({preventScroll:true});target?.scrollIntoView?.({block:'nearest'});
  }
 }
 // The menu opens the first page of a section, also when a tool is open.
 document.addEventListener('click',event=>{const link=event.target.closest('.nav-link[data-section]');if(link&&api.isReal()){tabs.delete(link.dataset.section);if(link.dataset.section==='cleanup')tabs.delete('diagnostics');if(api.getRoute()===link.dataset.section)api.render()}});
 document.addEventListener('click',event=>{const target=event.target.closest('[data-desktop]');if(!target)return;switch(target.dataset.desktop){case 'library-view':libraryView=target.dataset.id==='list'?'list':'shelf';try{localStorage.setItem('clara-library-view',libraryView)}catch{}api.render();document.querySelector(`[data-desktop="library-view"][data-id="${libraryView}"]`)?.focus({preventScroll:true});break;case 'tab':tabs.set(api.getRoute(),target.dataset.id);api.render();document.querySelector(`[data-desktop="tab"][data-id="${target.dataset.id}"]`)?.focus({preventScroll:true});break;case 'open-tab':tabs.set(target.dataset.route,target.dataset.id);if(api.getRoute()===target.dataset.route)api.render();else api.navigate(target.dataset.route);document.querySelector(`.desktop-section-tabs [data-id="${target.dataset.id}"]`)?.focus({preventScroll:true});break;case 'open-resources':openResources('processes');break;case 'open-metric':if(target.dataset.id==='disk')openTab('storage','map');else if(target.dataset.id==='uptime')openTab('diagnostics','boot');else openResources(target.dataset.id);break;case 'open-attention':if(target.dataset.id==='volumes')openTab('storage','list');else openTab('diagnostics','readings');break;case 'symptom-next':if(target.dataset.id==='slow'){tabs.set('resources','resources');api.navigate('resources')}else{tabs.set('diagnostics','boot');api.render();}break;case 'open-drivers':tabs.set('diagnostics','drivers');if(api.getRoute()==='diagnostics')api.render();else api.navigate('diagnostics');break;case 'history-profiles':openTab('cleanup','profiles');break;case 'history-installs':openTab('apps','saved');break;case 'usage-settings':openTab('apps','installed');break;case 'assistant-cases':assistant.openCases();break;case 'assistant-context':assistant.open(target.dataset.question);break;case 'assistant':assistant.toggle();break;case 'theme':api.toggleTheme(target);break;case 'refresh':api.diagnose(true);break;case 'baseline':{const r=api.snapshot().report;if(r){baseline=structuredClone(r);api.render()}break}case 'investigate':assistant.open({slow:'Ajuda-me a investigar a lentidão do PC a partir desta leitura.',space:'Ajuda-me a rever o espaço ocupado e as pastas por guardar.',error:'Quero investigar um erro numa aplicação. Que informação devo recolher?'}[target.dataset.id]);break}});
 document.addEventListener('input',event=>{if(event.target.id==='library-query'){libraryQuery=event.target.value;filterLibrary()}});
 function openTab(route,tab){tabs.set(route,tab);api.navigate(route)}
 function openResources(metric=''){api.monitor.chooseMetric(metric);focusMetric=metric;openTab('resources','resources')}
 function revealStorage(){tabs.set('storage','map')}
 function revealLibrary(){libraryQuery='';tabs.set('projects','all')}
 function revealProtection(){tabs.set('backups','copy')}
 return {page,enhance,revealLibrary,revealProtection,revealStorage,openResources};
}

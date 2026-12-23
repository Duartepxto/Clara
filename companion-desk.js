// Settings for what Clara does on her own: tray, widget, weekly check and new
// versions. Switches change at once; a new version is only installed on request.
import {createWidgetView,toneBehind,widgetItems,widgetSizes,widgetStyles} from './widget-view.js';
const rows=[
 ['tray','Ficar junto ao relógio','Fechar a janela não sai da Clara. Para sair, usa o ícone junto ao relógio.'],
 ['weekly','Verificação semanal','Vê quanto há para limpar e avisa se passar de 1 GB. Nunca apaga sozinha.'],
 ['openAtLogin','Abrir com o Windows','Começa escondida, só com o ícone e o widget.'],
 ['updates','Avisar de versões novas','Pergunta ao GitHub uma vez por dia. Não envia dados teus.']
];
export function createCompanionDesk({icon,esc,request,render,getRoute,notify}){
 let settings=null,update=null,asked=false,busy='',error='',timer=null;
 const draw=()=>{if(getRoute()==='settings')render()},size=n=>(n/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:0})+' MB';
 async function load(){try{[settings,update]=await Promise.all([request('/api/companion/status').then(v=>{reading={...v.reading,battery:reading?.battery};scene=v.scene;return v.settings}),request('/api/clara-update/status')]);if(update.job?.phase==='running')watch()}catch(e){error=e.message}draw()}
 function watch(){clearTimeout(timer);timer=setTimeout(async()=>{try{update=await request('/api/clara-update/status');const job=update.job,line=document.querySelector('[data-companion-progress]');if(job?.phase==='running'){if(line)line.textContent=`A descarregar: ${size(job.bytes)} de ${size(job.size)}`;watch()}else draw()}catch{draw()}},700)}
 // The preview is the widget itself, on the wallpaper of this PC.
 let view=null,host=null,reading=null,scene=null,polling=null,tone='';
 function preview(){
  const el=document.querySelector('[data-widget-preview]');if(!el||!settings)return;if(el!==host){host=el;view=createWidgetView(el.querySelector('div'))}
  const size=widgetSizes[settings.widgetSize];view.layout({style:settings.widgetStyle,size:settings.widgetSize,items:settings.widgetItems});const fit=Math.min(1,(el.clientWidth-32)/size.width);el.querySelector('.cw').style.scale=fit<1?String(fit):'';
  if(scene){const w=el.clientWidth,h=el.clientHeight,x=Math.max(0,(scene.width-w)/2),y=Math.max(0,(scene.height-h)*.35),spot={...scene,x:x+(w-size.width)/2,y:y+(h-size.height)/2};el.style.backgroundImage=scene.image?`url("${scene.image}")`:'';el.style.backgroundSize=`${scene.width}px ${scene.height}px`;el.style.backgroundPosition=`${-x}px ${-y}px`;view.place({...spot,tone});void toneBehind(spot,size).then(t=>{tone=t;if(host===el)view.place({...spot,tone:t})})}
  if(reading)view.paint(reading);
  clearTimeout(polling);polling=setTimeout(async()=>{if(getRoute()!=='settings'||document.hidden||!host?.isConnected)return;try{const v=await request('/api/companion/status');reading={...v.reading,battery:reading?.battery};view.paint(reading)}catch{}preview()},2500);
 }
 navigator.getBattery?.().then(b=>{const read=()=>{reading={...reading,battery:{level:Math.round(b.level*100),charging:b.charging}}};read();b.addEventListener('levelchange',read);b.addEventListener('chargingchange',read)}).catch(()=>{});
 const choice=(name,key,list)=>`<div class="widget-choice"><strong>${name}</strong><div class="clara-segments" role="group" aria-label="${name}">${list.map(([id,label])=>`<button type="button" data-companion="pick" data-key="${key}" data-id="${id}" aria-pressed="${settings[key]===id}">${label}</button>`).join('')}</div></div>`;
 function widgetPanel(){
  if(!settings)return '';queueMicrotask(()=>requestAnimationFrame(preview));const max=widgetSizes[settings.widgetSize].max,over=settings.widgetItems.length>max;
  return `<section class="overview-panel preference-panel widget-panel"><header class="overview-panel-header"><h2>Widget</h2><button type="button" class="clara-switch" role="switch" aria-checked="${settings.widget}" aria-label="Mostrar o widget no ambiente de trabalho" data-companion="switch" data-id="widget"></button></header><div class="widget-editor"><div class="widget-preview" data-widget-preview aria-hidden="true"><div></div></div><div class="widget-choices">${choice('Estilo','widgetStyle',widgetStyles)}<div class="widget-choice"><strong>Forma</strong><div class="widget-shapes" role="group" aria-label="Forma">${Object.entries(widgetSizes).map(([id,s])=>`<button type="button" data-companion="pick" data-key="widgetSize" data-id="${id}" aria-pressed="${settings.widgetSize===id}"><i style="width:${s.width/9}px;height:${s.height/9}px"></i>${s.label}</button>`).join('')}</div></div><div class="widget-choice"><strong>Mostrar</strong><div class="widget-chips">${widgetItems.map(([id,label])=>{const at=settings.widgetItems.indexOf(id);return `<button type="button" data-companion="item" data-id="${id}" aria-pressed="${at>=0}" ${at>=max?'data-over="true"':''}>${label}</button>`}).join('')}</div></div><p>${over?`Nesta forma cabem ${max}. No quadrado grande cabem todos.`:'Fica no ambiente de trabalho, atrás das janelas. Arrasta para mover e usa o botão direito para mudar.'}</p></div></div></section>`;
 }
 function settingsPanel(){
  if(!asked){asked=true;queueMicrotask(load)}
  if(!window.claraDesktop)return '';
  return widgetPanel()+`<section class="overview-panel preference-panel"><header class="overview-panel-header"><h2>Em segundo plano</h2></header>${rows.map(([id,title,text])=>`<div class="preference-row"><div><strong>${title}</strong><p>${text}${id==='weekly'&&settings?.lastCheck?` Última: ${new Date(settings.lastCheck).toLocaleDateString('pt-PT',{day:'numeric',month:'long'})}.`:''}</p></div><button type="button" class="clara-switch" role="switch" aria-checked="${Boolean(settings?.[id])}" aria-label="${title}" data-companion="switch" data-id="${id}" ${settings?'':'disabled'}></button></div>`).join('')}</section>`;
 }
 function versionRow(){
  if(!window.claraDesktop)return '';
  const r=update?.release,job=update?.job;let text='A Clara vem do GitHub.',act=`<button type="button" class="btn btn-secondary" data-companion="check" ${busy?'disabled':''}>${icon('refresh')}${busy==='check'?'A procurar…':'Procurar versão nova'}</button>`;
  if(r&&!r.newer)text='Tens a versão mais recente.';
  if(r?.newer){text=update.portable?`Saiu a versão ${esc(r.version)}. Na versão portátil, descarrega o ficheiro novo no GitHub.`:`Saiu a versão ${esc(r.version)}.`;if(!update.portable&&r.installable)act=`<button type="button" class="btn btn-primary" data-companion="install" ${busy?'disabled':''}>${icon('download')}Atualizar a Clara</button>`}
  if(job?.phase==='running'){text=`A descarregar: ${size(job.bytes)} de ${size(job.size)}`;act=''}
  if(job?.phase==='ready'){text='A instalar. A Clara vai fechar e voltar a abrir.';act=''}
  return `<div class="preference-row"><div><strong>Versão ${esc(update?.current||'…')}</strong><p data-companion-progress>${text}</p>${job?.error||error?`<p class="care-error" role="alert">${esc(job?.error||error)}</p>`:''}</div>${act}</div>`;
 }
 document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-companion]');if(!t||busy)return;error='';
  try{
   if(t.dataset.companion==='switch'){const on=t.getAttribute('aria-checked')!=='true';t.setAttribute('aria-checked',String(on));busy='switch';settings=(await request('/api/companion/set',{key:t.dataset.id,value:on})).settings}
   if(t.dataset.companion==='pick'){busy='pick';settings=(await request('/api/companion/set',{key:t.dataset.key,value:t.dataset.id})).settings}
   if(t.dataset.companion==='item'){const id=t.dataset.id,list=settings.widgetItems,next=list.includes(id)?list.filter(i=>i!==id):[...list,id];if(!next.length)return notify?.('Deixa pelo menos uma coisa no widget.');busy='pick';settings=(await request('/api/companion/set',{key:'widgetItems',value:next})).settings}
   if(t.dataset.companion==='check'){busy='check';draw();update=await request('/api/clara-update/check',{})}
   if(t.dataset.companion==='install'){busy='install';const v=await request('/api/clara-update/start',{});if(!v.cancelled){update=v;watch()}}
  }catch(err){error=err.message;notify?.(err.message);if(t.dataset.companion==='switch')asked=false}finally{const kind=busy;busy='';if(kind&&kind!=='switch'||error){draw();if(kind==='pick')document.querySelector(`[data-companion="${t.dataset.companion}"][data-id="${t.dataset.id}"]`)?.focus({preventScroll:true})}}
 });
 // The tray menu and the widget can change the same settings.
 window.addEventListener('focus',()=>{if(asked&&getRoute()==='settings'&&!busy)void load()});
 return {settingsPanel,versionRow};
}

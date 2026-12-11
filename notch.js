// Clara Pulse: contextual PC controls and a persistent operation surface.
export function createNotch(api){
  const {icon,esc}=api,root=document.querySelector('#clara-notch');
  let opened=false,hidden=false,task=null,lastAnnouncement='',dismissTimer=null;
  function dismissLater(){clearTimeout(dismissTimer);if(!task||task.phase==='running'||opened)return;const id=task.id;dismissTimer=setTimeout(()=>{if(task?.id!==id||opened||task.phase==='running')return;if(root.contains(document.activeElement)){dismissLater();return}hidden=true;root.hidden=true},task.phase==='error'?8000:4000)}
  const format=n=>n.toLocaleString('pt-PT',{maximumFractionDigits:1});
  const pending=()=>api.getState().projects.filter(p=>!p.backed);
  const bars=(value,type)=>`<span class="pulse-bars ${type}" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i class="${i<Math.round(value*18)?'filled':''}"></i>`).join('')}</span>`;
  const glyph=`<span class="pulse-glyph" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`;
  root.innerHTML=`<div class="notch-shell"><button id="notch-trigger" class="notch-trigger" data-notch-action="toggle" aria-expanded="false" aria-controls="notch-panel">${glyph}<span class="pulse-compact-title"></span><span class="pulse-compact-detail"></span><span class="pulse-compact-status"></span><span class="pulse-caret">${icon('down')}</span></button><div class="pulse-reveal"><section id="notch-panel" class="notch-panel" aria-label="Controlo rápido do PC" aria-hidden="true" inert><div id="notch-body"></div><div class="pulse-footer"><button data-notch-action="commands">${icon('search')}Todas as ações<kbd>Ctrl K</kbd></button><span>Dados de exemplo</span></div></section></div></div><span id="notch-announcement" class="sr-only" role="status" aria-live="polite"></span>`;
  const $=selector=>root.querySelector(selector);
  function setOpen(value,returnFocus=false){clearTimeout(dismissTimer);opened=value;root.classList.toggle('is-open',value);root.hidden=hidden||(!value&&!task);$('#notch-trigger').setAttribute('aria-expanded',String(value));$('#notch-panel').setAttribute('aria-hidden',String(!value));$('#notch-panel').inert=!value;if(value)renderBody();refreshCompact();if(!value)dismissLater();if(returnFocus)(root.hidden?document.querySelector('.sidebar-command'):$('#notch-trigger'))?.focus({preventScroll:true});}
  function refreshCompact(){
    const running=task?.phase==='running',phase=task?.phase,live=api.getLocal?.();
    $('.pulse-footer>span').textContent=live?.real?'No teu computador':'Dados de exemplo';
    root.dataset.task=phase||'idle';
    $('.pulse-compact-title').textContent=opened?'Controlo rápido':running?(task.icon==='shield'?'A guardar os teus projetos':task.kind==='review'?'A rever a limpeza':task.kind==='cleanup'?'A libertar espaço':task.kind==='restore'?'A repor o teu ambiente':(task.kind==='app'||task.kind==='install')?task.title:'A analisar '+(task.source||'o disco')):phase==='complete'?(task.kind==='scan'?(task.partial?'Leitura parcial':'Análise concluída'):task.verification==='quick'?'Conteúdo por verificar':'Tudo tratado'):phase==='cancelled'?'Operação cancelada':phase==='error'?'Precisa de atenção':live?.real?(live.report?'Leitura local':'O meu PC'):'PC tranquilo';
    $('.pulse-compact-detail').textContent=running?(task.indeterminate?(task.processed||0)+' itens':task.pct+'%'):phase==='complete'?(task.verification==='quick'?'Comparada':'Concluído'):phase==='cancelled'?(task.real&&task.kind==='backup'?'Cópia parcial':task.kind==='install'?'Lote interrompido':'Sem alterações'):phase==='error'?'Rever':live?.real?(live.report?.cpu?.loadPercent==null?'Por verificar':'CPU '+Math.round(live.report.cpu.loadPercent)+'%'):'CPU 18%';
    $('.pulse-compact-status').innerHTML=running?`<span class="pulse-mini-progress" style="--progress:${task.pct}%"></span>`:icon(phase==='complete'?'check':phase==='error'?'info':'cpu');
    root.style.setProperty('--pulse-progress',`${task?.pct ?? 0}%`);
    root.classList.toggle('pulse-indeterminate',Boolean(running&&task.indeterminate));
    $('#notch-trigger').setAttribute('aria-label',`${opened?'Recolher':'Abrir'} controlo rápido. ${$('.pulse-compact-title').textContent}. ${$('.pulse-compact-detail').textContent}`);
  }
  function realIdleBody(live){const r=live.report,gb=n=>n==null?'—':format(n/1024**3),memory=r?.memory,volume=r?.volumes?.[0];return `<div class="pulse-heading"><h2>Controlo rápido</h2></div><div class="pulse-resources"><button data-notch-action="metric" data-id="cpu"><span>${icon('cpu')}Processador<strong>${r?.cpu?.loadPercent==null?'—':Math.round(r.cpu.loadPercent)+'<small>%</small>'}</strong></span>${bars((r?.cpu?.loadPercent||0)/100,'cpu')}<small>Leitura pontual</small></button><button data-notch-action="metric" data-id="memory"><span>${icon('memory')}Memória<strong>${memory?gb(memory.totalBytes-memory.freeBytes):'—'}<small> GB</small></strong></span>${bars(memory?1-memory.freeBytes/memory.totalBytes:0,'memory')}<small>${memory?gb(memory.totalBytes)+' GB no total':'Ainda por ler'}</small></button><button data-notch-action="result" data-id="storage"><span>${icon('disk')}${volume?esc(volume.drive):'Disco'}<strong>${volume?gb(volume.freeBytes):'—'}<small> GB</small></strong></span>${bars(volume?.totalBytes>0?1-volume.freeBytes/volume.totalBytes:0,'disk')}<small>Espaço livre</small></button></div><div class="pulse-backup"><span class="pulse-backup-object">${icon('sliders')}</span><div><strong>Rever este PC</strong><p>Consulta o espaço, os temporários e o arranque.</p></div><button class="pulse-primary" data-notch-action="route" data-id="cleanup">Otimizar${icon('arrow')}</button></div><div class="pulse-shortcuts"><button data-notch-action="run" data-id="scan"><span>${icon('activity')}</span>Diagnóstico</button><button data-notch-action="route" data-id="apps"><span>${icon('grid')}</span>Aplicações</button><button data-notch-action="route" data-id="settings"><span>${icon('sliders')}</span>A tua Clara</button></div>`}
  function idleBody(){const live=api.getLocal?.();if(live?.real)return realIdleBody(live);const items=pending(),total=items.reduce((sum,p)=>sum+p.size,0);return `<div class="pulse-heading"><h2>O teu PC, agora.</h2><button data-notch-action="route" data-id="activity" aria-label="Abrir atividade">${icon('arrow')}</button></div><div class="pulse-resources"><button data-notch-action="metric" data-id="cpu"><span>${icon('cpu')}Processador<strong>18<small>%</small></strong></span>${bars(.18,'cpu')}<small>12 núcleos</small></button><button data-notch-action="metric" data-id="memory"><span>${icon('memory')}Memória<strong>10,4<small> GB</small></strong></span>${bars(10.4/32,'memory')}<small>32 GB no total</small></button><button data-notch-action="route" data-id="storage"><span>${icon('disk')}SSD<strong>412<small> GB</small></strong></span>${bars(.412,'disk')}<small>588 GB livres</small></button></div><div class="pulse-backup"><span class="pulse-backup-object">${icon('shield')}<i>${items.length||icon('check')}</i></span><div><strong>${items.length?`${format(total)} GB por proteger`:'Tudo guardado.'}</strong><p>${items.length?`${items.length} projetos sem cópia verificada.`:'Projetos com cópia verificada.'}</p></div><button class="pulse-primary" data-notch-action="run" data-id="backup" aria-label="${items.length?'Guardar projetos no HDD':'Verificar cópias no HDD'}">${items.length?'Guardar':'Verificar'}${icon('arrow')}</button></div><div class="pulse-shortcuts"><button data-notch-action="run" data-id="scan"><span>${icon('disk')}</span>Analisar disco</button><button data-notch-action="route" data-id="cleanup"><span>${icon('clean')}</span>Rever limpeza</button><button data-notch-action="route" data-id="restore"><span>${icon('restore')}</span>Reinstalar</button></div>`}
  function taskBody(){
    if(task.real)return realTaskBody();
    const type=task.kind||'operation';
    const running=task.phase==='running',finished=task.phase==='complete',cancelled=task.phase==='cancelled',verified=type==='backup'&&task.verification==='hash',unverified=type==='backup'&&task.verification!=='hash';
    const from=task.source||'O teu PC',to=task.destination||'Resultado';
    const title=finished?(verified?'Cópia verificada.':unverified?'Cópia criada. Falta verificar.':'Operação concluída.'):cancelled?'Operação cancelada.':task.phase==='error'?'Há um passo por concluir.':type==='backup'?'A guardar os teus projetos.':type==='restore'?'O teu ambiente está a voltar.':type==='cleanup'?'Mais espaço para o que vem.':type==='review'?'A rever a limpeza.':(type==='app'||type==='install')?task.title:'A conhecer o teu espaço.';
    return `<div class="pulse-task-heading"><h2>${esc(title)}</h2><p>${esc(task.sub)}</p></div><div class="pulse-transfer ${running?'is-running':''}"><div class="pulse-device"><span>${icon(type==='restore'||type==='app'?'grid':'disk')}</span><strong>${esc(from)}</strong><small>Origem</small></div><div class="pulse-transfer-path" aria-hidden="true"><i></i><i></i><i></i><span>${icon(finished?'check':cancelled?'pause':task.phase==='error'?'info':type==='backup'?'shield':'search')}</span><i></i><i></i><i></i></div><div class="pulse-device destination"><span>${icon(type==='backup'?'disk':type==='restore'?'monitor':type==='cleanup'?'clean':'folder')}</span><strong>${esc(to)}</strong><small>${finished?(verified?'Verificado':unverified?'Por verificar':'Concluído'):type==='backup'?'Destino':'Resultado'}</small></div></div><div class="pulse-task-progress" role="progressbar" aria-label="${task.real?esc(task.title):'Progresso da simulação'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${task.pct}"><i id="pulse-progress-fill"></i></div><div class="pulse-progress-label"><span id="pulse-phase"></span><strong id="pulse-percentage"></strong></div><div class="pulse-task-actions"><p>${running?'Podes continuar a usar a Clara.':finished?(unverified?'Tamanho e data comparados. Conteúdo por verificar.':task.real?(type==='backup'?'Manifesto SHA-256 guardado no destino.':type==='install'?'Consulta o resultado de cada instalação em As minhas apps.':'Leitura de metadados concluída. Nenhum ficheiro alterado.'):'Registado no histórico da demonstração.'):cancelled?(task.real&&type==='backup'?'Originais preservados. O destino pode conter uma cópia parcial.':type==='install'?'As instalações já efetuadas mantêm-se.':'Não foram aplicadas alterações.'):task.real?esc(task.error||(type==='install'?'Revê os detalhes em As minhas apps.':'Revê os detalhes da operação.')):'Volta às ações para tentar novamente.'}</p><button class="pulse-task-button" data-notch-action="${running?'cancel':'done'}">${running?(type==='install'?'Parar após a aplicação atual':'Cancelar'):'Fechar resumo'}</button></div>`;
  }
  function realTaskBody(){
    const running=task.phase==='running';
    const result={scan:'storage',install:'apps',backup:'history'}[task.kind];
    const stop=task.kind==='install'?'Parar após a aplicação atual':'Cancelar';
    return `<div class="pulse-live-task">
      <header class="pulse-live-heading"><span class="pulse-live-icon" aria-hidden="true">${icon(task.icon)}</span><div><h2>${esc(task.title)}</h2><p data-pulse-task-detail>${esc(task.sub||'')}</p></div></header>
      ${task.source?`<p class="pulse-live-source">${esc(task.source)}</p>`:''}
      <div class="pulse-task-progress" role="progressbar" aria-label="${esc(task.title)}" aria-valuemin="0" aria-valuemax="100"><i id="pulse-progress-fill"></i></div>
      <div class="pulse-progress-label"><span id="pulse-phase"></span><strong id="pulse-percentage"></strong></div>
      ${task.error?`<p class="pulse-live-source">${esc(task.error)}</p>`:''}
      <div class="pulse-live-actions">${running?`<button class="pulse-task-button" data-notch-action="cancel">${stop}</button>`:`<button class="pulse-task-button" data-notch-action="done">Fechar resumo</button>${result?`<button class="pulse-primary" data-notch-action="result" data-id="${result}">Ver detalhes${icon('arrow')}</button>`:''}`}</div>
    </div>`;
  }
  function renderBody(){
    const body=$('#notch-body'),focused=body.contains(document.activeElement),action=document.activeElement?.dataset?.notchAction;
    body.innerHTML=task?taskBody():idleBody();if(task)updateProgress();
    if(focused)(body.querySelector(`[data-notch-action="${action}"]`)||body.querySelector('button'))?.focus({preventScroll:true});
  }
  function updateProgress(){
    if(!task||!$('#pulse-progress-fill'))return;
    $('#pulse-progress-fill').style.transform=`scaleX(${task.pct/100})`;
    $('.pulse-task-progress').setAttribute('aria-valuenow',String(task.pct));if(task.indeterminate)document.querySelector('.pulse-task-progress')?.removeAttribute('aria-valuenow');document.querySelector('.pulse-task-progress')?.classList.toggle('indeterminate',!!task.indeterminate);
    const phase=task.phase==='complete'?(task.partial?'Leitura parcial':task.verification==='hash'?'Conteúdo verificado':task.verification==='quick'?'Conteúdo por verificar':'Concluído'):task.phase==='cancelled'?'Interrompido':task.phase==='error'?'Por concluir':task.real?(task.stage||'Em curso'):task.pct<25?'A preparar os itens':task.pct<75?(task.icon==='shield'?'A copiar os projetos':'A processar os itens'):'A verificar o resultado';
    $('#pulse-phase').textContent=phase;$('#pulse-percentage').textContent=task.indeterminate?'Em curso':task.pct+'%';
    const detail=$('[data-pulse-task-detail]');
    if(detail&&detail.textContent!==(task.sub||''))detail.textContent=task.sub||'';
    if(lastAnnouncement!==phase){lastAnnouncement=phase;$('#notch-announcement').textContent=task.title+'. '+phase;}
  }
  window.addEventListener('clara:task',e=>{
    const next=e.detail,newTask=!task||task.id!==next.id,changed=newTask||task.phase!==next.phase;task={...next};
    if(newTask){hidden=false;root.hidden=false;setOpen(false)}else if(changed&&opened)renderBody();else if(opened)updateProgress();refreshCompact();
    if(!opened&&changed){$('#notch-announcement').textContent=task.phase==='complete'?'Operação concluída.':task.phase==='cancelled'?'Operação cancelada.':task.phase==='error'?'A operação precisa de atenção.':'';}if(changed)dismissLater();
  });
  window.addEventListener('clara:commands-open',()=>setOpen(false));
  document.addEventListener('click',e=>{if(opened&&!root.contains(e.target)&&!e.target.closest('[data-notch-action]'))setOpen(false)},true);
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-notch-action]');if(!button)return;
    switch(button.dataset.notchAction){
      case 'toggle':hidden=false;root.hidden=false;setOpen(!opened);break;
      case 'collapse':setOpen(false,true);break;
      case 'commands':setOpen(false);api.openCommands();break;
      case 'cancel':if(task?.phase==='running')api.cancelJob(task);break;
      case 'done':clearTimeout(dismissTimer);task=null;setOpen(false,true);break;
      case 'metric':setOpen(false);api.openActivity(button.dataset.id);break;
      case 'route':setOpen(false);api.navigate(button.dataset.id);break;
      case 'result':setOpen(false);api.openResult(button.dataset.id);break;
      case 'run':if(button.dataset.id==='scan')api.quickScan();if(button.dataset.id==='backup')api.quickBackup();break;
    }
  });
  document.addEventListener('keydown',e=>{
    if(document.body.classList.contains('assistant-open'))return;
    if(e.ctrlKey&&e.altKey&&e.key.toLowerCase()==='p'){e.preventDefault();hidden=!hidden;root.hidden=hidden;if(hidden){setOpen(false);document.querySelector('#main')?.focus({preventScroll:true})}else setOpen(true);}
    if(e.key==='Escape'&&opened){e.preventDefault();setOpen(false,true);}
  });
  root.hidden=true;renderBody();refreshCompact();
  return {refresh(){refreshCompact();if(opened&&!task)renderBody()},reset(){clearTimeout(dismissTimer);task=null;hidden=false;root.hidden=false;lastAnnouncement='';$('#notch-announcement').textContent='';setOpen(false);refreshCompact()}};
}

// Shared by the local view and fixture tests; no score or fabricated health verdict.
export function optimizationFindings(snapshot){
 const report=snapshot?.report,temporary=snapshot?.temporary,findings=[];
 const volumes=(report?.volumes||[]).filter(v=>v.totalBytes>0&&Number.isFinite(v.freeBytes));
 const low=volumes.filter(v=>v.freeBytes/v.totalBytes<.1);
 findings.push({id:'space',icon:'disk',title:low.length?'Há volumes com pouco espaço':'Espaço nos volumes',state:!volumes.length?'unknown':low.length?'attention':'read',value:volumes.length?low.length:null,detail:!volumes.length?'Capacidade por consultar.':low.length?low.map(v=>v.drive).join(', ')+' com menos de 10% livre.':'Nenhum volume lido está abaixo de 10% livre.',action:'storage',label:'Rever armazenamento'});
 const memory=report?.memory,pressure=memory?.totalBytes>0&&Number.isFinite(memory.freeBytes)?1-memory.freeBytes/memory.totalBytes:null;
 findings.push({id:'memory',icon:'memory',title:pressure!==null&&pressure>=.9?'Memória com utilização elevada':'Memória nesta leitura',state:pressure===null?'unknown':pressure>=.9?'attention':'read',value:pressure===null?null:Math.round(pressure*100),detail:pressure===null?'Sem leitura de memória.':Math.round(pressure*100)+'% em uso. Repete a leitura em repouso para comparar.',action:'resources',label:'Rever processos'});
 const entries=snapshot?.startup?.items;
 findings.push({id:'startup',icon:'rocket',title:'O que começa com o Windows',state:entries?'read':'unknown',detail:entries?entries.length+' entradas reportadas. A quantidade não mede o impacto no arranque.':'Entradas de arranque por consultar.',action:'startup',label:'Rever arranque'});
 findings.push({id:'temporary',icon:'clean',title:'Temporários para rever',state:temporary?.available?'read':'unknown',detail:temporary?.available?temporary.candidateFiles+' ficheiros sem alterações há sete dias'+(temporary.partial?' · análise parcial.':'.'):'A pasta temporária não foi lida.',action:'temporary',label:'Rever temporários'});
 return findings;
}

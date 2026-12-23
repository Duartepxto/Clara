// Desktop information architecture. Stable routes keep saved links usable: one
// entry in the menu can gather tabs that live on different routes.
export const workspaceSections = [
 {route:'overview',label:'Visão geral',icon:'home'},
 {route:'care',label:'Otimizar tudo',icon:'bolt'},
 {route:'clean',label:'Limpeza',icon:'clean'},
 {route:'storage',label:'Disco',icon:'disk',tabs:[['map','Mapa','storage','Vê o que ocupa cada pasta. Escolhe um disco para começar.'],['large','Os maiores','files','Ficheiros com mais de 100 MB nas tuas pastas pessoais.'],['duplicates','Repetidos','files','Cópias exatas do mesmo ficheiro nas tuas pastas pessoais.'],['list','Volumes','storage','Capacidade e espaço livre de cada disco.']]},
 {route:'apps',label:'Apps',icon:'grid',tabs:[['installed','Instaladas','apps','O que tens no PC. Escolhe uma app para a ver ou desinstalar.'],['updates','Atualizações','updates','Versões novas das apps que tens, através do WinGet.'],['saved','Guardadas','apps','A lista do que queres levar para a próxima instalação.'],['review','Pastas soltas','apps','Pastas de apps que não correspondem a nada instalado.']]},
 {route:'resources',label:'Recursos',icon:'activity'},
 {route:'cleanup',label:'Ferramentas',icon:'sliders',also:['diagnostics']}
];
// Each tool is one page behind «Ferramentas». Order is by how often it helps.
export const tools = [
 {route:'cleanup',tab:'resources',label:'Arranque',icon:'rocket',text:'Escolhe o que abre com o Windows.'},
 {route:'cleanup',tab:'profiles',label:'Perfis',icon:'bolt',text:'Jogar, trabalhar ou poupar bateria.'},
 {route:'diagnostics',tab:'plan',label:'Investigar um problema',icon:'search',text:'Diz o que se passa e vê o que o Windows registou.'},
 {route:'diagnostics',tab:'boot',label:'Arranque e estabilidade',icon:'activity',text:'Quanto demora a ligar e o que falhou.'},
 {route:'diagnostics',tab:'drivers',label:'Drivers',icon:'cpu',text:'Versões instaladas e dispositivos com erro.'},
 {route:'diagnostics',tab:'readings',label:'Leituras',icon:'file',text:'O que o Windows reporta, ponto por ponto.'},
 {route:'diagnostics',tab:'comparison',label:'Antes e depois',icon:'layers',text:'Compara o PC antes e depois de uma mudança.'},
 {route:'cleanup',tab:'tools',label:'Definições do Windows',icon:'settings',text:'Atalhos para as páginas certas do Windows.'}
];
export const sectionFor = route => workspaceSections.find(item=>item.route===route||item.also?.includes(route)||item.tabs?.some(t=>t[2]===route));
export const toolFor = (route,tab) => tools.find(t=>t.route===route&&t.tab===tab);
export const defaultTab = route => route==='cleanup'?'home':route==='diagnostics'?'plan':sectionFor(route)?.tabs?.find(t=>t[2]===route)?.[0];
export const routeLabel = route => sectionFor(route)?.label || ({history:'Histórico',settings:'Definições'}[route]) || 'PC';

/** @typedef {{phase:'idle'|'running'|'complete'|'cancelled'|'error',pct:number,source?:string,target?:string}} Operation */
/** @typedef {{source:string,name:string,type:string,backed:boolean}} TrackedFolder */
// Diagnostic snapshots and operations remain owned by local.js.
// Demo adapters never feed native measurements or verification state.

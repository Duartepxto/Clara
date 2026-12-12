// Desktop information architecture. Stable routes keep saved links usable.
export const workspaceSections = [
 {route:'overview',label:'Visão geral',icon:'home'},
 {route:'care',label:'Otimizar tudo',icon:'bolt'},
 {route:'resources',label:'Recursos',icon:'activity',tabs:[['resources','Desempenho'],['startup','Arranque']]},
 {route:'storage',label:'Armazenamento',icon:'disk',tabs:[['map','Mapa de espaço'],['radial','Órbita'],['list','Volumes']]},
 {route:'apps',label:'As minhas apps',icon:'grid'},
 {route:'cleanup',label:'Ferramentas',icon:'sliders',tabs:[['review','Revisão'],['profiles','Perfis'],['temporary','Temporários'],['resources','Recursos e arranque'],['tools','Controlos do Windows']]},
 {route:'diagnostics',label:'Diagnóstico',icon:'activity',tabs:[['plan','Investigar'],['drivers','Drivers'],['boot','Arranque e estabilidade'],['readings','Leituras'],['comparison','Comparar']]}
];
export const sectionFor = route => workspaceSections.find(item=>item.route===route);
export const routeLabel = route => sectionFor(route)?.label || ({history:'Histórico',settings:'Definições'}[route]) || 'PC';

/** @typedef {{phase:'idle'|'running'|'complete'|'cancelled'|'error',pct:number,source?:string,target?:string}} Operation */
/** @typedef {{source:string,name:string,type:string,backed:boolean}} TrackedFolder */
// Diagnostic snapshots and operations remain owned by local.js.
// Demo adapters never feed native measurements or verification state.

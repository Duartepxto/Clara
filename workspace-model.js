// Desktop information architecture. Stable routes keep saved links usable.
export const workspaceSections = [
 {route:'overview',label:'Visão geral',icon:'monitor',tabs:[['summary','Resumo'],['resources','Recursos'],['startup','Arranque']]},
 {route:'storage',label:'Armazenamento',icon:'disk',tabs:[['map','Mapa de espaço'],['radial','Órbita'],['list','Volumes']]},
 {route:'apps',label:'As minhas apps',icon:'grid'},
 {route:'cleanup',label:'Otimizar',icon:'sliders',tabs:[['review','Revisão'],['profiles','Perfis'],['temporary','Temporários'],['resources','Recursos e arranque'],['tools','Controlos do Windows']]},
 {route:'diagnostics',label:'Diagnóstico',icon:'activity',tabs:[['plan','Investigar'],['drivers','Drivers'],['boot','Arranque e estabilidade'],['readings','Leituras'],['comparison','Comparar']]}
];
export const sectionFor = route => workspaceSections.find(item=>item.route===route);
export const routeLabel = route => sectionFor(route)?.label || ({history:'Histórico',settings:'Definições'}[route]) || 'PC';

/** @typedef {{phase:'idle'|'running'|'complete'|'cancelled'|'error',pct:number,source?:string,target?:string}} Operation */
/** @typedef {{source:string,name:string,type:string,backed:boolean}} TrackedFolder */
// Diagnostic snapshots, reviewed copy plans and operations remain owned by local.js.
// Demo adapters never feed native measurements or verification state.
export function snapshotContext(snapshot,route){
 const report=snapshot.report;
 return {area:routeLabel(route),capturedAt:report?.capturedAt||null,
  computer:report?{os:report.os?.name,cpuPercent:report.cpu?.loadPercent,memory:report.memory,volumes:report.volumes}:null,
  folder:snapshot.selectedFolder||null,verifiedCopies:snapshot.verified||0};
}

const DAY=86400000;
export const SAMPLE_INTERVAL=60_000;
export const HISTORY_DAYS=90;
export const REVIEW_DAYS=7;
export const MIN_READS=15;
export const REVIEW_WINDOW=30;

const dateKey=stamp=>new Date(stamp).toISOString().slice(0,10);
const pathKey=value=>typeof value==='string'?value.replaceAll('/','\\').replace(/\\+$/,'').toLowerCase():'';
const key=app=>[app.publisher,app.name,pathKey(app.location)].map(value=>String(value??'').trim().toLowerCase()).join('\u001f');

export function uniqueAppLocations(apps){
 const counts=new Map();
 for(const app of apps){const location=pathKey(app.location);counts.set(location,(counts.get(location)||0)+1);}
 return apps.flatMap(app=>{
  const location=pathKey(app.location);
  if(!/^[a-z]:\\[^\\]+\\[^\\]+/.test(location)||/^[a-z]:\\windows(?:\\|$)/.test(location)||counts.get(location)!==1||[...counts.keys()].some(other=>other.startsWith(location+'\\')))return [];
  return [{key:key(app),location}];
 }).sort((a,b)=>b.location.length-a.location.length);
}

export function observePaths(locations,paths){
 const observed=new Set();
 for(const raw of paths){
  const process=pathKey(raw);
  const mostSpecific=locations.find(app=>process.startsWith(app.location+'\\'));
  if(mostSpecific)observed.add(mostSpecific.key);
 }
 return observed;
}

export function recordUsage(days,locations,paths,stamp){
 if(!Number.isFinite(stamp)||!Array.isArray(paths)||!paths.length)return days;
 const day=dateKey(stamp);
 const retained=days.filter(row=>row.day>=dateKey(stamp-(HISTORY_DAYS-1)*DAY));
 let row=retained.find(item=>item.day===day);
 if(!row){row={day,reads:0,apps:{}};retained.push(row);}
 row.reads++;
 const seen=observePaths(locations,paths);
 for(const app of locations){
  if(!Object.hasOwn(row.apps,app.key))row.apps[app.key]={reads:0,lastSeen:null};
  row.apps[app.key].reads++;
  if(seen.has(app.key))row.apps[app.key].lastSeen=new Date(stamp).toISOString();
 }
 return retained;
}

export function summarizeUsage(apps,days,stamp){
 const locations=new Set(uniqueAppLocations(apps).map(app=>app.key));
 const today=dateKey(stamp),cutoff=dateKey(stamp-(REVIEW_WINDOW-1)*DAY),retention=dateKey(stamp-(HISTORY_DAYS-1)*DAY);
 return apps.map(app=>{
  const id=key(app),observable=locations.has(id);
  if(!observable)return {observable:false,reads:0,days:0,lastSeen:null,review:false};
  let covered=0,reads=0,lastSeen=null;
  for(const entry of days){
   if(entry.day<retention||entry.day>today||!Object.hasOwn(entry.apps,id))continue;
   const observed=entry.apps[id];
   if(entry.day>=cutoff){covered++;reads+=observed.reads;}
   if(observed.lastSeen&&(!lastSeen||observed.lastSeen>lastSeen))lastSeen=observed.lastSeen;
  }
  return {observable:true,reads,days:covered,lastSeen,review:covered>=REVIEW_DAYS&&reads>=MIN_READS&&(!lastSeen||lastSeen.slice(0,10)<cutoff)};
 });
}

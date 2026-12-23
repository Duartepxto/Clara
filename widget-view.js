// The desktop widget, shared by its own window and by the preview in Definições.
// Quiet on purpose: rings, numbers and nothing to press.
const icons={
 cpu:'M8 7h8a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM10 10h4v4h-4ZM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
 memory:'M4 7h16a1 1 0 0 1 1 1v8H3V8a1 1 0 0 1 1-1ZM7 10v3M12 10v3M17 10v3M6 16v3M10 16v3M14 16v3M18 16v3',
 disk:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 15h18M7 18h.01M11 18h.01',
 gpu:'M3 3h18v13H3zM8 21h8M12 16v5',network:'M8 4v15m-4-4 4 4 4-4M16 20V5m-4 4 4-4 4 4',
 battery:'M4 8h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM22 11v2',charging:'m13 2-9 12h7l-1 8 10-13h-8Z',
 clock:'M12 8v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',uptime:'M12 3v9M7 6a8 8 0 1 0 10 0',clean:'m14 3 7 7-9 11H4l-2-5ZM8 10l7 7M2 21h20'
};
export const widgetItems=[['cpu','CPU'],['memory','Memória'],['disk','Disco'],['gpu','GPU'],['network','Rede'],['battery','Bateria'],['clock','Hora'],['uptime','Tempo ligado'],['clean','Para limpar']];
export const widgetSizes={small:{label:'Quadrado',width:158,height:158,max:4},medium:{label:'Retângulo',width:330,height:158,max:4},wide:{label:'Extra largo',width:502,height:158,max:6},tall:{label:'Vertical',width:158,height:330,max:5},large:{label:'Quadrado grande',width:330,height:330,max:9}};
export const widgetStyles=[['glass','Vidro líquido'],['light','Claro'],['dark','Escuro']];
const label=id=>widgetItems.find(i=>i[0]===id)[1],limit={cpu:85,memory:88,disk:90,gpu:92};
const num=(n,d=0)=>n.toLocaleString('pt-PT',{maximumFractionDigits:d}),gb=n=>num(n/1024**3,n<10*1024**3?1:0)+' GB';
const rate=n=>n>=1024**2?num(n/1024**2,n<10*1024**2?1:0)+' MB/s':num(n/1024)+' KB/s';
export function describe(id,r){
 const pct=(v,sub='')=>Number.isFinite(v)?{text:Math.round(v)+'%',percent:v,high:v>=(limit[id]??101),sub}:{text:'—',percent:0,sub};
 if(id==='cpu')return pct(r?.cpu);if(id==='gpu')return pct(r?.gpu);
 if(id==='memory')return pct(r?.memory,r?.memoryUsed?`${gb(r.memoryUsed)} de ${gb(r.memoryTotal)}`:'');
 if(id==='disk')return pct(r?.disk?100*(1-r.disk.free/r.disk.total):NaN,r?.disk?gb(r.disk.free)+' livres':'');
 if(id==='battery'){const b=r?.battery;return b?{...pct(b.level),high:b.level<=20&&!b.charging,icon:b.charging?'charging':'battery',sub:b.charging?'A carregar':''}:{text:'—',percent:0,sub:'Sem bateria'}}
 if(id==='network')return {text:r?.network?rate(r.network.down):'—',sub:r?.network?'↑ '+rate(r.network.up):''};
 if(id==='clock')return {text:new Date().toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}),sub:new Date().toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long'})};
 if(id==='uptime'){const s=r?.uptime;if(!Number.isFinite(s))return {text:'—'};const d=Math.floor(s/86400),h=Math.floor(s/3600)%24;return {text:d?`${d} d`:`${h} h`,sub:d?`${d} d ${h} h`:`${h} h ${Math.floor(s/60)%60} min`}}
 return {text:Number.isFinite(r?.clean)?gb(r.clean):'—',sub:Number.isFinite(r?.clean)?'na última verificação':'Ainda por analisar'};
}
const glyph=name=>`<svg class="cw-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const ring=id=>`<div class="cw-item" data-cw="${id}"><div class="cw-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="cw-track" cx="32" cy="32" r="28"/><circle class="cw-light" cx="32" cy="32" r="28" pathLength="100"/></svg>${glyph(id)}</div><b></b><small>${label(id)}</small></div>`;
const hero=id=>`<div class="cw-hero" data-cw="${id}"><small>${glyph(id)}${label(id)}</small><b></b><span></span><svg class="cw-line" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><path class="cw-area"/><path class="cw-stroke" vector-effect="non-scaling-stroke"/></svg></div>`;

let made=0;
export function createWidgetView(host){
 const id='cw-lens-'+(++made),history=new Map();let config=null,scene=null,key='';
 function layout(next){
  const size=widgetSizes[next.size],items=next.items.slice(0,size.max),k=JSON.stringify([next.style,next.size,items]);config={...next,items};if(k===key)return;key=k;
  const big=next.size==='large'||next.size==='tall'||items.length===1,first=big?items[0]:null,rest=big?items.slice(1):items;
  host.innerHTML=`<div class="cw" data-style="${next.style}" data-size="${next.size}" data-count="${rest.length}" style="width:${size.width}px;height:${size.height}px"><div class="cw-glass" aria-hidden="true"><i class="cw-rim"></i><i class="cw-tint"></i></div><div class="cw-body">${first?hero(first):''}${rest.length?`<div class="cw-items">${rest.map(ring).join('')}</div>`:''}</div><i class="cw-edge" aria-hidden="true"></i></div>`;
  if(next.style==='glass'){host.firstChild.insertAdjacentHTML('afterbegin',lens(size,id));host.querySelector('.cw-rim').style.filter=`blur(4px) saturate(1.35) url(#${id})`}
  if(scene)place(scene);
 }
 // The wallpaper is painted again behind the widget, exactly where it already is.
 function place(next){
  scene=next;const root=host.firstChild;if(!root||config.style!=='glass')return;
  root.dataset.bare=String(!next.image);if(!next.image)return;
  root.style.setProperty('--cw-image',`url("${next.image}")`);root.style.setProperty('--cw-size',`${next.width}px ${next.height}px`);root.style.setProperty('--cw-at',`${-next.x}px ${-next.y}px`);
  if(next.tone)root.dataset.tone=next.tone;
 }
 function paint(r){
  for(const el of host.querySelectorAll('[data-cw]')){
   const item=el.dataset.cw,v=describe(item,r),text=el.querySelector('b');if(text.textContent!==v.text)text.textContent=v.text;
   el.dataset.high=String(Boolean(v.high));el.dataset.plain=String(v.percent===undefined);
   if(v.icon){const p=el.querySelector('.cw-icon path');if(p.getAttribute('d')!==icons[v.icon])p.setAttribute('d',icons[v.icon])}
   if(el.classList.contains('cw-hero')){
    el.querySelector('span').textContent=v.sub||'';const value=v.percent??(item==='network'?r?.network?.down:undefined);if(!Number.isFinite(value)||item==='disk'||item==='battery'){el.dataset.line='false';continue}
    const list=history.get(item)||[];list.push(value);if(list.length>45)list.shift();history.set(item,list);el.dataset.line=String(list.length>2);
    const top=v.percent===undefined?Math.max(1,...list)*1.15:100,at=list.map((n,i)=>[120-(list.length-1-i)*(120/44),38-Math.min(1,n/top)*34]);
    const line=at.map(([x,y],i)=>{if(!i)return `M${x.toFixed(1)} ${y.toFixed(1)}`;const [px,py]=at[i-1],m=((px+x)/2).toFixed(1);return `C${m} ${py.toFixed(1)} ${m} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`}).join('');
    el.querySelector('.cw-stroke').setAttribute('d',line);el.querySelector('.cw-area').setAttribute('d',`${line}V40H${at[0][0].toFixed(1)}Z`);
   }else el.querySelector('.cw-light').style.strokeDasharray=`${Math.max(0,Math.min(100,v.percent||0))} 200`;el.dataset.none=String(!(v.percent>=1));
  }
 }
 return {layout,place,paint};
}
// A displacement map for the rim: pixels near the edge are read from further
// in, the way thick glass bends what is behind it.
function lens({width,height},id){
 const radius=36,rim=26,c=document.createElement('canvas');c.width=width;c.height=height;const g=c.getContext('2d'),d=g.createImageData(width,height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const px=x+.5-width/2,py=y+.5-height/2,qx=Math.abs(px)-(width/2-radius),qy=Math.abs(py)-(height/2-radius);
  let nx,ny,inside;if(qx>0&&qy>0){const l=Math.hypot(qx,qy)||1;nx=qx/l;ny=qy/l;inside=radius-l}else if(qx>qy){nx=1;ny=0;inside=radius-qx}else{nx=0;ny=1;inside=radius-qy}
  const force=inside>=rim?0:(1-Math.max(0,inside)/rim)**2.2,i=(y*width+x)*4;
  d.data[i]=128-Math.sign(px)*nx*force*127;d.data[i+1]=128-Math.sign(py)*ny*force*127;d.data[i+2]=128;d.data[i+3]=255;
 }
 g.putImageData(d,0,0);
 return `<svg class="cw-defs" aria-hidden="true"><filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${width}" height="${height}" result="map" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="map" scale="86" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
}
// Dark or light writing, from how bright the wallpaper is behind the widget.
export async function toneBehind(scene,{width,height}){
 if(!scene.image)return null;
 const image=new Image();image.src=scene.image;try{await image.decode()}catch{return null}
 const c=document.createElement('canvas');c.width=c.height=12;const g=c.getContext('2d',{willReadFrequently:true}),k=image.naturalWidth/scene.width;
 g.drawImage(image,scene.x*k,scene.y*k,width*k,height*k,0,0,12,12);const p=g.getImageData(0,0,12,12).data;let sum=0;for(let i=0;i<p.length;i+=4)sum+=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];
 return sum/(144*255)>.6?'dark':'light';
}

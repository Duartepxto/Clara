import {createWidgetView,toneBehind,widgetSizes} from './widget-view.js';
const PAD=14,view=createWidgetView(document.querySelector('#widget'));
let battery=null,config=null,scene=null,last=null,measuring=0;
navigator.getBattery?.().then(b=>{const read=()=>{battery={level:Math.round(b.level*100),charging:b.charging}};read();b.addEventListener('levelchange',read);b.addEventListener('chargingchange',read)}).catch(()=>{});
function tone(){clearTimeout(measuring);measuring=setTimeout(async()=>{if(!scene||config?.style!=='glass')return;scene.tone=await toneBehind(scene,widgetSizes[config.size]);view.place(scene)},200)}
window.claraWidget.onConfig(next=>{config=next;view.layout(next);if(last)view.paint(last);tone()});
window.claraWidget.onScene(next=>{scene={...next,x:next.x+PAD,y:next.y+PAD,tone:scene?.tone};view.place(scene);tone()});
window.claraWidget.onReading(r=>{last={...r,battery};view.paint(last)});
window.claraWidget.ready();

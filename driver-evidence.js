const text=value=>String(value??'').trim();
const key=value=>text(value).toUpperCase();

// Windows Update exposes a hardware or compatible ID, which can be shared by devices.
// Keep the update as a PC offer and report exact-ID matches as evidence, not a ranking.
export function associateDriverOffers(devices,offers){
 const index=new Map();
 for(const device of devices){
  const ids=new Map((device.compatibleIds||[]).filter(Boolean).map(id=>[key(id),'compatible']));
  for(const id of device.hardwareIds||[])if(key(id))ids.set(key(id),'hardware');
  for(const [id,kind] of ids){
   if(!index.has(id))index.set(id,[]);
   index.get(id).push({deviceId:device.deviceId,kind});
  }
 }
 return offers.map(offer=>({...offer,matches:index.get(key(offer.hardwareId))||[]}));
}

export function compareDeviceReadings(before,after){
 if(!before||!after)return 'missing';
 if(before.code==null||after.code==null)return 'unknown';
 if(before.code===0&&after.code===0)return 'clear';
 if(before.code!==0&&after.code===0)return 'cleared';
 if(before.code===after.code)return 'same';
 return 'changed';
}

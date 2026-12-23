// Electron's own fs shows .asar archives as folders. Anything that walks or
// deletes the user's files must see the real disk, so it uses the plain one.
let source=null;
if(process.versions.electron)try{source=await import('original-fs')}catch{}
source||=await import('node:fs');
const plain=source.default||source;
export const fs=plain.promises,createReadStream=plain.createReadStream;

import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile(new URL('../assets/clara-icon.svg',import.meta.url));
await sharp(source).resize(512,512).png().toFile(fileURLToPath(new URL('../assets/icon.png',import.meta.url)));
// Keep provenance in the PNG itself so packaging never discards the asset's origin.
const pngURL=new URL('../assets/icon.png',import.meta.url),png=await readFile(pngURL);
const text=Buffer.from('impeccable:prompt\0Origin: original Clara SVG identity in assets/clara-icon.svg, authored for this project; rasterised by sharp in scripts/build-icons.mjs. Not an AI-generated image.','latin1');
const type=Buffer.from('tEXt'),crcInput=Buffer.concat([type,text]);let crc=0xffffffff;
for(const byte of crcInput){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
const length=Buffer.alloc(4),checksum=Buffer.alloc(4);length.writeUInt32BE(text.length);checksum.writeUInt32BE((crc^0xffffffff)>>>0);
await writeFile(pngURL,Buffer.concat([png.subarray(0,-12),length,type,text,checksum,png.subarray(-12)]));
const sizes=[16,24,32,48,64,128,256],images=[];
for(const size of sizes)images.push(await sharp(source).resize(size,size).png().toBuffer());
const header=Buffer.alloc(6+sizes.length*16);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);let offset=header.length;
images.forEach((data,index)=>{const start=6+index*16,size=sizes[index];header[start]=size===256?0:size;header[start+1]=header[start];header.writeUInt16LE(1,start+4);header.writeUInt16LE(32,start+6);header.writeUInt32LE(data.length,start+8);header.writeUInt32LE(offset,start+12);offset+=data.length});
await writeFile(new URL('../assets/icon.ico',import.meta.url),Buffer.concat([header,...images]));
console.log('Clara icons generated (SVG, PNG and Windows ICO).');

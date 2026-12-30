// Reproducible print textures for this edition. All coordinates are local to each plate.
import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';
const folder='public/press/';
await mkdir(folder,{recursive:true});
let seed=314;
function random(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}
const grain=()=>random()+random()+random()-1.5;
const data=Buffer.alloc(360*360);
for(let i=0;i<data.length;i++) data[i]=Math.round(128+grain()*78);
await sharp(data,{raw:{width:360,height:360,channels:1}}).webp({quality:80}).toFile(folder+'paper.webp');

// Self-contained copy for offline review. Keep normal builds split and cacheable.
import {readFileSync,writeFileSync} from 'node:fs';
import {extname} from 'node:path';
const mime = {'.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'};
const read = path=>readFileSync('dist'+path);
const data = path=>'data:'+mime[extname(path)]+';base64,'+read(path).toString('base64');
const html=read('/index.html').toString()
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,path)=>'<style>'+read(path).toString().replace(/url\((\/[^)]+)\)/g,(_,file)=>'url('+data(file)+')')+'</style>')
  .replace(/<script type="module" src="([^"]+)"><\/script>/g,(_,path)=>'<script type="module">'+read(path).toString()+'</script>')
  .replace(/"(\/[^"]+\.(?:webp|svg|jpg|png|woff2))"/g,(_,path)=>'"'+data(path)+'"')
  .replace('</body>',()=>['inter-tight','anton','ibm-plex-mono','simple-icons']
    .map(name=>'<!-- '+name+'\n'+read('/licenses/'+name+'.txt').toString().replaceAll('--','- -')+' -->').join('')+'</body>');
writeFileSync('Kazusa-Preview.html',html);

import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as esbuild from 'esbuild';
const root=dirname(fileURLToPath(import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const page=read('index.html').replace(/\.\/(?:music|guide)\/[a-z0-9-]+\.(mp3|webp)/gi,(file,ext)=>{
 const mime=ext==='mp3'?'audio/mpeg':'image/webp';
 return 'data:'+mime+';base64,'+readFileSync(join(root,file)).toString('base64');
});
const test=process.argv.includes('--test');
const out=await esbuild.build({
 entryPoints:[join(root,'src/main.mjs')],bundle:true,minify:true,write:false,format:'iife',
 target:'es2021',legalComments:'none',define:{'__QA__':String(test)}
});
const result=page.replace('<!-- LICENSE -->',()=> '<!--\n'+read('vendor/three.LICENSE.txt')+'\n-->')
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('<link rel="stylesheet" href="./menus.css">',()=>'<style>'+read('menus.css')+read('film.css')+'</style>')
  .replace(/<script type="module".*?<\/script>/,()=>'<script>'+out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>');
mkdirSync(join(root,'dist'),{recursive:true});
writeFileSync(join(root,test?'test/instrumented.html':'dist/index.html'),result);
if(test)await esbuild.build({
 entryPoints:[join(root,'test/film.mjs')],bundle:true,format:'iife',
 outfile:join(root,'test/film.bundle.js'),target:'es2021',legalComments:'none'
});
if(!test&&process.argv.includes('--release'))writeFileSync(resolve(root,'../南湾大破坏-V2-末班渡轮.html'),result);
console.log('南湾大破坏',Math.round(Buffer.byteLength(result)/1024)+' KiB');

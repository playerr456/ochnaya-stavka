import {train} from '../src/intent.js'
const weights=train()
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const html=read('src/shell.html','utf8'),styles=read('src/style.css','utf8')
let css='',licenses=read('node_modules/three/LICENSE','utf8')
for(const [id,name,weight] of [['oswald','Oswald',700],['golos-text','Golos',400],['golos-text','Golos',600],['pt-mono','PT Mono',400]]){
 const dir='node_modules/@fontsource/'+id+'/'
 if(weight!==600)licenses+='\n'+read(dir+'LICENSE','utf8')
 for(const set of ['latin','cyrillic']){
  const data=read(dir+'files/'+id+'-'+set+'-'+weight+'-normal.woff2').toString('base64')
  css+='@font-face{font-family:"'+name+'";font-weight:'+weight+';font-display:swap;src:url(data:font/woff2;base64,'+data+') format("woff2");unicode-range:'+(set==='latin'?'U+0000-03FF,U+2000-206F':'U+0400-052F,U+2116')+'}\n'
 }
}
const lines=JSON.parse(read('src/voices/lines.json','utf8'))
const audio=Object.fromEntries(Object.entries(lines).map(([id,a])=>[id,a.map((_,i)=>'data:audio/mpeg;base64,'+read('src/voices/'+id+'-'+i+'.mp3').toString('base64'))]))
for(const web of [false,true]){
 const output=await build({entryPoints:['src/main.js'],format:web?'esm':'iife',platform:'browser',bundle:true,external:web?['three']:[],write:false,minify:!web,charset:'utf8',define:{LOCAL_WEIGHTS:JSON.stringify(weights),VOICE_FILES:JSON.stringify(audio),WEBSIM:JSON.stringify(web)},target:'es2021'})
 let code=output.outputFiles[0].text.replaceAll('from "three"','from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"')
 const page=html.replace('/* STYLE */',()=>css+styles).replace('/* GAME */',()=>code.replaceAll('</script','<\\/script')).replace('</body>',()=>'<!-- '+licenses.replaceAll('--','—')+' -->\n</body>')
 write(web?'websim/index.html':'index.html',page)
}

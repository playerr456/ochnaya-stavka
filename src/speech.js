import lines from './voices/lines.json'
import {enabled,voiceBus} from './sound.js'
// Play only recordings whose words match the displayed text.
const audio=VOICE_FILES
let current=null
export let speaker=''
export function match(id,text){
 let rest=text.trim(),queue=[]
 while(rest){
  const k=lines[id].findIndex(x=>rest.startsWith(x))
  if(k<0)return []
  queue.push({id,k});rest=rest.slice(lines[id][k].length).trim()
 }
 return queue
}
let session=0,analyser=null
const samples=new Float32Array(512),decoded=new Map()
export function mouth(){
 if(!analyser)return 0
 analyser.getFloatTimeDomainData(samples)
 let energy=0
 for(const x of samples)energy+=x*x
 return Math.min(1,Math.sqrt(energy/samples.length)*13)
}
function release(){
 if(current){current.onended=null;current.stop();current.disconnect()}
 analyser?.disconnect()
 speaker='';current=analyser=null
}
export function stop(){session++;release()}
export function play(...lines){
 stop()
 const token=session,bus=voiceBus()
 if(!enabled||!bus)return
 const queue=lines.flatMap(([id,text])=>match(id,text))
 const {ctx,master}=bus
 async function next(){
  if(token!==session)return
  release()
  if(!enabled||!queue.length)return
  const {id,k}=queue.shift(),key=id+'-'+k
  try{
   if(!decoded.has(key)){
    const raw=atob(audio[id][k].split(',')[1])
    const buffer=await ctx.decodeAudioData(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    if(decoded.size>=10)decoded.delete(decoded.keys().next().value)
    decoded.set(key,buffer)
   }
   if(token!==session||!enabled)return
   analyser=ctx.createAnalyser();analyser.fftSize=samples.length
   current=ctx.createBufferSource();current.buffer=decoded.get(key)
   current.connect(analyser).connect(master);current.onended=next
   speaker=id;current.start()
  }catch(err){console.warn('Воспроизведение недоступно',err);if(session===token)stop()}
 }
 next()
}

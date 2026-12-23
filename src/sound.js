// All effects are filtered Web Audio noise. There is one shared rain loop.
let ctx,master,buffer,rain,lastStep=0,outside=false
export let enabled=true
const key='ochnaya-stavka-sound'
try{enabled=localStorage.getItem(key)!=='off'}catch{}
function noise(freq,level,duration=0,delay=0){
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain(),t=ctx.currentTime+delay
 src.buffer=buffer;src.loop=!duration
 filter.type='lowpass';filter.frequency.value=freq
 src.connect(filter).connect(volume).connect(master)
 volume.gain.value=level
 if(duration){
  volume.gain.setValueAtTime(.0001,t)
  volume.gain.linearRampToValueAtTime(level,t+duration*.17)
  volume.gain.exponentialRampToValueAtTime(.0001,t+duration)
  src.start(t,Math.random()*1.5,duration)
 }else src.start()
 return volume.gain
}
export function unlock(){
 try{
  if(!ctx){
   ctx=new AudioContext();master=ctx.createGain();master.gain.value=enabled?1:0;master.connect(ctx.destination)
   buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
   const d=buffer.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
   rain=noise(2700,outside?.082:.023)
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }catch{}
}
export function toggle(){
 enabled=!enabled
 if(master)master.gain.value=enabled?1:0
 try{localStorage.setItem(key,enabled?'on':'off')}catch{}
}
export function ambience(yard,walking,running){
 if(yard!==outside){outside=yard;rain?.setTargetAtTime(yard?.082:.023,ctx.currentTime,.37)}
 if(ctx&&enabled&&walking&&ctx.currentTime-lastStep>(running?.265:.38)){
  lastStep=ctx.currentTime;noise(outside?490:180,running?.58:.47,.19);noise(1500,.045,.086,.04)
 }
}
export function effect(kind){
 if(!ctx||!enabled)return
 if(kind==='notebook'){noise(3640,.079,.26);noise(1870,.064,.18,.087)}
 if(kind==='night'){noise(280,.29,1.3);noise(1290,.14,.12,.215)}
}

// The same output gain controls recorded voices and ambience.
export function voiceBus(){return ctx&&master?{ctx,master}:null}


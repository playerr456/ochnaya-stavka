import {rooms,locations} from './case.js'
export const start=()=>({x:0,z:2.5,yaw:0,pitch:0})
export const radius=.32
export function roomAt({x,z}){
 for(const id of locations){
  const [,,l,r,n,s]=rooms[id]
  if(x>=l&&x<=r&&z>=n&&z<=s)return id
 }
 return Math.abs(x)<=2&&z>=-14&&z<=4?'hall':'yard'
}
export function floorPlan(){
 const walls=[],doors=[]
 const line=(axis,k,a,b,holes=[],style='house')=>{
  let last=a
  for(const [mid,width,id] of holes){
   walls.push({axis,k,a:last,b:mid-width/2,style})
   doors.push({axis,k,mid,width,id,style})
   last=mid+width/2
  }
  walls.push({axis,k,a:last,b,style})
 }
 for(const i of [-1,1]){
  line('x',11*i,-14,4)
  line('z',-5,i<0?-11:2,i<0?-2:11)
  const pair=i<0?['study','kitchen']:['bedroom','living']
  line('x',i*2,-14,4,pair.map(id=>[.5*(rooms[id][4]+rooms[id][5]),1.8,id]))
 }
 line('z',-14,-11,-1.15);line('z',-14,1.15,11)
 line('z',4,-11,11,[[0,2.4,'yard']])
 for(const id of ['annex','greenhouse']){
  const [,,l,r,n,s]=rooms[id]
  line('z',n,l,r,[[(l+r)/2,1.8,id]],id)
  line('z',s,l,r,[],id)
  for(const x of [l,r])line('x',x,n,s,[],id)
 }
 return {walls,doors}
}
export function free({x,z},colliders){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x< -23.6||x>23.6||z< -17.6||z>22.6)return false
 return !colliders.some(([l,r,t,b])=>Math.max(0,l-x,x-r)**2+Math.max(0,t-z,z-b)**2<radius**2)
}
export const speed=running=>running?5.55:3
export function move(p,side,front,dt,colliders,running=false){
 const mag=Math.hypot(side,front)
 if(!mag)return false
 const d=speed(running)*Math.min(dt,.1),steps=Math.ceil(d/.12),f=d/(steps*mag)
 const cs=Math.cos(p.yaw),sn=Math.sin(p.yaw),x=p.x,z=p.z
 for(let i=0;i<steps;i++){
  const nx=p.x+f*(side*cs-front*sn),nz=p.z-f*(front*cs+side*sn)
  if(free({x:nx,z:p.z},colliders))p.x=nx
  if(free({x:p.x,z:nz},colliders))p.z=nz
 }
 return x!==p.x||z!==p.z
}
// Head motion is visual only. Base position and aim are kept in the save.
export function stride(){
 let phase=0,amount=0
 const pose={side:0,up:0,roll:0,nod:0}
 return (distance,running,dt,enabled=true)=>{
  const pace=running?1.52:1.17
  phase=(phase+Math.PI*distance/pace)%(2*Math.PI)
  const target=enabled&&distance>.0001?Math.min(distance/Math.max(.0001,dt*speed(running)),1)*(running?1.68:1):0
  amount+=(target-amount)*(1-Math.exp(-dt*15))
  if(!enabled||amount<.001)amount=0
  const sway=Math.sin(phase),lift=Math.sin(phase*2)
  pose.side=sway*.032*amount
  pose.up=amount?(lift*.035+Math.cos(phase*4)*.005)*amount:0
  pose.roll=-sway*.009*amount
  pose.nod=lift*.0052*amount
  return pose
 }
}

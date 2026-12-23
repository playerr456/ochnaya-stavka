import * as T from 'three'
let seed=1998
export const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function surface(w,h,paint,grain=0){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true})
 const rect=(color,x=0,y=0,a=w,b=h)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 paint(c,rect,w,h)
 if(grain){
  const pic=c.getImageData(0,0,w,h),d=pic.data
  for(let i=0;i<d.length;i+=4){const n=(rand()-.5)*grain;for(let j=0;j<3;j++)d[i+j]+=n}
  c.putImageData(pic,0,0)
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
export function wood(planks=1){
 return surface(512,512,(c,r,w,h)=>{
 for(let j=0;j<planks;j++){
 const y=j*h/planks,H=h/planks
 r('hsl(27 37% '+(55+rand()*19)+'%)',0,y,w,H)
 c.save();c.beginPath();c.rect(0,y,w,H);c.clip()
 for(let i=0;i<1800/planks;i++){
 const a=rand()*w,b=y+rand()*H
 c.beginPath();c.moveTo(a,b);c.bezierCurveTo(a-90,b+5*rand(),a-100,b-4,a-250,b)
 c.strokeStyle=rand()<.48?'rgba(255,221,158,.18)':'rgba(51,21,6,.22)';c.lineWidth=rand()*1.75;c.stroke()
 }
 if(planks>1){r('#452922',0,y,w,1.8);r('#f4dec272',0,y+2,w,1);r('#30201cb2',rand()*w,y,1,H)}
 c.restore()
 }
 },24)
}
export function wallpaper(){
 return surface(256,256,(c,r)=>{
 r('#d4cda9')
 for(let x=0;x<256;x+=32){r('#897e582b',x,0,2,256);r('#ffffe544',x+3,0,2,256)}
 for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
 c.save();c.translate(i*64,j*64+i%2*32)
 c.fillStyle='#594d2b45'
 for(let k=0;k<4;k++){
 c.rotate(Math.PI/2)
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-15,-14,0,-12,0,-25);c.bezierCurveTo(0,-12,15,-14,0,0);c.fill()
 c.beginPath();c.ellipse(10,10,5,2,.75,0,Math.PI*2);c.fill()
 }
 c.restore()
 }
 },38)
}
export function rug(){
 return surface(512,768,(c,r)=>{
 r('#862d23')
 function diamond(x,y,a,b,color){
 c.fillStyle=color;c.beginPath();c.moveTo(x,y-b);c.lineTo(x+a,y);c.lineTo(x,y+b);c.lineTo(x-a,y);c.fill()
 }
 const colors=['#321e1c','#cb9548','#691f19','#e0b778','#2b3532','#913e27']
 for(let y=0;y<800;y+=32)for(let x=0;x<512;x+=32)diamond(x,y,13,14,'#5e221c')
 for(let y=0;y<=768;y+=192){
 for(let i=0;i<6;i++)diamond(256,y,136-i*18,121-i*15,colors[i])
 for(let x of [126,386,256])for(let i=0;i<3;i++)diamond(x,x===256?y:y+96,34-i*9,37-i*10,colors[i+1])
 for(let a=0;a<8;a++){
 let x=256+Math.cos(a*Math.PI/4)*83,b=y+Math.sin(a*Math.PI/4)*72
 diamond(x,b,15,16,'#e1ba76');diamond(x,b,10,10,'#77291b')
 }
 }
 for(let side of [0,1]){
 c.save();if(side){c.translate(512,0);c.scale(-1,1)}
 for(let [i,width] of [5,13,21,69,77,82].entries())r(colors[i],i?[5,13,21,69,77,82][i-1]:0,0,width-([0,5,13,21,69,77][i]),768)
 for(let y=0;y<=768;y+=48){diamond(45,y,21,25,'#173634');diamond(45,y,14,16,'#d7b068');diamond(45,y,7,9,'#803324')}
 c.restore()
 }
 for(let i=0;i<768;i+=3)r('#1a12124a',0,i,512,1)
 },53)
}
export function sign(title){
 return surface(640,128,(c,r)=>{
 r('#251910');r('#d19f58',5,5,630,118);r('#312015',9,9,622,110)
 c.font='bold 68px Georgia, serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffedbd';c.fillText(title,320,66,566)
 for(let x of [28,612]){c.beginPath();c.arc(x,64,6,0,Math.PI*2);c.fill()}
 },10)
}
export function landscape(){
 return surface(512,370,(c,r)=>{
 const g=c.createLinearGradient(0,0,0,370)
 ;['#27383f','#9d9273','#efb771','#44514a','#262726'].forEach((v,i)=>g.addColorStop(i/4,v))
 r(g);r('#e1c998',310,117,18,19)
 for(let j=0;j<4;j++)for(let x=0;x<520;x+=3){
 let y=172+19*j+19*Math.sin(x/61+j)+rand()*12
 r(['#5e6057','#404c42','#373932','#242c27'][j],x,y,4,270-y)
 }
 for(let i=0;i<450;i++)r(rand()>.5?'#b4b48a45':'#16192255',rand()*510,270+rand()*100,rand()*65,2)
 for(let j=0;j<14;j++){
 const x=j<7?rand()*145:400+rand()*112,y=rand()*145+32
 r('#171e19',x,y,5,322-y)
 for(let k=0;k<130;k++)r(rand()>.57?'#24271e':'#101d18',x+(rand()-.5)*95,y+rand()*145,rand()*17,7)
 }
 },42)
}
export const spot=(color)=>surface(128,128,(c,r)=>{
 const g=c.createRadialGradient(64,64,1,64,64,64)
 g.addColorStop(0,color);g.addColorStop(.42,color+'72');g.addColorStop(1,color+'00');r(g)
})
export const lampshade=()=>surface(512,128,(c,r)=>{
 const g=c.createLinearGradient(0,0,0,128)
 g.addColorStop(0,'#e99e54');g.addColorStop(.55,'#fff5b3');g.addColorStop(1,'#ffb755');r(g)
 for(let i=0;i<512;i+=8){r('#6b32074d',i,0,2,128);r('#ffffff3d',i+4,0,2,128)}
},13)
export const paper=()=>surface(160,220,(c,r)=>{
 r('#f8ebce');r('#665442',34,22,92,6)
 for(let i=42;i<164;i+=9)r('#897c64',15,i,66+rand()*65,2)
 c.font='italic 19px serif';c.fillStyle='#344460';c.fillText('А. Вишневский',24,197)
},15)

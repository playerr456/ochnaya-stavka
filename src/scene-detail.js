import * as T from 'three'
import {surface,rand} from './textures.js'
const PI=Math.PI,wood=0x5c301a,metal=0xb99a64
export function details({box,oval,cyl,pic,light,grain,paper,shadow,solid,scene,carpet,setFocus}){
 const tape=surface(1024,64,(c,r)=>{
  r('#f5bf46');r('#191811',0,0,1024,4);r('#191811',0,60,1024,4)
  c.textAlign='center';c.fillStyle='#191811';c.font='bold 39px sans-serif';c.fillText('МИЛИЦИЯ     ◆     МЕСТО  ПРОИСШЕСТВИЯ     ◆',512,47)
 },14)
 const stripe=(x,y,z,w,a,b)=>{
  const t=tape.clone();t.repeat.x=Math.max(1,Math.round(w/2.5));t.needsUpdate=true
  box(x,y,z,w,.135,.012,0xffffff,t,0,a,b,'unlit')
 }
 // A visible taped section with the entrance and sightlines left clear.
 for(let x of [-10.05,-3.18]){
  cyl(x,1,-13.1,.051,2,.051,metal);oval(x,2,-13.1,.092,.096,.092,metal);cyl(x,.056,-13.1,.33,.109,.33,wood)
 }
 stripe(-6.615,1.43,-13.1,6.9,0,-.077)
 stripe(-6.615,.94,-13.09,6.9,0,.053)
 stripe(-2.135,1.54,-11.63,2.25,PI/2,-.12)
 stripe(-1.85,1.3,-11.71,2.32,PI/2,.081)
 stripe(-1.85,1.55,-7.91,1.17,PI/2,-.16)
 setFocus('study')
 // Gilt desk blotter and spilt tea
 box(-6.91,.866,-12,1.43,.011,.87,0x3e4031)
 box(-6.91,.873,-12,1.4,.004,.844,0x283c36)
 for(let x of [-7.56,-6.26])for(let z of [-12.393,-11.607])cyl(x,.876,z,.036,.004,.036,metal)
 for(let i=0;i<24;i++)oval(-7.09-rand()*.27,.879,-11.88+rand()*.16,.046+rand()*.111,.002,.013+rand()*.062,0x221914)
 for(let i=0;i<4;i++)pic(-6.065,.862+i*.003,-12.16,.295,.375,paper,.1*i,-PI/2)
 box(-6.129,.881,-11.784,.028,.027,.265,0x201e1c,null,0,.82)
 setFocus(null)
 // Chair on its side, loose papers and a small broken saucer
 const chair=(u,y,v,w,h,d,c)=>box(-5.09+u*.932+v*.361,y,-11.49+v*.932-u*.361,w,h,d,c,grain,0,.37)
 chair(0,.35,0,.127,.684,.54,wood);chair(.06,.35,0,.088,.63,.496,0x704337)
 for(let y of [.054,.638]){
  chair(-.285,y,.21,.526,.072,.07,wood);chair(.039,y,-.217,1.186,.071,.071,wood)
 }
 for(let y of [.175,.348,.521])chair(.32,y,-.218,.5,.056,.055,wood)
 chair(.61,.35,-.218,.122,.69,.077,wood)
 shadow(-5.09,-11.49,2.22,1.72);solid(-5.09,-11.49,1.15,.85)
 for(let i=0;i<11;i++)pic(-6.12+rand()*.98,.014+i*.0006,-11.4+rand()*1.28,.254,.337,paper,rand()*3,-PI/2)
 for(let i=0;i<12;i++)cyl(-6.282+rand()*.41,.018,-11.35+rand()*.268,.016+rand()*.075,.014,.026,0xd4cbb8,null,0,rand()*PI)
 for(let i=0;i<4;i++){
  const x=-9.659+.24*i,z=-11.09+rand()*.3
  box(x,.043,z,.272,.08,.352,i%2?0x193938:0x692f26,null,0,.373*i)
  box(x,.043,z,.244,.056,.359,0xe3cda5,null,0,.373*i)
 }
 // A tall case clock at the end of the drawing room, with moving brass pendulum
 const clock=surface(512,512,(c,r)=>{
  r('#e9dcc0');c.translate(256,256);c.fillStyle='#302016';c.font='bold 53px serif';c.textAlign='center'
  for(let i=0;i<60;i++){
   const a=i*PI/30
   if(i%5===0)c.fillText(i/5||12,Math.sin(a)*182,-Math.cos(a)*182+16)
   c.save();c.rotate(a);r('#302016',-3,-248,6,i%5?12:26);c.restore()
  }
  for(const [a,d] of [[-.17,117],[-2.094,176]]){c.save();c.rotate(a);r('#2c1f17',-8,-d,16,d+26);c.restore()}
 },20)
 const clockX=1.53,clockZ=-11.4
 box(clockX,1.15,clockZ,.639,2.3,.52,wood,grain);solid(clockX,clockZ,.62,.52)
 box(clockX,2.32,clockZ,.759,.104,.612,0x754028,grain)
 box(clockX,1,clockZ+.26,.493,1.327,.025,0x201812)
 for(let x of [-.283,.283])cyl(clockX+x,.99,clockZ+.28,.048,1.31,.048,metal)
 for(let y of [.294,1.671])box(clockX,y,clockZ,.692,.087,.617,0x87532b,grain)
 cyl(clockX,1.982,clockZ+.276,.504,.077,.504,metal,null,PI/2)
 cyl(clockX,1.982,clockZ+.32,.454,.012,.454,0xffefcf,clock,PI/2)
 const swing=new T.Group();scene.add(swing);swing.position.set(clockX,1.59,clockZ+.302)
 const brass=new T.MeshBasicMaterial({color:0xb7914e})
 const pendulum=new T.Mesh(new T.SphereGeometry(.138,22,12),brass),bar=new T.Mesh(new T.CylinderGeometry(.013,.013,.87),brass)
 bar.position.y=-.435;pendulum.position.y=-.91;pendulum.scale.z=.29;swing.add(bar,pendulum)
 // Windows with wet glass, curtains, cold spill and floating lint in lamplight.
 const wet=surface(256,384,(c,r,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#8baabc');grad.addColorStop(.7,'#405566');grad.addColorStop(1,'#2b363b')
  r(grad)
  for(let i=0;i<42;i++)r('#2a434e38',rand()*w,rand()*214,4+rand()*12,324)
  for(let i=0;i<300;i++){
   const x=rand()*w,y=rand()*h
   r('#a3d8e960',x,y,1,rand()*57);r('#caeefccc',x,y,2,3)
  }
 },12)
 for(let [x,z] of [[-10.88,-7.09],[10.88,-1.37],[10.88,-12.46],[-10.88,2.29]]){
  const u=-Math.sign(x)
  for(let i=-1;i<=1;i++)pic(x,1.708,z+i*.642,.64,1.386,wet,u*PI/2,0,0xefffff,'unlit')
  for(let i=-1.5;i<2;i++)box(x+u*.045,1.708,z+i*.642,.087,1.49,.044,wood)
  for(let y of [1.046,1.977,2.407])box(x+u*.045,y,z,.11,.061,2.079,wood)
  box(x+u*.08,1.031,z,.321,.056,2.27,0xd5a777,grain)
  for(let k of [-1,1])for(let j=0;j<5;j++)cyl(x+u*.231,1.461,z+k*(.957+.074*j),.144,2.32,.113,j%2?0x824236:0x5d2922)
 }
 for(let [x,z,w,d] of [[-6.49,-8.483,5.21,3.54],[5.61,-7.96,4.35,2.49],[7.12,1.123,4.82,2.66]])pic(x,.007,z,w,d,carpet,0,-PI/2)
 for(let x of [-1.77,1.77]){
  cyl(x,1.178,5.432,.141,2.35,.141,wood);solid(x,5.432,.14,.14)
  light(x,2.154,5.433,1.965)
  oval(x,2.147,5.433,.27,.39,.27,0xffce84,null,0,0,0,'unlit')
 }
 box(0,2.475,5,4.054,.129,2.001,wood,grain)
 const particles=[]
 for(const [x,z] of [[-7.4,-12],[0,-5],[1,1],[7.8,-12],[6.3,1.3],[-7,2]])for(let j=0;j<54;j++)particles.push(x+rand()*2-1,.61+rand()*1.79,z+rand()*1.94-.97)
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(particles,3))
 const dust=new T.Points(geometry,new T.PointsMaterial({color:0xffe6af,size:.006,transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(dust)
 return t=>{
  swing.rotation.z=.173*Math.sin(t*PI)
  dust.position.set(.13*Math.sin(.53*t),.091*Math.cos(.32*t),.076*Math.cos(.41*t))
 }
}

export function roomsInUse({scene,box,pic,oval,cyl,shape,shadow,solid,grain,paper,setFocus,light,shade}){
 const steel=0x9d9c8b,ivory=0xe5dcbe,black=0x251d1b,ring=new T.TorusGeometry(1,.052,6,32)
 const rim=(x,y,z,s,c)=>shape(ring,x,y,z,s,s,s,c,null,PI/2)
 // Plates, cups and leftovers from the previous evening.
 setFocus('kitchen')
 for(let j=0;j<3;j++){
  const x=-8.19+j*.244
  cyl(x,.978,2.29,.129,.135,.129,ivory);cyl(x,1.046,2.29,.106,.005,.106,0x522917)
  shape(ring,x+.069,.986,2.29,.045,.043,.125,ivory)
  rim(x,1.021,2.29,.064,0x404963)
 }
 for(let i=0;i<32;i++)oval(-8.16+.144*Math.sin(i)*Math.cos(3*i),1.09,2+.121*Math.cos(i),.019,.008,.015,i%2?0xa57735:0x663718)
 box(-7.651,.93,1.727,.443,.026,.29,0xaf7c4c,grain)
 for(let i=0;i<4;i++)oval(-7.789+.082*i,.97,1.726,.076,.083,.162,i===3?0x96672c:0xd9a75a,null,0,i*.05)
 for(let i=0;i<8;i++){
  const x=-5.904+.261*Math.sin(i)
  cyl(x,.947,1.823,.036,.145,.036,steel,null,PI/2)
 }
 for(let i=0;i<4;i++){
  const x=-8.398+.93*i
  box(x,.445,1.524,.877,.781,.028,0x8e946d)
  box(x,.481,1.505,.74,.591,.015,0x747c5c)
  box(x,.733,1.481,.224,.029,.03,metal)
 }
 setFocus(null)
 box(-10.14,1.007,-3.94,1.051,2.014,.983,0xbac0af)
 box(-10.14,1.486,-3.43,1.018,.034,.052,0x4e5243)
 box(-10.513,1.214,-3.41,.039,.398,.093,steel)
 box(-10.513,1.7,-3.41,.039,.24,.093,steel)
 pic(-10.086,1.192,-3.434,.295,.324,paper)
 oval(-10.087,1.34,-3.421,.047,.048,.024,0xad4932)
 solid(-10.14,-3.94,1.076,1.048)
 for(let j=0;j<2;j++){
  const x=-8.93+1.384*j
  box(x,.452,-4.315,1.338,.902,1.068,0x6e7662)
  box(x,.946,-4.315,1.389,.087,1.123,ivory)
  solid(x,-4.315,1.348,1.056)
  for(const s of [-1,1]){
   box(x+s*.325,.382,-3.769,.626,.674,.042,0x898d6a)
   oval(x+s*.154,.611,-3.723,.054,.056,.046,metal)
   if(!j)for(let k of [-1,1])cyl(x+s*.298,.997,-4.315+.243*k,.38,.021,.38,black)
   else{
    cyl(x+s*.221,1.133,-4.294,.381,.29,.381,s===1?ivory:0x715946)
    cyl(x+s*.221,1.291,-4.294,.398,.045,.398,metal)
    oval(x+s*.221,1.335,-4.294,.09,.062,.09,black)
   }
  }
 }
 light(-8.56,2.105,-4.024,2.45)
 // The living room still has a radio tuned to a station and two glasses.
 setFocus('living')
 for(const x of [6.234,7.805]){
  const z=x<7?1.245:1.757
  rim(x-.111,.505,z+.02,.078,0x572a19);rim(x,.505,z,.069,0x4b2b1d)
  cyl(x,.57,z,.105,.139,.105,0xc0ccd0,null,0,0,0,'glass')
  rim(x,.641,z,.052,ivory);rim(x,.512,z,.052,steel)
  cyl(x,.523,z,.096,.014,.096,0x994710)
 }
 box(7.826,.528,1.277,.31,.05,.247,0x6f3a29,grain)
 for(let i=0;i<5;i++)pic(7.84,.555+.002*i,1.277,.28,.198,paper,.058*i,-PI/2)
 setFocus(null)
 box(6.301,1.04,-3.868,.412,.246,.024,0x51371b)
 for(let i=0;i<14;i++)box(6.133+.026*i,1.089,-3.853,.007,i%3?.049:.096,.005,0xffd299,null,0,0,0,'unlit')
 box(6.225,1.05,-3.85,.012,.2,.007,0xfc5026,null,0,0,0,'unlit')
 oval(6.465,.862,-3.871,.037,.037,.037,0xffba39,null,0,0,0,'unlit')
 for(let j=0;j<5;j++)box(5.171,.74+j*.072,-4.208,.48,.068,.37,j%2?0x594034:0x45473c,grain,0,rand()*.275)
 for(let i=0;i<2;i++)oval(5.87+2.254*i,.974,3.126,.707,.597,.239,i?0x965831:0xa7884d,null,-.31,0,i?.31:-.29)
 // A packed travel case, a neatly folded blanket and a wardrobe mirror.
 for(let i=0;i<9;i++)box(5.342,.809,-10.511-i*.057,2.673,.014,.027,i%3?0x9c6260:0xc39976)
 for(const s of [-1,1]){
  oval(9.43,1.093,-9.6+s*.123,.065,.253,.061,metal)
  box(9.45,1.531,-9.6+s*.817,.022,1.389,.914,0x637279)
 }
 box(3.127,.211,-12.495,1.137,.408,.784,0x724532,grain)
 solid(3.127,-12.495,1.135,.779)
 box(3.127,.325,-12.495,1.147,.025,.798,0x382013)
 for(const s of [-1,1]){
  box(3.127+s*.353,.215,-12.495,.056,.42,.8,0x39211a)
  box(3.127+s*.353,.335,-12.085,.096,.117,.034,metal)
 }
 box(3.127,.225,-12.069,.374,.043,.064,black)
 // Garden tools and a kerosene lantern.
 for(const [id,x,y,z] of [['annex',-16,.87,15],['greenhouse',16,.82,15]]){
  setFocus(id)
  const c=id==='annex'?0x5a4f33:0x425648
  cyl(x+.801,y+.166,z+.048,.298,.33,.298,c)
  rim(x+.801,y+.335,z+.048,.151,metal)
  shape(ring,x+.97,y+.168,z+.048,.134,.116,.34,steel)
  cyl(x+.578,y+.211,z+.048,.061,.412,.063,c,null,0,0,.756)
  oval(x+.452,y+.35,z+.048,.135,.05,.139,steel,null,0,0,.756)
  box(x-.587,y+.031,z-.297,.454,.041,.046,wood,grain)
  oval(x-.916,y+.02,z-.297,.259,.041,.134,steel)
  if(id==='annex'){
   cyl(x-.768,y+.027,z+.106,.222,.056,.222,black)
   cyl(x-.768,y+.189,z+.106,.155,.295,.155,0xffcc66,shade,0,0,0,'unlit')
   cyl(x-.768,y+.357,z+.106,.195,.065,.195,black)
   for(let s of [-1,1])cyl(x-.768+s*.091,y+.205,z+.106,.014,.285,.014,steel)
   shape(ring,x-.768,y+.39,z+.106,.089,.129,.083,steel)
   light(x-.765,y+.224,z+.098,1.42,.84)
  }
  setFocus(null)
 }
 // Moving highlights on wet window panes.
 const drops=[]
 for(let [x,z] of [[-10.86,-7.09],[10.86,-1.37],[10.86,-12.46],[-10.86,2.29]]){
  for(let i=0;i<34;i++)drops.push([x,rand()*1.23,z+rand()*1.83-.915,.027+rand()*.089])
 }
 const geom=new T.BufferGeometry(),array=new Float32Array(drops.length*6)
 geom.setAttribute('position',new T.BufferAttribute(array,3))
 const streaks=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xb1deed,transparent:true,opacity:.38,depthWrite:false}))
 streaks.frustumCulled=false;scene.add(streaks)
 return t=>{
  drops.forEach(([x,offset,z,v],i)=>{
   const y=2.304-(offset+t*v)%1.21
   array.set([x,y,z,x,y+v*.78,z+.001],6*i)
  })
  geom.attributes.position.needsUpdate=true
 }
}

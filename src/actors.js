import * as T from 'three'
import {people,ids} from './case.js'

// Meshes are combined by joint. The character can turn, breathe, blink and speak
// without making each strand of hair or button a separate draw call.
function part(parent,material,id,hits){
 const node=new T.Group();parent.add(node)
 const pos=[],norm=[],col=[],indices=[]
 function add(geo,color,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  const c=new T.Color(color),n=pos.length/3
  geo.scale(w,h,d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z)
  const p=geo.attributes.position,q=geo.attributes.normal
  for(let i=0;i<p.count;i++){
   pos.push(p.getX(i),p.getY(i),p.getZ(i));norm.push(q.getX(i),q.getY(i),q.getZ(i));col.push(c.r,c.g,c.b)
  }
  if(geo.index)for(const i of geo.index.array)indices.push(i+n)
  else for(let j=0;j<p.count;j++)indices.push(n+j)
  geo.dispose()
 }
 function finish(){
  const m=new T.BufferGeometry()
  m.setIndex(indices)
  for(const [k,ar] of [['position',pos],['normal',norm],['color',col]])m.setAttribute(k,new T.Float32BufferAttribute(ar,3))
  const mesh=new T.Mesh(m,material);mesh.userData.target=id;node.add(mesh);hits.push(mesh);mesh.layers.enable(1)
  return node
 }
 const round=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(new T.SphereGeometry(1,18,12),color,x,y,z,w,h,d,rx,ry,rz)
 const path=(color,r,...coords)=>{
  const points=coords.map(a=>new T.Vector3(...a))
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*3,r,6,false),color)
 }
 function strip(color,points,tris){
  const m=new T.BufferGeometry()
  m.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));m.setIndex(tris);m.computeVertexNormals();add(m,color)
 }
 function patch(color,...points){
  const index=[]
  for(let i=2;i<points.length;i++)index.push(0,i-1,i)
  strip(color,points,index)
 }
 function loft(c,rows,power=1,steps=32){
  let points=[],tris=[]
  const fn=v=>Math.sign(v)*Math.pow(Math.abs(v),power)
  for(let k=0;k<rows.length;k++){
   let [y,w,d,z=0,x=0]=rows[k]
   for(let j=0;j<steps;j++){
    const a=2*Math.PI*j/steps
    points.push([x+w*fn(Math.sin(a)),y,z+d*fn(Math.cos(a))])
    const i=k*steps+j,r=k*steps+(j+1)%steps
    if(k>0)tris.push(i-steps,r-steps,i,i,r-steps,r)
   }
  }
  strip(c,points,tris)
 }
 return {node,round,path,loft,add,patch,finish}
}
export function actor(id,base,hits){
 const [, , ,x,z]=people[id],root=new T.Group(),index=ids.indexOf(id)
 const lady=id==='irina',doc=id==='levin',young=id==='gleb',worker=id==='petr'
 const skin=[0xf2bc9e,0xe5a77e,0xe5b391,0xc18964][index]
 const darkSkin=[0xc27f6c,0xaf7252,0xc88d72,0x965840][index]
 const hair=[0x4e2118,0x321f19,0xc0b29e,0x6d5142][index]
 const highlight=[0x783c28,0x513328,0xe8dbc4,0x847266][index]
 const suit=[0x812d41,0x30485e,0x555351,0x51573e][index],trim=[0x4f1b30,0x162733,0x2a292c,0x30372e][index]
 const shirt=worker?0x854339:lady?0xeed3af:doc?0xffeed9:0xb8c5c6
 const trousers=lady?0x39232c:worker?0x3e382e:0x292d34
 const buttons=0xae8552,leather=0x291e1d
 root.position.set(x,0,z)
 root.scale.set(worker?1.09:lady?.94:1,young?1.045:lady?.985:doc?1.01:.99,1)
 const material=base.clone();material.vertexColors=true;material.onBeforeCompile=base.onBeforeCompile
 const legs=part(root,material,id,hits)
 for(const dir of [-1,1]){
  const a=dir*(lady?.073:.109),b=dir*(lady?.083:worker?.162:.141),f=dir*(young?.065:worker?.045:.023)
  legs.round(leather,b,.061,.043+f,.067,.059,.137,0,dir*.14)
  legs.round(0x191617,b,.026,.043+f,.071,.025,.146,0,dir*.14)
  legs.loft(lady?0x302129:trousers,[[.07,.049,.066,f,b],[.117,.076,.081,f,b],[.155,.069,.079,f,b],[.22,.072,.077,f,b],[.43,.075,.09,.024+f,a],[.464,.086,.102,.018+f,a],[.53,.081,.099,.009+f,a],[.793,.101,.125,0,a],[.949,.097,.116,0,a]],.91)
  if(worker)legs.loft(leather,[[.095,.079,.084,f,b],[.31,.089,.092,f,b],[.34,.096,.095,f,b]],.91)
 }
 if(lady)legs.loft(trousers,[[.41,.232,.183],[.437,.231,.182],[.78,.197,.159],[.91,.198,.142],[1.028,.154,.12]],.88)
 legs.finish()
 const wrists=[],torso=part(root,material,id,hits),{path,round,loft,patch}=torso
 const w=worker?.258:lady?.192:.23,d=worker?.179:lady?.143:.148
 loft(suit,[[.793,w*.95,d],[.814,w*.971,d],[.86,w*.94,d*.98],[.99,w*.82,d*.92],[1.041,w*.825,d*.92],[1.205,w*.966,d,0],[1.272,w,d,.003],[1.365,w,.132],[1.4,w*.91,.111],[1.446,.102,.09],[1.456,.09,.068]],.86)
 loft(skin,[[1.355,.084,.085],[1.447,.066,.071],[1.559,.064,.071],[1.592,.071,.081]])
 // Shirt, collar, lapels and tie
 const front=d+.015
 patch(shirt,[0,1.122,front],[-.076,1.358,front],[-.079,1.421,front],[.079,1.421,front],[.076,1.358,front])
 patch(shirt,[-.079,1.421,front],[-.074,1.454,.073],[.074,1.454,.073],[.079,1.421,front])
 if(doc){
  patch(0x732f33,[-.03,1.385,.173],[.031,1.385,.173],[.014,1.35,.176],[-.014,1.35,.176])
  patch(0x883b3e,[-.013,1.35,.177],[.014,1.35,.177],[.037,1.117,.172],[0,1.073,.164],[-.035,1.117,.172])
 }
 if(young)loft(0x28303a,[[1.364,.086,.086,.013],[1.455,.081,.081,.012],[1.496,.077,.081,.012]],.95)
 for(const s of [-1,1]){
  patch(trim,[s*.075,1.437,.102],[s*.166,1.386,.111],[s*.105,1.316,front],[s*.062,1.36,front+.004])
  patch(trim,[s*.061,1.36,front+.003],[s*.152,1.30,front-.011],[0,1.025,d+.014])
  patch(shirt,[s*.064,1.45,.104],[s*.088,1.416,front+.009],[s*.055,1.335,front+.012],[0,1.401,front+.009])
  path(trim,.004,[s*.192,1.33,.092],[s*.149,1.153,d*.69],[s*.139,.982,d*.64],[s*.169,.835,d*.66])
  path(trim,.009,[s*.052,.939,d*.96],[s*.139,.929,d*.84],[s*.18,.942,d*.67])
  if(worker||young){
   patch(trim,[s*.053,1.283,d+.006],[s*.177,1.285,d*.82],[s*.175,1.152,d*.82],[s*.106,1.116,d],[s*.051,1.156,d+.008])
   round(buttons,s*.115,1.252,d+.006,.009,.009,.008)
  }
  const elbow=doc?.285:lady?.254:worker?.325:.296
  const wrist=doc?.084:lady?.038:worker?.282:.193
  const wristZ=doc?.212:lady?.204:worker?.076:.157
  const wristY=doc?1.047:lady?.921:worker?.808:.918
  const ey=worker?1.05:doc?1.083:1.04
  const arm=side=>[s*side,ey,.04]
  round(suit,s*(w-.018),1.322,0,.098,.09,.104)
  path(suit,.087,[s*(w-.017),1.326,0],[s*(w+.034),1.189,.01],arm(elbow))
  round(suit,s*elbow,ey,.04,.091,.09,.092)
  const tip=[s*wrist,wristY,wristZ],mid=[s*(elbow+wrist)*.5,(wristY+ey)*.5-.026,wristZ*.6+.037]
  const joint=new T.Group();torso.node.add(joint);joint.position.set(...arm(elbow))
  const fore=part(joint,material,id,hits)
  fore.node.position.copy(joint.position).negate()
  wrists.push(joint)
  fore.path(suit,.074,arm(elbow),mid,tip)
  fore.round(trim,...tip,.071,.062,.07)
  const hx=worker?wrist:doc?.03:lady?.014:.171,hy=wristY-(worker?.093:.041),hz=wristZ+.035+(s>0&&lady?.038:0)
  fore.round(skin,hx*s,hy,hz,.048,.067,.039,.2,0,s*(worker?.04:-.59))
  for(let k=0;k<4;k++)fore.round(skin,hx*s+(k-1.5)*.019,hy-.038,hz+.011,.012,.044-k*.003,.024,.15,0,s*-.17)
  fore.round(darkSkin,s*(hx-.038),hy,hz+.008,.017,.041,.016,0,0,-s*.55)
  fore.finish()
 }
 path(trim,.005,[0,.796,d],[0,.99,d*.93],[0,1.163,d*1.04])
 for(let i=0;i<4;i++)round(lady?0xe0b75e:buttons,.018,.856+i*.079,d*(i>2?1:.963),.012,.012,.009)
 if(lady){
  for(let k=0;k<=20;k++){const a=k*Math.PI/20;round(0xffdfb1,.089*Math.cos(a),1.436-.117*Math.sin(a),.107+.082*Math.sin(a),.009,.009,.009)}
  round(0x426b5f,0,1.297,.189,.014,.019,.009)
 }
 if(doc){
  torso.add(new T.BoxGeometry(.185,.222,.035),0x6a3726,.016,1.105,.195,1,1,1,.04,0,-.12)
  torso.add(new T.BoxGeometry(.163,.221,.008),0xe2ceac,.016,1.11,.215,1,1,1,.04,0,-.12)
  path(0x67452f,.01,[.117,1.31,.145],[.11,1.207,.16])
 }
 if(worker){
  for(let i=-1;i<=1;i++)path(0x813e26,.018,[0,1.457+i*.028,.099],[.075,1.46+i*.026,.07],[.073,1.45+i*.024,-.042])
  loft(0x914127,[[1.401,.108,.099],[1.463,.104,.1],[1.49,.093,.092]])
 }
 const body=torso.finish()
 const pivot=new T.Group();root.add(pivot);pivot.position.set(0,1.615,.013)
 const face=part(pivot,material,id,hits),R=face.round,P=face.path
 const jaw=worker?.096:lady?.071:young?.084:.088
 face.loft(skin,[[-.134,.028,.031,.034],[-.126,.049,.059,.032],[-.103,jaw,.079,.018],[-.068,.096,.095,.008],[-.029,.107,.105,.004],[.004,.11,.108,0],[.021,.107,.106,-.002],[.047,.109,.114,-.004],[.083,.103,.112,-.009],[.117,.085,.098,-.012],[.147,.052,.066,-.011],[.157,.005,.01]],.94,40)
 const eyeColor=lady?0x36554d:doc?0x445363:0x533627
 const eyes=part(pivot,material,id,hits)
 eyes.node.position.y=.014
 for(let s of [-1,1]){
  R(darkSkin,.106*s,-.013,.003,.021,.037,.021,-.11,0,s*-.18)
  R(skin,.111*s,-.015,.013,.012,.024,.015)
  if(lady){R(0xdbaf62,.114*s,-.054,.021,.009,.017,.008);R(0x33483f,.114*s,-.068,.021,.008,.012,.008)}
  const ax=.044*s
  eyes.round(0xfaf0dc,ax,0,.098,.026,.011,.009,0,s*.32)
  eyes.round(eyeColor,ax-s*.002,0,.106,.0096,.0102,.005)
  eyes.round(0x100f10,ax-s*.002,0,.11,.0059,.0061,.003)
  eyes.round(0xffffff,ax-.003,.003,.113,.0021,.002,.0014)
  eyes.path(0x492825,.0028,[.017*s,-.001,.105],[.034*s,.009,.11],[.051*s,.01,.104],[.071*s,.003,.087])
  P(darkSkin,.002,[.022*s,.004,.106],[.045*s,-.001,.102],[.067*s,.006,.09])
  P(doc?0x776659:hair,lady?.0039:.0063,[s*.018,.037,.113],[s*.036,.043,.111],[s*.056,lady?.048:.045,.102],[s*.08,.039,.079])
  if(doc){
   face.add(new T.TorusGeometry(.038,.0029,8,36),0x392d24,ax,.012,.121,1,.778,1,0,s*.155)
   P(0x40342e,.003,[.081*s,.019,.115],[s*.106,.023,.079],[s*.117,.009,.006])
  }
 }
 eyes.finish()
 if(doc||worker)for(let y of [.062,.075])P(darkSkin,.0011,[-.056,y,.088],[0,y-.002,.11],[.056,y,.088])
 face.loft(skin,[[-.046,.012,.011,.114],[-.038,.021,.018,.123],[-.029,.018,.02,.127],[.005,.014,.013,.113],[.037,.012,.006,.105]],.96,18)
 if(doc)P(0x392d24,.003,[-.009,.014,.129],[0,.018,.131],[.009,.014,.129])
 for(const s of [-1,1]){
  R(darkSkin,s*.015,-.039,.12,.011,.009,.012)
  R(0x6f4030,s*.013,-.044,.129,.0048,.0023,.0036)
 }
 const lip=lady?0x963735:0xb26b54
 R(lip,0,-.076,.103,.031,.006,.004)
 P(lady?0x913935:0x744139,.0032,[-.038,-.071,.095],[-.014,-.068,.104],[0,-.069,.107],[.014,-.068,.104],[.038,-.071,.095])
 const mouth=part(pivot,material,id,hits);mouth.node.position.set(0,-.072,.106)
 mouth.round(0x391b19,0,0,0,.029,.003,.003);mouth.finish()
 if(worker||doc){
  for(let s of [-1,1])for(let i=0;i<8;i++){
   const k=i*.002
   P(i%3?hair:highlight,.0034,[s*.002,-.053-k,.116],[s*.021,-.055-k,.112],[s*.039,-.063-k,.098],[s*.048,-.073-k,.088])
  }
  if(worker)face.loft(hair,[[-.145,.044,.052,.032],[-.129,.077,.076,.021],[-.107,.097,.088,.012],[-.089,.099,.091,.006]],.85)
 }
 // Hairline, temples, sculpted locks and cap
 R(hair,0,.033,-.061,.116,.138,.093)
 for(let s of [-1,1])R(hair,.097*s,.055,-.015,.021,.073,.08,.07,0,s*-.14)
 if(!doc){
  R(hair,0,.114,-.011,.111,.066,.121)
  if(lady)R(hair,0,-.003,-.12,.102,.099,.071)
  for(let i=0;i<14;i++){
   const k=i/13
   P(i%4===0?highlight:hair,.012,[.042,.114+.035*k,.083-.041*k],[-.016,.098+.073*k,.11-.121*k],[-.08,.085+.056*k,.077-.127*k],[-.101,.062+.03*k,.018-.1*k])
  }
  for(let i=0;i<8;i++)P(i%4?hair:highlight,.01,[.048,.113+i*.004,.087-i*.01],[.087,.092+i*.004,.064-i*.012],[.111,.044+i*.006,.025-i*.01])
  if(lady)for(let s of [-1,1])for(let i=0;i<6;i++)P(i===2?highlight:hair,.012,[s*.089,.093,.054-i*.014],[s*.111,.032,.055-i*.017],[s*.106,-.053,.012-i*.02],[s*.084,-.113,-.03-i*.014])
 }else for(let s of [-1,1])for(let k=0;k<10;k++)P(k%3?hair:highlight,.007,[s*.083,.108-k*.006,.061],[s*.108,.09-k*.006,.012],[s*.099,.066-k*.008,-.064])
 if(worker){
  R(0x53463b,0,.121,-.015,.145,.084,.158,0,0,-.08)
  R(0x382e27,0,.092,.089,.122,.014,.1,.095)
  R(0x574c3c,0,.085,0,.132,.029,.14)
  P(0x302b26,.003,[0,.198,-.013],[0,.175,.094],[0,.104,.139])
 }
 face.finish()
 const shift=1.67*index
 function animate(t,cam,n,speaking,opening,dt){
  const dx=cam.x-x,dz=cam.z-z,dist=Math.hypot(dx,dz)
  const near=dist<3.6,angle=near?Math.atan2(dx,dz):[2.72,-.92,1.15,1.92][index]+.19*Math.sin(t*.53+shift)
  const turn=Math.atan2(Math.sin(angle-root.rotation.y),Math.cos(angle-root.rotation.y))
  root.rotation.y+=turn*(1-Math.exp(-dt*(near?9.5:2.6)))
  const f=Math.sin(1.7*t+shift)
  body.scale.y=1+.003*f+.003*n*Math.sin(6*t);body.rotation.z=.005*Math.cos(t+shift)
  pivot.position.y=1.615+.004*f
  pivot.rotation.y=Math.max(-.4,Math.min(.4,turn*.6))+.035*Math.sin(t+shift)+n*.06*Math.sin(t*4)
  pivot.rotation.x=near?Math.atan2(root.scale.y*1.61-cam.y,Math.max(dist,.5))*.66+.018*Math.sin(t*2.7):.12+.11*Math.cos(.8*t+index)
  pivot.rotation.z=.022*Math.sin(.85*t+shift)
  const gesture=Math.sin(t*5+shift)*.65+Math.cos(t*7+shift)*.35
  pivot.rotation.x+=speaking?.049*gesture:n*.017*gesture
  if(speaking)pivot.rotation.y+=.084*Math.sin(t*1.73+shift)
  eyes.node.position.x=Math.sin(t*1.8+shift)*.0018+n*.0019*Math.sin(t*6)
  eyes.node.scale.y=Math.max(.045,Math.min(1,Math.abs((t+shift)%4.1-2)*12))
  mouth.node.scale.y=1+opening*3.1
  const restless=(.5+.5*Math.cos(t*(young?2.45:1.45)+shift))**4
  const active=(speaking?.85:.22)+n*.7
  wrists.forEach((joint,i)=>{
   const sign=i===0?-1:1
   const beat=i===1?restless:.38*restless
   joint.rotation.x=-(worker?.58:lady?.123:young?.49:.139)*active*beat
   joint.rotation.z=-sign*(doc?.18:young?.21:.07)*active*beat
  })
  if(!near) {
   pivot.rotation.y+=.21*Math.sin(t*.92+shift)
   pivot.rotation.x+=doc?.26*restless:lady?.073*restless:0
  }
 }
 return {root,head:pivot,animate,eyes:eyes.node,mouth:mouth.node}
}

// The professor has a fixed pose on the study floor. Local Y runs from heel
// to head and Z goes from the back to the front of the jacket.
export function professor(base,hits){
 const root=new T.Group(),pose=new T.Group(),material=base.clone()
 material.vertexColors=true;material.onBeforeCompile=base.onBeforeCompile
 root.position.set(-5.195,0,-10.435)
 root.rotation.y=-.065
 root.add(pose)
 pose.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
  new T.Vector3(0,0,-1),new T.Vector3(-1,0,0),new T.Vector3(0,1,0)))
 pose.position.set(.888,.169,0)
 const mesh=parent=>part(parent,material,'victim',hits)
 const body=mesh(pose),{round:r,loft,patch,path}=body
 const coat=0x5d4939,trim=0x382d27,wool=0x352f30,black=0x211c1a,shirt=0xe1d7b8
 const skin=0xd4a88b,lip=0x966659,bronze=0xad8250,silk=0x732f2c
 // Unevenly bent knees and worn leather shoes.
 for(const s of [-1,1]){
  const near=s<0,k=near?1:0,dx=near?-.229:.122
  const footX=near?-.241:.068,footY=near?.128:.079
  const half=near?.21:.045
  const turn=near?-.91:.72
  body.loft(wool,[
   [footY,.069,.061,-.053,footX],[footY+.063,.082,.068,-.044,footX],[footY+.082,.078,.073,-.031,footX],
   [.248,.083,.086,.009,footX],[.4,.083,.084,half*.74,dx],[.49,.082,.086,half,dx],
   [.531,.084,.085,half+.003,dx],[.589,.095,.092,half*.92,dx*.95],
   [.738,.107,.116,.03+.065*k,s*.132],[.88,.113,.132,.007,s*.105],[.961,.101,.121,.005,s*.098]
  ],.9)
  path(0x514337,.005,[footX,footY+.04,.02],[dx,.38,half*.72+.08],[dx,.519,half+.09],[s*.133,.738,.146+.064*k])
  r(black,footX,footY-.024,-.052,.069,.069,.076,0,turn)
  const xx=footX+.074*Math.sin(turn)
  r(0x362623,xx,footY-.025,.022,.071,.067,.144,0,turn)
  r(0x151313,xx,footY-.075,.022,.075,.022,.146,0,turn)
  for(let i=0;i<3;i++)path(0x785647,.003,[footX-.026,footY+i*.013,.034],[footX,footY+i*.013,.044],[footX+.026,footY+i*.013,.035])
 }
 // Jacket, collar, waistcoat, loose tie, breast pocket and a small pin.
 loft(coat,[[.799,.217,.132,-.016],[.87,.222,.143,-.004],[1.045,.202,.152],[1.224,.229,.155],[1.339,.243,.141],[1.387,.192,.117],[1.442,.101,.082]],.78)
 loft(skin,[[1.366,.081,.081],[1.529,.068,.071,-.011]])
 patch(shirt,[-.104,1.403,.126],[.114,1.402,.123],[.097,1.279,.158],[.003,1.088,.163],[-.086,1.27,.161])
 for(const s of [-1,1]){
  patch(trim,[s*.077,1.428,.109],[s*.181,1.353,.117],[s*.103,1.285,.161],[s*.158,1.261,.159],[.003,1.014,.157])
  patch(shirt,[s*.072,1.449,.067],[s*.105,1.392,.139],[s*.063,1.325,.168],[0,1.403,.153])
  path(trim,.006,[s*.058,.934,.151],[s*.162,.93,.125])
 }
 for(let i=0;i<3;i++)r(bronze,0,.878+i*.069,.151,.012,.012,.005)
 patch(silk,[-.04,1.388,.152],[.021,1.38,.161],[.007,1.339,.172],[-.024,1.337,.172])
 patch(silk,[-.024,1.339,.175],[.008,1.339,.174],[-.035,1.128,.179],[-.092,1.054,.169],[-.11,1.098,.166])
 path(0xdcc69c,.004,[.122,1.216,.146],[.172,1.232,.119],[.199,1.231,.099])
 r(bronze,.127,1.325,.147,.013,.013,.007)
 // One hand has fallen open. The opposite elbow rests beside the papers.
 for(const s of [-1,1]){
  const open=s<0
  const shoulder=[s*.215,1.327,-.035],elbow=[s*(open?.361:.324),1.054,-.074]
  const wrist=[s*(open?.47:.378),open?.789:1.324,-.091]
  r(coat,...shoulder,.093,.092,.105)
  path(coat,.087,shoulder,[s*.273,1.208,-.061],elbow)
  r(coat,...elbow,.084,.086,.078)
  path(coat,.071,elbow,[s*(open?.421:.412),open?.921:1.19,-.085],wrist)
  r(shirt,...wrist,.064,.041,.059)
  const [x,y,z]=wrist,dir=open?-1:1,hand=x+(open?-.032:.028)
  r(skin,hand,y+dir*.074,z-.014,.052,.079,.031,0,.23,-.27)
  for(let i=0;i<4;i++){
   const off=.021*(i-1.5),len=.149+.024*Math.sin(i*.95)
   path(skin,.011,[hand+off,y+dir*.112,z-.018],[hand+off*1.14,y+dir*len,z-.024],[hand+off*1.32,y+dir*(len+.021),z-.01])
  }
  r(skin,hand+.044,y+dir*.056,z+.003,.021,.047,.021,.18,0,.71*dir)
  if(open){
   r(0x4e3122,x+.018,y+.049,z,.069,.016,.063)
   r(bronze,x+.017,y+.047,z+.057,.028,.028,.009)
   r(0xe1d7b8,x+.017,y+.047,z+.066,.022,.022,.004)
  }
 }
 body.finish()
 const skull=new T.Group()
 pose.add(skull);skull.position.set(0,1.59,-.017);skull.rotation.set(.05,-.65,.056,'YXZ')
 const face=mesh(skull),f=face.round,p=face.path
 const grey=0x80766b,white=0xb9ada1
 face.loft(skin,[[-.138,.033,.043,.039],[-.118,.071,.068,.028],[-.082,.092,.092,.011],[-.043,.108,.107,.004],[.021,.113,.107],[.073,.108,.106,-.005],[.115,.091,.092,-.008],[.15,.054,.063,-.016],[.163,.015,.022]],.93,36)
 f(grey,0,.031,-.052,.122,.137,.102)
 f(grey,0,.134,-.008,.093,.047,.098,-.14)
 for(const s of [-1,1]){
  f(skin,.11*s,-.013,.002,.019,.036,.022)
  f(grey,s*.1,.057,-.014,.019,.066,.071,0,.08,s*.09)
  for(let i=0;i<7;i++)p(i%3?grey:white,.0055,[s*.1,.028+i*.009,.046],[s*.108,.065+i*.009,-.007],[s*.084,.098+i*.009,-.062])
  // Closed eyelids
  p(0x6b4736,.0023,[s*.018,.006,.107],[s*.045,.001,.102],[s*.071,.007,.084])
  p(grey,.0055,[s*.02,.032,.109],[s*.052,.039,.1],[s*.078,.028,.083])
  f(0xbc876f,s*.014,-.034,.116,.012,.009,.012)
  for(let i=0;i<5;i++)p(i%2?white:grey,.003,[0,-.055-i*.003,.111],[s*.026,-.058-i*.003,.106],[s*.044,-.068-i*.003,.092])
 }
 face.loft(skin,[[-.042,.016,.011,.113],[-.028,.021,.022,.123],[.004,.012,.011,.11],[.039,.009,.005,.104]])
 p(lip,.0033,[-.033,-.079,.099],[0,-.076,.103],[.032,-.078,.097])
 for(let i=0;i<11;i++)p(i%3?grey:white,.006,[.075-i*.012,.141,.064],[.052-i*.008,.16,.058],[-.071,.122-i*.002,.065])
 face.finish()
 const glasses=mesh(pose)
 for(const s of [-1,1]){
  glasses.add(new T.TorusGeometry(.039,.0036,7,28),bronze,-.275+s*.048,1.574,-.145,1,.75,1,0,0,-.14)
  glasses.path(0x352824,.0035,[-.275+s*.086,1.579,-.142],[-.275+s*.077,1.616,-.093],[-.275+s*.041,1.664,-.113])
 }
 glasses.path(bronze,.0035,[-.287,1.577,-.145],[-.275,1.586,-.142],[-.263,1.577,-.145])
 glasses.finish()
 return {root,angle:1.17}
}


import * as T from 'three'
import {people,ids,rooms,locations} from './case.js'
import {floorPlan,free,move,roomAt,stride} from './plan.js'
import {actor,professor} from './actors.js'
import {makeProp,sparkle,placard} from './props.js'
import {details,roomsInUse} from './scene-detail.js'
import {shadows} from './shadows.js'
import * as speech from './speech.js'
import * as tex from './textures.js'
const {rand}=tex,PI=Math.PI
const white=0xffffff,walnut=0x66371f,oak=0xb3794b,gold=0xb38b4e,ink=0x201c1a
export function createWorld(canvas){
 const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
 if(!context)throw Error('WebGL 2')
 const renderer=new T.WebGLRenderer({canvas,context,antialias:true})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5))
 const camera=new T.PerspectiveCamera(67,1,.06,110),scene=new T.Scene()
 scene.background=new T.Color(0x637b90);scene.fog=new T.FogExp2(0x51677e,.029)
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),sphere=new T.SphereGeometry(.5,14,10),tube=new T.CylinderGeometry(.5,.5,1,24)
 const grain=tex.wood(),boards=tex.wood(9),wall=tex.wallpaper(),carpet=tex.rug(),art=tex.landscape(),shade=tex.lampshade(),paper=tex.paper()
 const materials=new Map(),groups=new Map(),lights=[],colliders=[],hits=[],actors={},props=[]
 const shadePass=shadows(renderer,scene)
 let parent=null,focus=null,casts=false,wallPart=false
 function lighting(s,wallSurface=false){
  Object.assign(s.uniforms,shadePass.uniforms)
  s.uniforms.bulbs={value:lights}
  s.vertexShader='varying vec3 wp; varying vec3 wn;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 pw=vec4(transformed,1.);
   vec3 norm=normal;
   #ifdef USE_INSTANCING
   pw=instanceMatrix*pw;
   mat3 im=mat3(instanceMatrix);
   norm=im*(norm/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
   #endif
   wp=(modelMatrix*pw).xyz;wn=normalize(mat3(modelMatrix)*norm);
   #include <project_vertex>`)
  s.fragmentShader=shadePass.shader+`varying vec3 wp; varying vec3 wn; uniform vec4 bulbs[${lights.length}];\n`+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 n=normalize(wn);
   if(dot(cameraPosition-wp,n)<0.)n=-n;
   bool house=abs(wp.x)<11.05&&wp.z<4.05&&wp.z> -14.05&&wp.y<2.86;
   float day=house?.35:.63;
   vec3 light=vec3(.53,.69,.94)*day*(.73+.27*n.y);
   float warmth=0.;
   for(int i=0;i<${lights.length};i++){
    vec3 v=bulbs[i].xyz-wp;
    float d=dot(v,v);
    float att=max(0.,1.-d*.032);
    warmth+=bulbs[i].w*att*att*(.21+.79*max(dot(n,v)*inversesqrt(d+.003),0.))/(.31+d);
   }
   float pulse=.975+.014*sin(elapsed*3.2+wp.x)+.011*cos(elapsed*8.9);
   light+=vec3(1.,.665,.36)*warmth*pulse;
   vec3 viewDir=normalize(cameraPosition-wp);
   #ifdef USE_COLOR
   light+=vec3(.39,.33,.31)*(.4+.6*max(0.,dot(n,viewDir)));
   #endif
   if(house)light+=vec3(.14,.28,.44)*smoothstep(7.6,11.,abs(wp.x))*(1.+n.x*sign(wp.x));
   if(studio<.5){
    ${wallSurface?'':'light*=1.-coverage(wp,n)*.51;'}
   }
   else {
    vec3 key=normalize(viewDir+vec3(-.6,.7,.13));
    light=vec3(.43,.438,.48)+vec3(.92,.766,.625)*max(0.,dot(n,key))+.22*max(0.,n.y);
    light+=vec3(.39,.27,.15)*pow(max(0.,1.-abs(dot(n,viewDir))),3.);
   }
   float ao=mix(.59,1.,smoothstep(0.,.37,wp.y));
   if(abs(n.y)>.7)ao=1.;
   if(house && abs(wp.x)<2.05)ao*=1.-.37*(1.-smoothstep(0.,.36,2.-abs(wp.x)))*abs(n.y);
   diffuseColor.rgb*=light*ao;`)
 }
 const mat=(map,mode='lit')=>{
  const key=mode+'-'+(map?.uuid||'flat')
  if(materials.has(key))return materials.get(key)
  const m=new T.MeshBasicMaterial({map:map||null,side:T.DoubleSide})
  if(mode==='glass'){m.transparent=true;m.opacity=.23;m.depthWrite=false}
  if(mode==='lit')m.onBeforeCompile=s=>lighting(s,false)
  if(mode==='wall')m.onBeforeCompile=s=>lighting(s,true)
  materials.set(key,m);return m
 }
 function shape(geo,x,y,z,w,h,d,color,map,rx=0,ry=0,rz=0,mode='lit'){
  const material=mat(map,wallPart&&mode==='lit'?'wall':mode),mesh=new T.Mesh(geo,material)
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,ry,rz,'YXZ')
  mesh.userData.target=focus;mesh.updateMatrixWorld()
  if(parent){
   mesh.material=material.clone();mesh.material.onBeforeCompile=material.onBeforeCompile;mesh.material.color.set(color)
   if(casts&&geo!==plane)mesh.layers.enable(1)
   parent.add(mesh)
  }else{
   const key=geo.uuid+material.uuid+casts
   if(!groups.has(key))groups.set(key,{geo,material,casts:casts&&geo!==plane,instances:[]})
   groups.get(key).instances.push([mesh.matrixWorld,new T.Color(color)])
  }
  if(geo!==plane)hits.push(mesh)
  return mesh
 }
 const box=(...params)=>shape(cube,...params),oval=(...p)=>shape(sphere,...p),cyl=(...p)=>shape(tube,...p)
 const pic=(x,y,z,w,h,map,ry=0,rx=0,color=white,mode='lit')=>shape(plane,x,y,z,w,h,1,color,map,rx,ry,0,mode)
 function solid(x,z,w,d){colliders.push([x-w/2,x+w/2,z-d/2,z+d/2])}
 function block(x,y,z,w,h,d,c,m){solid(x,z,w,d);return box(x,y,z,w,h,d,c,m)}
 function repeat(t,a,b){const m=t.clone();m.repeat.set(a,b);m.needsUpdate=true;return m}
 const halo=tex.spot('#ffb452')
 function light(x,y,z,strength,size=.95){
  lights.push(new T.Vector4(x,y,z,strength))
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,opacity:.32,depthWrite:false}))
  s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s)
 }
 const shadeMat=new T.MeshBasicMaterial({map:tex.spot('#080403'),transparent:true,opacity:.87,depthWrite:false})
 function shadow(x,z,w,d,y=.012){
  const m=new T.Mesh(plane,shadeMat);m.position.set(x,y,z);m.rotation.x=-PI/2;m.scale.set(w,d,1);scene.add(m)
 }
 const orient=(axis,k,u)=>axis==='x'?[k,u]:[u,k]
 function beam(axis,k,u,y,w,h,d,c,m,mode){
  const [x,z]=orient(axis,k,u)
  return box(x,y,z,w,h,d,c,m,0,axis==='x'?PI/2:0,0,mode)
 }
 const {walls,doors}=floorPlan()
 // Keep the lamp gradients on wallpaper, paneling, trim and doors.
 // Furniture on the far side of the partition may cast onto the floor only.
 wallPart=true
 const panelWood=repeat(boards,2,1)
 for(const {axis,k,a,b,style} of walls){
  const u=(a+b)/2,w=b-a,[x,z]=orient(axis,k,u),glass=style==='greenhouse',outer=style!=='house'
  solid(x,z,axis==='x'?.17:w,axis==='x'?w:.17)
  const part=(...p)=>beam(axis,k,u,...p)
  if(glass){
   part(1.4,w,2.8,.1,0x93c1cf,null,'glass')
   for(let j=0;j<=Math.ceil(w);j++)beam(axis,k,a+w*j/Math.ceil(w),1.4,.08,2.8,.16,0x42594e)
   for(let y of [.15,1.38,2.75])part(y,w,.1,.16,0x455b53)
   continue
  }
  const tone=outer?0xa8987a:Math.abs(k)===2?0x718475:0x9b9979
  part(1.4,w+.02,2.8,.15,tone,repeat(outer?boards:wall,w/1.6,1.75))
  part(.48,w,.96,.18,0x865331,panelWood)
  for(let i=0;i<w;i+=.46)beam(axis,k,a+i,.48,.042,.86,.216,walnut,grain)
  for(const [y,h,d,c] of [[.09,.17,.23,0x452817],[.93,.11,.235,walnut],[1,.035,.25,oak],[2.72,.16,.28,walnut],[2.61,.045,.23,oak]])part(y,w,h,d,c,grain)
 }
 for(const {axis,k,mid,width,id,style} of doors){
  const [x,z]=orient(axis,k,mid),a=axis==='x'
  beam(axis,k,mid,2.55,width,.5,.16,0x777557,wall)
  for(const s of [-1,1]){
   const edge=mid+s*(width/2+.065)
   beam(axis,k,edge,1.16,.16,2.32,.29,walnut,grain)
   beam(axis,k,edge+s*.072,1.16,.024,2.32,.315,oak)
   beam(axis,k,edge,.14,.196,.28,.32,0x472012)
  }
  beam(axis,k,mid,2.3,width+.4,.16,.31,walnut,grain)
  beam(axis,k,mid,2.395,width+.46,.05,.35,oak,grain)
  const dir=a?-Math.sign(k):-1
  beam(axis,k+dir*.145,mid,2.23,1.14,.244,.065,gold)
  pic(x+(a?dir*.18:0),2.23,z+(a?0:dir*.18),1.1,.22,tex.sign(rooms[id]?.[0]||'Двор'),a?dir*PI/2:PI,0,white,'unlit')
  if(style!=='house')light(x,2.31,z-.57,1.9)
 }
 wallPart=false
 box(0,-.065,-5,22,.13,18,0xb99772,repeat(boards,6,12))
 box(0,2.89,-5,22.4,.18,18.4,0xb6a184,repeat(boards,5,8))
 for(let i=-13.6;i<4;i+=2.95)box(0,2.71,i,4,.18,.16,0x694126,grain)
 for(let x of [-16,16]){
  box(x,-.06,13.5,8,.12,7,0xb8a285,repeat(boards,3,4))
  box(x,2.86,13.5,8.4,.14,7.4,x<0?walnut:0x789699,null,0,0,0,x<0?'lit':'glass')
  for(let i=-4;i<=4;i++)box(x+i,2.79,13.5,.075,.105,7,0x384239)
 }
 box(0,-.09,2,95,.14,85,0x594e36,repeat(boards,24,29))
 box(0,-.045,4.85,3.8,.09,1.72,0x997555,boards)
 pic(0,.009,-4.75,1.73,16.9,repeat(carpet,1,6.6),0,-PI/2)
 function windowFrame(x,z,w){
  solid(x,z,w,.16)
  for(let y of [.36,2.58])box(x,y,z,w,y===.36?.72:.46,.16,walnut,grain)
  for(let j=-2;j<=2;j++)box(x+w*j/4,1.54,z,.06,1.78,.13,0x463222)
  for(let y of [.73,1.82,2.36])box(x,y,z,w,.076,.24,walnut)
  box(x,1.54,z,w,1.66,.025,0x85aed6,null,0,0,0,'glass')
 }
 wallPart=true;windowFrame(0,-14,2.3);wallPart=false
 for(let x of [-1.13,1.13])for(let i=0;i<6;i++)cyl(x+Math.sign(x)*i*.09,1.43,-13.7,.155,2.46,.142,i%2?0x75392c:0x532723)
 function frame(x,y,z,w,h,yaw=0){
  const face=(depth,W,H,c)=>box(x+depth*Math.sin(yaw),y,z+depth*Math.cos(yaw),W,H,.048,c,grain,0,yaw)
  face(0,w,h,walnut);face(.032,w-.076,h-.076,0xe4b764);face(.059,w-.113,h-.113,0x462e19)
  pic(x+.085*Math.sin(yaw),y,z+.085*Math.cos(yaw),w-.16,h-.16,art,yaw)
 }
 for(const s of [-1,1])for(let [z,w,h] of [[-4.9,1.8,1.11],[-7.3,.77,.91],[-11.8,1.23,.87],[2.04,1.42,1.06]])frame(1.89*s,1.85,z,w,h,-s*PI/2)
 function pendant(x,z,power){
  cyl(x,2.61,z,.034,.4,.034,ink)
  cyl(x,2.47,z,.155,.095,.155,gold)
  oval(x,2.36,z,.48,.26,.48,0xffdb94,shade,0,0,0,'unlit')
  cyl(x,2.31,z,.47,.02,.47,gold);oval(x,2.256,z,.22,.11,.22,0xfff9d1,null,0,0,0,'unlit')
  light(x,2.21,z,power,1.68)
 }
 for(let z of [-11.4,-5.7,-.15])pendant(0,z,3.6)
 for(let id of locations){const [,,l,r,n,s]=rooms[id];pendant((l+r)/2,(s+n)/2,id==='greenhouse'?2:4.7)}
 casts=true
 function lamp(x,y,z,banker=false,stand=false){
  const a=stand?1.38:.58
  cyl(x,y+.04,z,.33,.072,.33,ink)
  cyl(x,y+.09,z,.236,.055,.236,gold)
  cyl(x,y+a*.5,z,.055,a,.055,gold)
  oval(x,y+a*.47,z,.158,.27,.158,banker?gold:0x582e1d)
  if(banker){
   oval(x,y+a,z,.56,.25,.32,0x298044,null,0,0,0,'unlit')
   oval(x,y+a-.086,z,.47,.14,.26,0xffefb5,null,0,0,0,'unlit')
  }else{
   shape(new T.CylinderGeometry(.186,.326,.39,48,1,true),x,y+a,z,1,1,1,white,shade,0,0,0,'unlit')
   for(let [b,d] of [[.193,.38],[-.194,.655]])cyl(x,y+a+b,z,d,.016,d,0x844011)
   oval(x,y+a+.21,z,.065,.09,.065,gold)
  }
  light(x,y+a-.09,z,1.67,1.25)
 }
 function table(x,z,w,d,y=.84){
  shadow(x,z,w*1.6,d*1.8)
  block(x,y-.05,z,w,.1,d,0x995834,grain)
  box(x,y-.155,z,w-.071,.145,d-.076,walnut,grain)
  for(let a of [-1,1])for(let b of [-1,1]){
   const xx=x+a*(w*.5-.105),zz=z+b*(d*.5-.105)
   box(xx,y*.41,zz,.109,y*.82,.109,walnut,grain)
   box(xx,.152,zz,.14,.08,.14,oak,grain)
  }
 }
 table(1.575,1.89,.695,2.25,.875)
 lamp(1.585,.876,1.22)
 function phone(x,y,z){
  const black=0x171719
  box(x,y+.055,z,.35,.11,.485,black);box(x,y+.132,z,.294,.13,.416,black,null,0,0,.2)
  cyl(x-.065,y+.198,z,.227,.029,.227,gold,null,0,0,.22)
  cyl(x-.065,y+.215,z,.105,.021,.105,0xe9d2a4,null,0,0,.22)
  for(let i=0;i<10;i++){let t=i*.56;const dx=Math.cos(t)*.086;cyl(x-.065+dx,y+.215+dx*.22,z+.086*Math.sin(t),.034,.009,.034,black,null,0,0,.22)}
  oval(x+.075,y+.287,z,.119,.1,.579,black)
  for(let a of [-1,1]){
   cyl(x+.076,y+.245,z+a*.22,.15,.105,.15,black)
   oval(x+.076,y+.292,z+a*.22,.154,.107,.15,black)
  }
  for(let i=0;i<21;i++)oval(x+.12-.009*i,y+.035+.21*Math.exp(-i*.27),z+.29+.012*i,.041,.045,.04,black)
 }
 phone(1.526,.876,1.969)
 for(let i=0;i<4;i++)pic(1.55+i*.024,.878+i*.003,2.49,.348,.47,paper,i*.12,-PI/2)
 for(let s of [-1,1])for(let z of [-3,-7.8,-12.6]){
  box(s*1.844,1.73,z,.118,.324,.136,gold)
  cyl(s*1.765,1.835,z,.17,.28,.17,0xffdb98,shade,0,0,0,'unlit')
  cyl(s*1.765,1.69,z,.197,.038,.197,oak);light(s*1.67,1.805,z,1.17,.77)
 }
 const heights={study:.86,kitchen:.91,bedroom:.77,living:.5,annex:.87,greenhouse:.82}
 function plant(x,y,z,s=1){
  cyl(x,y+.13*s,z,.34*s,.26*s,.34*s,0x964528)
  cyl(x,y+.24*s,z,.38*s,.05*s,.38*s,0xac603d)
  for(let i=0;i<11;i++){
   const a=i*2.4
   oval(x+Math.cos(a)*s*.126,y+s*(.41+rand()*.21),z+Math.sin(a)*s*.126,.146*s,(.45+rand()*.38)*s,.079*s,i%2?0x34582c:0x5c773b,null,0,a,.35+rand()*.44)
  }
 }
 function shelf(x,z,kind){
  block(x,1.14,z,.58,2.28,3.8,0x553320,grain)
  const d=x<0?1:-1
  for(let i=0;i<5;i++){
   const y=.18+.43*i
   box(x+.35*d,y,z,.22,.07,3.87,oak,grain)
   if(kind==='books'){
    for(let n=0;n<28;n++){
     let zz=z+n*.128-1.73,h=.205+rand()*.17
     box(x+.34*d,y+h/2+.033,zz,.171,h,.113,[0x6b322e,0x283c42,0x90613a,0x5f4c38,0x324531][Math.floor(rand()*5)])
     box(x+.43*d,y+.097,zz,.009,.023,.1,gold)
    }
   }else for(let j=-1;j<2;j++)box(x+.28*d,y+.195,z+j*1.1,.234,.32,.88,0xb28963)
  }
 }
 shelf(-10.52,-10.07,'books');shelf(-10.52,-1,'cups');shelf(-19.42,14,'box')
 frame(-6.83,1.8,-13.87,1.728,1.07)
 for(let id of locations){
  const [,,,,,,x,z]=rooms[id],y=heights[id]
  focus=id
  table(x,z,id==='bedroom'?1.09:id==='kitchen'?3.88:2.33,id==='bedroom'?.87:1.04,y)
  if(id==='study')lamp(x-.7,y,z-.19,true)
  if(id==='bedroom'){
   box(x,.34,z,1.04,.68,.85,0x95623c,grain)
   for(let j of [.22,.49]){box(x,j,z+.431,.945,.235,.047,oak,grain);oval(x,j,z+.468,.068,.07,.07,gold)}
   lamp(x+.12,y,z-.1)
  }
  if(id==='kitchen'){
   box(x,y/2-.06,z,3.77,y-.12,.94,0x7d855e)
   box(x+1.12,y+.01,z,.97,.033,.69,0x898e8f)
   box(x+1.12,y+.03,z,.87,.037,.58,0x41494b)
   cyl(x+1.12,y+.241,z+.34,.06,.47,.06,0x959694)
   box(x+1.12,y+.458,z+.18,.063,.065,.37,0x959694)
   for(let i=0;i<7;i++)cyl(x-1.16,y+.016+i*.024,z,.4,.031,.4,0xd1c3a2)
   light(x+.6,1.92,z+.4,2.22)
  }
  if(id==='greenhouse')plant(x-.71,y,z+.13,.73)
  focus=null
 }
 // Bedroom and drawing room
 block(5.34,.32,-11.93,2.68,.64,3.19,0x643a29,grain)
 box(5.34,.635,-11.89,2.61,.232,3.08,0xe5d6b7)
 box(5.34,.745,-11.42,2.72,.123,2.21,0x7c4240)
 for(let x of [4.71,5.97])oval(x,.79,-12.89,1.19,.275,.7,0xf5ebd6)
 block(10.13,1.19,-9.6,1.19,2.38,3.3,walnut,grain)
 for(let i of [-1,1])box(9.49,1.22,-9.6+i*.8,.065,2.15,1.52,oak,grain)
 block(7,.314,3.064,3.97,.61,1.296,0x51583b)
 box(7,.784,3.478,3.99,.876,.39,0x68704d)
 for(let x of [5.247,8.753])box(x,.618,3,.394,.57,1.29,0x555739)
 for(let x of [5.868,7,8.132])box(x,.6,2.914,1.07,.23,.862,0x767750)
 frame(7,1.847,3.88,2.1,1.06,PI)
 lamp(4.374,0,2.88,false,true);solid(4.374,2.88,.42,.42)
 table(6,-4.18,2.3,.84,.69)
 box(6,.988,-4.18,1.119,.592,.537,0x9e6039,grain)
 box(6,1.04,-3.9,.988,.337,.036,0xe0c482)
 for(let i=0;i<13;i++)box(5.61+i*.035,1.04,-3.87,.018,.295,.018,ink)
 for(let x of [6.19,6.39])cyl(x,.872,-3.867,.109,.062,.109,gold,null,PI/2)
 for(let i=0;i<5;i++)block(-13.23,.406*(i+.5),15.43,.95,.405,.95,0xb79262)
 for(let x of [12.87,19.13]){
  table(x,13.63,1.2,5.84,.77)
  for(let j=0;j<6;j++)plant(x,.77,11.316+j*.94,1+rand()*.47)
 }
 for(let x of [-1.485,1.485]){plant(x,.01,-12.7,1.4);solid(x,-12.7,.45,.45)}
 const animateDetails=details({box,oval,cyl,pic,light,grain,paper,shadow,solid,scene,carpet,setFocus:id=>{focus=id}})
 const animateRooms=roomsInUse({scene,box,pic,oval,cyl,shape,shadow,solid,grain,paper,light,shade,setFocus:id=>{focus=id}})
 casts=false
 // Wet garden, birches and the closed gates
 for(let s of [-1,1]){
  const z=s===1?23:-18
  for(let i=-24;i<=24;i+=.3)box(i,.88+rand()*.04,z,.281,1.83,.135,walnut,grain)
  for(let i=-18;i<=23;i+=.3)box(s*24,.88+rand()*.04,i,.135,1.83,.28,walnut,grain)
  box(s*1.78,1.15,22.94,3.51,2.44,.2,0x364845,boards)
  box(s*1.78,1.15,22.8,3.97,.136,.136,0x282e2f,null,0,0,s*.49)
  for(let i=0;i<28;i++){
   const x=rand()*47-23,zz=rand()*40-18
   oval(s*23.51,.39,zz,1.84,.962+rand(),1.72,0x41472a)
   if(Math.abs(x)>4)oval(x,.44,z-s*.4,2.33,.79+rand(),1.4,0x535327)
  }
  for(let i=0;i<88;i++){
   const x=i%2?s*(25+rand()*12):rand()*67-34,zz=i%2?rand()*60-30:z+s*(1+rand()*14)
   cyl(x,3.41,zz,.22,7.88,.22,0x423e38)
   oval(x,5.59+rand()*4,zz,4,5+rand()*4,4,[0x263933,0x86552c,0x544e32][i%3])
  }
 }
 for(let i=0;i<754;i++){
  const x=rand()*48-24,z=rand()*41-18
  if(roomAt({x,z})==='yard')box(x,.002,z,.154,.006,.064,[0xa67330,0x754328,0xdb9331][i%3],null,0,rand()*PI)
 }
 function rain(){
  const data=[]
  for(let i=0;i<3900;i++){
   const x=rand()*54-27,z=rand()*47-21,y=rand()*10
   if(roomAt({x,z})==='yard')data.push(x,y,z,x-.032,y+.24,z)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
  const lines=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xb6d4e5,transparent:true,opacity:.36,depthWrite:false}))
  scene.add(lines)
  return dt=>{
   const a=geo.attributes.position
   for(let i=1;i<data.length;i+=6){a.array[i]-=dt*7;if(a.array[i]<0)a.array[i]+=10;a.array[i+3]=a.array[i]+.24}
   a.needsUpdate=true
  }
 }
 const drops=rain()
 for(const id of ids){
  const [,,,x,z]=people[id]
  actors[id]=actor(id,mat(null),hits);scene.add(actors[id].root)
  solid(x,z,.58,.56);shadow(x,z,1.35,1.13)
 }
 // Batch repeated primitive geometry. Raycasting uses the same transforms.
 for(let {geo,material,instances,casts} of groups.values()){
  const m=new T.InstancedMesh(geo,material,instances.length)
  instances.forEach(([mx,c],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,c)})
  if(casts)m.layers.enable(1)
  scene.add(m)
 }
 groups.clear()
 const victim=professor(mat(null),hits)
 scene.add(victim.root)
 solid(-5.195,-10.435,1.81,.735)
 shadow(-5.546,-10.435,1.84,1.115,.026)
 shadow(-4.691,-10.365,1.339,.83,.024)
 shadow(-5.893,-10.494,.506,.521,.027)
 const propStart=hits.length,exhibits=new Map(),photos=new Map()
 const sparkMaterial=new T.SpriteMaterial({map:sparkle,transparent:true,depthWrite:false})
 function mark(id){
  const entry=exhibits.get(id)
  if(entry){entry.spark.visible=false;entry.spark.layers.disable(0)}
 }
 function evidence(c,hidden,found={}){
  for(const g of props){
   scene.remove(g)
   g.traverse(o=>{if(o.isMesh)o.material.dispose()})
  }
  props.length=0;hits.length=propStart;exhibits.clear();photos.clear()
  shadePass.refresh();casts=true
  for(const id of locations){
   const [,,,,,,x,z]=rooms[id],y=heights[id],list=c.evidence.filter(e=>e.locationId===id)
   list.forEach((e,i)=>{
    if(hidden.includes(e.id))return
    const n=list.length,bed=id==='bedroom',desk=id==='study'
    const spacing=bed?.27:desk?.58:.684
    const u=x+(bed?-.243:desk?.144:0)+(i%3-(Math.min(n,3)-1)*.5)*spacing
    const v=z+(bed?.145:desk?.021:n>3?-.236:0)+Math.floor(i/3)*.417
    focus='e:'+e.id;parent=new T.Group();props.push(parent);scene.add(parent)
    parent.position.set(u,y+(desk?.022:.002),v)
    parent.rotation.y=i%2?-.19:.123
    const [label,height,angle]=makeProp(e,{box,pic,oval,cyl,shape})
    const spark=new T.Sprite(sparkMaterial)
    spark.position.set(u,parent.position.y+height+.118,v);spark.scale.setScalar(.095)
    spark.visible=!found[e.id];if(!spark.visible)spark.layers.disable(0);spark.userData.target=focus;hits.push(spark)
    scene.add(spark);props.push(spark)
    exhibits.set(e.id,{root:parent,angle,label,spark,base:spark.position.y})
    // Small numbered tents stand behind the objects, clear of the line of sight.
    if(!bed){
     parent=new T.Group();scene.add(parent);props.push(parent)
     parent.position.set(u+(desk||n<3?.203:.094),y+(desk?.017:0),z-.31)
     parent.rotation.y=.23
     for(const side of [-1,1])box(0,.068,.025*side,.167,.138,.007,0xf5c240,null,-.39*side)
     pic(0,.068,.031,.161,.132,placard(i+1),0,-.39)
    }
    parent=null;focus=null
   })
  }
  scene.updateMatrixWorld(true)
 }
 // Detail photographs use a temporary layer in the same scene. A live portrait
 // copies a small viewport before the normal frame replaces it.
 const lens=new T.PerspectiveCamera(33,1,.005,7),backdrop=new T.Color(0x302a25)
 const photoTarget=new T.WebGLRenderTarget(440,348,{samples:4})
 photoTarget.texture.colorSpace=T.SRGBColorSpace
 lens.layers.set(2)
 function capture(id,dest,live){
  const person=actors[id],subject=id==='victim'?victim:person||exhibits.get(id)
  if(!subject)return
  const root=subject.root,w=dest.width,h=dest.height
  const ctx=dest.getContext('2d'),old=scene.background,fog=scene.fog
  root.updateMatrixWorld(true)
  root.traverse(o=>o.layers.enable(2))
  lens.aspect=w/h;lens.updateProjectionMatrix()
  const at=new T.Vector3(),offset=new T.Vector3()
  if(person){
   at.set(0,1.533,.016).applyMatrix4(root.matrixWorld)
   offset.set(.068,.095,1.017).applyAxisAngle(new T.Vector3(0,1,0),root.rotation.y)
  }else{
   const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),a=subject.angle
   bounds.getCenter(at)
   const range=Math.max(Math.hypot(size.x,size.z*.32)/lens.aspect,size.y*Math.cos(a)+size.z*Math.sin(a)) * (a>1.3?2.36:2.08)
   offset.set(.19*Math.cos(a),Math.sin(a),Math.cos(a)).multiplyScalar(range)
  }
  lens.position.copy(at).add(offset);lens.lookAt(at)
  scene.background=backdrop;scene.fog=null;shadePass.uniforms.studio.value=1
  if(live){
   const ratio=renderer.getPixelRatio(),dw=Math.min(canvas.width,w),dh=Math.min(canvas.height,h)
   renderer.setScissorTest(true)
   renderer.setViewport(0,0,dw/ratio,dh/ratio);renderer.setScissor(0,0,dw/ratio,dh/ratio)
   renderer.render(scene,lens)
   ctx.drawImage(canvas,0,canvas.height-dh,dw,dh,0,0,w,h)
   renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight)
  }else{
   renderer.setRenderTarget(photoTarget);renderer.render(scene,lens)
   const pixels=new Uint8Array(w*h*4)
   renderer.readRenderTargetPixels(photoTarget,0,0,w,h,pixels);renderer.setRenderTarget(null)
   const image=ctx.createImageData(w,h)
   for(let y=0;y<h;y++)image.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-y-1)*w*4)
   ctx.putImageData(image,0,0)
  }
  scene.background=old;scene.fog=fog;shadePass.uniforms.studio.value=0
  root.traverse(o=>o.layers.disable(2))
 }
 function photo(id){
  if(photos.has(id))return photos.get(id)
  if(id!=='victim'&&!exhibits.has(id)&&!actors[id])return ''
  const dest=document.createElement('canvas');dest.width=440;dest.height=348
  capture(id,dest,false)
  const url=dest.toDataURL('image/jpeg',.92);photos.set(id,url);return url
 }
 const step=stride()
 let pose=step(0,false,0)

 const ray=new T.Raycaster();ray.far=2.7
 function pointCamera(p){
  camera.position.set(p.x+pose.side*Math.cos(p.yaw),1.68+pose.up,p.z-pose.side*Math.sin(p.yaw))
  camera.rotation.set(p.pitch+pose.nod,p.yaw,pose.roll,'YXZ')
 }
 function target(p){
  if(p)pointCamera(p)
  camera.updateMatrixWorld()
  ray.setFromCamera({x:0,y:0},camera)
  let hit=ray.intersectObjects(hits,false)[0]
  return hit?.object.userData.target||null
 }
 let menu=null
 function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setSize(w,h,false);camera.clearViewOffset();camera.aspect=w/h
  if(menu)camera.setViewOffset(w,h,-w*(w>800?.126:.05),0,w,h)
  camera.updateProjectionMatrix()
 }
 window.addEventListener('resize',resize)
 let lastLive=0
 function render(p,t,dt,nerves,distance,running,bob){
  pose=step(distance,running,dt,bob)
  if(menu!==!p){menu=!p;resize()}
  if(menu){
   camera.position.set(.66,1.51,3.8);camera.rotation.set(-.079,.054,0,'YXZ')
  }else{
   pointCamera(p)
  }
  const speaking=speech.speaker,level=speech.mouth()
  for(const id of ids)actors[id].animate(t,camera.position,(nerves?.[id]||0)/100,speaking===id,speaking===id?level:0,dt)
  for(const {spark,base} of exhibits.values())spark.position.y=base+.016*Math.sin(3*t+spark.position.x)
  sparkMaterial.opacity=.88+.12*Math.sin(4*t)
  drops(dt);animateDetails(t);animateRooms(t);shadePass.update(p,t)
  if(t-lastLive>.052){
   for(const live of document.querySelectorAll('canvas[data-person]')){
    if(!live.clientWidth)continue
    const talking=live.dataset.person===speaking
    live.classList.toggle('speaking',talking)
    capture(live.dataset.person,live,true)
   }
   lastLive=t
  }
  renderer.render(scene,camera)
 }
 return {render,target,evidence,mark,photo,label:id=>exhibits.get(id)?.label||'Предмет',colliders,canStand:p=>free(p,colliders),move:(p,s,f,d,running)=>move(p,s,f,d,colliders,running)}
}

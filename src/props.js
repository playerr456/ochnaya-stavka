import * as T from 'three'
import {surface,rand} from './textures.js'
const cream=0xfff1cf,gold=0xd4a351,navy=0x203e61,brown=0x58240c,ink=0x272021,PI=Math.PI
const cache=new Map()
function image(key,draw,w=512,h=640){
 if(!cache.has(key))cache.set(key,surface(w,h,draw,14))
 return cache.get(key)
}
function documentTexture(e){
 const title=e.title.toUpperCase(),medical=e.id==='ev_form'
 const name=({ev_will:'А. С. Вишневский',ev_form:'С. М. Левин',ev_debt:'Г. Вишневский',ev_pawn:'Серебро · 1 шт.'})[e.id]||'1998 г.'
 return image('file'+title,(c,r,w,h)=>{
  r(medical?'#dce7dc':e.id==='ev_pawn'?'#f2ce90':'#f9ebce')
  r('#68452c',27,31,w-54,3);r('#68452c',27,115,w-54,2)
  c.textAlign='center';c.fillStyle='#402e22';c.font='bold 34px serif';c.fillText(title,w/2,88,w-75)
  c.font='18px monospace';c.fillText('МОСКОВСКАЯ ОБЛ.     №  0447',w/2,157)
  c.textAlign='left';c.font='italic 31px serif';c.fillText(name,42,224)
  for(let i=0;i<7;i++){
   const y=275+i*36
   r('#a1998499',42,y+4,425,1)
   for(let x=45;x<(i===6?205:427);){
    const l=12+rand()*39
    r('#342824be',x,y-6,l,4);x+=l+7
   }
  }
  c.save();c.translate(366,553);c.rotate(-.16);c.strokeStyle='#1f3469';c.lineWidth=3;c.beginPath();c.moveTo(-92,0)
  for(let i=-85;i<51;i+=5)c.lineTo(i,Math.sin(i*.27)*23*rand())
  c.quadraticCurveTo(93,-47,5,21);c.stroke();c.restore()
  if(!medical&&e.id!=='ev_will'){
   c.translate(123,526);c.rotate(-.35);c.strokeStyle='#8c3424bf';c.fillStyle='#8c3424bf';c.lineWidth=4
   for(let rad of [60,69,44]){c.beginPath();c.arc(0,0,rad,0,2*PI);c.stroke()}
   c.font='bold 22px serif';c.textAlign='center';c.fillText('№ 41',0,8)
  }
 })
}
export const sparkle=image('spark',(c,r)=>{
 c.translate(64,64);c.rotate(PI/4);c.strokeStyle='#fff0c1';c.lineWidth=8;c.shadowColor='#dd911b';c.shadowBlur=14
 c.strokeRect(-33,-33,66,66);r('#fffad0',-12,-12,24,24)
},128,128)
export const placard=n=>image('num'+n,(c,r)=>{
 r('#ffc632');r('#362006',12,10,232,5);c.fillStyle='#261807';c.font='bold 156px sans-serif';c.textAlign='center';c.fillText(n,128,169)
},256,208)
const ear=new T.TorusGeometry(1,.17,9,36,PI*1.36)
const ring=new T.TorusGeometry(1,.17,9,36)
const stripe=new T.CylinderGeometry(.5,.5,1,44,1,true)
const pot=new T.LatheGeometry([[0,0],[.052,0],[.056,.012],[.07,.05],[.083,.13],[.085,.14],[.079,.14],[.077,.13],[.063,.052],[.051,.016],[0,.016]].map(p=>new T.Vector2(...p)),40)
const pipe=new T.TubeGeometry(new T.CatmullRomCurve3([[-.1,.08,0],[-.2,.117,0],[-.235,.195,0],[-.29,.254,0]] .map(v=>new T.Vector3(...v))),16,.034,14)
export function makeProp(e,{box,pic,oval,cyl,shape}){
 if(e.id==='ev_cup'){
  cyl(0,.01,0,.283,.017,.283,cream);cyl(0,.018,0,.267,.004,.267,navy);cyl(0,.021,0,.25,.005,.25,cream)
  shape(pot,0,.024,0,1,1,1,cream)
  for(const [y,s,col] of [[.159,.169,gold],[.143,.164,navy],[.135,.162,navy],[.063,.133,gold]])shape(stripe,0,y,0,s,.005,s,col)
  shape(ear,.098,.099,0,.043,.045,.052,cream,null,0,0,-PI*.68)
  cyl(0,.041,0,.101,.003,.101,0x896038)
  for(let i=0;i<45;i++)oval(.038*Math.sin(i)*Math.cos(i*.79),.044,.039*Math.cos(i),.013,.003,.008,i%3?0x47220e:0xc2a376)
  return ['Фарфоровая чашка',.18,.86]
 }
 if(e.id==='ev_kettle'){
  oval(0,.143,0,.39,.295,.355,0x88afac);cyl(0,.027,0,.285,.053,.27,navy)
  shape(ring,.19,.172,0,.095,.111,.1,navy);shape(pipe,0,0,0,1,1,1,0x8db6b3)
  cyl(0,.273,0,.255,.033,.255,navy);oval(0,.293,0,.253,.061,.254,0xb0c3b4);oval(0,.333,0,.068,.071,.068,ink)
  for(let i=0;i<8;i++)oval(.042*Math.sin(i*.785),.154+.047*Math.cos(i*.785),.172,.02,.034,.01,navy,null,0,0,-i*.785)
  return ['Чайник',.38,.54]
 }
 if(e.id==='ev_vial'||e.id==='ev_bottle'){
  const small=e.id==='ev_vial',h=small?.127:.263,w=small?.102:.134
  cyl(0,h*.5,0,w,h,w,brown);oval(0,h,0,w,.061,w,brown)
  cyl(0,h+.04,0,w*.51,.091,w*.51,0x622709)
  cyl(0,h+.091,0,w*.63,.036,w*.63,small?0xbca276:0x9b311d)
  cyl(0,h+.08,0,w*.665,.006,w*.665,gold)
  cyl(0,h*.5,0,w*1.013,h*.67,w*1.013,small?cream:gold)
  cyl(0,h*.5,0,w*1.025,h*.61,w*1.025,small?cream:0x781f1a)
  const label=image('label'+e.id,(c,r)=>{
   r(small?'#fff5d5':'#781e19')
   if(small){r('#ad2821',106,16,44,106);r('#ad2821',76,48,104,43)}
   else {c.fillStyle='#f6d279';c.font='76px serif';c.textAlign='center';c.fillText('✦',128,91)}
   c.fillStyle=small?'#493124':'#ffce87';c.textAlign='center';c.font='bold 41px serif'
   c.fillText(small?'АПТЕКА':'КОНЬЯК',128,172);c.font='bold 24px serif';c.fillText(small?'РЕЦЕПТ № 13':'★ ★ ★',128,212)
  },256,256)
  pic(0,h*.5,w*.515,w*.8,h*.59,label)
  if(small){box(.021,.004,-.026,.218,.008,.245,cream,null,0,.22);pic(.021,.009,-.026,.217,.244,documentTexture({id:'ev_form',title:'Рецепт'}),.22,-PI/2)}
  return [small?'Аптечный флакон':'Бутылка',h+.122,.41]
 }
 if(/кассет|плёнк|запись/i.test(e.title)){
  box(0,.022,0,.317,.044,.205,ink)
  box(0,.045,0,.292,.004,.14,cream)
  box(0,.048,0,.263,.004,.024,0x923929)
  for(let x of [-.074,.074]){cyl(x,.052,0,.066,.005,.066,ink);cyl(x,.055,0,.029,.006,.029,cream)}
  return ['Кассета',.08,1.15]
 }
 const w=e.id==='ev_pawn'?.226:.313
 box(0,.009,0,w,.018,w*1.25,0xe5cc98)
 pic(0,.0183,0,w,w*1.25,documentTexture(e),0,-PI/2)
 return [e.id==='ev_pawn'?'Квитанция':'Бумаги',.06,1.39]
}

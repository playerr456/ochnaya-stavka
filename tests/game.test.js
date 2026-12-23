import test from 'node:test'
import ok from 'node:assert/strict'
import {fixed as c,ids,bases,profile} from '../src/case.js'
import {fresh,ask,inspect,examineVictim,finish,records,compare,confront,nextNight,nightActions,validateCase} from '../src/rules.js'
import {createModel,dialogue,clean} from '../src/model.js'
import {standalone,localCase} from '../src/local.js'
import {decode} from '../src/save.js'
import {start,move,free,floorPlan,roomAt} from '../src/plan.js'
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const snapshot=(g,data=c)=>JSON.stringify({version:1,gameState:g,caseData:data})
const read=(g,data)=>decode(snapshot(g,data),p=>free(p,[])).g
const choice={who:'irina',why:'inheritance',what:'ev_vial'}
const twoRooms=()=>{const g=fresh();inspect(c,g,'study');inspect(c,g,'study','ev_will');nextNight(c,g,[],1);inspect(c,g,'bedroom');return g}
test('ПИ-01,10 · Геометрия проходов, границы участка и шаги',()=>{
 const {walls,doors}=floorPlan(),colliders=walls.map(({axis,k,a,b})=>axis==='x'?[k-.085,k+.085,a,b]:[a,b,k-.085,k+.085])
 ok.equal(doors.length,7)
 for(let {axis,k,mid,id} of doors){
  const p={x:axis==='x'?k:mid,z:axis==='x'?mid:k,yaw:0}
  const dx=axis==='x'?Math.sign(k):0,dz=axis==='z'?1:0
  p.x-=dx;p.z-=dz
  for(let direction of [1,-1]){
   for(let j=0;j<20;j++)ok(move(p,dx*direction,-dz*direction,1/30,colliders))
   if(direction===1)ok.equal(roomAt(p),id)
  }
 }
 const p=start()
 move(p,1,1,3,colliders);ok(Math.abs(Math.hypot(p.x,p.z-2.5)-.3)<.00001)
 for(let i=0;i<60;i++)move(p,1,0,.1,colliders)
 ok(p.x<1.6);ok(!free({x:24,z:10},colliders));ok(!free({x:1.75,z:1.23},colliders));ok(free({x:1.75,z:-.5},colliders))
})
test('ПИ-02 · Условное имя и разделение личных сведений',async()=>{
 const g=fresh(),m=createModel(standalone),q='Давайте условно назовём ваш визит в кабинет „Синий конверт“, договорились?'
 ask(c,g,'levin',q,await m.talk(c,g,'levin',q))
 ask(c,g,'gleb','Почему вы ушли?','Не ваше дело.')
 const text=JSON.stringify(dialogue(c,g,'levin','Q').messages)
 ok(!text.includes('Не ваше дело'));ok(!text.includes(profile(c,'irina').privateSecret))
 ok(!JSON.stringify(dialogue(c,g,'gleb','Q')).includes('Синий конверт'))
 ok.match(await m.talk(c,g,'levin','Как мы условно назвали ваш визит в кабинет?'),/Синий конверт/)
 ok.equal(clean('Да. '+'слово '.repeat(88)),'Да.')
})
test('ПИ-03,04 · Лимиты, пустые вопросы, уникальность находок',()=>{
 const g=fresh()
 for(const s of ['','  ','я'.repeat(301)])ok.throws(()=>ask(c,g,'gleb',s,'Нет.'))
 for(let i=0;i<6;i++)ask(c,g,'gleb','Сколько?','Два.')
 ok.throws(()=>ask(c,g,'gleb','А?','Да'))
 inspect(c,g,'study')
 ok.deepEqual(g.found,{ev_cup:1});ok.equal(inspect(c,g,'study','ev_cup').added.length,0)
 ok.equal(inspect(c,g,'study','ev_will').added[0].id,'ev_will')
 ok.deepEqual(read(g).found,g.found);ok.throws(()=>inspect(c,g,'study','ev_vial'))
 nextNight(c,g,[],1);ok.equal(g.questions,6)
 ok.equal(inspect(c,g,'study').added.length,0);ok.deepEqual(g.found,{ev_cup:1,ev_will:1})
})
test('ПИ-05 · Ошибка сети, пустая строка, тайм-аут, запоздалый ответ и повтор',async()=>{
 const g=fresh()
 const outcomes=[()=>'',()=>Promise.reject(Error('offline')),async()=>{await pause(45);return 'Поздно'},()=>({choices:[{message:{content:'  Да.   '}}]})]
 const m=createModel(()=>outcomes.shift()(),.0005)
 const run=async()=>ask(c,g,'gleb','Вы?',await m.talk(c,g,'gleb','Вы?'))
 for(let i=0;i<3;i++){await ok.rejects(run());ok.equal(g.questions,6);ok.equal(g.history.length,0)}
 await run();await pause(50);ok.equal(g.history[0].answer,'Да.');ok.equal(g.questions,5);ok.equal(g.history.length,1)
})
test('ПИ-06–09 · Четыре исхода и защита от повторного финала',()=>{
 for(const [what,why,who,result] of [['ev_vial','inheritance','irina',0],['','inheritance','irina',1],['ev_vial','debt','irina',1],['ev_vial','debt','gleb',2]]){
  const g=twoRooms();ok.equal(finish(c,g,{who,why,what}),result);ok.throws(()=>finish(c,g,choice));ok.throws(()=>nextNight(c,g,[],2))
 }
 const g=fresh();for(let i=1;i<=4;i++)nextNight(c,g,[],i)
 ok.equal(finish(c,g,null),3);ok.deepEqual(fresh().found,{})
})
test('ПИ-12 · Выбранная основа, ссылки, число повторов и отмена',async()=>{
 for(const id of ids){
  const data=await createModel(({base})=>'```json\n'+JSON.stringify(localCase(base))+'\n```').generate(id)
  const g=fresh('generated'),[why,second,first]=bases[id]
  inspect(data,g,second);nextNight(data,g,[],1);inspect(data,g,first,data.keyEvidenceId)
  ok.equal(finish(data,read(g,data),{who:id,why,what:data.keyEvidenceId}),0)
 }
 const bad=localCase('gleb');bad.evidence.find(e=>e.id===bad.keyEvidenceId).locationId='attic'
 let count=0;const m=createModel(()=>{count++;return JSON.stringify(bad)})
 await ok.rejects(m.generate('gleb'));ok.equal(count,3)
 const delayed=createModel(async()=>{await pause(10);return JSON.stringify(localCase('gleb'))})
 const work=delayed.generate('gleb');delayed.cancel();await ok.rejects(work)
 const wrong=localCase('gleb');wrong.evidence.at(-2).availableFromNight=4
 ok.throws(()=>validateCase(wrong,'gleb'))
})
test('ПИ-13 · Только одно допустимое сокрытие, повтор ночи и сговор',async()=>{
 const g=fresh();inspect(c,g,'study')
 const hide=(characterId,evidenceId)=>({type:'hide_evidence',characterId,evidenceId})
 let a=[hide('irina','ev_vial'),hide('levin','ev_cup'),hide('petr','ev_pawn'),hide('gleb','ev_bottle')]
 ok.equal(nextNight(c,g,a,1).length,1);ok.deepEqual(g.hidden,['ev_bottle'])
 ok.throws(()=>nextNight(c,g,a,1))
 ok.equal(nightActions(c,g,[hide('irina','ev_form')]).length,0)
 let n=0;const m=createModel(()=>{n++;return 'ошибка'})
 await ok.rejects(m.night(c,g));ok.equal(n,2)
 nextNight(c,g,[{type:'coordinate',factId:'tea',characterId:'irina',partnerId:'petr',statement:'В одиннадцать горел свет.'}],2)
 ok.equal(records(g).length,2);ok.deepEqual(read(g),g)
})
test('ПИ-14 · Повтор улики и пары реплик, отдельные визиты',async()=>{
 const g=fresh();inspect(c,g,'living','ev_debt')
 for(const answer of ['Чашка стояла на столе','На столе не было чашки'])ask(c,g,'gleb','Во время визита?',answer,'ev_debt')
 ok.equal(g.nerves.gleb,20)
 ok(JSON.stringify(dialogue(c,g,'gleb','Что это?','ev_debt')).includes('Долговая расписка'))
 const m=createModel(standalone),pair=records(g),v=await m.check(c,pair)
 compare(g,pair,v);compare(g,pair.reverse(),v);ok.equal(g.nerves.gleb,45);ok.equal(g.clues.length,1)
 const other=pair.map((h,i)=>({...h,question:i?'В 12:00?':'В 15:00?'}))
 ok.equal((await m.check(c,other)).isContradiction,false);ok.deepEqual(read(g),g)
})
test('ПИ-15 · Две независимые ставки, порядок ответов и лимит',()=>{
 const g=fresh(),arr=[{id:null,text:'Да'},{id:null,text:'Нет'}]
 ok.throws(()=>confront(g,['gleb','irina'],'Время?',arr,['Не знаю','']))
 ok.equal(g.confrontations,2);ok.equal(g.history.length,0)
 for(const pair of [['levin','petr'],['irina','gleb']])confront(g,pair,'Время?',arr,['Не знаю','Десять'])
 ok.throws(()=>confront(g,['levin','gleb'],'Время?',arr,['Да','Да']))
 ok.equal(g.questions,6);ok.equal(records(g).length,4);ok.deepEqual(read(g),g)
})
test('ПИ-16 · Схема сохранения, сломанная позиция и недействительные ссылки',()=>{
 const g=twoRooms();g.position={x:-16,z:12,pitch:.16,yaw:2}
 ask(c,g,'petr','Почему?','Долго объяснять.')
 ok.deepEqual(read(g),g);g.position.x=-500
 ok.deepEqual(read(g).position,start());ok.equal(read(g).questions,5)
 ok.throws(()=>decode('bad'));ok.throws(()=>decode(snapshot(g).replace('"version":1','"version":2')))
 g.history[0].characterId='unknown';ok.throws(()=>read(g))
})
test('Автономное дело · опровержение показаний распиской',async()=>{
 const g=fresh(),m=createModel(standalone),id='gleb'
 inspect(c,g,'living','ev_debt')
 for(const [question,evidence] of [['У вас есть долги?',null],['Что вы можете сказать об этой улике?','ev_debt']]){
  ask(c,g,id,question,await m.talk(c,g,id,question,evidence),evidence)
 }
 const pair=records(g)
 compare(g,pair,await m.check(c,pair))
 ok.equal(g.nerves.gleb,45)
 ok.equal(g.clues.length,1)
})

import {stride} from '../src/plan.js'
import {agents,nightPlans} from '../src/agents.js'
import {intent} from '../src/intent.js'
import clips from '../src/voices/lines.json' with {type:'json'}
import {readFileSync} from 'node:fs'
test('Бег, диагональ, коллизии и затухание покачивания',()=>{
 for(const sprint of [true,false]){
  const p=start(),step=stride()
  for(let i=0;i<60;i++)move(p,1,1,1/60,[],sprint)
  ok(Math.abs(Math.hypot(p.x,p.z-2.5)-(sprint?5.55:3))<1e-5)
  ok.notEqual(step(.05,sprint,1/60).side,0)
  for(let i=0;i<50;i++)step(0,false,1/60)
  ok.equal(step(0,false,1/60).up,0)
  ok.equal(Math.abs(step(.05,sprint,1/60,false).roll),0)
 }
 const p=start()
 for(let i=0;i<15;i++)move(p,0,1,.1,[[-2,2,.15,.25]],true)
 ok(p.z>=.57&&p.z<.7)
})
test('У каждого персонажа свой голос, частные сведения и реплики',()=>{
 let total=0
 const g=fresh()
 const cases={gleb:['Вы должны банку?',3],irina:['Кому достанется дача?',2],levin:['Когда вы видели профессора?',3],petr:['Гас ли свет?',1]}
 for(const id of ids){
  const [q,k]=cases[id],agent=agents[id]
  const packet=dialogue(c,g,id,q)
  ok.equal(agent.reply(packet),clips[id][k]);ok.throws(()=>agents[ids.find(i=>i!==id)].reply(packet))
  ok.equal(clips[id][0],profile(c,id).initialStatement)
  clips[id].forEach((_,i)=>{
   const audio=readFileSync(new URL('../src/voices/'+id+'-'+i+'.mp3',import.meta.url))
   ok(audio.length>8000);total++
  })
 }
 ok.equal(total,39)
 ok.equal(intent('от чего скончался мужчина?'),'death')
 ok.equal(intent('взяли кредит накануне?'),'debt')
})
test('Отдельная память агента, короткий уточняющий вопрос и решение под давлением',()=>{
 const g=fresh(),id='gleb',agent=agents[id]
 const respond=(q,e)=>ask(c,g,id,q,agent.reply(dialogue(c,g,id,q,e)),e)
 respond('Вы в долгах?');respond('Почему?')
 ok.match(records(g).at(-1).answer,/деньги/)
 inspect(c,g,'living','ev_debt');respond('Ваша?','ev_debt');respond('Вы в долгах?')
 ok.equal(records(g).at(-1).answer,clips.gleb[4])
 const packet={id,facts:[{id:'row',partners:[]}],evidence:[{evidenceId:'ev_bottle'}],показания:[],предъявлено:[],нервозность:0}
 ok.equal(agent.decide(packet,1).type,'pass')
 packet.нервозность=g.nerves.gleb
 const proposals=nightPlans({actors:[packet],night:1})
 nextNight(c,g,proposals,1);ok.deepEqual(g.hidden,['ev_bottle'])
 ok.deepEqual(read(g),g);ok.equal(agent.reply(dialogue(c,read(g),id,'Сколько должны?')),clips.gleb[4])
 ok.equal(agent.reply(dialogue(c,fresh(),id,'Сколько должны?')),clips.gleb[3])
})


test('Все места доступны в первую ночь, в том числе в старой партии со счётчиком 0 / 1',()=>{
 const old={...fresh(),inspections:0,inspectionRoom:'study',found:{ev_cup:1,ev_will:1}}
 const g=read(old)
 ok.equal(g.inspections,undefined)
 ok.equal(inspect(c,g,'living','ev_debt').added[0].id,'ev_debt')
 for(const e of c.evidence)inspect(c,g,e.locationId,e.id)
 ok.equal(Object.keys(g.found).length,c.evidence.length)
 ok.equal(g.night,1);ok.equal(g.questions,6);ok.deepEqual(read(g),g)
 ok.equal(inspect(c,g,'living','ev_debt').added.length,0)
})
test('Протокол осмотра тела сохраняется отдельно и не дублируется',()=>{
 const g=fresh()
 ok.deepEqual(examineVictim(g),{night:1,added:true})
 nextNight(c,g,[],1)
 const restored=read(g)
 ok.deepEqual(examineVictim(restored),{night:1,added:false})
 ok.deepEqual(restored.found,{})
 ok.throws(()=>read({...restored,victimNight:4}))
})

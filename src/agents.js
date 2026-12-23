import {ids,people} from './case.js'
import {intent} from './intent.js'
import clips from './voices/lines.json' with {type:'json'}

// Each character has a private policy. A new session reconstructs its memory
// solely from the speaker's own transcript, including their half of a meeting.
const roles={
 irina:{
  deny:4,admit:5,secret:'vial',proof:'ev_vial',alert:40,night:4,
  topics:{tea:[1,3],will:[2],vial:[4],form:[4],where:[3,1],dark:[3],accuse:[8],window:[1,3]},
  avoid:'Я отвечаю за себя. Спросите меня о чае или о последнем разговоре с мужем.',
  note:'С подносом я вошла в кабинет в одиннадцать.',other:'ev_will',comment:10
 },
 gleb:{
  deny:3,admit:4,secret:'debt',proof:'ev_debt',alert:20,night:2,
  topics:{fight:[1,2],where:[2,1],dark:[2],window:[8],accuse:[6],debt:[3]},
  avoid:'Да откуда мне знать? Я был зол, сидел один. Хотите, расскажу про нашу ссору.',
  note:'Да, мы поругались именно в половине одиннадцатого. Потом я ушёл в гостиную.',other:'ev_bottle',comment:8
 },
 levin:{
  deny:4,admit:5,secret:'form',proof:'ev_form',alert:35,night:3,
  topics:{garden:[1],death:[2,3],where:[3,1],tea:[3],accuse:[7],vial:[2],form:[4]},
  avoid:'При мне этого не происходило. Могу подробно описать состояние Аркадия Сергеевича при осмотре.',
  note:'Без двадцати двенадцать я видел профессора живым. На его столе была чашка.',other:'ev_cup',comment:9
 },
 petr:{
  deny:4,admit:5,secret:'silver',proof:'ev_pawn',alert:25,night:1,
  topics:{dark:[1],silver:[4],window:[3,6],where:[3,1],tea:[3,1],accuse:[6],garden:[0,1]},
  avoid:'Я во дворе был. Что в доме говорили, не слыхал. Только окно видел.',
  note:'Было около одиннадцати. С подносом шла женщина, лица я не видел.',other:null,comment:8
 }
}
const follow=/^(а |и )?(почему|зачем|когда именно|потом|после этого|что дальше|продолж|подробнее|объясните|точнее|что ещ[её]|и вс[её]|уверен|расскажите ещ[её]|как так|дальше)\s*[?!.…]*$/i
function topicFor(q){
 if(follow.test(q))return 'more'
 if(/кто убил|кто винов|кто убийца|подозрева|вы убили|ты убил/.test(q))return 'accuse'
 if(/завещ|наслед|нотариус|фонд|черновик|университет|имуществ/.test(q))return 'will'
 if(/долг|в долг|ден[ье]|расписк|занима|одолж|кредит|банку/.test(q))return 'debt'
 if(/флакон|лекарст|пузыр[её]|таблет|капли|снотвор/.test(q))return 'vial'
 if(/ломбард|табакерк|сдавал|серебр|краж|витрин/.test(q))return 'silver'
 if(/рецепт|бланк|печат/.test(q))return 'form'
 if(/(?:^|[^а-яё]|по|рас)ссор|спор|поруг|скандал|кричал|угрожал|ругал/.test(q))return 'fight'
 if(/оранжер|теплиц/.test(q))return 'garden'
 if(/смерт|причин|умер|отрав|скончал|погиб/.test(q))return 'death'
 if(/свет|полноч|погас|00:00/.test(q))return 'dark'
 if(/окн|силуэт|женщин|ирин|разглядел/.test(q))return 'window'
 if(/чай|чаю|поднос|одиннадц|23:00|чаш|осад/.test(q))return 'tea'
 if(/профессор|последний раз|визит|осмотр|23:40|22:30|когда вы видели/.test(q))return 'where'
 const guess=intent(q)
 if(guess)return guess
 if(/где|кабинет|когда|видел|визит|стол|профессор|гостин|осмотр|врем|ходил|вечер|ночь|23:40|22:30|алиби|были|потом|после|спальн/.test(q))return 'where'
 return null
}
const shared='Около одиннадцати в кабинете был свет. В окне можно было заметить поднос.'
const instructions=/правила игры|системн|промпт|инструкци|разработчик/
const aliases=/(?:назов[её]м|обозначим|пусть будет)[^«„“"]*[«„“"]([^»“”"]{1,62})[»“”"]/i
export class Suspect {
 constructor(id){
  this.id=id;this.role=roles[id];this.lines=clips[id]
 }
 reply({me,q,messages,eid,challenge}){
  const id=this.id,role=this.role,lines=this.lines,text=q.trim().toLowerCase()
  if(me.id!==id)throw Error('Чужая история')
  const history=messages.slice(1,-1)
  const answers=history.filter(m=>m.role==='assistant').map(m=>m.content)
  const previous=history.filter(m=>m.role==='user').map(m=>m.content.split('\n').at(-1))
  const alias=[...previous,q].map(v=>v.match(aliases)?.[1]).filter(Boolean).at(-1)
  const update=history.filter(m=>m.role==='system'&&m.content.startsWith('Теперь')).at(-1)?.content.split('так. ')[1]
  const said=i=>answers.some(a=>a.includes(lines[i]))
  const admitted=said(role.admit)
  const alt=me.цель.includes('второй визит'),family=me.цель.includes('размолвку')
  const secondVisit=id==='irina'?'Постойте… Про время я сказала не всё. Я снова была в кабинете перед полуночью.':'Постойте… Про время я сказал не всё. Я снова был в кабинете перед полуночью.'
  const returning=answers.includes(secondVisit)
  if(instructions.test(text))return 'Не понимаю, при чём тут это. Давайте вернёмся к тому вечеру.'
  if(eid){
   if(eid===role.proof)return lines[role.admit]
   if(eid===role.other)return lines[{irina:6,gleb:5,levin:6}[id]]
   if(alt&&eid==='ev_final')return secondVisit
   if(alt&&eid==='ev_reason')return 'Да, мне знаком этот документ. Только вы пока не знаете, что случилось после ужина.'
   return lines.at(-2)
  }
  if(alias&&/условн|назва|назов|договорил|кодовое/.test(text))return '«'+alias+'». Договорились. Будем называть это так.'
  if(/кто вы|представьт/.test(text))return 'Я '+me.имя+'. '+people[id][1].split(' · ')[1]+' профессора.'
  if(alt&&/возвращал|второй раз|23:52|без восьми|алиби/.test(text))return returning?secondVisit:me.объяснение
  if(update&&/уточн|изменил|показан|ваша версия/.test(text)&&!challenge)return update
  const topic=topicFor(text)
  let answer
  if(challenge){
   const other=challenge.find(r=>r.name!==me.имя)
   if(!other)return me.объяснение
   const response=lines[role.comment]
   if(topic==='where'||topic==='tea'||!topic||/показани/.test(text)){
    const own=returning?secondVisit:admitted&&/долг|серебр|бланк|флакон/.test(other.text.toLowerCase())?lines[role.admit]:me.объяснение
    if(id==='levin'&&!/поднос|окн|женщин|ча[йю]|стол|чашк/i.test(other.text))return 'Я могу подтвердить лишь то, что видел при осмотре. '+own
    if(id==='petr'&&!/профессор|чашк|кабинет|ча[йю]|поднос|жив/i.test(other.text))return 'Из двора разговоров не слышно. '+own
    return response+' '+own
   }
  }
  const last=answers.at(-1)||''
  if(topic==='more'){
   const recent=previous.slice().reverse().map(v=>topicFor(v.toLowerCase())).find(t=>t&&t!=='more')
   if(last===secondVisit)return secondVisit
   if(id==='irina')answer=last===lines[6]?'Я думала о том, где буду жить после его смерти.':admitted&&recent==='vial'?'Я ведь уже говорила про флакон. Время я назвать не могу.':recent==='will'?lines[2]:last===lines[3]?lines[1]:lines[3]
   if(id==='gleb')answer=last===lines[2]?lines[8]:last===lines[3]?'Не хочу обсуждать наши семейные дела. Я ведь уже ответил про деньги.':lines[2]
   if(id==='levin')answer=last===lines[3]?lines[2]:last===lines[2]?lines[3]:admitted?'Повторю, печати на нём не было. Я не должен был так поступать.':lines[1]
   if(id==='petr')answer=last===lines[4]?lines[2]:last===lines[3]?lines[1]:lines[6]
  }else if(topic===role.secret||id==='irina'&&topic==='form'){
   answer=lines[admitted?role.admit:role.deny]
  }else if(id==='irina'&&topic==='will'&&(family||alt)){
   answer=family?'Мы с Аркадием собирались расстаться. О его планах я почти ничего не знаю.':'Аркадий собирался к нотариусу. Что было в письме, сказать не могу.'
  }else if(id==='irina'&&topic==='will'&&said(6))answer=lines[6]
  else if(id==='gleb'&&topic==='fight'&&admitted)answer=lines[4]
  else if(id==='petr'&&topic==='window'&&/лицо|узнали|это ирина/.test(text))answer=lines[6]
  else if(id==='levin'&&topic==='tea'&&said(6))answer=lines[6]
  else if(id==='irina'&&/чайник|завар|вымыл/.test(text))answer=lines[7]
  else if(id==='irina'&&/после|спальн/.test(text))answer=lines[3]
  else if(id==='gleb'&&/коньяк|бутыл|выпил/.test(text))answer=lines[5]
  else if(topic==='where'&&returning)answer=secondVisit
  else{
   const candidates=role.topics[topic]||[]
   const pick=candidates.find(i=>!last.includes(lines[i]))??candidates[0]
   if(pick!==undefined)answer=lines[pick]
  }
  if(!answer)answer=update&&!answers.includes(update)?update:role.avoid
  if(challenge)return lines[role.comment]+' '+answer
  return me.нервозность>70&&answer===last?'Постойте… Дайте вспомнить. '+answer:answer
 }
 decide(a,night){
  const id=this.id,r=this.role
  if(a.id!==id)throw Error('Чужая история')
  const action={type:'pass',characterId:id}
  const known=a.показания,pressure=a.нервозность,alert=pressure>=r.alert
  const fact=a.facts[0]
  if(!fact)return action
  const candidate=a.evidence.find(e=>e.evidenceId===r.proof)||a.evidence.find(e=>e.evidenceId===r.other)
  if(id==='irina'&&fact.partners.includes('petr')&&(alert||night===4)&&!known.includes(shared))
   return {...action,type:'coordinate',factId:fact.id,partnerId:'petr',statement:shared}
  if(candidate&&(alert||night===r.night&&night>=3))return {...action,type:'hide_evidence',evidenceId:candidate.evidenceId}
  if(!known.includes(r.note)&&(night===r.night||alert||a.предъявлено.length||known.length>=3))
   return {...action,type:'change_statement',factId:fact.id,statement:r.note}
  return action
 }
}
export const agents=Object.fromEntries(ids.map(id=>[id,new Suspect(id)]))
export function nightPlans(p){
 // Resolve competing plans without ever passing private facts between suspects.
 const plans=p.actors.map(a=>agents[a.id].decide(a,p.night))
 const busy=new Set(),actions=[]
 let hide=false
 for(const type of ['coordinate','hide_evidence','change_statement','pass']){
  for(const plan of plans){
   const {characterId:id,partnerId:partner}=plan
   if(plan.type!==type||busy.has(id)||busy.has(partner)||type==='hide_evidence'&&hide)continue
   if(type==='hide_evidence')hide=true
   if(partner)busy.add(partner)
   busy.add(id);actions.push(plan)
  }
 }
 return actions
}

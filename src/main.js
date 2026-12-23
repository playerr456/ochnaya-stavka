import {fixed,people,ids,rooms,locations,motives,profile,item,intro,verdicts} from './case.js'
import {fresh,uid,ask,inspect,examineVictim,visibleAt,finish,records,said,line,compare,pairKey,confront,nextNight} from './rules.js'
import {createWorld} from './world.js'
import {roomAt} from './plan.js'
import {store,load} from './save.js'
import {createModel,websimAdapter} from './model.js'
import {standalone} from './local.js'
import {icon,texture} from './icons.js'
import * as speech from './speech.js'
import * as sound from './sound.js'

const $=id=>document.getElementById(id)
const canvas=$('world'),ui=$('ui'),bar=$('hud'),buttons=$('actions'),aim=$('aim')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const btn=(a,t,ic='',css='',extra='')=>`<button data-a="${a}" class="${css}" ${extra}>${icon(ic)}${t}</button>`
const opt=(v,t,selected)=>`<option value="${esc(v)}" ${selected?'selected':''}>${esc(t)}</option>`
const options=(o,v)=>Object.entries(o).map(([id,t])=>opt(id,Array.isArray(t)?t[0]:t,v===id)).join('')
const toggle=()=>btn('sound','Звук '+(sound.enabled?'вкл.':'выкл.'),sound.enabled?'speaker':'mute','sound','aria-pressed="'+sound.enabled+'"')
const back=()=>btn('back','Отмена')
const close=()=>btn('back','','close','close','aria-label="Закрыть"')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const model=createModel(WEBSIM?websimAdapter:standalone)
const offline=WEBSIM?'':' · Автономный режим'
const controls='WASD — движение. Shift — бег. Просто двигайте мышью для обзора. Щелчок по сцене включает непрерывный обзор, Tab возвращает курсор. E — разговор или запись улики. B — блокнот. Esc — назад или пауза.'
let bob=!matchMedia('(prefers-reduced-motion: reduce)').matches
try{const pref=localStorage.getItem('ochnaya-bob');if(pref!==null)bob=pref==='1'}catch{}
const bobSwitch=()=>btn('bob','Покачивание '+(bob?'вкл.':'выкл.'),'','','aria-pressed="'+bob+'"')
const keys=new Set()
let world,c,g,saved,uiState={},dirty=false,whenSaved=0,toast,stopped=false,panelToken=null,frameTime=0,lastRoom='',lastTarget=''
const playing=()=>uiState.page==='walk'
const captured=()=>document.pointerLockElement===canvas
function release(){if(captured())document.exitPointerLock()}
function stop(){keys.clear();release();speech.stop()}
function notify(text,ms=3700){
 clearTimeout(toast);$('notice').textContent=text;$('notice').hidden=false
 toast=setTimeout(()=>$('notice').hidden=true,ms)
}
function save(){
 if(!g||uiState.busy)return
 dirty=false;whenSaved=performance.now()
 if(!store(c,g)&&!save.warned){save.warned=true;notify('Браузер не разрешил сохранение. Игра доступна до закрытия вкладки.')}
}
function change(page,data={}){
 stop()
 if(dirty)save()
 $('notice').hidden=true
 uiState={page,...data};renderUI()
}
function menu(){
 model.cancel();panelToken=null;stop();if(dirty)save()
 c=null;g=null;saved=load(world.canStand);world.evidence(fixed,[]);change('menu')
}
function start(data,progress=fresh(),message){
 model.cancel();panelToken=null;dirty=false
 c=data;g=progress;world.evidence(c,g.hidden,g.found);change('walk');save()
 if(message)notify(message,5900)
}
function fixedStart(){start(fixed,fresh(),'Открыто стандартное дело. '+fixed.publicBrief)}
async function launch(mode){
 if(mode==='standard'){start(fixed,fresh(),fixed.publicBrief);return}
 change('prepare')
 const token=panelToken=uid(),base=ids[Math.floor(Math.random()*ids.length)]
 try{
  const data=await model.generate(base)
  if(panelToken===token)start(data,fresh('generated'),data.title+'. '+data.publicBrief)
 }catch{if(panelToken===token)fixedStart()}
}
function cover(){
 return `<div class="menu ${saved?'saved':''}">${toggle()}<section class="cover">
 <div class="casecode">${icon('folder')}Дело № 17 / 98</div>
 <div class="heading"><h1>Очная<br>ставка</h1><span class="stamp">Секретно</span></div>
 <p class="intro">${intro}</p>
 <div class="choices">
 ${saved?btn('continue','Продолжить'+icon('arrow'),'play','primary'):''}
 ${btn('standard','Начать расследование'+icon('arrow'),'search',saved?'':'primary')}
 ${btn('generated','Новое дело','add')}</div>
 <div class="mobile">Для игры нужна клавиатура и мышь.</div></section>
 <div class="controls" title="${controls}" aria-label="${controls}">${[['WASD','Движение'],['Shift','Бег'],['Мышь','Обзор'],['E','Взаимодействие'],['B','Блокнот'],['Esc','Закрыть / Пауза']].map(([k,v])=>'<span><kbd>'+k+'</kbd>'+v+'</span>').join('')}</div></div>`
}
function updateBar(){
 const loc=roomAt(g.position);lastRoom=loc
 bar.innerHTML=[['moon','Ночь',g.night,5],['talk','Вопросы',g.questions,6],['search','Улики',Object.keys(g.found).length,c.evidence.length-g.hidden.length],['pair','Очные ставки',g.confrontations,2]].map(([k,t,n,cap])=>`<span>${icon(k)}${t} <strong>${n} / ${cap}</strong></span>`).join('')+'<span>'+icon('pin')+(loc==='study'?'Кабинет · Место преступления':rooms[loc]?.[0]||(loc==='hall'?'Коридор':'Двор'))+'</span>'
}
function heading(t,label,canClose=true){
 return '<header><div><div class="eyebrow">'+esc(label)+'</div><h2>'+esc(t)+'</h2></div>'+(canClose?close():'')+'</header>'
}
const scroll=t=>'<div class="scroll" id="scroll" tabindex="0">'+t+'</div>'
const foot=t=>'<footer>'+t+'</footer>'
const empty=text=>'<div class="card">'+esc(text)+'</div>'
function panel(title,label,body,actions,css='',canClose=true){
 return '<div class="overlay"><section role="dialog" aria-modal="true" aria-label="'+esc(title)+'" class="sheet '+css+'">'+heading(title,label,canClose)+body+'<div role="status" id="status" hidden></div>'+(actions?foot(actions):'')+'</section></div>'
}
function status(text,pending=false){
 const el=$('status');if(!el)return
 el.hidden=!text;el.className=pending?'pending':'error';el.textContent=text
}
function lock(message){
 const token=panelToken=uid(),state=uiState,game=g.gameId,n=g.night,id=state.id
 state.busy=true;stop();status(message,true)
 ui.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)').forEach(el=>{el.disabled=true;el.dataset.lock='1'})
 return ()=>{
  if(token!==panelToken||state!==uiState||game!==g?.gameId||n!==g.night||state.id!==id)return false
  state.busy=false;panelToken=null;status('')
  ui.querySelectorAll('[data-lock]').forEach(el=>{el.disabled=false;delete el.dataset.lock})
  return true
 }
}
function accusation(){
 return panel('Предъявить обвинение','Постановление · Ночь '+g.night,scroll(`
 <label>Подозреваемый<select id="who">${opt('','Выберите подозреваемого')+options(people)}</select></label>
 <label>Мотив<select id="why">${opt('','Выберите мотив')+options(motives)}</select></label>
 <label>Улика<select id="what">${opt('','Без улики')+evidenceOptions()}</select></label>
 <p class="note" style="margin-top:20px">После подтверждения расследование завершится.</p>`),back()+btn('confirm','Подтвердить обвинение','scale','primary'))
}
function verdict(){
 const [title,subtitle]=verdicts[g.result],key=item(c,c.keyEvidenceId)
 const facts=c.timeline.map(f=>'<div class="time"><b>'+esc(f.time)+'</b><div>'+esc(f.text)+'</div></div>').join('')
 const endings=ids.map(id=>'<p><b>'+people[id][0]+'</b> — '+esc(c.endings?.[id]||profile(c,id).privateSecret)+'</p>').join('')
 return panel(title,'Дело закрыто · '+c.title,scroll(`
 <div class="card"><h3>${subtitle}</h3><div class="note">Найдено улик ${Object.keys(g.found).length} / ${c.evidence.length} · Допросов ${g.history.filter(h=>h.type==='interrogation').length} · Очных ставок ${2-g.confrontations}</div></div>
 <h3>${people[c.culpritId][0]} · ${motives[c.motiveId]}</h3>
 <p><b>Ключевая улика — ${esc(key.title)}.</b> ${esc(key.description)}</p><p>${esc(c.solutionText)}</p>
 <h3>Хронология</h3>${facts}<h3>Судьбы подозреваемых</h3>${endings}`),btn('menu','В меню')+btn('restart','Начать заново','play','primary'),'wide',false)
}
function evidenceOptions(){return Object.keys(g.found).map(id=>opt(id,item(c,id).title,uiState.eid===id)).join('')}
function photo(id,alt,cls=''){
 const src=world.photo(id)
 return src?'<img class="print '+cls+'" alt="'+esc(alt)+'" src="'+src+'">':''
}
const victimText='Профессор Аркадий Сергеевич Вишневский лежит на полу между столом и дверью. Очки упали рядом с головой, стул опрокинут. Видимых ран нет. Причину смерти по одному осмотру установить нельзя.'
function victimCard(){
 return '<article class="card exhibit">'+photo('victim','Место обнаружения тела')+'<div><div class="meta">Кабинет · Ночь '+g.victimNight+'</div><h3>Осмотр тела профессора</h3><p>'+victimText+'</p></div></article>'
}
function victimView(){
 const title=uiState.added?'Протокол добавлен в блокнот':'Протокол осмотра'
 const body='<div class="view-item">'+photo('victim','Профессор Вишневский')+'<div><div class="meta">'+title+' · Ночь '+g.victimNight+'</div><p>'+victimText+'</p></div></div>'
 return panel('Аркадий Вишневский','Осмотр тела · Кабинет',scroll(body+'<p class="setting">Левин заходил к профессору вечером. Уточните у врача, когда он видел его в последний раз.</p>'),btn('fromVictim','Блокнот','book')+btn('back','<kbd>E</kbd>Вернуться','','primary'),'inspect')
}
function evidenceCard(e){
 return `<article class="card exhibit">${photo(e.id,e.title)}<div><div class="meta">${rooms[e.locationId][0]} · Ночь ${g.found[e.id]}</div><h3>${esc(e.title)}</h3><p>${esc(e.description)}</p></div></article>`
}
function inspection(){
 const {id,current,all,added}=uiState
 const remaining=all.filter(e=>!g.found[e.id])
 const next=remaining.length>0
 const body=current?`<div class="view-item">${photo(current.id,current.title)}<div><div class="meta">${added.length?'Записано в блокнот':'Уже в блокноте'} · Ночь ${g.found[current.id]}</div>
 <p>${esc(current.description)}</p><p class="note">${rooms[id][1]} · Записано ${all.length-remaining.length} из ${all.length}</p></div></div>`:'<p>Здесь больше нет улик.</p>'
 return panel(current?.title||rooms[id][1],'Осмотр · '+rooms[id][0],scroll(body+'<p class="setting">'+esc(c.locationDescriptions[id])+'</p>'),
 btn('fromInspect','Блокнот','book')+btn('nextItem','<kbd>E</kbd>'+(next?'Осмотреть следующую':'Вернуться'),'','primary'),'inspect')
}
function replay(id,text){
 if(!sound.enabled||!speech.match(id,text).length)return ''
 return btn('listen','','speaker','listen','aria-label="Прослушать реплику" title="Прослушать" data-id="'+id+'" data-text="'+esc(text)+'"')
}
function entry(r,choose=false){
 const marked=uiState.pair?.includes(r.id)
 const info=people[r.characterId][0]+' · Ночь '+r.night+' · '+({testimonyUpdate:'Уточнение',confrontation:'Очная ставка',interrogation:'Допрос'})[r.type]
 return `<article id="r-${esc(r.id)}" class="card ${marked?'active':''}">${choose?'<label><input type="checkbox" data-record="'+esc(r.id)+'" '+(marked?'checked':'')+'>'+info+'</label>':'<div class="meta">'+info+'</div>'}
 ${r.evidenceId?'<div class="note">Предъявлено — '+esc(item(c,r.evidenceId).title)+'</div>':''}
 ${r.question?'<div class="question">Лавров — '+esc(r.question)+'</div>':''}
 <div class="answer">${replay(r.characterId,line(r))}${esc(line(r))}</div></article>`
}
function notebook(){
 const {tab,filter,pair}=uiState
 const tabs='<div class="tabs">'+['Показания','Улики','Зацепки'].map((t,i)=>btn('tab'+i,t,'','tab','aria-selected="'+(tab===i)+'"')).join('')+'</div>'
 const all=records(g)
 let tools='',content='',actions=''
 if(tab===0){
  const shown=all.filter(r=>!filter||r.characterId===filter)
  tools='<div class="tools"><select aria-label="Собеседник" id="filter">'+opt('','Все')+options(people,filter)+'</select></div>'
  content=shown.map(r=>entry(r,true)).join('')||empty('Подойдите к подозреваемому и нажмите E. После ответа здесь появится протокол допроса.')
  actions='<span class="note" id="picked">Выберите две реплики · '+pair.length+' / 2</span>'+btn('check','Проверить противоречие','search','primary','id="check" '+(pair.length!==2?'disabled':''))
 }else if(tab===1)content=Object.keys(g.found).map(k=>evidenceCard(item(c,k))).join('')||empty('Наведите прицел на предмет с золотой меткой и нажмите E. За одну ночь можно обойти все комнаты. Каждая улика записывается отдельно.')
 else content=(g.victimNight?victimCard():'')+g.clues.map(h=>h.type==='morning'?'<div class="card"><div class="meta">Утренняя сводка · Ночь '+h.night+'</div>'+esc(h.text)+'</div>':
 '<div class="card"><div class="meta">Противоречие · Ночь '+h.night+'</div>'+esc(h.explanation)+'<div>'+h.statementIds.map((id,i)=>btn('link','№ '+(i+1)+' · '+people[all.find(r=>r.id===id).characterId][0],'','','data-id="'+esc(id)+'"')).join('')+'</div></div>').join('')||empty('Сравните две реплики во вкладке «Показания». Здесь также появятся замеченные за ночь изменения.')
 return panel('Блокнот',c.title+' · Следователь Лавров',tabs+tools+scroll(content),actions+btn('back','Вернуться'),'book')
}
function dialogue(){
 const {id,eid}=uiState,p=profile(c,id),none=!g.questions
 const log=said(g,id)
 const suggestions={
  irina:['Кто принёс чай?','Что вы знаете о завещании?','Куда пошли после?'],
  gleb:['Из-за чего вы спорили?','Где вы были потом?','У вас есть долги?'],
  levin:['Когда вы видели профессора?','Что стало причиной смерти?','Вы были в оранжерее?'],
  petr:['Что вы видели в окне?','Когда погас свет?','Где табакерка?']
 }[id].filter(q=>!log.some(h=>h.question===q))
 const portrait='<aside class="talkshot"><canvas width="320" height="420" id="live" data-person="'+id+'" aria-label="'+people[id][0]+'"></canvas><div>Допрос · Ночь '+g.night+'</div></aside>'
 const body=portrait+scroll('<div class="card"><div class="meta">Первоначальное объяснение</div>'+replay(id,p.initialStatement)+esc(p.initialStatement)+'</div>'+log.map(h=>entry(h)).join(''))
 const topics=none||eid||!suggestions.length?'':'<div class="topics">'+suggestions.map(q=>btn('suggest',q,'','','data-q="'+q+'"')).join('')+'</div>'
 const list=evidenceOptions()
 const inputs=topics+`<div class="flex"><select id="proof" aria-label="Выберите улику" ${list?'':'disabled'}>${opt('',list?'Выберите улику':'Пока нет найденных улик')+list}</select>${btn('showProof','Предъявить улику','','','id="showProof" '+(!list||none?'disabled':''))}</div>
 <div class="note" id="proofName" ${eid?'':'hidden'}>${eid?'Предъявлено — '+esc(item(c,eid).title):''}</div>
 <textarea id="question" aria-label="Вопрос" placeholder="${none?'Вопросы на эту ночь закончились':'Введите вопрос следователя…'}" ${none?'disabled':''}>${esc(uiState.draft)}</textarea>
 <div class="flex"><span class="note" id="count">0 / 300</span>${btn('fromTalk','Блокнот','book')}${btn('ask','Спросить','arrow','primary',none?'disabled':'')}</div>`
 return panel(people[id][0],people[id][1]+offline,body,inputs,'dark dialog')
}
function sources(id){
 return [...said(g,id)].reverse().map(r=>({text:line(r),id:r.id,night:r.night})).concat({text:profile(c,id).initialStatement,id:null,night:null})
}
function face(){
 const {pair,src,answers,topic}=uiState
 const cols=pair.map((id,i)=>{
  const choices=sources(id),s=src[i]
  return '<section>'+ (answers?'<h3>'+people[id][0]+'</h3>':'<select aria-label="Участник '+(i+1)+'" id="person'+i+'">'+options(people,id)+'</select>')+
  (answers||choices.length===1?'<div class="meta">'+(s.night?'Ночь '+s.night:'Первоначальное объяснение')+'</div>':'<select id="source'+i+'" aria-label="Реплика '+(i+1)+'">'+choices.map((r,j)=>opt(j,r.night?'Ночь '+r.night+' · '+r.text.slice(0,40):'Первоначальное объяснение',s.id===r.id)).join('')+'</select>')+
  '<canvas class="podium" data-person="'+id+'" width="216" height="232" aria-label="'+people[id][0]+'"></canvas><p>'+replay(id,s.text)+'«'+esc(s.text)+'»</p>'+(answers?'<h3>Ответ · Ночь '+g.night+'</h3><div class="answer">'+replay(id,answers[i].answer)+esc(answers[i].answer)+'</div>':'')+'</section>'
 }).join('')
 return panel('Очная ставка','Осталось '+g.confrontations+' / 2'+offline,scroll((answers?'<p class="card">'+esc(topic)+'</p>':'')+'<div class="cols">'+cols+'</div>'+(answers?'':'<textarea id="topic" aria-label="Тема" placeholder="Прокомментируйте показания другого участника">'+esc(topic)+'</textarea>')),answers?btn('back','Вернуться к расследованию','','primary'):'<span class="note" id="count">0 / 300</span>'+btn('meet','Начать очную ставку','pair','primary'),'wide')
}
function screen(){
 switch(uiState.page){
 case 'menu':return cover()
 case 'replace':return panel('Заменить сохранение?','Новая партия',scroll('Сохранено дело «'+esc(saved.c.title)+'», ночь '+saved.g.night+'. После начала новой партии этот прогресс будет потерян.'),back()+btn('replace','Заменить','','primary'))
 case 'prepare':return panel('Подготавливаем дело','Материалы следствия',scroll('Собираем показания и проверяем улики…'),btn('default','Открыть стандартное дело','folder','primary'),'dark')
 case 'pause':return panel('Пауза',c.title,scroll('<p>'+esc(c.publicBrief)+'</p><p>'+controls+'</p><p>Число осмотров не ограничено. Нажмите E на предмете с золотой меткой. В кабинете можно отдельно осмотреть тело профессора.</p><div class="prefs">'+toggle()+bobSwitch()+'</div>'),btn('menu','В меню')+btn('back','Продолжить','play','primary'),'dark')
 case 'talk':return dialogue()
 case 'victim':return victimView()
 case 'inspect':return inspection()
 case 'book':return notebook()
 case 'accuse':return accusation()
 case 'final':return verdict()
 case 'face':return face()
 case 'night':return '<div class="overlay night"><div><div class="eyebrow">Дача Вишневского</div><h2>Ночь '+g.night+' подходит к концу</h2><p>За окном светает…</p></div></div>'
 case 'morning':return panel('Начало ночи '+g.night,'Утренняя сводка',uiState.events.length?scroll(uiState.events.map(empty).join('')):'',btn('back','Продолжить расследование','arrow','primary'),'dark')
 default:return ''
 }
}
function renderUI(){
 const active=g&&g.result===null,walk=playing()
 bar.hidden=!active;buttons.hidden=aim.hidden=!walk
 if(active)updateBar()
 lastTarget='';$('target').textContent='';aim.classList.remove('hot')
 if(walk)buttons.innerHTML=btn('book','Блокнот <kbd>B</kbd>','book')+btn('face',g.confrontations?'Очная ставка':'Очные ставки исчерпаны','pair','',g.confrontations?'':'disabled')+btn('accuse','Обвинить','scale')+btn('end','Завершить ночь','moon')
 const portrait=$('live')
 ui.innerHTML=screen()
 if(uiState.page==='talk'){
  if(portrait&&portrait.dataset.person===uiState.id)$('live').replaceWith(portrait)
  $('scroll').scrollTop=$('scroll').scrollHeight
  $('question').focus()
 }
 if($('count'))updateCount()
}
function updateCount(){
 const el=$('question')||$('topic')
 $('count').textContent=el.value.trim().length+' / 300'
}
function book(tab=0,from=null){sound.effect('notebook');change('book',{tab,pair:[],filter:'',from})}
function goBack(){
 const {page,from,busy}=uiState
 if(busy||['night','menu','final'].includes(page))return
 if(page==='prepare'||page==='replace')return menu()
 if(page==='walk')return change('pause')
 if(from)return change(from.page,from)
 change('walk')
}
function targetInfo(hit){
 if(!hit)return null
 if(hit==='victim')return {victim:true,text:g.victimNight?'E — перечитать протокол осмотра':'E — осмотреть тело профессора'}
 if(ids.includes(hit))return {person:hit,text:'E — поговорить: '+people[hit][0]}
 const explicit=hit.startsWith('e:')?item(c,hit.slice(2)):null
 const room=explicit?.locationId||hit
 if(!locations.includes(room))return null
 const items=visibleAt(c,g,room)
 const e=explicit||items.find(e=>!g.found[e.id])||items[0]
 const known=e&&g.found[e.id]
 const text=known?'E — перечитать: '+e.title:explicit?'E — осмотреть и записать: '+world.label(e.id):'E — осмотреть: '+rooms[room][1]
 return {room,eid:e?.id,text}
}
function openItem(room,eid){
 const result=inspect(c,g,room,eid)
 if(result.added.length){world.mark(eid);sound.effect('notebook')}
 save();change('inspect',result)
}
function nextItem(){
 const {id,all}=uiState
 const e=all.find(e=>!g.found[e.id])
 if(e)openItem(id,e.id)
 else goBack()
}
function interact(){
 const hit=targetInfo(world.target(g.position))
 if(!hit)return
 if(hit.victim){
  const result=examineVictim(g)
  if(result.added)sound.effect('notebook')
  save();change('victim',result);return
 }
 if(hit.person){
  change('talk',{id:hit.person,draft:'',eid:null})
  speech.play([hit.person,said(g,hit.person).length?line(said(g,hit.person).at(-1)):profile(c,hit.person).initialStatement])
 }
 else openItem(hit.room,hit.eid)
}
async function question(){
 const id=uiState.id,q=$('question').value.trim(),eid=uiState.eid
 if(!g.questions)return status('Вопросы на эту ночь закончились')
 if(!q||q.length>300)return status('Введите вопрос длиной от 1 до 300 символов.')
 const done=lock('Подозреваемый задумался…')
 let answer
 try{answer=await model.talk(c,g,id,q,eid)}catch{
  if(done()){status('Подозреваемый молчит. Попробуйте ещё раз');$('question').focus()}return
 }
 if(!done())return
 ask(c,g,id,q,answer,eid);save();uiState.draft='';uiState.eid=null;renderUI();speech.play([id,answer])
}
async function confrontation(){
 const {pair,src}=uiState,topic=$('topic').value.trim()||'Прокомментируйте показания другого участника'
 if(!g.confrontations||pair[0]===pair[1])return status('Выберите двух разных участников.')
 if(topic.length>300)return status('Тема должна быть не длиннее 300 символов.')
 const done=lock('Участники обдумывают ответы…')
 const challenge=src.map((r,i)=>({name:people[pair[i]][0],text:r.text,night:r.night}))
 const got=await Promise.allSettled(pair.map(id=>model.talk(c,g,id,topic,null,challenge)))
 if(!done())return
 if(got.some(r=>r.status==='rejected'))return status('Один из участников промолчал. Попробуйте ещё раз.')
 uiState.answers=confront(g,pair,topic,src,got.map(r=>r.value))
 uiState.topic=topic;save();renderUI();speech.play(...pair.map((id,i)=>[id,got[i].value]))
}
async function checkPair(){
 const pair=uiState.pair.map(id=>records(g).find(r=>r.id===id))
 if(pair.length!==2)return
 const existing=g.checks.find(q=>q.pairKey===pairKey(pair))
 const done=lock('Сопоставляем показания…')
 let result
 try{result=existing||await model.check(c,pair)}catch{if(done())status('Не удалось проверить показания. Повторите попытку.');return}
 if(!done())return
 const q=compare(g,pair,result);save()
 status((q.isContradiction?(existing?'Эта зацепка уже записана. ':'Зацепка добавлена. '):'В этих показаниях не найдено противоречия. ')+q.explanation,true)
}
function end(choice){
 finish(c,g,choice);save();change('final')
}
async function advance(){
 if(g.night===5)return end(null)
 const night=g.night
 change('night');sound.effect('night')
 const done=lock('')
 const [proposals]=await Promise.all([model.night(c,g).catch(()=>[]),sleep(1100)])
 if(!done())return
 const events=nextNight(c,g,proposals,night);world.evidence(c,g.hidden,g.found);save();change('morning',{events})
}
function command(a,button){
 if(uiState.busy)return
 switch(a){
 case 'bob':bob=!bob;try{localStorage.setItem('ochnaya-bob',bob?'1':'0')}catch{}button.outerHTML=bobSwitch();return
 case 'nextItem':return nextItem()
 case 'listen':sound.unlock();return speech.play([button.dataset.id,button.dataset.text])
 case 'suggest':$('question').value=uiState.draft=button.dataset.q;updateCount();$('question').focus();return
 case 'sound':speech.stop();sound.toggle();button.outerHTML=toggle();return
 case 'generated':case 'standard':return saved?change('replace',{mode:a}):launch(a)
 case 'replace':return launch(uiState.mode)
 case 'default':return fixedStart()
 case 'continue':return start(saved.c,saved.g)
 case 'back':return goBack()
 case 'menu':return menu()
 case 'restart':return start(c,fresh(g.mode),c.publicBrief)
 case 'book':return book()
 case 'fromVictim':return book(2,uiState)
 case 'fromInspect':return book(1,uiState)
 case 'fromTalk':return book(0,uiState)
 case 'tab0':case 'tab1':case 'tab2':uiState.tab=Number(a.slice(-1));return renderUI()
 case 'link':
  uiState.filter='';uiState.tab=0;renderUI()
  const card=$('r-'+button.dataset.id)
  card.scrollIntoView({block:'center'});card.classList.add('active');return
 case 'check':return checkPair()
 case 'showProof':{
  const id=$('proof').value
  if(!id)return status('Сначала выберите находку.')
  status('');uiState.eid=id;$('proofName').hidden=false;$('proofName').textContent='Предъявлено — '+item(c,id).title
  if(!$('question').value.trim())$('question').value=uiState.draft='Что вы можете сказать об этой улике?'
  updateCount();$('question').focus();return
 }
 case 'ask':return question()
 case 'face':{
  const pair=['levin','petr']
  if(g.confrontations)change('face',{pair,src:pair.map(id=>sources(id)[0]),topic:''})
  return
 }
 case 'meet':return confrontation()
 case 'accuse':return change('accuse')
 case 'confirm':{
  const who=$('who').value,why=$('why').value,what=$('what').value
  if(!who||!why)return status('Выберите подозреваемого и мотив.')
  return end({who,why,what})
 }
 case 'end':return advance()
 }
}
function events(){
 window.addEventListener('pointerdown',sound.unlock,{passive:true})
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-a]')
  if(b&&!b.disabled&&e.detail<2)command(b.dataset.a,b)
 })
 ui.addEventListener('input',e=>{
  if(e.target.id==='question'||e.target.id==='topic'){uiState[e.target.id==='question'?'draft':'topic']=e.target.value;updateCount();status('')}
 })
 ui.addEventListener('change',e=>{
  const {id,value,dataset}=e.target
  if(id==='filter'){uiState.filter=value;renderUI()}
  if(id==='proof'&&uiState.eid!==value){uiState.eid=null;$('proofName').hidden=true}
  if(dataset.record){
   const a=uiState.pair,k=dataset.record
   if(e.target.checked&&a.length===2){e.target.checked=false;return status('Снимите отметку с одной из двух реплик.')}
   if(e.target.checked)a.push(k);else a.splice(a.indexOf(k),1)
   e.target.closest('article').classList.toggle('active',e.target.checked)
   $('check').disabled=a.length!==2;$('picked').textContent='Выберите две реплики · '+a.length+' / 2';status('')
  }
  if(id.startsWith('person')||id.startsWith('source')){
   const i=+id.slice(-1),{pair,src}=uiState
   if(id.startsWith('person')){
    if(pair[1-i]===value){pair[1-i]=pair[i];src[1-i]=src[i]}
    pair[i]=value;src[i]=sources(value)[0]
   }else src[i]=sources(pair[i])[Number(value)]
   renderUI()
  }
 })
 window.addEventListener('keydown',e=>{
  sound.unlock()
  if(e.code==='Tab'&&captured()){release();e.preventDefault();return}
  if(e.code==='Escape'&&!e.repeat){e.preventDefault();return goBack()}
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){if(playing())keys.add(e.code);return}
  if(e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.repeat)return
  if(uiState.page==='victim'){
   if(e.code==='KeyE')goBack()
   if(e.code==='KeyB')book(2,uiState)
   return
  }
  if(uiState.page==='inspect'){
   if(e.code==='KeyE')nextItem()
   if(e.code==='KeyB')book(1,uiState)
   return
  }
  if(!playing()){if(e.code==='KeyB'&&uiState.page==='book')goBack();return}
  if(e.code==='KeyB')return book()
  if(e.code==='KeyE')return interact()
  if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))keys.add(e.code)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',()=>{stop();if(dirty)save()})
 window.addEventListener('pagehide',()=>{if(dirty)save()})
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('click',async e=>{
  if(!playing()||captured()||!e.isTrusted||!canvas.requestPointerLock)return
  try{await canvas.requestPointerLock()}catch{}
 })
 document.addEventListener('pointerlockchange',()=>{
  if(!playing())release()
  else if(captured())notify('Свободный обзор · Tab — вернуть курсор',1900)
 })
 function turn(dx,dy){
  const p=g.position
  p.yaw=(p.yaw-dx)%(Math.PI*2)
  p.pitch=Math.max(-1.309,Math.min(1.309,p.pitch-dy));dirty=true
 }
 document.addEventListener('mousemove',e=>{
  if(!playing()||(!captured()&&e.target!==canvas)||document.hidden)return
  if(e.movementX||e.movementY)turn(e.movementX*.0045,e.movementY*.0045)
 })
 keyboardLook=turn
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failure()})
}
let keyboardLook
function frame(t){
 if(stopped)return
 const dt=Math.max(0,Math.min(.1,(t-frameTime)/1000));frameTime=t
 const down=k=>Number(keys.has('Key'+k))
 const running=playing()&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))
 const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')),dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
 if(playing()&&(dx||dy))keyboardLook(dx*dt*2,dy*dt*1.6)
 const p=g?.position,x=p?.x,z=p?.z
 const moving=playing()&&world.move(p,down('D')-down('A'),down('W')-down('S'),dt,running)
 if(moving)dirty=true
 if(dirty&&t-whenSaved>350)save()
 world.render(p,t*.001,dt,g?.nerves,moving?Math.hypot(p.x-x,p.z-z):0,running,bob&&playing())
 if(playing()){
  if(roomAt(g.position)!==lastRoom){
   updateBar()
   if(lastRoom==='study'&&!Object.keys(g.found).length)
    notify('Нажмите E, чтобы осмотреть тело или предмет с золотой меткой.',4200)
  }
  const id=world.target()
  if(lastTarget!==id){
   lastTarget=id
   const hit=targetInfo(id)
   $('target').textContent=hit?.text||''
   aim.classList.toggle('hot',!!hit)
  }
 }
 sound.ambience(!!g&&roomAt(g.position)==='yard',moving,running)
 requestAnimationFrame(frame)
}
function failure(){
 stopped=true;stop();bar.hidden=aim.hidden=buttons.hidden=true
 ui.innerHTML='<div class="loading"><div class="center"><h2>Требуется WebGL 2</h2><p>Для игры нужен настольный браузер с поддержкой WebGL 2.<br>Проверьте аппаратное ускорение и повторите запуск.</p><button id="retry">Повторить запуск</button></div></div>'
 $('retry').onclick=()=>location.reload()
}
try{
 texture();world=createWorld(canvas);events();menu();requestAnimationFrame(frame)
}catch(e){console.error(e);failure()}

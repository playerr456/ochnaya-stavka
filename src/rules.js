import {ids,people,rooms,locations,item,profile,motives,bases} from './case.js'
import {start} from './plan.js'
export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)
export const assert=ok=>{if(!ok)throw Error('Некорректные данные дела')}
export const str=(s,max=320)=>{assert(typeof s==='string'&&s.trim()&&s.length<=max);return s.trim()}
export const unique=a=>new Set(a).size===a.length
export function list(a,min,max){assert(Array.isArray(a)&&a.length>=min&&a.length<=max);return a}
function refs(a,pool,min=0){assert(unique(list(a,min,pool.length))&&a.every(k=>pool.includes(k)));return a}
function key(s){assert(/^[a-zA-Z][\w-]*$/.test(str(s,60))&&!Object.hasOwn(Object.prototype,s));return s}
export function validateCase(x,base){
 assert(ids.includes(base)&&x.culpritId===base&&x.motiveId===bases[base][0])
 const [motiveId,second,first]=bases[base]
 const timeline=list(x.timeline,4,9).map(f=>{
  assert(/^(?:[01]\d|2[0-3]):[0-5]\d$|^Утро$/.test(f.time))
  return {id:key(f.id),text:str(f.text),time:f.time,participants:refs(f.participants,ids)}
 })
 const facts=timeline.map(f=>f.id)
 assert(unique(facts)&&timeline.some(f=>f.participants.includes(base)))
 const evidence=list(x.evidence,6,12).map(e=>{
  const {locationId,optional,supportsCulprit}=e
  assert(locations.includes(locationId)&&typeof optional==='boolean'&&typeof supportsCulprit==='boolean'&&!(optional&&supportsCulprit))
  assert((e.availableFromNight===undefined||e.availableFromNight===1)&&(e.availableNight===undefined||e.availableNight===1))
  const secretRelatedCharacterIds=refs(e.secretRelatedCharacterIds,ids)
  const related=ids.filter(id=>secretRelatedCharacterIds.includes(id)||people[id][2]===locationId)
  return {id:key(e.id),locationId,title:str(e.title,80),description:str(e.description),point:rooms[locationId][1],optional,supportsCulprit,secretRelatedCharacterIds,related}
 })
 const k=evidence.find(e=>e.id===x.keyEvidenceId)
 assert(unique(evidence.map(e=>e.id))&&k?.supportsCulprit&&(base==='petr'?k.locationId!==second:k.locationId===first))
 assert(evidence.some(e=>e.locationId===second&&e.supportsCulprit)&&new Set(evidence.filter(e=>!e.optional).map(e=>e.locationId)).size<=5)
 const profiles=list(x.profiles,4,4).map(p=>({characterId:p.characterId,speakingStyle:str(p.speakingStyle),goal:str(p.goal),knownFactIds:refs(p.knownFactIds,facts,1),privateSecret:str(p.privateSecret),initialStatement:str(p.initialStatement,240)}))
 refs(profiles.map(p=>p.characterId),ids,4)
 const locationDescriptions=Object.fromEntries(locations.map(id=>[id,str(x.locationDescriptions[id])]))
 return {title:str(x.title,80),publicBrief:str(x.publicBrief,440),culpritId:base,motiveId,keyEvidenceId:k.id,timeline,evidence,profiles,locationDescriptions,solutionText:str(x.solutionText,1000)}
}
export function fresh(mode='standard'){
 return {gameId:uid(),mode,night:1,questions:6,victimNight:null,confrontations:2,found:{},hidden:[],history:[],clues:[],checks:[],nights:[],nerves:Object.fromEntries(ids.map(id=>[id,0])),position:start(),result:null}
}
export const records=g=>g.history.flatMap(h=>h.type==='confrontation'?h.replies:[h])
export const line=r=>r.answer||r.text
export const said=(g,id)=>records(g).filter(r=>r.characterId===id)
export const shown=(g,id)=>said(g,id).map(r=>r.evidenceId).filter(Boolean)
export const pairKey=pair=>pair.map(r=>r.id).sort().join(':')
const raise=(g,id,n)=>g.nerves[id]=Math.min(100,g.nerves[id]+n)
const active=g=>assert(g.result===null&&g.night<=5)
export const visibleAt=(c,g,id)=>c.evidence.filter(e=>e.locationId===id&&!g.hidden.includes(e.id))
export function examineVictim(g){
 active(g)
 const added=g.victimNight==null
 if(added)g.victimNight=g.night
 return {night:g.victimNight,added}
}
export function inspect(c,g,id,evidenceId){
 active(g);assert(locations.includes(id))
 const all=visibleAt(c,g,id)
 const current=evidenceId?all.find(e=>e.id===evidenceId):all.find(e=>!g.found[e.id])||all[0]
 assert(!evidenceId||current)
 const known=!!(current&&g.found[current.id])
 if(current&&!known)g.found[current.id]=g.night
 return {id,current,all,added:!known&&current?[current]:[]}
}
export function ask(c,g,characterId,question,answer,evidenceId=null){
 active(g);assert(ids.includes(characterId)&&g.questions>0&&(!evidenceId||g.found[evidenceId]))
 const entry={id:uid(),type:'interrogation',night:g.night,characterId,question:str(question,300),answer:str(answer,8000),evidenceId}
 if(evidenceId&&item(c,evidenceId).secretRelatedCharacterIds.includes(characterId)&&!shown(g,characterId).includes(evidenceId))raise(g,characterId,20)
 g.history.push(entry);g.questions--
}
export function confront(g,participantIds,topic,sources,answers){
 active(g);assert(g.confrontations>0);refs(participantIds,ids,2);str(topic,300);list(answers,2,2)
 const eventId=uid(),night=g.night
 const replies=participantIds.map((characterId,i)=>({id:uid(),eventId,characterId,night,type:'confrontation',question:topic,answer:str(answers[i],8000),heard:sources[1-i].text}))
 g.history.push({eventId,type:'confrontation',night,participantIds,topic,sources,replies});g.confrontations--
 return replies
}
export function comparison(pair,x){
 const {isContradiction,explanation,affectedCharacterIds}=x
 assert(typeof isContradiction==='boolean')
 refs(affectedCharacterIds,[...new Set(pair.map(r=>r.characterId))],isContradiction?1:0)
 return {isContradiction,explanation:str(explanation,420),affectedCharacterIds}
}
export function compare(g,pair,x){
 active(g)
 const k=pairKey(pair),existing=g.checks.find(q=>q.pairKey===k)
 if(existing)return existing
 assert(pair.length===2&&pair[0].id!==pair[1].id&&pair.every(r=>records(g).includes(r)))
 const checked={...comparison(pair,x),id:uid(),pairKey:k,statementIds:pair.map(r=>r.id),night:g.night}
 if(checked.isContradiction){
  checked.affectedCharacterIds.forEach(id=>raise(g,id,25))
  g.clues.push({...checked,type:'contradiction'})
 }
 g.checks.push(checked);return checked
}
export const hideable=(c,g,id)=>c.evidence.filter(e=>e.optional&&!e.supportsCulprit&&e.id!==c.keyEvidenceId&&e.related.includes(id)&&!g.found[e.id]&&!g.hidden.includes(e.id))
export function nightActions(c,g,proposed){
 const out=[],used=new Set()
 let hidden=false
 for(const id of ids){
  const p=profile(c,id)
  for(const a of proposed){
   if(!a||a.characterId!==id||used.has(id)||(a.night!==undefined&&a.night!==g.night))continue
   const {type,partnerId,factId,evidenceId}=a
   const row={characterId:id,type,night:g.night}
   if(type==='hide_evidence'){
    if(hidden||!hideable(c,g,id).some(e=>e.id===evidenceId))continue
    hidden=true;row.evidenceId=evidenceId
   }else if(type==='change_statement'||type==='coordinate'){
    if(!p.knownFactIds.includes(factId)||typeof a.statement!=='string'||!a.statement.trim()||a.statement.length>300)continue
    if(type==='coordinate'){
     if(!ids.includes(partnerId)||id===partnerId||used.has(partnerId)||!profile(c,partnerId).knownFactIds.includes(factId))continue
     row.partnerId=partnerId;used.add(partnerId)
    }
    row.factId=factId;row.statement=a.statement.trim()
   }else if(type!=='pass')continue
   used.add(id);out.push(row)
  }
 }
 return out
}
export function nextNight(c,g,proposals,night){
 active(g);assert(night===g.night&&night<5)
 const actions=nightActions(c,g,proposals),observed=[]
 for(const a of actions){
  const id=a.characterId
  if(a.type==='pass')continue
  if(a.type==='hide_evidence'){
   g.hidden.push(a.evidenceId)
   observed.push(rooms[item(c,a.evidenceId).locationId][0]+' — кто-то передвинул вещи за ночь.')
  }else{
   const who=[id,a.partnerId].filter(Boolean)
   who.forEach(characterId=>g.history.push({type:'testimonyUpdate',id:uid(),night:night+1,characterId,factId:a.factId,text:a.statement}))
   observed.push(who.map(i=>people[i][0]).join(' и ')+(who.length>1?' теперь одинаково описывают один эпизод.':' — в показаниях появились уточнения.'))
  }
 }
 const events=observed.slice(0,3)
 g.nights.push({night,actions});g.night++;g.questions=6
 events.forEach(text=>g.clues.push({type:'morning',night:g.night,text,id:uid()}))
 return events
}
export function finish(c,g,choice){
 active(g)
 if(!choice)assert(g.night===5)
 else assert(ids.includes(choice.who)&&Object.hasOwn(motives,choice.why)&&(!choice.what||g.found[choice.what]))
 g.result=!choice?3:choice.who!==c.culpritId?2:choice.why===c.motiveId&&choice.what===c.keyEvidenceId?0:1
 return g.result
}

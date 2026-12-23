import {fixed,ids,profile,item} from './case.js'
import {validateCase,assert,list,unique,records,comparison,pairKey,str,nightActions} from './rules.js'
import {start} from './plan.js'
export const slot='ochnaya-stavka-save-v1'
export function store(c,g){
 try{
  if(g.result!==null)localStorage.removeItem(slot)
  else localStorage.setItem(slot,JSON.stringify({version:1,caseData:c,gameState:g}))
  return true
 }catch{return false}
}
const range=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h
export function decode(raw,validPosition){
 const {version,caseData:data,gameState:g}=JSON.parse(raw)
 assert(version===1&&['standard','generated'].includes(g.mode)&&g.result===null)
 const c=g.mode==='standard'?fixed:validateCase(data,data.culpritId)
 if(g.mode==='standard')assert(JSON.stringify(data)===JSON.stringify(fixed))
 str(g.gameId,80)
 assert(range(g.night,1,5)&&range(g.questions,0,6)&&range(g.confrontations,0,2))
 ids.forEach(id=>assert(range(g.nerves[id],0,100)))
 assert(g.found&&Object.getPrototypeOf(g.found)===Object.prototype)
 const night=n=>assert(range(n,1,g.night))
 for(const [id,n] of Object.entries(g.found)){assert(item(c,id));night(n)}
 // Earlier saves can have a spent inspection allowance. Only the discoveries matter.
 delete g.inspections;delete g.inspectionRoom
 if(g.victimNight==null)g.victimNight=null
 else night(g.victimNight)
 list(g.hidden,0,4);assert(unique(g.hidden))
 g.hidden.forEach(id=>assert(item(c,id)?.optional&&!g.found[id]))
 list(g.history,0,48)
 for(const h of g.history){
  night(h.night)
  if(h.type==='confrontation'){
   str(h.eventId,80);str(h.topic,300);list(h.participantIds,2,2);assert(unique(h.participantIds))
   list(h.replies,2,2).forEach((r,i)=>{
    const from=h.sources[i]
    assert(r.type==='confrontation'&&r.night===h.night&&r.eventId===h.eventId&&r.characterId===h.participantIds[i])
    str(from.text,8000);str(r.heard,8000)
   })
  }else assert(['interrogation','testimonyUpdate'].includes(h.type))
 }
 const all=records(g)
 assert(unique(all.map(r=>str(r.id,80))))
 const find=id=>all.find(r=>r.id===id)
 for(const r of all){
  assert(ids.includes(r.characterId))
  if(r.type==='testimonyUpdate'){assert(profile(c,r.characterId).knownFactIds.includes(r.factId));str(r.text,300)}
  else{str(r.question,300);str(r.answer,8000);assert(!r.evidenceId||g.found[r.evidenceId]<=r.night)}
 }
 assert(g.questions===6-g.history.filter(h=>h.night===g.night&&h.type==='interrogation').length)
 assert(g.confrontations===2-g.history.filter(h=>h.type==='confrontation').length)
 for(const h of g.history.filter(h=>h.type==='confrontation'))h.sources.forEach((s,i)=>assert(!s.id||find(s.id)?.characterId===h.participantIds[i]))
 list(g.checks,0,1300).forEach(q=>{
  const pair=list(q.statementIds,2,2).map(find)
  assert(pair.every(Boolean)&&pair[0]!==pair[1]&&q.pairKey===pairKey(pair));comparison(pair,q)
 })
 assert(unique(g.checks.map(q=>q.pairKey)))
 list(g.clues,0,1400).forEach(q=>{
  night(q.night)
  if(q.type==='morning')str(q.text)
  else assert(q.type==='contradiction'&&g.checks.some(h=>h.isContradiction&&h.id===q.id&&h.pairKey===q.pairKey&&JSON.stringify(q.statementIds)===JSON.stringify(h.statementIds)&&h.explanation===q.explanation))
 })
 const hidden=[]
 list(g.nights,g.night-1,g.night-1).forEach(({night:n,actions},i)=>{
  assert(n===i+1)
  const checked=nightActions(c,{...g,hidden,night:n},list(actions,0,4))
  assert(JSON.stringify(actions)===JSON.stringify(checked))
  for(const a of actions)if(a.evidenceId)hidden.push(a.evidenceId)
 })
 assert(JSON.stringify(hidden)===JSON.stringify(g.hidden))
 const p=g.position
 if(!p||!Number.isFinite(p.yaw)||!Number.isFinite(p.pitch)||Math.abs(p.pitch)>1.31||!validPosition(p))g.position=start()
 return {c,g}
}
export function load(validPosition){
 try{return decode(localStorage.getItem(slot),validPosition)}catch{return null}
}

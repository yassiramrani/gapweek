export const base={cash:620,earn:200,spend:240,bill:1100,due:1,grant:2100,aid:5}
export const weeks=16
export function forecast(p) {
 let bal=p.cash,low=bal,first=0,count=0,minAt=0,rows=[]
 for(let w=1;w<=weeks;w++){
  const incoming=p.earn+(p.aid===w?p.grant:0),out=p.spend+(p.due===w?p.bill:0)
  bal+=incoming-out
  if(bal<low){low=bal;minAt=w}
  if(bal<0){first ||= w;count++}
  rows.push({w,incoming,out,bal})
 }
 return {rows,end:bal,need:Math.max(0,-low),first,count,minAt}
}
// Exhaust the finite calendar. Prefer the least change among minimum-gap options.
export function options(p) {
 const results=[]
 for(let due=p.due;due<=weeks;due++){
  for(let aid=p.aid;aid>=1;aid--){
   const f=forecast({...p,due,aid})
   results.push({due,aid,need:f.need,count:f.count,shift:due-p.due+p.aid-aid})
  }
 }
 return results.sort((a,b)=>a.need-b.need||a.shift-b.shift||a.count-b.count||b.aid-a.aid)
}
// A later credit never raises an earlier balance. The longest delay bounds all shorter ones.
export function stress(p){
 const needs=[0,1,2,3].map(lag=>forecast({...p,aid:p.aid+lag}).need)
 let due=p.due
 for(;due<=weeks;due++)if(!forecast({...p,aid:p.aid+3,due}).need)break
 return {needs,due:due<=weeks?due:null}
}
export function fromPlan(data){
 const {tuition,room_and_board,other_expenses,scholarships}=data.person
 const amounts=[tuition,room_and_board,other_expenses,...scholarships.map(s=>s.amount)]
 if(amounts.some(x=>!Number.isFinite(x)||x<0))throw Error('Missing annual values')
 return {...base,bill:Math.round(tuition/2),grant:Math.round(scholarships.reduce((v,s)=>v+s.amount,0)/2),spend:Math.round((room_and_board+other_expenses)/32)}
}

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {forecast,options,fromPlan,stress,base} from './engine.mjs'
import {readFileSync} from 'node:fs'
test('cash timing, same total',()=>{
 const a=forecast(base),b=options(base)
 assert.deepEqual([a.first,a.count,a.need,a.end],[1,4,640,980])
 assert.equal(b.length,80)
 assert.deepEqual(b[0],{due:5,aid:5,need:0,count:0,shift:4})
 assert.equal(forecast({...base,...b[0]}).end,a.end)
})
test('late aid, beyond term, true deficit',()=>{
 assert.deepEqual(stress({...base,due:5}),{needs:[0,680,720,760],due:8})
 assert.equal(stress({...base,aid:16}).due,null)
 assert.ok(options({...base,grant:0})[0].need>0)
 assert.equal(forecast({...base,aid:17}).end,-1120)
})
test('sponsor estimates and invalid input',()=>{
 const p=fromPlan(JSON.parse(readFileSync('sample.json')))
 assert.deepEqual([p.bill,p.grant,p.spend],[9488,13140,593])
 assert.throws(()=>fromPlan({person:{scholarships:[]}}))
})
test('all 256 starting calendars preserve totals and produce minimal feasible delay',()=>{
 for(let due=1;due<=16;due++)for(let aid=1;aid<=16;aid++){
  const p={...base,due,aid},a=options(p),s=stress(p)
  assert.equal(a.length,(17-due)*aid)
  for(const v of a){assert.equal(forecast({...p,...v}).end,980);assert.ok(v.need>a[0].need||v.need===a[0].need&&v.shift>=a[0].shift)}
  const feasible=Array.from({length:17-due},(_,i)=>i+due).find(d=>[0,1,2,3].every(i=>forecast({...p,due:d,aid:aid+i}).need===0))
  assert.equal(s.due,feasible??null)
 }
})

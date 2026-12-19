import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const mime={'index.html':'text/html','style.css':'text/css','app.mjs':'text/javascript','engine.mjs':'text/javascript','sample.json':'application/json'}
let cache,until=0
async function plan(){
 if(cache&&Date.now()<until)return cache
 const res=await fetch('https://plan.gradbuddy.io/v1/plan',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({person:{college:174066,major:'Economics',state:'MN',family_income:48000}}),signal:AbortSignal.timeout(8000)})
 if(!res.ok)throw Error('GradBuddy unavailable')
 const {person:{tuition,room_and_board,other_expenses,scholarships},context:{college_name},link}=await res.json()
 cache={person:{tuition,room_and_board,other_expenses,scholarships},college_name,url:link?.url}
 until=Date.now()+300000
 return cache
}
createServer(async(req,res)=>{
 const path=req.url.slice(1)||'index.html'
 res.setHeader('Cache-Control','no-store')
 try{
 if(path==='api/plan'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(await plan()));return}
 if(!Object.hasOwn(mime,path)){res.writeHead(404).end();return}
 res.setHeader('Content-Type',mime[path]+'; charset=utf-8')
 res.end(await readFile(new URL(path,import.meta.url)))
 }catch{res.writeHead(503).end('Unavailable')}
}).listen(4177,'127.0.0.1',()=>console.log('GapWeek   http://127.0.0.1:4177'))

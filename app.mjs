import {base,forecast,options,stress,fromPlan} from './engine.mjs'
const $=s=>document.querySelector(s),txt=(s,t)=>$(s).textContent=t,m=x=>(x<0?'−':'')+'$'+Math.abs(x).toLocaleString('en-US')
let p={...base},original=null,best,version=0,stored
const labels={cash:'Starting cash ($)',earn:'Weekly income ($)',spend:'Weekly living costs ($)',bill:'School bill ($)',due:'Bill due week',grant:'Aid payment ($)',aid:'Aid arrival week'}
function date(w){
 const d=new Date(($('#date').value||'2027-01-18')+'T12:00:00Z')
 d.setUTCDate(d.getUTCDate()+7*(w-1))
 return d.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'})
}
for(const [key,label] of Object.entries(labels)){
 const timing=['due','aid'].includes(key),min=timing?1:0,max=timing?16:999999
 $('#fields').insertAdjacentHTML('beforeend','<label>'+label+'<input type="number" id="'+key+'" min="'+min+'" max="'+max+'"></label>'+(timing?'<input type="range" id="'+key+'Slider" aria-label="'+label+' slider" min="1" max="16">':''))
 const field=$('#'+key)
 function update(e){
  if($('#source').textContent.startsWith('Checking')){version++;$('#source').textContent='Sample import cancelled by edit. Reset to retry.'}original=null;p[key]=Math.round(Math.max(min,Math.min(max,Number(e.target.value))))
  if(timing)$('#'+key+'Slider').value=p[key]
  if(field!==e.target||+field.value>max||+field.value<min&&field.value!==''||!Number.isInteger(+field.value))field.value=p[key]
  draw(true)
 }
 field.oninput=update;field.onblur=()=>field.value=p[key]
 if(timing)$('#'+key+'Slider').oninput=update
}
function sync(){
 for(const k in labels){$('#'+k).value=p[k];if($('#'+k+'Slider'))$('#'+k+'Slider').value=p[k]}
 draw(true)
}
function graph(f){
 const values=[p.cash,...f.rows.map(r=>r.bal)],hi=Math.max(1,...values),lo=Math.min(0,...values),x=i=>92+39*i,y=a=>20+170*(hi-a)/(hi-lo),z=y(0),w=+$('#week').value
 const line=values.slice(1).map((v,i)=>'H'+x(i+1)+'V'+y(v)).join(' ')
 let svg='<svg viewBox="0 0 748 230" role="img" aria-label="Weekly closing balances. Full figures in weekly cash flow table."><defs><clipPath id="below"><rect y="'+z+'" width="748" height="220"/></clipPath></defs>'
 const text=(a,b,s,c='#c5cbe1',anchor='middle')=>'<text x="'+a+'" y="'+b+'" fill="'+c+'" text-anchor="'+anchor+'" font-size="16">'+s+'</text>'
 for(const v of [hi,0,lo].filter((v,i,a)=>a.indexOf(v)===i&&(v===0||Math.abs(y(v)-z)>17))){
 svg+='<path d="M92 '+y(v)+'H723" stroke="'+(v===0?'#8991ab':'#363e59')+'" stroke-dasharray="5 5"/>'+text(82,y(v)+5,m(v),'#c5cbe1','end')
 }
 for(let i of [1,4,8,12,16])svg+=text(x(i),219,'W'+i)
 const path='M92 '+y(p.cash)+line+'H726'
 for(const [col,clip] of [['#a7ecaf',''],['#ff9b71','clip-path="url(#below)"']])svg+='<g '+clip+'><path d="'+path+'V'+z+'H92Z" fill="'+col+'" opacity=".12"/><path d="'+path+'" fill="none" stroke="'+col+'" stroke-width="4" stroke-linejoin="round"/></g>'
 svg+='<path d="M'+x(w)+' 12V197" stroke="white" opacity=".6"/>'+values.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="'+(i===w?7:3)+'" fill="'+(v<0?'#ffa57d':'#a7ecaf')+'" stroke="'+(i===w?'white':'none')+'" stroke-width="2"/>').join('')
 $('#plot').innerHTML=svg+'</svg>'
 const r=f.rows[w-1];txt('#read','Week '+w+' · '+date(w)+'   /   In '+m(r.incoming)+'   /   Out '+m(r.out)+'   /   Balance '+m(r.bal))
}
function draw(focus=false){
 const f=forecast(p),all=options(p);best=all[0]
 if(focus)$('#week').value=f.minAt||p.aid
 txt('#gap',m(f.need));txt('#end',(f.end>0?'+':'')+m(f.end));txt('#duration',f.count+' / 16')
 txt('#status',original?'Preview · hypothetical dates':f.first?'First gap in week '+f.first:'No weekly shortfall')
 $('#status').style.color=f.need?'#ffaf88':'#a7ecaf'
 graph(f)
 const {needs,due}=stress(p)
 $('#delays').innerHTML=needs.map((v,i)=>'<div class="'+(v?'loss':'')+'"><span>'+(i?'+'+i+' week'+(i>1?'s':''):'On time')+'</span><b>'+m(v)+'</b><span>largest gap</span></div>').join('')
 txt('#risk','Holding the bill date fixed, compare the largest shortfall under four arrival dates. Aid after week 16 is excluded.')
 txt('#hint',due===null?'No bill date in this term covers all four cases.':due===p.due?'This bill date covers all four weekly scenarios.':'Week '+due+' is the earliest bill week that avoids a gap in all four scenarios, if approved.')
 $('#safe').hidden=!due||due===p.due;txt('#safe','Preview week '+due+' bill →')
 $('#safe').onclick=()=>{original ||= p;p={...p,due};sync()}
 $('tbody').innerHTML=f.rows.map(r=>'<tr class="'+(r.bal<0?'neg':'')+'"><td>'+r.w+'</td><td>'+date(r.w)+'</td><td>'+m(r.incoming)+'</td><td>'+m(r.out)+'</td><td>'+m(r.bal)+'</td></tr>').join('')
 const changes=describe(p,best),improves=best.need<f.need
 txt('#count',original?'DATE PREVIEW  /  NO CHANGES SENT':all.length+' DATE COMBINATIONS CHECKED')
 txt('#fix',original?'Shortfall changes from '+m(forecast(original).need)+' to '+m(f.need):!f.need?'Your weekly balances stay above or at zero':improves?changes:'Moving dates alone cannot close this gap')
 txt('#detail',original?'The semester total stays at '+m(f.end)+'. These dates still need approval.':!f.need?'Stress test the plan by moving aid later. Check exact due dates before relying on a weekly total.':improves?'If approved, the largest gap drops to '+m(best.need)+'. Your semester ends at '+m(f.end)+' either way.'+(best.need?' You still need a separate solution for the remaining gap.':''):'Even the best timing leaves a '+m(f.need)+' shortfall. Review costs and ask your school about available support.')
 $('#try').hidden=!original&&!improves;txt('#try',original?'Undo preview':'Preview change →');$('#ask').hidden=original?!forecast(original).need:!f.need
}
function describe(a,b){
 return [b.due!==a.due?'move the bill to week '+b.due:'',b.aid!==a.aid?'bring aid forward to week '+b.aid:''].filter(Boolean).join(' and ').replace(/^./,c=>c.toUpperCase())
}
$('#try').onclick=()=>{if(original){p=original;original=null}else{original=p;p={...p,due:best.due,aid:best.aid}}sync()}
$('#week').oninput=()=>graph(forecast(p))
$('#plot').onclick=e=>{const rect=$('#plot').getBoundingClientRect();$('#week').value=Math.round(((e.clientX-rect.left)*748/rect.width-92)/39);graph(forecast(p))}
$('#date').onchange=()=>draw()
function modal(title,html){txt('#title',title);$('#body').innerHTML=html;$('dialog').showModal()}
$('#close').onclick=()=>$('dialog').close()
$('#guide').onclick=()=>modal('How GapWeek works','<p>Choose a sample or enter your own whole-dollar numbers. Each week adds income and any aid, then deducts living costs and any school bill. The lowest negative balance is the largest shortfall.</p><p>We try every later bill week and earlier aid week within 16 weeks, including the original dates. We minimize the shortfall, then total weeks moved, then weeks below zero. Equal options favor less change to aid.</p><p>Preview is hypothetical. Your school may decline. Editing during a preview keeps the displayed dates. This tool assumes a single bill and aid payment, no late fees and no interest.</p><p>Only the GradBuddy example contacts an external service through the local server, using a fixed sample. No budget entries leave this page.</p>')
$('#ask').onclick=()=>{
 const a=original||p,b=original?p:best
 modal('Ask your school','<p>Edit and copy this note. Nothing is sent.</p><textarea aria-label="Request text"></textarea><button class="primary" id="copy">Copy note</button>')
 $('textarea').value='Hello,\n\nI’m trying to plan for a possible cash shortfall in the week of '+date(forecast(a).first)+'. My bill is due the week of '+date(a.due)+' and I expect aid the week of '+date(a.aid)+'. '+(describe(a,b)?'Would it be possible to '+[b.due!==a.due?'move the bill to the week of '+date(b.due):'',b.aid!==a.aid?'release aid the week of '+date(b.aid):''].filter(Boolean).join(' and ')+'? ':'')+'Could you confirm the dates, any fees, and what support is available?\n\nThank you.'
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('textarea').value);txt('#copy','Copied')}catch{$('textarea').select();txt('#copy','Press Ctrl+C to copy')}}
}
async function load(){
 const id=++version,idx=$('#sample').selectedIndex,box=$('#source')
 original=null;box.hidden=idx!==2;$('#date').value='2027-01-18'
 if(idx!==2){p=idx?{...base,cash:380,bill:850,grant:1000,aid:9}: {...base};sync();return}
 p={...base};sync();box.textContent='Checking GradBuddy for updated sample estimates…'
 let data,live=false
 try{if(location.protocol==='file:')throw Error();const res=await fetch('/api/plan');if(!res.ok)throw Error();data=await res.json();fromPlan(data);live=true}
 catch{data=stored||await(await fetch('sample.json')).json()}
 if(id!==version)return
 p=fromPlan(data);original=null;sync()
 box.textContent='GradBuddy · '+(live?'Live API':'Saved API sample')+' · '+data.college_name+' · Economics, MN, $48,000 household income. We split estimated annual tuition and aid over two terms, and housing, food and other costs over 32 weeks, rounded to dollars. Starting cash, income and dates are fictional. Edits apply locally. '
 if(live&&/^https:\/\/(uat\.)?gradbuddy\.io\//.test(data.url)){
 const a=document.createElement('a');a.href=data.url;a.textContent='View sponsor plan ↗';a.target='_blank';a.rel='noopener noreferrer';box.append(a)
 }
}
$('#sample').onchange=load;$('#reset').onclick=load
$('#print').onclick=()=>{$('#ledger').open=true;window.print()}
$('#csv').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['Week,Start,In,Out,Balance',...forecast(p).rows.map(r=>[r.w,date(r.w),r.incoming,r.out,r.bal].join(','))].join('\r\n')],{type:'text/csv'}));a.download=original?'GapWeek-preview.csv':'GapWeek.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
sync()

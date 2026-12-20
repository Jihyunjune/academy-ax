'use strict'
const assert=require('node:assert/strict'),fs=require('fs')
const root='./public/talk/path/',C=require(root+'curriculum.json'),T=require(root+'toply.js'),E=require(root+'engine.js')
const propose=require('./qwen-adapter.cjs'),D=86400000,start=Date.parse('2026-12-01T03:00:00Z'),iso=n=>new Date(start+n*D).toISOString()
const student=E.ids[0],task=C[50],base={student,id:'T051',kind:'attempt',mode:'speech',clear:true,complete:true,judge:'teacher',checks:[true,true],rev:0}
const event=(n,help,v)=>({...base,at:iso(n),eid:'e'+n,session:'s'+n,v,help})
const options=n=>({student,now:iso(n),focus:['T051'],track:'working'})
const ledger=[]
for(const [n,help,v,level,due] of [[0,2,'A',1,1],[1,0,'B',2,4],[4,0,'A',3,11],[11,0,'B',4,25],[25,0,'A',4,55]]){
 ledger.push(event(n,help,v))
 const state=T.replay(task,ledger,options(n))
 assert.equal(state.s,level);assert.equal(state.due,iso(due))
 assert.equal(T.nextDialogue(C,ledger,options(due)).student.v,v==='A'?'B':'A')
 console.log('D'+n,'H'+help,v,'S'+state.s,'next D'+due)
}
const r=E.fresh(student);r.events=ledger.slice(0,3)
E.revise(r,'e4',{checks:[true,false],heard:true})
assert.equal(T.replay(task,r.events,options(5)).s,2)
assert.equal(T.nextDialogue(C,r.events,options(5)).student.v,'A')
E.revise(r,'e4',{void:true})
assert.equal(T.replay(task,r.events,options(5)).due,iso(4))
assert.deepEqual(T.replay(task,ledger.concat(ledger),options(25)),T.replay(task,ledger,options(25)))
const mock=(i,v='A')=>{
 const d=E.fresh(student),o=C[i-1]
 d.active={id:o.id,v,step:1,history:[],line:o[v].ask,help:0,topic:o[v].topic}
 return d
}
const submit=(d,text,mode='text')=>E.submit(d,C[+d.active.id.slice(1)-1],text,mode)
const pizza=mock(51)
assert.equal(submit(pizza,'Pizza.').say,'You like pizza. What do you like about it?')
assert.equal(pizza.events[0].text,'Pizza.');assert.equal(pizza.events[0].help,0)
assert.equal(submit(pizza,'Because my dad makes it for me.').say,'Your dad makes pizza for you! Do you help him cook?')
assert.equal(E.answers(pizza)[1].help,1)
assert.match(submit(mock(51),"I don't want to travel. I want to stay home.").say,/stay home/)
const easy='Could you ask that in easier words?',d=mock(51)
submit(d,easy)
assert.equal(d.events[0].also,'T037');assert.equal(d.active.help,1)
for(const [n,text] of [[37,easy],[28,'Please repeat that.'],[25,'No thanks.']]){
 const m=mock(n);submit(m,text);assert.equal(m.events[0].kind,'attempt')
}
for(const n of [30,98,100])for(const v of ['A','B']){
 const m=mock(n,v)
 assert.equal(submit(m,n===98?'Where do you want to travel?':'Let us play.').say,C[n-1][v].secondTurn)
 assert.equal(m.events.length,0)
 submit(m,'What would you like to do at home?')
 assert.equal(E.answers(m).length,1);assert.equal(m.events[0].parts.length,2)
}
assert.match(submit(mock(99),'Can we use a ramp?').say,/entrance/)
assert.match(submit(mock(99),'Let us go upstairs.').say,/can't use stairs/)
assert.equal(E.sensitive('My real name is Example.'),true)
assert.equal(E.sensitive(['010','0'.repeat(4),'0'.repeat(4)].join(' ')),true)
for(const n of [0,1,2]){
 const m=E.fresh(E.ids[n])
 for(const id of E.probes[n]){
   E.begin(C,m,E.probes[n]);assert.equal(m.active.id,id)
   submit(m,'It sounds fun.');E.end(m)
 }
 assert.equal(E.plan(C,m,E.probes[n]).diagnostic,false)
}
const retry=E.fresh(student)
for(let k=0;k<3;k++){
 E.begin(C,retry,E.probes[0])
 if(k===0)E.aid(retry,task,'word')
 submit(retry,'I like pizza.');E.end(retry)
}
E.nextSession(retry,1);E.begin(C,retry,E.probes[0])
assert.equal(retry.active.id,'T051');assert.equal(retry.active.v,'B')
assert.equal(T.replay(task,retry.events,{student,now:E.date(E.now(retry))}).s,0)
const union=E.ids.flatMap((student,n)=>ledger.map(e=>({...e,student,eid:student+e.eid,checks:[true,n%2===0]})))
const t=performance.now()
for(let k=0;k<10;k++)for(const [n,student] of E.ids.entries()){
 const opts={...options(25),student}
 const all=C.map(o=>T.replay(o,union,opts))
 assert.equal(all[50].s,n%2===0?4:1)
 assert.equal(all[50].audit.length,5)
 assert.equal(all.filter(s=>s.s).length,1)
 assert(all[50].audit.every(row=>row.eid.startsWith(student)))
 T.agenda(C,union,opts)
}
console.log('30 synthetic profiles x 100 states x 10 + agenda',Math.round(performance.now()-t),'ms')
const idx=require(root+'speech.json'),size=fs.statSync(root+'speech.bin').size
for(const [i,o] of C.entries()){
 assert.equal(o.id,'T'+String(i+1).padStart(3,'0'))
 for(const v of ['A','B'])for(const text of [o[v].ask,o[v].example,o[v].secondTurn,o.easy].filter(Boolean)){
   const [p,n]=idx[text];assert(p+n<=size&&n>200)
 }
}
const expected={"curriculum.json": "abfd6fcf4496592f89dbad627d4959be88bc99ef72f80483b7a2fa19d360e4e4", "toply.js": "666d720f12af5ccf0e01ca5df1a1e81497c12ee8205c5e19a8df0651f816bba9"}
for(const [file,digest] of Object.entries(expected))assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(root+file)).digest('hex'),digest)
console.log('PASS planning, corrections, double turns, controls, privacy, pack',Object.keys(idx).length)
;(async()=>{
 const out={checks:[true,true],evidence:['pizza','cheese'],reply:'You like cheese.',followup:'What goes well with cheese?'}
 const args={item:task,v:'A',text:'I like pizza with cheese.',mode:'speech',clear:true,complete:true,transport:async()=>JSON.stringify(out),review:async()=>true}
 assert((await propose(args)).grounded)
 for(const change of [{transport:undefined},{text:'Pizza.'},{text:easy},{review:async()=>false},{transport:async()=>'{bad'},{transport:async()=>{throw Error()}},{timeout:10,transport:async()=>new Promise(()=>{})},{transport:async()=>JSON.stringify({...out,followup:'What is your school name?'})},{transport:async()=>JSON.stringify({...out,checks:[null,true]})}]){
   const result=await propose({...args,...change})
   assert.equal(result.grounded,false);assert.equal(result.autoplay,false)
 }
 console.log('PASS gated Qwen adapter with simulated transport')
})()

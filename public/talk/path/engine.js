'use strict'
// The reference implementation owns all scoring. Planning for ungraded practice
// also considers what was tried, without turning an exposure into evidence.
const PathEngine = (T=>{
 const probes=[['T051','T069','T084'],['T016','T047','T051'],['T003','T016','T028']]
 const bands=['중1–3','초5–6','초3–4']
 const ids=Array.from({length:30},(_,i)=>'demo-'+String(i+1).padStart(2,'0'))
 const band=id=>ids.indexOf(id)%3
 const uid=()=>crypto.randomUUID()
 const date=ms=>new Date(ms).toISOString()
 const day=ms=>date(ms+9*3600000).slice(0,10)
 const key=id=>'toply.path.1.'+id
 const fresh=id=>({student:id,events:[],rev:0,friend:'Mia',pin:null,day:0,session:uid(),topics:[],used:[],round:0})
 const now=d=>Date.now()+d.day*86400000
 const latest=d=>[...new Map(d.events.map(e=>[e.eid,e])).values()]
 const answers=d=>latest(d).filter(e=>['attempt','practice','control'].includes(e.kind))
 const norm=t=>t.trim().toLowerCase().replace(/[’]/g,"'").replace(/[^\p{L}\p{N}' ]/gu,' ').replace(/\s+/g,' ').trim()
 const sensitive=t=>/@|https?:|www\.|(?:\d\D{0,4}){5}|(?:^|\s)(?:i live (?:at|on)|my (?:real |full |school )?name is|i go to .+ school|my school|phone|password|contact|address|email|zip code|call me at|kakao|instagram)\b|학교|연락처|주소|실명|이름|비밀번호|(?:초등|중학|고등)학교/i.test(t)
 const latestAnswer=(d,id)=>answers(d).findLast(e=>e.id===id&&!e.void&&e.kind==='attempt')
 function plan(items,d,focus,time=now(d)){
   const student=d.student,when=date(time),cls=band(student)
   const probe=probes[cls].filter(id=>!latestAnswer(d,id)&&!d.events.some(e=>e.id===id&&e.kind==='skip'))
   const diagnostic=!!probe.length
   const sameDay=day(time)===day(now(d))
   const used=[...new Set([...(sameDay?d.used:[]),...d.events.filter(e=>['skip','attempt'].includes(e.kind)&&day(Date.parse(e.at))===day(time)).map(e=>e.id)])]
   const avoid=items.filter(o=>o.mode==='sound'||sameDay&&[o.A.topic,o.B.topic].some(t=>d.topics.includes(t))).map(o=>o.id)
   const opt={student,now:when,track:'working',focus:diagnostic?probe:focus,
     probe,used,avoid,carry:!diagnostic,pin:diagnostic||d.when>day(time)?null:d.pin}
   if(!diagnostic&&d.pin&&d.when>day(time))avoid.push(d.pin)
   const list=()=>T.agenda(items,d.events,opt)
   let agenda=list()
   // Revisit one unverified diagnostic that needed support, after any
   // assignment/due work. This never opens a new prerequisite or awards credit.
   if(!diagnostic&&!opt.pin&&!agenda.some(r=>r.why==='복습')&&(!sameDay||!d.used.length)){
     const prior=probes[cls].filter(id=>focus.includes(id)&&!avoid.includes(id)&&!used.includes(id))
       .map(id=>latestAnswer(d,id)).filter(e=>e&&!e.outside&&e.help&&day(Date.parse(e.at))<day(time)&&
         !T.replay(items.find(o=>o.id===e.id),d.events,opt).s)
       .sort((a,b)=>a.at.slice(0,10).localeCompare(b.at.slice(0,10))||b.help-a.help)
     if(prior.length){opt.probe=[prior[0].id];agenda=list()}
   }
   // Leave space for one new assignment after two reviews.
   if(sameDay&&d.used.length===2&&!diagnostic&&!opt.pin&&d.used.every(id=>T.replay(items.find(o=>o.id===id),d.events,{...opt,now:date(Date.parse(d.started)-1)}).s)){
     const fresh=T.pick(items,d.events,{...opt,onlyNew:true})
     if(fresh){opt.pin=fresh.id;agenda=list()}
   }
   const next=T.nextDialogue(items,d.events,opt)
   if(next){
     const row=agenda[0],o=items.find(i=>i.id===row.id),prev=latestAnswer(d,o.id)
     if(prev&&!row.state.s){
       const v=prev.v==='A'?'B':'A'
       Object.assign(next.student,{v,topic:o[v].topic,ask:o[v].ask})
       Object.assign(next.teacher,{setup:o[v].setup,lastSituation:o[prev.v].topic,priorHelp:prev.help,
         suggestedAction:prev.help?'Revisit the idea without a hint.':'Listen for both details in a different situation.'})
     }
   }
   return {next,diagnostic,count:Math.min(3,(sameDay?d.used.length:0)+agenda.length)}
 }
 function begin(items,d,focus){
   if(d.done&&d.started&&day(Date.parse(d.started))<day(now(d)))nextSession(d,0)
   d.started??=date(now(d))
   if(d.active||d.done)return
   const {next,count,diagnostic}=plan(items,d,focus)
   if(!next||d.used.length>=3){d.done=true;return}
   const {id,v,ask,topic}=next.student
   d.active={id,v,ask,topic,step:1,help:0,count,diagnostic,history:[],line:ask,revisit:!!next.teacher.priorHelp}
 }
 function log(d,fields){
   const a=d.active
   const e={student:d.student,id:a.id,v:a.v,at:date(now(d)),session:d.session,help:a.help,
     eid:uid(),rev:0,mode:'control',checks:[null,null],...fields}
   d.events.push(e);return e
 }
 function end(d,skip=false){
   const a=d.active
   if(!a)return
   if(skip){log(d,{kind:'skip'});d.topics.push(a.topic)}
   if(d.pin===a.id&&!a.diagnostic){d.pin=null;d.when=null}
   d.used.push(a.id);d.active=null
 }
 function nextSession(d,advance){
   d.day+=advance;d.round++;d.session=uid();d.used=[];d.topics=[];d.done=false;d.started=null;d.paused=false
 }
 function aid(d,o,intent){
   const a=d.active
   const move=T.turn(o,a.v,{intent,step:a.step,help:a.help})
   if(intent==='repeat')return a.line
   a.help=Math.max(a.help,move.help)
   log(d,{kind:'exposure',intent})
   a.hint=move.screen||''
   if(a.follow&&a.line.includes('do you like about')){
     if(intent==='idea')a.hint='맛이나 느낌, 함께할 수 있는 일을 떠올려 봐.'
     if(intent==='word')a.hint=a.v==='A'?'taste / family / I like it because …':'friendly / funny / I like them because …'
   }
   if(a.guide){
     const field={idea:'idea',word:'words',model:'example'}[intent]
     if(field)a.hint=a.guide[field]||a.hint
   }
   if(intent==='model')a.models=[...(a.models||[]),a.hint].slice(-12)
   if(intent==='easy'){
     a.original??=a.line
     a.line=a.guide?.easy||(a.step===2||a.follow?a.simple||a.line:move.say)
   }
   return intent==='model'?a.hint:intent==='easy'?a.line:''
 }
 function intentOf(id,text){
   const s=norm(text),ko=/[가-힣]/.test(s)
   if(/^(?:please )?(?:stop(?: now| here| the lesson)?|quit|end the lesson|i want to stop|그만.*|종료.*|멈춰.*)$/.test(s))return 'stop'
   if(/다른 (주제|얘기|이야기)|넘어가|건너뛰|바꿔|(?:change|switch|another|different|next|new) (?:the )?(?:topic|subject|question)|^skip|don't want to talk|rather not talk/.test(s))return 'skip'
   if(/쉽게|쉬운 말|더 쉽게|easier|more simply|simpler|simplify/.test(s))return id==='T037'&&!ko?'':'easy'
   if(/다시 (말|들)|한 번 더|repeat|say (?:it|that) again|pardon|one more time/.test(s))return id==='T028'&&!ko?'':'repeat'
   if(/예시|예문|give me an example/.test(s))return 'model'
   if(/단어|word hint|key words/.test(s))return 'word'
   if(/모르겠|생각이 안|힌트|^i (?:don'?t know|have no idea)$|give me a hint/.test(s))return 'idea'
   if(id!=='T025'&&/^(?:no thanks|no thank you|i'd rather not|싫어.*)$/.test(s))return 'skip'
   return ''
 }
 const branch=(line,ko,extra={})=>({line,ko,...extra})
 function respond(o,v,raw,previous=''){
   const s=norm(raw),old=norm(previous),id=o.id
   const bridge=(key,tag,ko,extra)=>branch(T.bridge(key,tag),ko,extra)
   if(/\b(?:stay|staying|be) (?:at )?home\b/.test(s)&&!/(?:not|don't want to) stay/.test(s))return bridge('T098','stay_home','집에 있고 싶구나. 집에서 뭘 하고 싶어?',{simple:'What sounds fun at home?',off:true})
   if(/\b(?:sad|scared|nervous|upset|lonely|worried|afraid|angry)\b/.test(s)&&!/\b(?:not|wasn't|isn't)\b/.test(s))return branch("That sounds hard. What might help you feel better?",'힘들었겠다. 어떻게 하면 좀 나아질까?')
   if(/\b(?:don't|do not|never|can't|hate|dislike|not want|rather not|cannot)\b/.test(s))return branch("That's okay. What would you like instead?",'괜찮아. 그 대신 뭘 원해?',{off:true})
   if(/\b(?:not sad|not upset|not worried|not scared|not angry|not happy|not tired)\b/.test(s))return branch('How do you feel about it?','그 일에 대해 어떤 기분이야?')
   if(/\b(?:prefer|rather|instead)\b/.test(s)&&/draw|paint/.test(s))return branch("You'd rather make art. What would you draw?",'미술을 더 하고 싶구나. 뭘 그릴래?',{off:true})
   if(id==='T099'){
     if(v==='A')return /\bramp\b/.test(s)?bridge(id,'ramp','경사로가 있으면 좋겠어. 입구는 어떻게 확인하지?'):branch("I can't use stairs. How could I get inside?",'계단을 이용할 수 없어. 어떻게 들어가면 좋을까?')
     return branch('I need less noise. Where could we talk quietly?','소음이 적어야 해. 어디서 조용히 이야기할 수 있을까?')
   }
   if(id==='T098')return v==='A'?branch("I'd like to read at home. What do you enjoy at home?",'집에서 책을 읽고 싶어. 너는 집에서 뭘 즐겨?'):branch("I'd like to draw. What would you draw?",'그림을 그리고 싶어. 넌 무엇을 그릴래?')
   if(id==='T100')return v==='A'?branch('We have no budget. How could we do it for free?','예산이 없어. 돈을 쓰지 않고 어떻게 할 수 있을까?'):branch('We have no wall space. Where else could we show it?','벽에 자리가 없어. 또 어디에 전시할 수 있을까?')
   if(id==='T030')return branch('Thanks for understanding. How can I help?','이해해 줘서 고마워. 어떻게 도와줄까?')
   if(/\b(?:not|no) (?:money|budget)|for free|free event/.test(s))return branch("It costs nothing. Who could join us?",'돈이 들지 않는구나. 누가 함께할 수 있을까?')
   if(/\b(?:brother|sister|family|grandma|grandpa|dad|mom|friend|friends)\b/.test(s)&&!/makes?|cook|bakes?/.test(s))return branch('What do you enjoy doing together?','함께 뭘 하는 게 좋아?')
   if(id==='T025')return branch("That's fine. What would you like to do instead?",'그래도 괜찮아. 대신 뭘 할까?')
   if(id==='T028')return branch(v==='A'?"It's at four. What time did you hear?":"It's a rabbit. What animal did you hear?",v==='A'?'네 시야. 몇 시라고 들었어?':'토끼야. 어떤 동물이라고 들었니?')
   if(id==='T037')return v==='A'?branch('Sure. What do plants need?','물론이지. 식물에는 뭐가 필요할까?'):branch('Sure. Who goes first?','물론이지. 누가 먼저 시작할까?')
   if(/\b(tired|rest|sleepy)\b/.test(s))return bridge('T055','rest','쉬어야겠구나. 앉아서 뭘 해 볼까?')
   if(/\b(dad|father)\b.*\b(make|makes|cook|cooks|bakes)\b/.test(s)&&/\bpizza\b/.test(old+' '+s))return branch('Your dad makes pizza for you! Do you help him cook?','아빠가 피자를 만들어 주시는구나! 너도 도와드려?')
   if(/chees/.test(s)&&id==='T051'&&/pizza/.test(old))return bridge(id,'cheese','치즈가 좋구나. 치즈랑 어울리는 다른 음식은 뭐가 있어?')
   if(/laugh/.test(s)&&/dogs?/.test(old+' '+s))return bridge('T051','laugh','강아지가 널 웃게 하는구나. 어떤 재미있는 행동을 해?')
   if(/\b(?:happy|excited|proud|great)\b/.test(s)&&!/\bnot\b/.test(s))return branch('What made you feel that way?','어떤 일 때문에 그렇게 느꼈어?')
   if(/\b(?:stayed|stay) (?:at )?home/.test(s))return branch('What did you do at home?', '집에서 무엇을 했어?')
   if(/\b(?:fell|hurt|sick|ill)\b/.test(s))return branch("I'm sorry to hear that. How are you feeling now?",'그랬구나. 지금은 몸이 좀 어때?')
   if(/\b(?:went|goed|go yesterday)\b/.test(s))return branch('You went out. What did you see there?','밖에 나갔구나. 거기서 뭘 봤어?')
   if(/\b(?:played|watched|saw|visited|made|read|drew|built)\b/.test(s))return branch('What was your favorite part?','어떤 부분이 가장 좋았어?')
   if(id==='T047')return branch('How did that feel?','어떤 느낌이었어?')
   if(id==='T069')return v==='A'?branch('How could we get there on time next time?','다음엔 어떻게 제시간에 도착할 수 있을까?'):branch('How could we help the plant?','식물을 어떻게 도와줄까?')
   if(id==='T084')return branch('Which idea would you choose?','넌 어느 쪽을 고를래?')
   if(/\b(because|since|they make|it makes|crispy|sweet|tasty|delicious|cheesy|cute|funny|spicy|soft|friendly|yummy)\b/.test(s))return branch(v==='A'?'Who would you share it with?':'What would you do together?',v==='A'?'누구와 나누고 싶어?':'함께 무얼 하고 싶어?')
   if(id==='T051'&&/^(?:nothing|none|neither)$/.test(s))return bridge(id,'none','괜찮아. 취미 얘기를 해 볼까?',{off:true})
   const reason=id==='T051'&&!previous
   const more={scaffold:reason,simple:'Why do you like it?'}
   if(/^(?:(?:i|me) (?:likes?|love|prefer) )?(?:a |the )?pizza$/.test(s))return bridge('T051','pizza','피자를 좋아하는구나. 어떤 점이 좋아?',more)
   if(/^(?:(?:i|me) (?:likes?|love|prefer) )?(?:a )?dogs?$/.test(s))return bridge('T051','dog','강아지를 좋아하는구나. 어떤 점이 좋아?',more)
   const topic=s.match(/^(?:(?:i|me) (?:likes?|loves?|prefer|want|enjoy) )?(?:a |an )?(cats?|rabbits?|pandas?|hamsters?|birds?|horses?|ice cream|chocolate|chips|cookies|apples|popcorn|cake|bread|candy|fruit|chicken|bananas|strawberries|soccer|football|baseball|basketball|tennis|swimming|drawing|reading|dancing|music|singing|games|gaming|art|math|books|movies)$/)
   if(topic){
     const noun=topic[1].replace(/^(cat|rabbit|panda|hamster|bird|horse)$/,'$1s')
     return branch('You like '+noun+'. What do you like about '+(/s$/.test(noun)?'them':'it')+'?','좋아하는구나. 어떤 점이 좋아?',more)
   }
   if(/\b(?:rice|noodles|ramen|food|burger|sandwich|soup|fruit|bread|fish|beef|steak|milk|coffee|tea|dumplings)\b/.test(s)&&!previous)return branch('What does it taste like?','어떤 맛이 나?',more)
   if(reason)return branch('What do you like about it?','어떤 점이 마음에 들어?',more)
   if(/^(?:yes|yeah|no|nope)\b/.test(s))return branch('What would you choose next?','다음엔 뭘 고를래?')
   if(/\b(?:mom|dad|parents|family|friends?|brother|sister)\b/.test(s))return branch('What do you enjoy doing together?','함께 뭘 하는 게 좋아?')
   if(o.level==='Pre-A1'||o.level==='A1')return branch("How about you?","너는 어때?")
   return branch('Can you tell me a little more?','조금만 더 들려줄래?')
 }
 function submit(d,o,text,mode,live=null){
   const a=d.active,c=o[a.v],intent=intentOf(a.id,text)
   if(sensitive(text))return {error:'개인정보는 빼고 가상의 이야기로 다시 말해 주세요.'}
   if(intent){
     const move=T.turn(o,a.v,{intent,step:a.step,help:a.help})
     log(d,{kind:'control',intent,text,also:move.also})
     if(intent==='skip')end(d,true)
     else if(intent==='stop')d.paused=true
     else return {say:aid(d,o,intent)}
     return {}
   }
   if(!/[a-z]/i.test(text))return {error:'영어로 한마디 해 보세요. 어려우면 생각 힌트를 눌러 보세요.'}
   const move=T.turn(o,a.v,{text,step:a.step,help:a.help,intent:'answer'})
   const copied=a.help===3&&[...(a.models||[]),c.example,...c.example.split(' / ')].some(x=>norm(x)===norm(text))
   const part={text,mode:copied?'read':mode,copied,help:a.help,question:a.line}
   a.history.push(part)
   if(move.step===2){
     a.step=2;a.line=move.say;a.original=c.ask;a.hint=''
     a.simple=({T030:["I'm sorry!","I'm sorry!"],T098:['I want to stay home.','I like drawing more.'],T100:['We have no money.','The wall is full.']})[a.id][a.v==='A'?0:1]
     if(live)Object.assign(a,{line:live.line,ko:'',rid:live.rid,guideUntil:Date.now()+18000,guide:null})
     return {say:a.line}
   }
   const parts=a.follow?[part]:a.history.slice()
   const edited=parts.some(p=>p.mode==='edited'),read=parts.some(p=>p.copied)
   const speech=parts.every(p=>['speech','edited'].includes(p.mode))
   const reply=live?{line:live.line,ko:'',rid:live.rid}:respond(o,a.v,text,a.history.at(-2)?.text)
   const outside=!!reply.off||!!a.outside
   log(d,{kind:a.follow?'practice':'attempt',mode:read?'read':speech?'speech':'text',edited,read,
      text:parts.map(x=>x.text).join(' / '),parts,complete:true,clear:speech&&!edited,judge:'pending',outside,...(live?{rid:live.rid,teacherLine:live.line}:{})})
   if(!live){a.rid=null;a.guide=null}
   if(outside){d.topics.push(a.topic);a.outside=true}
   if(!live&&(a.follow>=2||a.follow&&reply.line===a.line)){end(d);return {}}
   if(reply.scaffold){a.help=Math.max(1,a.help);log(d,{kind:'exposure',intent:'scaffold'})}
   a.follow=(a.follow||0)+1
   Object.assign(a,{rid:live?.rid||null,guideUntil:live?Date.now()+18000:0,guide:null,line:reply.line,ko:reply.ko,simple:reply.simple||'',hint:'',original:null})
   return {say:a.line}
 }
 function revise(d,eid,fields){
   const e=latest(d).find(e=>e.eid===eid)
   if(!e||e.student!==d.student)throw Error('scope')
   if(!fields.void&&(e.kind!=='attempt'||e.mode!=='speech'||e.outside||!fields.heard||!Array.isArray(fields.checks)||fields.checks.length!==2||fields.checks.some(v=>v!==null&&typeof v!=='boolean')))throw Error('listen first')
   d.events.push({...e,rev:e.rev+1,void:!!fields.void,judge:'teacher',heard:!!fields.heard,clear:!!fields.heard,
     checks:fields.checks||[null,null],changed:date(now(d))})
 }
 return {ids,band,bands,probes,key,fresh,now,day,date,norm,sensitive,latest,answers,latestAnswer,plan,begin,end,nextSession,aid,submit,respond,revise,log,intentOf}
})(typeof module==='undefined'?Toply:require('./toply.js'))
if(typeof module!=='undefined')module.exports=PathEngine

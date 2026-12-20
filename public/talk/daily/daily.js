'use strict'
const $=id=>document.getElementById(id)
const note=s=>$('note').textContent=s
const voice=speaker(note),uuid=()=>crypto.randomUUID()
let user='demo-01',friend='Mia',active=null,busy=false,epoch=0,audio=0,clip=null,retry=null
let attempt=0,previous=null,plan=null,planTimer,planning=0,hintTimer,poll=0,currentScore=null
const mic=microphone(state=>{
 document.body.classList.toggle('recording',state==='recording')
 $('cancelRecording').hidden=state==='idle'
 $('record').textContent=({asking:'권한 확인',recording:'녹음 끝',thinking:'인식 중'})[state]||'말하기'
 if(state==='idle')showLater(true);else hideGuide()
 lock()
},s=>{$('answer').value=s.slice(0,240);hideGuide();note('인식한 문장을 확인한 뒤 보내세요.')},note,()=>{},a=>a.fill(0))
for(let i=1;i<=5;i++)$('day').add(new Option('Day '+i,i))
const selected=()=>'W1-D'+$('day').value+'-'+$('band').value+'-'+$('level').value
function choose(name){
 if(active||busy)return
 friend=name;retry=null;$('retry').hidden=true
 $('friend').innerHTML=portrait(name)
 for(const id of ['Mia','Noah'])$(id).setAttribute('aria-pressed',name===id)
}
for(const id of ['Mia','Noah'])$(id).onclick=()=>choose(id)
choose(friend)
function lock(){
 const listening=mic.state!=='idle'
 $('send').disabled=$('repeat').disabled=busy||listening
 $('record').disabled=busy||['thinking','asking'].includes(mic.state)
 $('answer').disabled=busy||listening
 for(const id of ['Mia','Noah','day','band','level'])$(id).disabled=busy||!!active
 $('retake').disabled=busy
 $('begin').disabled=busy||!plan||plan.card!==selected()
 $('begin').textContent=busy?'준비 중…':'대화 시작 →'
 document.body.classList.toggle('thinking',busy)
}
// Static portfolio transport. Never simulate a model response or grade.
const cards = fetch('./cards.json').then(r => r.json())

async function post(op,body){
 if(op==='close')return {}
 if(op==='result' && body.kind==='feedback'){
   const x=active
   return {...body, feedback:{status:'hold',reason_ko:'공개 체험에서는 AI 채점 없이 내 문장과 예시를 비교할 수 있어요.'}}
 }
 if(op==='result')throw Error('Device speech only')
 if(op==='turn'){
   return {...active,inline:true,version:body.version+1,request:body.request,turn:1,
     action:'finish',reaction_en:'내 답변 · '+body.text,question_en:'',line:'',rid:body.request}
 }
 const card=(await cards).find(x=>x.id===body.card)
 if(!card)throw Error('Unknown card')
 const plan={inline:true,card:card.id,request:body.request,target:1,goal:card.goal}
 if(op==='plan')return plan
 if(op!=='open')throw Error('Unsupported operation')
 return {...plan,action:'open',friend:body.friend,sid:uuid(),rid:body.request,version:0,turn:0,
   question_en:card.starter,line:card.starter,theme:card.theme,reaction_en:'',suggestions_en:card.optional_examples}
}
async function result(rid,kind,check,x){
 const t=performance.now()
 while(performance.now()-t<68000&&check()){
  const bound=kind==='feedback'?{sid:x.sid,version:x.version,request:x.request}:{}
  const r=await post('result',{rid,kind,...bound})
  if(!check())throw Error('stale')
  if(r.rid===rid&&(kind==='reply'?(r.sid||r.card||r.closed):!r.pending))return r
  if(!r.pending)throw Error('stale')
  await new Promise(resolve=>setTimeout(resolve,kind==='feedback'?390:140))
 }
 throw Error('timeout')
}
function silence(){audio++;voice.stop()}
function play(r){
 if(active?.action==='finish')return
 silence()
 const mine=audio,x=active
 const valid=()=>audio===mine&&active===x&&mic.state==='idle'
 ;(async()=>{
  try{
   if(!r){
    const job=await post('listen',{request:uuid(),sid:x.sid,version:x.version,index:0})
    r=await result(job.rid,'reply',valid)
   }
   const a=await result(r.rid,'audio',valid)
   if(valid()&&a.line===r.line){clip=a;voice.play(r.line,friend,null,a.mp3)}
  }catch{if(valid())voice.play(x.line,friend)}
 })()
}
function hideGuide(){
 clearTimeout(hintTimer)
 $('guidance').classList.remove('shown')
 $('guidance').replaceChildren()
}
function add(parent,tag,txt,cls){
 const el=document.createElement(tag);el.textContent=txt
 if(cls)el.className=cls
 parent.append(el);return el
}
function showLater(renew=false){
 hideGuide()
 const x=active,t=epoch
 if(!x||x.action==='finish')return
 if(renew)x.showAt=performance.now()+1250
 const ready=()=>t===epoch&&x===active&&!busy&&!$('answer').value&&mic.state==='idle'&&x.suggestions_en?.length===3
 if(!ready()||document.hidden)return
 const space=$('hintSpace')
 const measure=$('guidance').cloneNode(false);measure.id='measure'
 measure.setAttribute('aria-hidden','true')
 measure.removeAttribute('aria-live')
 add(measure,'strong','이렇게 말해 볼까요?')
 x.suggestions_en.forEach(s=>add(measure,'p',s).lang='en')
 space.append(measure)
 space.style.minHeight=Math.max(parseFloat(getComputedStyle(space).minHeight),measure.offsetHeight)+'px'
 measure.remove()
 hintTimer=setTimeout(()=>{
  if(!ready()||document.hidden)return
  const el=$('guidance')
  add(el,'strong','이렇게 말해 볼까요?')
  x.suggestions_en.forEach((s,i)=>{const p=add(el,'p',s);p.lang='en';p.style.animationDelay=i*.15+'s'})
  el.classList.add('shown')
 },Math.max(0,x.showAt-performance.now()))
}
async function loadHints(x){
 const t=epoch,valid=()=>active===x&&t===epoch&&!busy
 try{
  let a
  try{a=await result(x.rid,'guide',valid)}
  catch(e){
   if(!valid()||['401','403','409','429'].includes(e.message))throw e
   const job=await post('hints',{sid:x.sid,version:x.version,request:uuid()})
   a=await result(job.rid,'reply',valid)
  }
  if(!valid()||a.sid!==x.sid||a.version!==x.version||a.request!==x.request||a.suggestions_en?.length!==3)return
  x.suggestions_en=a.suggestions_en
  showLater()
 }catch(e){if(valid()&&e.message==='401')failure(e)}
 finally{if(valid())x.pending=false}
}
function clearReport(){
 poll++
 $('report').hidden=true
 $('reviewLines').replaceChildren()
 for(const id of ['headline','reason','target','ratio','delta','verdict','attempt'])$(id).textContent=''
 $('retake').hidden=$('recheck').hidden=true
 currentScore=null
}
function closeLesson(x){
 if(x&&user)post('close',{request:uuid(),sid:x.sid,version:x.version,last:x.rid}).catch(()=>{})
}
function reset(close=true,replan=true){
 const x=active
 epoch++;planning++;clearTimeout(planTimer);active=null;busy=false;clip=null;retry=null;silence();mic.cancel()
 if(close)closeLesson(x)
 attempt=0;previous=null;clearReport();hideGuide();plan=null
 $('lesson').hidden=$('compose').hidden=$('stop').hidden=$('retry').hidden=$('hintSpace').hidden=true
 $('setup').hidden=false
 for(const id of ['ask','reaction','goal'])$(id).textContent=''
 $('answer').value='';note('');lock()
 if(user){if(replan)prepare()}
}
function failure(e){note('체험 카드를 열지 못했어요. 페이지를 새로고침해 주세요.')}
function prepare(){
 const id=++planning,card=selected(),request=uuid()
 clearTimeout(planTimer);plan=null;retry=null;$('retry').hidden=true;note('')
 $('goal').textContent='오늘의 목표를 확인하고 있어요…';lock()
 planTimer=setTimeout(async()=>{
  try{
   let r=await post('plan',{card,request,inline:true})
   if(!r.inline)r=await result(r.rid,'reply',()=>planning===id)
   if(id!==planning||r.card!==card||r.request!==request)return
   plan=r
   $('goal').textContent='오늘의 목표 · '+r.goal+' · 첫 질문에 답해 보세요.'
   lock()
  }catch(e){if(id===planning){$('goal').textContent='';failure(e);if(user){retry=prepare;$('retry').hidden=false}}}
 },220)
}
prepare()
function report(f,x){
 const pass=f.status==='pass',hold=f.status==='hold'
 $('report').dataset.status=f.status
 $('verdict').textContent=hold?'판정 보류':pass?'통과':'불합격'
 $('headline').textContent=hold?'이번에는 결과를 정하지 않았어요':pass?'오늘의 목표를 해냈어요!':'한 번 더 도전해 봐요'
 $('reason').textContent=f.reason_ko
 $('target').textContent='목표 · '+x.goal+' · '+(hold?'확인 중단':f.goal_met?'달성':'미달')
 $('ratio').textContent=(hold?'':('뜻이 통한 답변 '+f.relevant+'/'+f.total+'회 · '))+'통과 기준은 목표 달성과 '+x.required+'/'+x.target+'회 이상이에요.'
 $('retake').textContent=pass||hold?'같은 문제 다시 연습':'같은 문제 재시험'
 $('retake').hidden=false
 $('again').className=pass?'primary':'secondary'
 $('retake').className=pass?'secondary':'primary'
 if(hold){
   $('verdict').textContent='연습 완료'
   $('headline').textContent='같은 질문에 이렇게도 답할 수 있어요'
   $('ratio').textContent=''
   $('target').textContent='목표 · '+x.goal
   for(const a of x.suggestions_en)add($('reviewLines'),'p',a)
   return
 }
 if(previous)$('delta').textContent='지난번 '+previous.n+'/'+f.total+'회 ('+(previous.met?'달성':'미달')+') → 이번 '+f.relevant+'/'+f.total+'회 ('+(f.goal_met?'달성':'미달')+')'
 currentScore={n:f.relevant,met:f.goal_met}
 const root=$('reviewLines')
 for(const [label,value] of [['친구의 질문',f.question],['내가 보낸 답변',f.original],[f.retained?'표현 확인':{grammar:'문법 한 가지',expression:'이렇게도 말해요',topic:'질문에 맞게 답하기'}[f.kind],f.retained?'내가 말한 뜻을 그대로 살려요.':f.better],['함께 살펴봐요',f.why_ko],['추천 답변',f.examples.join('\n')],['다음 연습',f.next_ko]]){
  add(root,'strong',label);add(root,'p',value)
 }
}
async function feedback(x){
 clearReport()
 const seq=poll,t=epoch,valid=()=>x===active&&seq===poll&&epoch===t
 $('report').hidden=false;$('report').dataset.status='pending'
 $('attempt').textContent=attempt+'번째 시도'
 $('headline').textContent='대화가 끝났어요. 오늘의 표현을 살펴보고 있어요.'
 try{
  const r=await result(x.rid,'feedback',valid,x)
  if(!valid())return
  if(!r.feedback||r.request!==x.request||r.sid!==x.sid||r.version!==x.version)throw Error('stale')
  report(r.feedback,x)
 }catch(e){
  if(!valid())return
  if(e.message==='401'){failure(e);return}
  report({status:'hold',reason_ko:'연결이 늦거나 결과 확인 시간이 지났어요. 불합격으로 기록하지 않아요.'},x)
  $('recheck').hidden=e.message==='404'||performance.now()>x.deadline
 }
}
function render(r){
 if(r.action==='open'){
  if(active){previous=currentScore||previous;closeLesson(active)}
  attempt++;clearReport()
 }
 $('hintSpace').style.minHeight=''
 active=r;clip=null;r.showAt=performance.now()+1250
 const done=r.action==='finish'
 $('setup').hidden=true;$('lesson').hidden=false;$('stop').hidden=false
 $('compose').hidden=$('hintSpace').hidden=done
 $('repeat').hidden=done
 $('reaction').textContent=r.reaction_en
 $('ask').textContent=done?'':r.question_en
 if(r.theme)$('theme').textContent=r.theme
 $('progressBar').max=r.target;$('progressBar').value=r.turn
 $('count').textContent=r.turn+' / '+r.target
 $('answer').value=''
 if(r.model&&r.request)$('connection').textContent='Qwen 연결됨 · '+friend

 note(r.helps>=2?'어려우면 종료를 누르고 다른 질문으로 건너뛸 수 있어요.':'')
 if(!done)play(r)
 if(done){r.deadline=performance.now()+92000;feedback(r)}
 else queueMicrotask(()=>r.pending?loadHints(r):showLater())
}
async function submit(op,body){
 if(busy)return
 const t=++epoch,x=active
 busy=true;retry=null;hideGuide();silence();voice.unlock();lock()
 $('retry').hidden=true;note(op==='open'?'질문을 준비해요…':friend+'가 답을 생각하고 있어요…')
 try{
  let job
  for(let attempt=0;attempt<4;attempt++){
   try{job=await post(op,{...body,inline:true});break}
   catch(e){
    if(e.message!=='503'||attempt===3)throw e
    note('카드를 다시 열고 있어요…')
    await new Promise(r=>setTimeout(r,1200+900*attempt))
    if(epoch!==t)return
   }
  }
  const r=job.inline?job:await result(job.rid,'reply',()=>epoch===t)
  if(epoch!==t){if(op==='open')closeLesson(r);return}
  if(r.closed){reset(false);note('대화를 종료했어요.');return}
  if(r.request!==body.request||(op==='open'?(r.card!==body.card||r.friend!==friend||r.sid===x?.sid):(!x||r.sid!==x.sid||r.version!==x.version+1)))throw Error('409')
  render(r)
 }catch(e){
  if(t!==epoch)return
  failure(e)
  if(user&&e.message!=='403'){retry=()=>submit(op,body);$('retry').hidden=false}
 }finally{if(epoch===t){busy=false;lock()}}
}
$('retry').onclick=()=>retry?.()
$('select').onchange=prepare
$('select').onsubmit=e=>{
 e.preventDefault()
 if(!active&&plan?.card===selected())submit('open',{request:uuid(),card:plan.card,friend})
}
$('compose').onsubmit=e=>{
 e.preventDefault()
 const text=$('answer').value.trim().replace(/\s+/g,' ')
 if(!text||mic.state!=='idle'||!active||busy||active.action==='finish')return
 if(/^(stop|quit|end|그만|종료)[!. ]*$/i.test(text)){reset();note('대화를 종료했어요.');return}
 submit('turn',{request:uuid(),split:true,text,sid:active.sid,version:active.version})
}
$('answer').oninput=()=>{retry=null;$('retry').hidden=true;if($('answer').value)hideGuide();else showLater(true)}
$('answer').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('compose').requestSubmit()}}
$('cancelRecording').onclick=()=>{mic.cancel();note('녹음을 취소했어요.')}
$('record').onclick=()=>{silence();hideGuide();note('');retry=null;$('retry').hidden=true;if(mic.state==='recording')mic.stop();else mic.start()}
$('repeat').onclick=()=>{voice.unlock();if(clip){silence();voice.play(clip.line,friend,null,clip.mp3)}else play(active)}
$('talkHome').onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 if(active||busy||retry)reset()
 window.scrollTo(0,0)
}
$('stop').onclick=$('again').onclick=()=>reset()
$('retake').onclick=()=>{if(!busy&&active?.action==='finish')submit('open',{request:uuid(),card:active.card,friend})}
$('recheck').onclick=()=>{if(!busy&&active?.action==='finish')feedback(active)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideGuide();else showLater()})
window.addEventListener('pagehide',()=>{reset(true,false);mic.dispose()})
window.addEventListener('pageshow',e=>{if(e.persisted&&user)prepare()})


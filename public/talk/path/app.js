'use strict'
const $=s=>document.querySelector(s),E=PathEngine,fields=['#profiles','#teacher','#Mia','#Noah','#stop','#next','#skip','#repeat','#translation','#easy','#idea','#word','#model','#mic','#send','#type']
const safe=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icons={
 back:'M14 6l-6 6 6 6',exit:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
 person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
 audio:'M11 4 6 9H3v6h3l5 5zM15 9q3 3 0 6m3-9q6 6 0 12',
 lang:'M3 5h11M8 3v2M5 8q1 5 7 7M12 5q-1 7-9 11m9 5 5-12 5 12m-8-4h6',
 easy:'M3 6h17M3 12h12M3 18h7',
 lamp:'M9 17c0-4-4-4-4-9a7 6 0 0 1 14 0c0 5-4 5-4 9zM10 21h4',
 word:'M2 19 8 5l6 14M5 14h6m10-3v8m0-4a3.5 4 0 1 1-7 0 3.5 4 0 1 1 7 0',
 mic:'M8 6a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6',
 skip:'M3 6h2q3 0 6 6t6 6h4m-4-4 4 4-4 4M3 18h2q2 0 4-3M13 9q2-3 4-3h4m-4-4 4 4-4 4',
 key:'M2 5h20v14H2zM6 9h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M6 12h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M8 15h8',
 send:'M3 3l18 9-18 9 4-9zM7 12h14',square:'M6 6h12v12H6Z'
}
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
const warn=s=>$('#note').textContent=s
const voice=speaker(warn),dialog=$('#dialog'),draft=$('textarea')
let items,d,translated=false,raw,original='',busy=false,student=E.ids[0]
const label=id=>'학생 '+id.slice(-2)+' · '+E.bands[E.band(id)]
const classKey=id=>'toply.path.1.class-'+E.band(id)
const focus=id=>JSON.parse(localStorage.getItem(classKey(id))||'null')||E.probes[E.band(id)]
const item=id=>items.find(o=>o.id===id)
function read(id){
 if(!E.ids.includes(id))throw Error('scope')
 const row=JSON.parse(localStorage.getItem(E.key(id))||'null')
 if(!row)return E.fresh(id)
 if(row.student!==id||row.events.some(e=>e.student!==id))throw Error('scope')
 if(Date.now()-row.updated>30*86400000){localStorage.removeItem(E.key(id));return E.fresh(id)}
 return row
}
const locked=f=>navigator.locks?navigator.locks.request('toply.path.1',f):Promise.resolve().then(f)
function write(row){
 if(!E.ids.includes(row.student))throw Error('scope')
 row.updated=Date.now();row.rev++;localStorage.setItem(E.key(row.student),JSON.stringify(row))
}
function reset(){
 mic.dispose();voice.stop();discard();translated=false
}
function discard(){
 raw?.fill(0);raw=null;original='';draft.value='';$('#entry').hidden=true;$('#playback').hidden=true
}
function spoken(s){return d.friend==='Noah'&&s==="Hi! I'm Mia."?"Hi! I'm Noah.":s}
function say(s){if(s)voice.play(spoken(s),d.friend,null,Live.clip(s))}
function listen(state){
 document.body.classList.remove('recording','thinking','asking')
 if(state!=='idle')document.body.classList.add(state)
 $('#mic i').innerHTML=icon(state==='idle'?'mic':'square')
 $('#mic').ariaLabel=state==='idle'?'마이크로 답하기':'녹음 중지'
 warn(({asking:'마이크 사용 권한을 확인하고 있어요.',recording:'듣고 있어요. 다 말하면 한 번 더 눌러 주세요.',thinking:'이 기기에서 영어를 인식 중이에요. 처음에는 조금 걸려요.'})[state]||'')
}
const mic=microphone(listen,text=>{
 if(E.sensitive(text)){discard();warn('개인정보가 들려서 지웠어요. 다른 말로 해 볼까요?');return}
 original=text;draft.value=text;entry(true)
},msg=>{discard();warn(msg)},v=>$('#mic').style.setProperty('--vol',v),pcm=>raw=pcm)
function entry(spoken){
 $('#entry').hidden=false;$('#playback').hidden=!spoken
 warn(spoken?'녹음을 들어 보고 맞으면 확인해 주세요. 고친 답은 별도 표시돼요.':'글로 쓴 답은 말하기 평가에 반영되지 않아요.')
 $('#send').firstChild.textContent=spoken?'확인 ':'보내기 '
 if(!spoken)draft.focus()
 $('#entry').scrollIntoView({block:'nearest'})
}
function render(){
 const a=d.active,finished=d.done||d.paused||!a
 Live.refresh();$('#who').textContent='학생 '+student.slice(-2)
 $('#finish').hidden=!finished;$('#dock').hidden=$('#studio').hidden=finished
 if(finished){
   const recent=E.answers(d).filter(e=>e.session===d.session&&e.kind==='attempt'&&!e.void)
   const next=E.plan(items,d,focus(student),E.now(d)+86400000).next
   $('#finish').innerHTML='<h2>'+(d.paused?'잠깐 쉬어 갈까요?':'오늘의 말하기 기록')+'</h2>'+
     recent.map(e=>'<p><b>'+safe(item(e.id).title)+'</b> · '+['스스로','생각 도움','단어 도움','예시 도움'][e.help]+'<br>'+safe(e.text)+'</p>').join('')+
     (!recent.length?'<p>아직 남긴 답변이 없어요.</p>':'')+
     '<p>'+(next?'다음 연습 후보 · '+safe(item(next.student.id).title):'다음 연습은 교사 체험에서 지정할 수 있어요.')+'</p>'+
     (d.paused?'<button class="primary" id="resume">이어서 연습</button>':'<button class="primary" id="tomorrow">가상 다음 날 연습</button>')+
     ' <a class="secondary" href="/">홈페이지로</a><p>체험 '+(d.day+1)+'일차 · 실제 성적에 반영되지 않아요.</p>'
   if(d.paused)$('#resume').onclick=()=>act(x=>{x.paused=false})
   else $('#tomorrow').onclick=()=>act(x=>{E.nextSession(x,1)})
   return
 }
 if($('#friend').dataset.name!==d.friend){
   $('#friend').innerHTML=portrait(d.friend);$('#friend').dataset.name=d.friend
 }
 for(const name of ['Mia','Noah'])$('#'+name).setAttribute('aria-pressed',name===d.friend)
 $('#task').textContent=(a.diagnostic?'첫 진단':a.revisit?'다시 연습':'오늘의 연습')+' · '+a.topic
 $('#counter').textContent=(d.used.length+1)+' / '+a.count
 $('#progress').innerHTML=Array.from({length:a.count},(_,i)=>'<i class="'+(i<=d.used.length?'on':'')+'"></i>').join('')
 const previous=a.original||((a.id==='T081'||a.step===2&&!a.follow)&&a.line!==a.ask?a.ask:'')
 $('#content').innerHTML=visual(a)+(previous?'<div class="original">'+safe(previous)+' <button id="again">원문 듣기</button></div>':'')+
    '<h1 lang="en">'+safe(spoken(a.line))+'</h1>'+(translated?'<p class="meaning">'+safe((a.rid?(a.ko||'한국어 해석 준비 중…'):meaning(a)).replace("난 미아야",d.friend==="Noah"?"난 노아야":"난 미아야"))+'</p>':'')
 if(previous)$('#again').onclick=()=>say(previous)
 $('#translation').setAttribute('aria-pressed',translated)
 $('#hint').hidden=!a.hint;$('#hint').textContent=a.hint
 $('#next').hidden=!a.follow
 $('#next').textContent=d.used.length+1===a.count?'연습 마치기 →':'다음 연습 →'
 warn(a.follow?'이어서 답하거나 다음으로 넘어가세요.':a.step===2?'이번에는 친구의 말에 답해 보세요.':'마이크를 누르고 영어로 답해 보세요.')
}
async function act(fn,opts={}){
 if(busy)return
 busy=true
 try{
   const id=student
   let result={},conflict=false
   await locked(()=>{
     const row=read(id)
     if(d&&d.student===id&&(d.rev!==row.rev||d.session!==row.session)&&!opts.load)conflict=true
     if(!conflict)result=fn(row)||{}
     if(result.error)return
     E.begin(items,row,focus(id))
     if(!conflict||!row.rev)write(row)
     d=row
   })
   if(result.error){warn(result.error);return}
   if(!opts.keep||conflict)reset()
   render()
   if(conflict)warn('다른 탭의 기록이 바뀌었어요. 현재 질문을 다시 확인해 주세요.')
   else if(result.say)say(result.say)
   else if(opts.speak&&d.active&&!d.paused)say(d.active.line)
 }catch(e){warn('기기 저장 공간을 확인해 주세요. 변경 내용을 저장하지 못했어요.')}
 finally{busy=false}
}
function command(k){
 if(Live.waiting())return
 if(['word','model','idea'].includes(k)&&Live.enabled()&&d.active.rid&&!d.active.guide&&!d.active.ko&&d.active.guideUntil>Date.now())return warn('이 질문에 맞는 힌트를 만들고 있어요. 잠시 후 다시 눌러 주세요.')
 if(k==='easy'&&Live.enabled()&&!d.active.guide)return Live.run('Could you ask that in easier words?','text',true)
 if(mic.state!=='idle')mic.cancel()
 voice.stop()
 if(k==='repeat'){say(E.aid(d,item(d.active.id),k));return}
 act(x=>({say:E.aid(x,item(x.active.id),k)}),{keep:true})
}
function submit(){
 const text=draft.value.trim()
 if(!text)return warn('영어로 답을 먼저 적어 주세요.')
 const mode=original?(text===original?'speech':'edited'):'text'
 if(E.sensitive(text)||Live.waiting())return warn(Live.waiting()?'AI 응답을 기다려 주세요.':'개인정보는 빼고 다시 말해 주세요.')
 const intent=E.intentOf(d.active.id,text)
 if(Live.enabled()&&(intent==='easy'||!intent&&/[a-z]/i.test(text)))return Live.run(text,mode,intent==='easy')
 act(x=>E.submit(x,item(x.active.id),text,mode),{speak:true})
}
function modal(name,cls=''){
 Live.cancel();reset();dialog.className=cls;$('.modalHead h2').textContent=name
 if(!dialog.open)dialog.showModal()
}
function profiles(){
 modal('가상 학생 선택')
 $('#panel').innerHTML='<p>가상 학생 체험 · 이 기기에만 저장</p><p>같은 브라우저를 쓰는 사람은 누구나 기록을 볼 수 있어요. 실제 학생 정보는 입력하지 마세요. 30일간 사용하지 않은 프로필은 다음 방문 때 삭제돼요.</p><label>연습할 학생<select id="switch">'+E.ids.map(id=>'<option '+(id===student?'selected':'')+' value="'+id+'">'+label(id)+'</option>').join('')+'</select></label><div class="row"><button id="erase">선택한 기록 삭제</button><button class="primary" id="choose">선택하기</button></div>'
 $('#choose').onclick=()=>{student=$('#switch').value;sessionStorage.setItem('toply.path.selected',student);dialog.close()}
 $('#erase').onclick=async()=>{
   const id=$('#switch').value
   if(confirm(label(id)+'의 이 기기 연습 기록을 모두 삭제할까요?')){
     await locked(()=>localStorage.removeItem(E.key(id)));dialog.close()
   }
 }
}
async function init(){
 fields.forEach(s=>$(s).disabled=true)
 const r=await fetch('./curriculum.json')
 items=await r.json()
 if(items.length!==100||meanings.length!==100)throw Error()
 E.ids.forEach(read)
 const selected=sessionStorage.getItem('toply.path.selected')
 if(E.ids.includes(selected))student=selected
 await act(()=>{},{load:true})
 if(!d)throw Error()
 fields.forEach(s=>$(s).disabled=false)
 Live.init();$('#profiles').onclick=profiles
 $('#teacher').onclick=()=>{modal('교사 체험 · 가상 반 기록','teacher');teacher(student)}
 $('#close').onclick=()=>dialog.close()
 dialog.onclose=()=>act(()=>{},{load:true})
 for(const name of ['Mia','Noah'])$('#'+name).onclick=()=>act(x=>{x.friend=name},{speak:true})
 for(const k of ['easy','repeat','idea','word','model'])$('#'+k).onclick=()=>command(k)
 document.addEventListener('pointerdown',()=>voice.unlock(),{once:true});$('#translation').onclick=()=>{translated=!translated;render()}
 $('#next').onclick=()=>act(x=>E.end(x),{speak:true})
 $('#skip').onclick=()=>{Live.cancel();act(x=>E.end(x,true),{speak:true})}
 $('#stop').onclick=()=>{Live.cancel();return act(x=>{x.paused=true})}
 $('#type').onclick=()=>{if(!$('#entry').hidden)return draft.focus();reset();entry(false)}
 $('#mic').onclick=()=>{
   if(mic.state==='recording')return mic.stop()
   if(mic.state!=='idle')return mic.cancel()
   discard();voice.stop();mic.start()
 }
 $('#playback').onclick=()=>voice.play('',d.friend,raw)
 $('#cancel').onclick=()=>{reset();render()}
 $('#send').onclick=submit
 draft.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit()}}
 window.addEventListener('pagehide',()=>{Live.cancel();reset()})
 window.addEventListener('pageshow',e=>{if(e.persisted)act(()=>{},{load:true})})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){mic.cancel();voice.stop()}})
 window.addEventListener('storage',e=>{
   if(e.key===E.key(student)||!e.key){
     reset()
     if(!dialog.open){d=read(student);if(!d.rev)act(()=>{},{load:true});else render()}
   }
 })
}
init().catch(()=>{document.querySelector('#studio').hidden=true;warn('연습을 열 수 없어요. 이 브라우저에서 사이트 데이터 저장을 허용하고 새로고침해 주세요.')})

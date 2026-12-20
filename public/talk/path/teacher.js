'use strict'
function teacher(id,eid,selectedId,notice=''){
 const row=read(id),now=E.now(row),at=E.date(now),goals=focus(id),cls=E.band(id)
 const events=E.answers(row).reverse()
 const latest=events.find(e=>e.eid===eid)||events[0]
 const o=item(selectedId||latest?.id||row.active?.id||goals[0])
 const replay=track=>Toply.replay(o,row.events,{student:id,track,now:at})
 const w=replay('working'),v=replay('verified')
 const plan=E.plan(items,row,goals,now+86400000).next
 const next=plan?.student||{id:o.id,v:w.next,ask:o[w.next].ask}
 const labelGoal=i=>i.id+' · '+i.title+(i.mode==='sound'?' (교실)':'')
 const options=sel=>items.map(i=>'<option value="'+i.id+'" '+(sel.includes(i.id)?'selected':'')+'>'+safe(labelGoal(i))+'</option>').join('')
 const members=E.ids.filter(x=>E.band(x)===cls).map(read)
 const sample=[],held=[],counts=new Map()
 for(const m of members){
   for(const e of E.answers(m)){
     if(e.void||e.kind!=='attempt'||E.now(m)-Date.parse(e.at)>7*86400000)continue
     if(e.help||e.checks.includes(false)){
       if(!counts.has(e.id))counts.set(e.id,new Set())
       counts.get(e.id).add(m.student)
     }
     if(e.mode!=='speech')continue
     if(e.checks.includes(null)||e.outside||!e.clear)held.push(e)
     else if(!sample.some(x=>x.student===e.student))sample.push(e)
   }
 }
 const queue=rows=>rows.map(e=>'<button data-member="'+e.student+'" data-event="'+safe(e.eid)+'">'+label(e.student)+' · '+e.id+'</button>').join('')||'<small>아직 해당 발화가 없어요.</small>'
 const recordName=e=>e.void?'취소':e.kind==='control'?'제어':e.kind==='practice'?'후속 연습':e.read?'예시 낭독':e.mode==='text'?'글 연습':e.outside?'다른 소재':e.checks.includes(null)?'판단 보류':'교사 확인'
 const evidence=e=>{
   const task=item(e.id),can=e.kind==='attempt'&&e.mode==='speech'&&!e.outside
   return '<h4>'+safe(labelGoal(task))+' · '+e.v+'</h4><small>'+E.day(Date.parse(e.at))+' · '+recordName(e)+(e.edited?' · 인식문 수정':'')+' · H'+e.help+' · rev '+e.rev+(e.also?' · '+safe(e.also)+' 후보':'')+'</small>'+
   (e.parts||[e]).map(p=>'<blockquote><small>'+safe(p.question)+'</small><br>'+safe(p.text)+'</blockquote>').join('')+
   (e.rid?'<p><b>Qwen</b> · '+safe(e.teacherLine)+'</p><small>발화 근거 후보 · '+safe(e.span||'교사 판단 대기')+'</small>':'')+
   task.checks.map((s,i)=>'<label>'+safe(s)+'<select id="check'+i+'" '+(can?'':'disabled')+'>'+[null,true,false].map((b,k)=>'<option value="'+b+'" '+(e.checks[i]===b?'selected':'')+'>'+['판단 불가','충족','미충족'][k]+'</option>').join('')+'</select></label>').join('')+
   (can?'<label><input type="checkbox" id="heard"> 수업에서 원발화를 직접 듣고 확인했습니다.</label><button class="primary" id="judge">판정 저장</button> ':'<small>말하기 확인 대상에서 제외됩니다.</small> ')+
   (e.void?'':'<button id="void">기록 취소</button>')+
   '<p><small>예시 낭독·텍스트·후속 대화는 숙련도에 반영하지 않습니다. 도움 노출 기록은 취소 후에도 유지됩니다.</small></p>'
 }
 const hours=row.events.filter(e=>e.kind==='exposure'&&e.id===o.id)
 const sound=o.mode==='sound'
 $('#panel').innerHTML=`<div class="row"><small>가상 학생 체험 · 이 기기에만 저장 · 실제 학생 기록을 입력하지 마세요.</small><b id="warning" role="status">${safe(notice)}</b></div>
 <div class="grid">
 <div class="box"><h3>오늘 확인할 학생</h3>
 <select id="member">${E.ids.map(x=>'<option value="'+x+'" '+(id===x?'selected':'')+'>'+label(x)+'</option>').join('')}</select>
 <h4>판단 보류 · ${held.length}</h4><div class="list">${queue(held)}</div>
 <details><summary>주간 표본 검토 · ${sample.length}</summary><div class="list">${queue(sample)}</div></details>
 <h4>${E.bands[cls]} 공통 어려움</h4><small>최근 7일간 도움 요청 또는 미충족</small>
 ${[...counts].map(([i,set])=>'<p>'+safe(item(i).title)+' · '+set.size+'명</p>').join('')||'<p>관찰 대기</p>'}
 <h4>학생의 최근 기록</h4><div class="list">${events.map(e=>'<button class="'+(e===latest?'active':'')+'" data-event="'+safe(e.eid)+'">'+e.id+' · H'+e.help+' · '+recordName(e)+'<span>'+E.day(Date.parse(e.at)).slice(5)+'</span></button>').join('')||'아직 기록이 없습니다.'}</div>
 </div>
 <div class="box"><h3>학생별 근거</h3>
 ${latest?evidence(latest):'<p>말하기 연습을 마치면 이곳에 발화가 표시됩니다.</p>'}
 <hr><h4>목표별 숙련도</h4><select id="inspect">${options([o.id])}</select>
 <small>CEFR 과제 난도 제안 ${o.level} · 2022 ${o.standard}<br>선행 ${o.prereq.join(' · ')||'없음'}</small>
 <p>연습용 S${w.s} · ${w.label} / 확인용 S${v.s} · ${v.label}</p>
 <p>복습일 ${w.due?E.day(Date.parse(w.due)):'미정'} · 도움 노출 ${hours.length}회</p>
 <details><summary>직접 들은 교실 발화 추가</summary>
 <p>${safe(o.A.ask)} / ${safe(o.B.ask)}</p>
 <select id="scene"><option>A</option><option>B</option></select>
 <select id="support">${[0,1,2,3].map(h=>'<option value="'+h+'">H'+h+'</option>').join('')}</select>
 ${o.checks.map((s,i)=>'<label>'+s+'<select id="live'+i+'"><option value="null">판단 불가</option><option value="true">충족</option><option value="false">미충족</option></select></label>').join('')}
 <label><input id="direct" type="checkbox"> 두 기준과 전체 발화를 직접 들었습니다.</label>
 <button id="observe">교실 관찰 저장</button></details>
 </div>
 <div class="box"><h3>다음 수업 질문</h3>
 <small>${plan?plan.teacher.why:'다른 상황 연습'} · ${next.id} · ${next.v}</small>
 <blockquote lang="en">${safe(next.ask)}</blockquote><p lang="en">${safe(plan?.teacher.suggestedAction||'Listen for both details before giving help.')}</p>
 <small>${safe(item(next.id).checks.join(' · '))}</small>
 <h4>다음 목표 지정</h4>
 <select id="pin"><option value="">자동 선택</option>${options([row.pin])}</select>
 <label>지정 복습일 <input type="date" min="${E.day(now)}" id="when" value="${safe(row.when||E.day(now))}"></label>
 <button id="assign" class="primary">지정 저장</button>
 <p><small>학년군 진단 후 새 질문부터 적용해요. 오늘 사용한 항목은 다음 날부터 배정해요. 소리 과제 5개는 교실에서 확인해요.</small></p>
 <details><summary>반 목표 3~6개 편집</summary>
 <div class="list">${items.filter(x=>x.mode!=='sound').map(x=>'<label><input type="checkbox" name="goal" value="'+x.id+'" '+(goals.includes(x.id)?'checked':'')+'>'+safe(labelGoal(x))+'</label>').join('')}</div>
 <button id="goals">반 목표 저장</button></details>
 </div></div>`
 $('#member').onchange=e=>teacher(e.target.value)
 $('#inspect').onchange=e=>teacher(id,latest?.eid,e.target.value)
 document.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>teacher(b.dataset.member||id,b.dataset.event))
 const error=msg=>$('#warning').textContent=msg
 async function save(fn){
   try{
     await locked(()=>{
       const current=read(id)
       if(current.rev!==row.rev||row.rev&&current.session!==row.session)throw Error('다른 탭에서 변경됐어요. 다시 열어 주세요.')
       fn(current);write(current)
     })
     teacher(id,latest?.eid,o.id,'저장 후 다시 계산했습니다.')
   }catch(e){error(e.message)}
 }
 const checks=k=>[0,1].map(i=>JSON.parse($('#'+k+i).value))
 if($('#judge'))$('#judge').onclick=()=>$('#heard').checked?save(m=>E.revise(m,latest.eid,{heard:true,checks:checks('check')})):error('직접 들은 경우에만 판정할 수 있어요.')
 if($('#void'))$('#void').onclick=()=>save(m=>E.revise(m,latest.eid,{void:true}))
 $('#observe').onclick=()=>{
   if(!$('#direct').checked)return error('직접 들은 경우에만 기록할 수 있어요.')
   save(m=>{
     const active=m.active
     m.active={id:o.id,v:$('#scene').value,help:+$('#support').value}
     E.log(m,{kind:'attempt',mode:'speech',text:'교실 직접 관찰 · 원음 미보관',clear:true,complete:true,judge:'teacher',heard:true,checks:checks('live'),session:'class-'+E.day(E.now(m))})
     m.active=active
   })
 }
 $('#assign').onclick=()=>{
   const pin=$('#pin').value,when=$('#when').value
   if(pin&&item(pin).mode==='sound')return error('소리 과제는 교실에서 직접 관찰해 주세요.')
   if(pin&&(!when||when<E.day(now)))return error('오늘 이후의 유효한 날짜를 선택해 주세요.')
   save(m=>{m.pin=pin||null;m.when=pin?when:null})
 }
 $('#goals').onclick=()=>{
   const selected=Array.from(document.querySelectorAll('[name=goal]:checked'),b=>b.value)
   if(selected.length<3||selected.length>6)return error('반 목표를 3~6개 선택해 주세요.')
   localStorage.setItem(classKey(id),JSON.stringify(selected));teacher(id,latest?.eid,o.id,'반 목표를 저장했습니다.')
 }
}

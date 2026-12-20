(() => {
  "use strict";
  const one = (s, el=document) => el.querySelector(s);
  const all = (s, el=document) => Array.from(el.querySelectorAll(s));
  const hero = one('#top'), header = one('#header'), nav = one('#nav'), menu = one('.hamb');
  const scenes = all('.scene'), messages = all('.message'), steps = all('.progress button');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches, visible = true, elapsed = 0, last = 0, frame = 0, index = 0;
  const period = 6500;
  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (playing && visible && !document.hidden && !one('dialog[open]') && !nav.classList.contains('open')) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    one('.toggle').setAttribute('aria-label', playing ? '자동 전환 멈추기' : '자동 전환 재생');
    one('.toggle use').setAttribute('href',playing ? '#pause':'#play');
    one('.words').setAttribute('aria-live',playing ? 'off':'polite');
  }
  function tick(now) {
    elapsed += Math.max(0, now-last);
    last = now;
    if(elapsed >= period) {
      go(index+1);
      return;
    }
    one('i',steps[index]).style.transform = 'scaleX(' + elapsed/period + ')';
    frame=requestAnimationFrame(tick);
  }
  function go(n) {
    index = (n + scenes.length) % scenes.length;
    elapsed=0;
    one('#num').textContent=String(index+1).padStart(2,'0');
    scenes.forEach((img,i) => {
      img.classList.toggle('current', i===index);
      messages[i].classList.toggle('current',i===index);
      messages[i].setAttribute('aria-hidden',String(i!==index));
      steps[i].classList.toggle('past',i<index);
      one('i',steps[i]).style.transform=i===index && !playing ? 'scaleX(1)' : '';
      if(i===index) steps[i].setAttribute('aria-current','true');
      else steps[i].removeAttribute('aria-current');
    });
    syncMotion();
  }
  one('.toggle').addEventListener('click',()=>{playing=!playing;syncMotion()});
  reduced.addEventListener('change',e=>{ if(e.matches){playing=false;syncMotion()} });
  all('[data-step]').forEach(b=>b.onclick=()=>go(index+Number(b.dataset.step)));
  steps.forEach((b,i)=>b.onclick=()=>go(i));
  document.addEventListener('visibilitychange', syncMotion);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncMotion()},{threshold:.1}).observe(hero);
  hero.addEventListener('keydown', e=>{
    if (['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      go(index+(e.key==='ArrowLeft'?-1:1));
    }
  });
  let start;
  hero.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  hero.addEventListener('touchend',e=>{
    if(!start)return;
    const dx = e.changedTouches[0].clientX-start.clientX;
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY)*1.3)go(index+(dx>0?-1:1));
    start=null;
  },{passive:true});
  go(0);

  const sections = all('main > section');
  function updateHeader() {
    header.classList.toggle('paper-nav',scrollY>35 || nav.classList.contains('open'));
    const lastSection=sections.filter(s=>s.getBoundingClientRect().top <= Math.max(112,innerHeight*.24)).pop();
    for(const a of all('a',nav)){
      if(lastSection && a.hash==='#'+lastSection.id)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  function toggleMenu(open){
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
    one('use',menu).setAttribute('href',open?'#close':'#menu');
    updateHeader();
    syncMotion();
  }
  menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{
    if(nav.classList.contains('open') && !menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape' && nav.classList.contains('open')){toggleMenu(false);menu.focus()}
  });
  window.addEventListener('scroll', updateHeader, {passive:true});
  window.addEventListener('resize',()=>{if(innerWidth>940 && nav.classList.contains('open'))toggleMenu(false);else updateHeader()});
  updateHeader();
  const stages=all('[data-stage]'), choices=all('.fee-choices button');
  const feeRows=all('#guide tbody tr');
  function showFees(name) {
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.grade===name)));
    feeRows.forEach(r=>r.hidden=name!=='전체' && !r.cells[0].textContent.startsWith(name));
    one('#row-count').textContent=name+' '+feeRows.filter(r=>!r.hidden).length+'개 과정';
  }
  choices.forEach(b=>b.addEventListener('click',()=>showFees(b.dataset.grade)));
  all('a[href="#guide"]').forEach(a=>a.addEventListener('click',()=>{
    const stage=a.closest('[data-stage]')?.dataset.stage;
    showFees(stage==='primary'?'초등':stage==='middle'?'중등':'전체');
  }));
  const stageNames = stages.map(s=>s.dataset.stage);
  function selectStage(name,scroll){
    if(!stageNames.includes(name))return;
    const pos=stageNames.indexOf(name);
    stages.forEach((el,i)=>{el.hidden=i!==pos});
    all('#programs .switch a').forEach((el,i)=>{
      if(i===pos)el.setAttribute('aria-current','true');
      else el.removeAttribute('aria-current');
    });
    if(scroll)one('#programs').scrollIntoView({block:'start'});
  }
  const currentStage=()=>location.hash.slice(1);
  window.addEventListener('hashchange',()=>selectStage(currentStage(),true));
  all('.routes a,#programs .switch a').forEach(a=>a.addEventListener('click',e=>{
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    selectStage(a.hash.slice(1),!!a.closest('.routes'));
  }));
  selectStage(currentStage(),true);
  const lessons=all('.lesson-list details'), panels=all('.lesson-art');
  function selectLesson(n) {
    lessons.forEach((l,i)=>l.open=i===n);
    panels.forEach((p,i)=>p.hidden=i!==n);
  }
  lessons.forEach((l,n)=>one('summary',l).addEventListener('click',e=>{
    e.preventDefault();selectLesson(n);
  }));
  one('.lesson-try').onclick=e=>{
    const meaning=one('#meaning');
    meaning.hidden=!meaning.hidden;
    e.currentTarget.textContent=meaning.hidden?'뜻 확인하기':'뜻 가리기';
    e.currentTarget.setAttribute('aria-expanded',String(!meaning.hidden));
  };
  const wave=one('.wave');
  for(let i=0;i<44;i++){
    const bar=document.createElement('i');
    bar.style.height= (10+Math.abs(Math.cos(i*.52)*Math.sin(i*.19))*75)+'%';
    wave.appendChild(bar);
  }
  function setInterest(grade){
    all('.call-options button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===grade)));
    one('#memo').textContent='“안녕하세요. '+grade+' 과정에 관심이 있습니다. 아이에게 맞는 반과 수업 시간, 방문 상담이 가능한 날짜를 알고 싶습니다.”';
  }
  all('.call-options button').forEach(b=>b.onclick=()=>setInterest(b.textContent));
  function openDialog(id,track){
    if(id==='contact')setInterest(track || one('#programs [aria-current]').textContent);
    const d=document.getElementById(id);
    d.showModal();
    d.scrollTop=0;
    syncMotion();
  }
  all('[data-open]').forEach(b=>b.onclick=()=>openDialog(b.dataset.open,b.dataset.track));
  all('dialog').forEach(d=>{
    d.addEventListener('close',syncMotion);
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()});
  });
  one('#copy').onclick=async()=>{
    const address='부천시 (예시)';
    try{
      await navigator.clipboard.writeText(address);
      one('#copied').textContent='복사했습니다.';
      setTimeout(()=>one('#copied').textContent='',2500);
    }catch{window.prompt('주소를 선택해서 복사하세요.',address)}
  };
  if(location.hash==='#consult')openDialog('contact');
  if(location.hash==='#greeting')openDialog('letter');
})();

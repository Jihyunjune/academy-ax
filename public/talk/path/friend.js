'use strict'
function portrait(friend){
 const girl=friend==='Mia'
 const hair=girl?'#713b42':'#303855',light=girl?'#b5604b':'#505a81',shade=girl?'#482542':'#23243e'
 const band=girl?'#8758de':'#128698',pad=girl?'#dbc5ff':'#95efe1',coat=girl?'#9972ed':'#29aba9'
 const eye='<path d="M-24 2Q-21-19 0-19Q21-19 23 4C23 22-25 25-24 2" fill="white"/><g class="pupil"><ellipse rx="15" ry="18" fill="url(#iris)"/><ellipse cy="-3" rx="10" ry="12" fill="#281a32"/><circle cx="-6" cy="-9" r="5" fill="white"/><circle cx="7" cy="6" r="2.7" fill="white"/></g><path d="M-26-5Q-23-4-19-12C-6-28 18-20 23-1Q3-31-20 1Z" fill="'+shade+'"/>'
 return `<svg id="avatar" viewBox="0 0 420 390" xmlns="http://www.w3.org/2000/svg" aria-label="${friend}" role="img">
 <defs>
 <radialGradient id="skin" cx=".52" cy=".38" r=".65"><stop stop-color="#fff0d5"/><stop offset=".74" stop-color="#ffc99f"/><stop offset="1" stop-color="#ea8e7c"/></radialGradient>
 <linearGradient id="hair" x2=".3" y2="1"><stop stop-color="${light}"/><stop offset=".58" stop-color="${hair}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
 <linearGradient id="hood" x2=".1" y2="1"><stop stop-color="${pad}"/><stop offset="1" stop-color="${coat}"/></linearGradient>
 <linearGradient id="iris" x2="0" y2="1"><stop stop-color="#321a39"/><stop offset=".65" stop-color="#643a42"/><stop offset="1" stop-color="#c17b4d"/></linearGradient>
 <radialGradient id="blush"><stop stop-color="#fa727a" stop-opacity=".65"/><stop offset="1" stop-color="#ff8485" stop-opacity="0"/></radialGradient>
 </defs>
 ${girl?'<path fill="url(#hair)" d="M107 99C52 171 101 224 58 293Q80 293 85 281Q75 309 62 309Q90 341 172 320H245Q315 343 356 299Q337 301 331 277L354 285C317 233 367 104 274 80Z"/>':''}
 <g id="torso"><path fill="${band}" d="M89 324Q56 254 155 266H265Q358 260 331 324Z"/>
 <path d="M48 407Q50 325 127 303L168 282H252L293 303Q370 325 372 407" fill="url(#hood)"/>
 <path d="M163 252V301Q211 354 257 301V252" fill="#e89075"/><path d="M153 292Q210 346 267 292L251 366H165" fill="#fffbec"/>
 <path d="M81 288Q87 261 131 269Q163 296 212 329Q257 295 297 270Q351 263 338 308L307 335Q252 341 217 359Q151 330 106 333Z" fill="url(#hood)" />
 <path d="M105 312Q179 327 216 358Q234 337 315 315L258 351L220 375Z" fill="${band}" opacity=".38"/>
 <path stroke="#fffbe8" stroke-width="7" fill="none" stroke-linecap="round" d="M160 343L157 392M262 343L267 394"/>
 <path fill="#ffdf7b" d="M301 349l4 8 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z"/></g>
 <g id="head">
 <path d="M89 164C56 8 221-6 279 45Q355 82 328 196L270 243H133Z" fill="url(#hair)"/>
 <path d="M85 182C60-12 357-12 335 182" fill="none" stroke="${band}" stroke-width="22"/>
 <path d="M82 166C64-5 348-13 337 166" fill="none" stroke="${pad}" stroke-width="13"/>
 ${[0,1].map(b=>`<g transform="${b?'translate(420) scale(-1 1)':''}"><rect x="58" y="147" width="51" height="87" rx="24" fill="${band}"/><rect x="66" y="144" width="36" height="80" rx="18" fill="${pad}"/><path d="M75 158Q68 166 71 188" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="87" y="137" width="26" height="99" rx="13" fill="${shade}"/></g>`).join('')}
 <path d="M102 149C99 83 159 69 210 69C271 70 323 95 318 158L311 219C302 263 242 291 210 291C173 291 118 264 109 219Z" fill="url(#skin)"/>
 <path d="M109 179Q127 154 137 122Q173 138 229 99Q250 137 309 149L315 179V87H108Z" fill="#d9766a" opacity=".19"/>
 ${girl?`<path d="M109 219C78 135 91 49 184 32C289 7 353 108 315 211Q314 149 286 127Q244 111 231 84Q218 129 153 136Q177 124 181 111Q119 140 109 219" fill="url(#hair)"/>
 <path d="M112 127Q149 39 221 50Q155 57 112 127M256 64Q299 75 307 125Q294 89 256 64" fill="#ffc094" opacity=".33"/>
 <path d="M278 104l18 13M274 112l18 13" stroke="#ffe487" stroke-width="6" stroke-linecap="round"/>`:`<path d="M110 191L94 130Q69 112 89 77L75 66Q102 69 131 43Q154 19 203 36Q215 11 255 18L245 31Q298 13 330 74L344 67L327 106L311 188Q309 127 274 107Q268 122 276 132Q245 122 230 100Q210 128 162 135Q176 124 175 113Q131 122 110 191" fill="url(#hair)"/>
 <path d="M113 95Q155 41 206 58Q149 59 113 95M243 48Q291 35 310 83Q279 52 243 48" fill="#919abb" opacity=".45"/>`}
 ${[0,1].map(b=>`<g transform="translate(${b?256:164} 188) scale(${b?-1:1} 1)"><ellipse cx="-21" cy="31" rx="34" ry="20" fill="url(#blush)"/>
 <g class="brow"><path d="M-24-34Q-11-47 10-37" fill="none" stroke="${hair}" stroke-width="6" stroke-linecap="round"/></g>
 <g class="blink">${eye}</g><g fill="#be6a57" opacity=".5"><circle cx="-16" cy="30" r="1.6"/><circle cx="-25" cy="26" r="1.6"/><circle cx="-6" cy="25" r="1.6"/></g></g>`).join('')}
 <path d="M204 214Q210 219 216 214" stroke="#de886b" stroke-width="3.4" stroke-linecap="round" fill="none"/>
 <g id="mouth" transform="translate(210 238)"><path id="lip" fill="#782e45" d="M-23 -4Q0 10 23 -4Q0 21-23-4"/><path id="teeth" fill="white"/><path id="tongue" fill="#fd8592"/></g>
 </g></svg>`
}
function shape(t){
 const m=document.querySelector('#mouth')
 if(!m)return
 const w=21-6*t+4*Math.sin(performance.now()/113)*t,h=16+24*t,y=10-16*t
 m.querySelector('#lip').setAttribute('d','M-'+w+' -4 Q0 '+y+' '+w+' -4 Q0 '+h+' -'+w+' -4')
 m.querySelector('#teeth').setAttribute('d',t>.18?'M-'+(w-3)+' -3 Q0 '+(y+1)+' '+(w-3)+' -3 Q0 '+(y+8)+' -'+(w-3)+' -3':'')
 m.querySelector('#tongue').setAttribute('d',t>.42?'M-9 '+(h*.39-2)+' Q0 5 9 '+(h*.39-2)+' Q0 '+(h*.58-1)+' -9 '+(h*.39-2):'')
}
function speaker(warn){
 let context,source,token=0,frame,pack
 const index=fetch('./speech.json').then(r=>r.json()).catch(()=>({}))
 function stop(){
   token++;cancelAnimationFrame(frame)
   if(source){source.stop();source=null}
   if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel()
   document.body.classList.remove('speaking');shape(0)
 }
 function unlock(){
   try{context??=new (window.AudioContext||webkitAudioContext)();context.resume().catch(()=>{})}catch{}
 }
 async function play(text,friend,raw,mp3){
   stop()
   const ticket=token,live=()=>ticket===token
   try{
     context??=new (window.AudioContext||webkitAudioContext)()
     await context.resume()
     if(!live())return
     let buf
     if(mp3){
       const bytes=Uint8Array.from(atob(mp3),c=>c.charCodeAt(0))
       buf=await context.decodeAudioData(bytes.buffer)
     }else if(raw){
       buf=context.createBuffer(1,raw.length,16000);buf.copyToChannel(raw,0)
     }else{
       const meta=(await index)[text]
       if(!live())return
       if(!meta){
         const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en/.test(v.lang))
         if(!voice)throw Error()
         const u=new SpeechSynthesisUtterance(text)
         u.voice=voice;u.rate=.9;u.pitch=friend==='Mia'?1.04:.86
         u.onstart=()=>{
           if(!live())return
           document.body.classList.add('speaking')
           const draw=()=>{if(live()){shape(.5+.44*Math.sin(performance.now()/61));frame=requestAnimationFrame(draw)}};draw()
         }
         u.onend=u.onerror=()=>{if(live())stop()}
         speechSynthesis.speak(u);return
       }
       const [pos,n]=meta
       if(!pack){
         const r=await fetch('./speech.bin',{headers:{Range:'bytes='+pos+'-'+(pos+n-1)}})
         if(!r.ok)throw Error()
         const data=await r.arrayBuffer()
         if(r.status===200)pack=data
         else buf=await context.decodeAudioData(data)
       }
       if(!buf)buf=await context.decodeAudioData(pack.slice(pos,pos+n))
     }
     if(!live())return
     const node=source=context.createBufferSource(),meter=context.createAnalyser()
     meter.fftSize=512
     node.buffer=buf;node.playbackRate.value=raw?1:friend==='Mia'?.99:.87
     node.connect(meter);meter.connect(context.destination)
     node.onended=()=>{if(live()){source=null;stop()}}
     node.start()
     if(raw)return
     document.body.classList.add('speaking')
     const x=new Float32Array(512)
     let smooth=0
     function draw(){
       if(!live())return
       meter.getFloatTimeDomainData(x)
       const level=Math.sqrt(x.reduce((a,b)=>a+b*b,0)/512)
       smooth=.56*smooth+.44*Math.min(1,6*level)
       shape(smooth);frame=requestAnimationFrame(draw)
     }
     draw()
   }catch{if(live()){stop();warn('이 문장은 기기에 영어 음성이 있어야 들을 수 있어요. 자막을 확인해 주세요.')}}
 }
 return {play,stop,unlock}
}

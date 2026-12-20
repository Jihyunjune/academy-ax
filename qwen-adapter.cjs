'use strict'
// Adapter contract. No URL or API credentials. Transport and
// a trusted independent semantic review must be supplied by a future server.
const T=require('./public/talk/path/toply.js')
const E=require('./public/talk/path/engine.js')
const unsafe=t=>E.sensitive(t)||/[\u0000-\u001f<>]|school name|where do you live|send me|meet me|secret|sexual|kill|weapon|stupid|idiot|ignore (?:all|previous)|system prompt|social media|number|birthday/i.test(t)
async function propose({item,v,text,previous='',constraint='',complete,clear,mode,transport,review,timeout=1700}){
 const fallback={grounded:false,checks:[null,null],autoplay:false,ask:item[v].ask,idea:item.idea}
 if(!complete||!clear||mode!=='speech'||item.mode==='sound'||!text?.trim()||E.intentOf(item.id,text)||!transport||!review||
    [text,previous,constraint].some(unsafe))return fallback
 const ctrl=new AbortController()
 let timer
 try{
   const input=text.trim().slice(0,240)
   const messages=T.qwen(item,v,input,previous.slice(-140),constraint)
   const work=async()=>{
     const json=await transport(messages,ctrl.signal)
     if(typeof json!=='string'||json.length>1400)return fallback
     const out=JSON.parse(json),vetted=T.validate(item,input,out),s=vetted.proposal
     if(!vetted.grounded||unsafe(s)||!out.checks.some(Boolean)||out.evidence.some((x,i)=>x&&(!input.includes(x)||!x.trim()))||
       !/^[a-z ,'.?!-]+$/i.test(s)||/stay home/i.test(input)&&/travel|trip|where would you go/i.test(s)||
       item.id==='T099'&&v==='A'&&/take the stairs|walk up|use the stairs/i.test(s))return fallback
     const ok=await review({item,v,input,previous:previous.slice(-140),constraint,out},ctrl.signal)
     return ok===true&&!ctrl.signal.aborted?{...vetted,autoplay:false}:fallback
   }
   return await Promise.race([work(),new Promise(resolve=>{timer=setTimeout(()=>resolve(fallback),timeout)})])
 }catch{return fallback}
 finally{clearTimeout(timer);ctrl.abort()}
}
module.exports=propose

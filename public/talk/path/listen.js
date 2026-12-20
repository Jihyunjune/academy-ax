/* Push to talk, local recognition and explicit transcript confirmation. */
function microphone(update,result,problem,meter,retain){
 let worker,stream,ctx,src,processor,blocks=[],serial=0,state='idle',timer,ready=false,preparing=false,probe=null,probeTimer
 function set(value){state=value;update(value)}
 function endCapture(){
  clearTimeout(timer)
  if(processor){if(processor.port)processor.port.onmessage=null;processor.onaudioprocess=null;processor.disconnect();processor=null}
  src?.disconnect();src=null
  stream?.getTracks().forEach(t=>t.stop());stream=null
  if(ctx){ctx.close().catch(()=>{});ctx=null}
  meter(0)
 }
 function cancel(){
  serial++;endCapture()
  for(const block of blocks)block.fill(0)
  blocks.length=0
  if(state==='thinking'){worker?.terminate();worker=null;ready=preparing=false;endTest('')}
  set('idle')
 }
 function fail(msg){cancel();problem(msg)}
 function endTest(text){
  clearTimeout(probeTimer)
  if(probe){let resolve=probe;probe=null;resolve(text)}
 }
 function check(samples){
  if(!worker||!ready||probe)return Promise.resolve('')
  return new Promise(resolve=>{
   probe=resolve
   probeTimer=setTimeout(()=>endTest(''),35000)
   worker.postMessage({id:-2,samples:samples.buffer},[samples.buffer])
  })
 }
 function warm(){
  if(ready||preparing||location.protocol==='file:')return
  preparing=true
  try{
   const w=worker=new Worker('../recognition.js',{type:'module'})
   w.onmessage=({data})=>{
    if(w!==worker)return
    if(data.id===-2){endTest(data.text||'');return}
    if(data.ready){preparing=false;ready=true;return}
    if(data.error&&data.id===-1){
     w.terminate();worker=null;preparing=ready=false
     if(state!=='idle')fail('음성 모델을 준비하지 못했어요. 키보드로 답해 주세요.')
     return
    }
    if(data.id!==serial||state!=='thinking')return
    clearTimeout(timer);set('idle')
    if(data.error)problem('영어 인식을 준비하지 못했어요. 키보드로 답해 주세요.')
    else if(!data.text)problem('목소리가 작았어요. 한 번 더 말해 볼까요?')
    else result(data.text)
   }
   w.onerror=()=>{
    if(w!==worker)return
    ready=preparing=false;worker=null;w.terminate();endTest('')
    if(state!=='idle')fail('이 기기에서는 음성 인식이 어려워요. 글로 답해 주세요.')
   }
   w.postMessage({id:-1})
  }catch{worker=null;preparing=false}
 }
 async function start(){
  if(state!=='idle')return
  const ticket=++serial
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||location.protocol==='file:'){
   fail('마이크는 HTTPS 또는 전용 실행 파일에서 사용할 수 있어요. 글로도 답할 수 있어요.');return
  }
  warm()
  if(!worker){fail('음성 인식을 열 수 없어요. 키보드로 답해 주세요.');return}
  set('asking')
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    const c=ctx
    await c.resume()
    if(ticket!==serial)return
    const mic=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
    if(ticket!==serial){mic.getTracks().forEach(t=>t.stop());return}
    stream=mic
    src=c.createMediaStreamSource(mic);blocks=[]
    let count=0,heard=0,silence=0
    function collect(b){
      if(state!=='recording'||ticket!==serial)return
      blocks.push(b);count+=b.length
      let sq=0;for(const x of b)sq+=x*x
      const vol=Math.sqrt(sq/b.length);meter(Math.min(1,vol*11))
      if(vol>.013){heard+=b.length;silence=0}else silence+=b.length
      if(count>=c.sampleRate*16 || (heard>.18*c.sampleRate&&silence>1.85*c.sampleRate))stop()
    }
    if(c.audioWorklet){
      await c.audioWorklet.addModule('../microphone.js')
      if(ticket!==serial)return
      processor=new AudioWorkletNode(c,'toply-recorder')
      processor.port.onmessage=e=>collect(e.data)
    }else{
      processor=c.createScriptProcessor(2048,1,1)
      processor.onaudioprocess=e=>collect(e.inputBuffer.getChannelData(0).slice())
    }
    const mute=c.createGain();mute.gain.value=0
    src.connect(processor);processor.connect(mute);mute.connect(c.destination)
    set('recording');timer=setTimeout(stop,17000)
  }catch(e){
   if(ticket===serial)fail(e.name==='NotAllowedError'?'마이크 권한을 확인하거나 아래에 영어로 써 보세요.':'마이크를 켤 수 없어요. 키보드로 답해 주세요.')
  }
 }
 function stop(){
  if(state!=='recording')return
  const sr=ctx.sampleRate, count=blocks.reduce((x,b)=>x+b.length,0)
  endCapture()
  if(count<.23*sr)return fail('조금 더 길게 말해 주세요.')
  let raw=new Float32Array(count),pos=0
  for(const b of blocks){raw.set(b,pos);pos+=b.length;b.fill(0)}
  blocks.length=0
  const pcm=new Float32Array(Math.floor(count*16000/sr)+2400)
  let energy=0
  for(let i=0;i<pcm.length-2400;i++){
   const a=Math.floor(i*sr/16000),end=Math.min(count,Math.max(a+1,Math.floor((i+1)*sr/16000)))
   let x=0;for(let j=a;j<end;j++)x+=raw[j]
   x/=end-a;pcm[1200+i]=x;energy+=x*x
  }
  raw.fill(0)
  if(energy/pcm.length<.000002){pcm.fill(0);fail('잘 들리지 않았어요. 마이크에 가까이 말해 주세요.');return}
  retain(pcm.slice())
  set('thinking')
  timer=setTimeout(()=>{worker?.terminate();worker=null;ready=preparing=false;fail('준비 시간이 길어지고 있어요. 글로 답하거나 다시 시도해 주세요.')},75000)
  worker.postMessage({id:serial,samples:pcm.buffer},[pcm.buffer])
 }
 return {check,warm,start,stop,cancel,get state(){return state},get ready(){return ready},get preparing(){return preparing},dispose(){cancel();endTest('');worker?.terminate();worker=null;preparing=ready=false}}
}

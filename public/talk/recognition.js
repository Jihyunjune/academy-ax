// Single-threaded local ASR worker. No audio leaves the device.
import { pipeline, env } from './lib/transformers.min.js'
env.allowRemoteModels=false
env.allowLocalModels=true
env.localModelPath=new URL('./models/',self.location).href
env.useBrowserCache=false
env.backends.onnx.wasm.numThreads=1
env.backends.onnx.wasm.proxy=false
env.backends.onnx.wasm.wasmPaths={mjs:new URL('./lib/ort-wasm-simd-threaded.jsep.mjs',import.meta.url).href, wasm:new URL('./lib/ort-wasm-simd-threaded.jsep.wasm',location).href}
const raw=self.fetch.bind(self)
self.fetch=async(input,opts)=>{
 const url=new URL(input instanceof Request?input.url:String(input),self.location.href)
 if(url.origin!==location.origin)throw Error('Only local assets are supported')
 if(url.pathname.endsWith('/decoder_model_merged_quantized.onnx')){
  const blocks=await Promise.all(['00','01','02'].map(async suffix=>{
    const resp=await raw(new URL('decode-'+suffix,url),{cache:'default'})
    if(!resp.ok||resp.headers.get('content-type')?.includes('text/html'))throw Error('missing decoder')
    return resp.arrayBuffer()
  }))
  const data=new Blob(blocks,{type:'application/octet-stream'})
  if(data.size!==30718858)throw Error('incomplete decoder')
  return new Response(data,{headers:{'Content-Length':String(data.size),'Content-Type':data.type}})
 }
 return raw(input,url.pathname.includes('/models/')?{...opts,cache:'default'}:opts)
}
let loader
function model(){
 return loader??=pipeline('automatic-speech-recognition','onnx-community/whisper-tiny.en',{device:'wasm',dtype:'q8',local_files_only:true})
}
self.onmessage=async e=>{
 const {id,samples}=e.data
 try{
  const transcribe=await model()
  if(!samples){postMessage({ready:true,id});return}
  const data=new Float32Array(samples)
  let peak=0
  for(let x of data)peak=Math.max(peak,Math.abs(x))
  if(peak<.008||data.length<3400){data.fill(0);postMessage({id,text:''});return}
  const gain=Math.min(.85/peak,8)
  for(let i=0;i<data.length;i++)data[i]*=gain
  const r=await transcribe(data,{max_new_tokens:52,do_sample:false,num_beams:1})
  data.fill(0)
  let text=r.text.trim().replace(/\[[^\]]*\]|\([^)]*\)/g,'').trim().slice(0,150)
  if(/^(thank you for watching|thanks for watching|you|subtitles by.*|music)[!. ]*$/i.test(text))text=''
  postMessage({id,text})
 }catch{loader=null;postMessage({id,error:true})}
}

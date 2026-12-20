class Recorder extends AudioWorkletProcessor{
 constructor(){super();this.buf=new Float32Array(2048);this.i=0}
 process(input,output){
  const x=input[0]?.[0]
  if(x)for(const s of x){
    this.buf[this.i++]=s
    if(this.i===this.buf.length){
      this.port.postMessage(this.buf,[this.buf.buffer])
      this.buf=new Float32Array(2048);this.i=0
    }
  }
  return true
 }
}
registerProcessor('toply-recorder',Recorder)

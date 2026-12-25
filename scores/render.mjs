// Render only the bundled public-domain Mutopia transcriptions of the 1866 edition.
import fs from 'node:fs'
import tone from '@tonejs/midi'
import { Mp3Encoder } from '@breezystack/lamejs'
const rate=44100
for (const [file,id,speed] of [['wtk2prelude1',870,1.05],['bach-prelude17',862,1.17]]) {
  const score=new tone.Midi(fs.readFileSync(new URL(file+'.mid', import.meta.url)))
  const samples=new Float32Array(Math.ceil((score.duration*speed+4)*rate))
  for (const {notes} of score.tracks) for(const n of notes) {
    const freq=440*2**((n.midi-69)/12)
    const start=Math.floor(rate*(n.time*speed+.016+.007*Math.sin(n.midi*17+n.time)))
    const hold=n.duration*speed+.025
    const strength=(.84+.11*Math.cos(n.time*1.8)+.055*Math.cos(n.time*5.7))*(n.midi<49?.78:1)
    const len=Math.floor(rate*Math.min(hold+1.6,8))
    // Detuned strings, stretched upper partials and a felt hammer transient.
    const partials=[1,.47,.23,.13,.069,.041,.025,.016,.008]
    const sound=new Float32Array(len)
    for(let j=0;j<partials.length+2;j++){
      const h=j<partials.length?j+1:j-8
      const hz=freq*h*(1+.00007*h*h)*(j<partials.length?1:1.0016)
      if(hz>14000)continue
      const step=2*Math.PI*hz/rate
      const mult=2*Math.cos(step)
      const damp=Math.exp(-(.37+freq/850+.34*(h-1))/rate)
      let a=0,b=Math.sin(step),amp=strength*partials[h-1]*(j<partials.length?1:.57)
      for(let k=0;k<len;k++){
        sound[k]+=b*amp
        const c=mult*b-a
        a=b;b=c;amp*=damp
      }
    }
    for(let k=0;k<len;k++){
      const t=k/rate
      samples[start+k]+=sound[k]*Math.min(1,t/.006)*(.72+.28*Math.exp(-t*19))*(t<hold?1:Math.exp(-6*(t-hold)))
    }
  }
  const mix=Float32Array.from(samples)
  for (const delay of [1327,1987,2843,3539,4391,5003]){
    const room=new Float32Array(delay)
    for(let i=delay;i<mix.length;i++){
      const k=i%delay
      room[k]=samples[i-delay]+.63*(room[k]+room[(k+1)%delay])*.5
      mix[i]+=.093*room[k]
    }
  }
  let peak=0
  for(const x of mix) peak=Math.max(peak,Math.abs(x))
  const pcm=Int16Array.from(mix,x=>Math.tanh(x/peak*1.36)*29800)
  const enc=new Mp3Encoder(1,rate,128), buffers=[]
  for(let i=0;i<pcm.length;i+=1152)buffers.push(Buffer.from(enc.encodeBuffer(pcm.subarray(i,i+1152))))
  buffers.push(Buffer.from(enc.flush()))
  fs.writeFileSync(new URL('../public/bwv'+id+'.mp3',import.meta.url),Buffer.concat(buffers))
  console.log(id,pcm.length/rate,peak)
}

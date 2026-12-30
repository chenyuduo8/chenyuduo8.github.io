import {asset} from './music'

// Six 200 ms strokes followed by the carriage, recorded by Nox_Sound (CC0).
// https://freesound.org/people/Nox_Sound/sounds/550340/
let strokes:AudioBuffer | undefined
let loading=false, lastKey=-1
export async function prepareSounds(){
  if(loading||strokes||muted||typeof OfflineAudioContext==='undefined')return
  loading=true
  try {
    const response=await fetch(asset('typewriter.wav'))
    if(response.ok)strokes=await new OfflineAudioContext(1,1,44100).decodeAudioData(await response.arrayBuffer())
  } catch { /* Synthesized key noise remains available offline. */ }
  finally {loading=false}
}
type Cue = 'tap' | 'space' | 'erase' | 'return' | 'switch' | 'feed' | 'receipt' | 'eject'
let context: AudioContext | undefined
let output: GainNode
let noise: AudioBuffer
let muted = false
try { muted = localStorage.getItem('machine-muted') === '1' } catch {}

export function isMuted(){ return muted }
export function setMuted(value:boolean){
  muted=value
  if(!muted)void prepareSounds()
  try { localStorage.setItem('machine-muted', value?'1':'0') } catch {}
  if(context) output.gain.setTargetAtTime(value ? 0 : .48, context.currentTime, .006)
}

// Browsers require an explicit gesture before audio can start.
export function arm(){
  if(muted || typeof AudioContext==='undefined')return
  try {
    if(!context){
      const ctx=new AudioContext({latencyHint:'interactive'})
      output=ctx.createGain()
      output.gain.value=.48
      output.connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const samples=noise.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      context=ctx
    }
    if(context.state!=='running')void context.resume().catch(()=>{})
  } catch { /* A browser without audio must still be able to send mail. */ }
}

export function sound(cue:Cue){
  if(muted||!context||context.state==='closed')return
  const ctx=context
  const start=ctx.currentTime
  const pitch=.965+Math.random()*.07
  function envelope(delay:number,length:number,level:number,attack=.001){
    const g=ctx.createGain(), t=start+delay
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(level,t+attack)
    g.gain.exponentialRampToValueAtTime(.00005,t+length)
    g.connect(output)
    return g
  }
  function ping(delay:number,hz:number,length:number,level:number,end=hz){
    const o=ctx.createOscillator(), t=start+delay
    o.frequency.setValueAtTime(hz*pitch,t)
    o.frequency.exponentialRampToValueAtTime(end*pitch,t+length)
    o.connect(envelope(delay,length,level))
    o.start(t);o.stop(t+length)
  }
  function grit(delay:number,hz:number,length:number,level:number){
    const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter()
    source.buffer=noise
    source.loop=true
    filter.type='bandpass'
    filter.Q.value=.85
    filter.frequency.value=hz*pitch
    source.connect(filter).connect(envelope(delay,length,level))
    source.start(start+delay,Math.random()*.8)
    source.stop(start+delay+length)
  }
  if(['feed','receipt','eject'].includes(cue)){
    // The motor advances the platen in short increments matching the paper motion.
    const printing=cue==='receipt', count=printing?35:19
    const duration=printing?1.55:.85
    for(let j=0;j<count;j++){
      const t=j*duration/count
      const speed=printing?1:.67+.33*Math.sin(Math.PI*j/count)
      ping(t,(cue==='eject'?164:126)*speed,.092,.044,95)
      ping(t+.004,451*speed,.049,.019,328)
      grit(t,printing?1570:990,.079,printing?.069:.045)
    }
    grit(duration-.04,940,.1,.15)
    ping(duration-.04,155,.10,.085,80)
    return
  }
  if(strokes){
    const buffer=strokes
    function sample(offset:number,duration:number,rate:number,volume:number,delay=0){
      const source=ctx.createBufferSource(), gain=ctx.createGain()
      source.buffer=buffer
      source.playbackRate.value=rate
      gain.gain.value=volume
      source.connect(gain).connect(output)
      source.start(start+delay,offset,duration)
    }
    const key=cue==='tap'?(lastKey+1+Math.floor(Math.random()*5))%6:
      cue==='space'?4:cue==='erase'?1:cue==='return'?3:0
    lastKey=key
    const rate=cue==='space'?.82:cue==='erase'?1.14:cue==='switch'?.9:1
    sample(key*.2,.2,rate*pitch,(cue==='switch'?.44:.66)*(.94+Math.random()*.12))
    if(cue==='return')sample(1.2,.63,1.05,.43,.032)
  }else{
    grit(0,3200,.043,.32)
    ping(.002,525,.046,.085,285)
    grit(.063,2260,.042,.14)
  }
  if(cue==='return'&&!strokes){
    ping(.015,2170,.34,.025)
    ping(.016,3225,.18,.01)
  }
}

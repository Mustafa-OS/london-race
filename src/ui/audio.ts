import {vehicleSound,type Source} from './powertrain'
let ctx:AudioContext,master:GainNode,drive:ReturnType<typeof vehicleSound>
let tap:AudioBuffer,footPhase=0,last=0,parity=0
function step(t:number,v:number){
 const source=ctx.createBufferSource(),low=ctx.createBiquadFilter(),level=ctx.createGain()
 source.buffer=tap
 source.playbackRate.value=.96+(parity++%2)*.082+Math.random()*.045
 low.type='lowpass';low.Q.value=1.8
 low.frequency.setValueAtTime(1840+v*42,t)
 low.frequency.exponentialRampToValueAtTime(148,t+.081)
 level.gain.setValueAtTime(.002,t)
 level.gain.linearRampToValueAtTime(.184+v*.019,t+.007)
 level.gain.exponentialRampToValueAtTime(.001,t+.135)
 source.connect(low).connect(level).connect(master)
 source.start(t,Math.random()*1.95,.154)
}
export function sound(){
 if(ctx){void ctx.resume();return}
 ctx=new AudioContext()
 master=ctx.createGain();master.gain.value=.3;master.connect(ctx.destination)
 const data=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
 tap=data
 const buffer=data.getChannelData(0)
 for(let i=0;i<buffer.length;i++)buffer[i]=Math.random()-.5
 drive=vehicleSound(ctx,master,tap)
}
export function mixSound(speed:number,kind:Source,on:boolean,throttle=0,brake=0,slip=0){
 if(!ctx)return
 const t=ctx.currentTime,v=Math.abs(speed)
 if(kind==='foot'&&on&&v>.25){
  footPhase+=Math.min(.08,t-last)*(v<2.1?v/1.72:1.02+.126*v)*2
  if(footPhase>=1){footPhase%=1;step(t,v)}
 }else footPhase=.76
 last=t
 master.gain.setTargetAtTime(on?.33:0,t,.1)
 drive(t,speed,kind,throttle,brake,slip)
}

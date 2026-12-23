let ctx:AudioContext,motor:OscillatorNode,master:GainNode,engine:GainNode,hiss:GainNode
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
 motor=ctx.createOscillator();motor.type='triangle'
 engine=ctx.createGain();engine.gain.value=.04
 motor.connect(engine).connect(master);motor.start()
 const data=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
 tap=data
 const buffer=data.getChannelData(0)
 for(let i=0;i<buffer.length;i++)buffer[i]=Math.random()-.5
 const noise=ctx.createBufferSource();noise.buffer=data;noise.loop=true;noise.start()
 const wind=ctx.createBiquadFilter();wind.frequency.value=870
 hiss=ctx.createGain();hiss.gain.value=.04
 noise.connect(wind).connect(hiss).connect(master)
}
export function mixSound(speed:number,kind:string,on:boolean){
 if(!ctx)return
 const t=ctx.currentTime,v=Math.abs(speed)
 if(kind==='foot'&&on&&v>.25){
  footPhase+=Math.min(.08,t-last)*(v<2.1?v/1.72:1.02+.126*v)*2
  if(footPhase>=1){footPhase%=1;step(t,v)}
 }else footPhase=.76
 last=t
 master.gain.setTargetAtTime(on?.33:0,t,.1)
 motor.frequency.setTargetAtTime(36+(v%10)*6+v*1.5,t,.09)
 engine.gain.setTargetAtTime(kind==='bike'||kind==='foot'?0:.05+v*.004,t,.075)
 hiss.gain.setTargetAtTime(kind==='foot'?.022:.042+v*(kind==='boat'?.021:.009),t,.1)
}

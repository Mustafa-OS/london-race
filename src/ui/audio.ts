let ctx:AudioContext,motor:OscillatorNode,master:GainNode,engine:GainNode,hiss:GainNode
export function sound(){
 if(ctx){void ctx.resume();return}
 ctx=new AudioContext()
 master=ctx.createGain();master.gain.value=.3;master.connect(ctx.destination)
 motor=ctx.createOscillator();motor.type='triangle'
 engine=ctx.createGain();engine.gain.value=.04
 motor.connect(engine).connect(master);motor.start()
 const data=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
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
 master.gain.setTargetAtTime(on?.33:0,t,.1)
 motor.frequency.setTargetAtTime(36+(v%10)*6+v*1.5,t,.09)
 engine.gain.setTargetAtTime(kind==='bike'?0:.05+v*.004,t,.075)
 hiss.gain.setTargetAtTime(.042+v*(kind==='boat'?.021:.009),t,.1)
}

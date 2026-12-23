import type {Mode} from '../move/options'

export type Source=Mode|'foot'|'train'
const clamp=(v:number)=>Math.max(0,Math.min(1,v))

// Engine speed follows the driven axle through a short torque converter
// range. Distinct up/down shift points prevent chatter on a steady throttle.
export function transmission(){
 let gear=0,previous:Source='foot',shift=-1
 return (t:number,speed:number,mode:Source,pedal:number,slip:number)=>{
  const v=Math.abs(speed),sport=mode==='sport',cab=mode==='taxi'
  const ratio=sport?[545,357,265,197,159]:cab?[406,294,209,151,121]:[486,329,249,187,136]
  const idle=cab?754:sport?1020:882
  const up=(sport?5270:cab?3580:4320)+pedal*(sport?1430:cab?650:1130)
  if(mode!==previous){gear=0;previous=mode;shift=-1}
  if(speed<0)gear=0
  else if(t-shift>.31){
   if(gear<4&&v*ratio[gear]>up){gear++;shift=t}
   else if(gear>0&&v*ratio[gear-1]<up*.715){gear--;shift=t}
  }
  const cut=clamp((t-shift)*8)
  const load=clamp(pedal)*(.36+.64*cut)
  const engaged=Math.max(idle+load*388,v*ratio[gear])+Math.abs(slip)*1237
  const rpm=mode==='boat'?841+Math.sqrt(v/25)*4351+load*511:Math.min(sport?7230:cab?4700:5940,engaged)
  const electric=mode==='electric'||mode==='train'
  const firing=electric?75+v*(mode==='train'?11.3:15.5):rpm/60*(sport?3:2)
  return {gear,load,cut,rpm,firing}
 }
}

export function vehicleSound(ctx:BaseAudioContext,out:AudioNode,noise:AudioBuffer){
 const gears=transmission()
 function tone(partials:number[],pan=0){
  const osc=ctx.createOscillator(),level=ctx.createGain(),stereo=ctx.createStereoPanner()
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(partials.length),Float32Array.from(partials)))
  level.gain.value=0;stereo.pan.value=pan
  osc.connect(level).connect(stereo).connect(out);osc.start()
  return (t:number,hz:number,gain:number,lag=.063)=>{
   osc.frequency.setTargetAtTime(hz,t,lag)
   level.gain.setTargetAtTime(gain,t,lag*.7)
  }
 }
 function wash(type:BiquadFilterType,q:number,offset:number,pan=0){
  const f=ctx.createBiquadFilter(),src=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner()
  f.type=type;f.Q.value=q;level.gain.value=0;stereo.pan.value=pan
  src.buffer=noise;src.loop=true
  src.connect(f).connect(level).connect(stereo).connect(out);src.start(0,offset)
  return (t:number,hz:number,gain:number)=>{
   f.frequency.setTargetAtTime(hz,t,.061)
   level.gain.setTargetAtTime(gain,t,.057)
  }
 }
 const exhaust=tone([0,.94,.48,.39,.57,.24,.12,.043,.19,.04,.09,.036,.037,.011],-.1)
 const block=tone([0,.7,.3,.32,.119,.081,.045,.088],.09)
 const inverter=tone([0,1,.166,.032,.041])
 const intake=wash('bandpass',1.33,.17,.04),rubber=wash('bandpass',6,1.15,-.12)
 const road=wash('bandpass',.932,.77,.31),spray=wash('bandpass',1.07,1.975,-.284)
 const air=wash('lowpass',-.5,.45)
 const freehub=ctx.createBufferSource(),ratchet=ctx.createGain()
 const chain=ctx.createBuffer(1,Math.round(ctx.sampleRate*.5),ctx.sampleRate)
 const samples=chain.getChannelData(0),hiss=noise.getChannelData(0)
 for(let click=0;click<20;click++){
  const k=Math.round(click*samples.length/20)
  for(let j=0;j<ctx.sampleRate*.01;j++){
   const x=j/ctx.sampleRate
   samples[k+j]=(hiss[k+j]+Math.sin(21711*x)*.21)*Math.exp(-x*594)*(click%4?.76:1)
  }
 }
 freehub.buffer=chain;freehub.loop=true;ratchet.gain.value=0
 freehub.connect(ratchet).connect(out);freehub.start()
 return (t:number,speed:number,kind:Source,throttle=0,brake=0,slip=0)=>{
  const v=Math.abs(speed),bike=kind==='bike',foot=kind==='foot',boat=kind==='boat'
  const rail=kind==='train',ev=kind==='electric',motor=!(ev||bike||foot||rail)
  const {cut,load,firing,rpm}=gears(t,speed,kind,throttle,slip)
  const speedRatio=clamp(v/(bike?13:boat?25:rail?19:30))
  const revs=clamp((rpm-780)/4900)
  const throb=1+.0034*Math.sin(18.55*t)+.002*Math.sin(7.23*t)
  const drive=motor?(.076+.127*load+.075*revs)*(.78+.22*cut):0
  exhaust(t,firing*throb,drive*(kind==='sport'?1.12:1))
  block(t,firing*(boat?1.019:kind==='taxi'?.5014:.4962),drive*(boat?.72:.612))
  inverter(t,firing,(ev||rail)?(.014+.023*throttle+.016*brake)*clamp(v*.72):0,.097)
  intake(t,93+revs*406,motor?.138+load*.264+revs*.125:0)
  const slide=clamp(Math.abs(slip)*1.51+brake*.126)*speedRatio
  rubber(t,791+slide*174+Math.sin(t*13.7)*49,(bike?.12:.47)*slide)
  air(t,390+402*speedRatio,.024+speedRatio**1.56*(bike?.316:.221))
  road(t,rail?217:boat?670:325+v*5,foot?0:speedRatio**.63*(rail?.52:bike?.083:.255))
  spray(t,boat?1660:rail?818:2150,foot?0:speedRatio*(boat?.22:bike?.046:.086))
  freehub.playbackRate.setTargetAtTime(.331+v*.153,t,.056)
  ratchet.gain.setTargetAtTime(bike?clamp(v/3)*(throttle?.045:.21):0,t,.047)
 }
}

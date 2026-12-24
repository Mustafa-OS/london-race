export type DriveInput={throttle:number,brake:number,steer:number,handbrake:boolean,boost?:boolean,run?:boolean,side?:number,pan?:number,look?:number,rear?:boolean}
export function controls(target:EventTarget=window){
 const keys=new Set<string>()
 let jump=false
 target.addEventListener('keydown',e=>{
  const {code,repeat}=e as KeyboardEvent
  if(code==='Space'&&!repeat)jump=true
  keys.add(code)
 })
 target.addEventListener('keyup',e=>keys.delete((e as KeyboardEvent).code))
 target.addEventListener('blur',()=>{keys.clear();jump=false})
 const down=(...codes:string[])=>+codes.some(c=>keys.has(c))
 return ():DriveInput=>{
  const tap=jump; jump=false
  const pad=globalThis.navigator?.getGamepads?.()[0],axis=pad?.axes[0]??0
  return {throttle:down('KeyW','ArrowUp')||pad?.buttons[7]?.value||0,
   brake:down('KeyS','ArrowDown')||pad?.buttons[6]?.value||0,
   steer:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||(Math.abs(axis)>.12?axis:0),
   look:down('KeyC')-down('KeyQ')||(Math.abs(pad?.axes[2]??0)>.13?pad?.axes[2]:0),
   boost:!!down('ShiftLeft','ShiftRight')||!!pad?.buttons[5]?.pressed,
   rear:!!down('KeyV')||!!pad?.buttons[11]?.pressed,
   run:!!down('ShiftLeft','ShiftRight')||!!pad?.buttons[5]?.pressed,
   side:down('KeyD')-down('KeyA')||(Math.abs(axis)>.12?axis:0),
   pan:down('ArrowRight','KeyC')-down('ArrowLeft','KeyQ')||(Math.abs(pad?.axes[2]??0)>.13?pad?.axes[2]:0),
   handbrake:tap||!!down('Space')||!!pad?.buttons[0]?.pressed}
 }
}

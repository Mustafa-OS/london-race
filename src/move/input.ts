export type DriveInput={throttle:number,brake:number,steer:number,handbrake:boolean}
export function controls(target:EventTarget=window){
 const keys=new Set<string>()
 target.addEventListener('keydown',e=>keys.add((e as KeyboardEvent).code))
 target.addEventListener('keyup',e=>keys.delete((e as KeyboardEvent).code))
 target.addEventListener('blur',()=>keys.clear())
 const down=(...codes:string[])=>+codes.some(c=>keys.has(c))
 return ():DriveInput=>{
  const pad=globalThis.navigator?.getGamepads?.()[0],axis=pad?.axes[0]??0
  return {throttle:down('KeyW','ArrowUp')||pad?.buttons[7]?.value||0,
   brake:down('KeyS','ArrowDown')||pad?.buttons[6]?.value||0,
   steer:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')||(Math.abs(axis)>.12?axis:0),
   handbrake:!!down('Space')||!!pad?.buttons[0]?.pressed}
 }
}

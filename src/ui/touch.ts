import {show,state,$} from './settings'

import type {steering,Pedal} from '../move/pedals'
export function touchControls(pad:ReturnType<typeof steering>,recover:()=>void,view:()=>void){
 const host=document.createElement('div')
 host.id='touch'
 host.innerHTML=`<div id="commands"><button aria-label="Pause game">Ⅱ</button><button>View</button><button>Recover</button></div>
 <div id="steer"><button data-pad="left" aria-label="Left">‹</button><button data-pad="right" aria-label="Right">›</button></div>
 <div id="pedals"><button data-pad="drift">Drift</button><button data-pad="boost">ϟ Boost</button>
 <button data-pad="brake">Brake</button><button data-pad="gas">Gas</button></div>`
 $('hud').append(host)
 const held=new Map<number,HTMLElement>()
 const release=(id:number)=>{
  pad.release(id)
  const old=held.get(id)
  held.delete(id)
  if(old&&![...held.values()].includes(old))old.classList.remove('held')
 }
 const reset=()=>{for(const id of held.keys())release(id);pad.clear()}
 const buttons=host.querySelectorAll<HTMLButtonElement>('#commands button')
 buttons[0].onclick=()=>show('pause')
 buttons[1].onclick=view
 buttons[2].onclick=recover
 const select=(id:number,button:HTMLElement)=>{
  if(!button.dataset.pad||held.get(id)===button)return
  release(id)
  held.set(id,button)
  pad.press(id,button.dataset.pad as Pedal)
  button.classList.add('held')
 }
 for(const b of host.querySelectorAll<HTMLElement>('[data-pad]')){
  b.onpointerdown=e=>{
   if(state.screen!=='drive')return
   e.preventDefault()
   b.setPointerCapture(e.pointerId)
   select(e.pointerId,b)
  }
  b.onpointermove=e=>{
   if(!held.has(e.pointerId))return
   const next=document.elementFromPoint(e.clientX,e.clientY)
   if(next instanceof HTMLElement&&host.contains(next))select(e.pointerId,next)
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>release(e.pointerId)
 }
 host.oncontextmenu=e=>e.preventDefault()
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 new MutationObserver(reset).observe(document.body,{attributeFilter:['data-screen']})
}

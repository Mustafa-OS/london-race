import {request,type Places,type Point} from '../world/tiles'
import {gazetteer,streets,type Features} from '../game/gazetteer'
import {loadPaths,type Plan} from '../game/directions'
import {streetNetwork,describe} from '../game/routeNetwork'
import {type Roads,project} from '../game/places'
import {artwork,type View} from './paper'
import {lettering,type Scene} from './inscriptions'

const {min,max,abs,exp,log}=Math
export const centre=()=>({cx:-210,cz:-690,scale:min(innerWidth/7950,innerHeight/3170)})
export function zoomAt(v:View,factor:number,x:number,y:number,width:number,height:number):View{
 const scale=min(6.2,max(min(width/7950,height/3170),v.scale*factor))
 return {scale,cx:v.cx+(x-width/2)*(1/v.scale-1/scale),cz:v.cz+(y-height/2)*(1/v.scale-1/scale)}
}
export async function atlas(p:Places,features:Features,roads:Roads){
 const [blocks,paths]=await Promise.all([request('/map/blocks.json') as Promise<number[][]>,loadPaths()])
 const streetsForCar=streetNetwork(roads.graph,paths)
 const rail={stations:[],lines:[]}
 function route(from:Point,to:Point):Plan|undefined{
  const r=streetsForCar('car',from,to)
  if(r)return {metres:r.metres,seconds:r.seconds,steps:describe('car',r,to),legs:[{mode:'car',points:r.points}]}
 }
 const named=streets(roads.graph)
 const {entries,search}=gazetteer(p,named,rail,features,true)
 const signs=lettering(entries,named,rail)
 const base=artwork(p,roads.graph,blocks,paths,rail)
 function draw(canvas:HTMLCanvasElement,view:View,scene:Scene){
  const w=innerWidth,h=innerHeight,dpr=min(2,devicePixelRatio)
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  const g=canvas.getContext('2d')!
  g.scale(dpr,dpr)
  base(g,view,w,h,false,false)
  return signs(g,view,w,h,scene)
 }
 return {search,entries,draw,route}
}

// Transform the existing print while panning. Re-ink all vector layers at
// the final scale so street names and the key stay sharp on high-DPI screens.
export function motion(canvas:HTMLCanvasElement,draw:(v:View)=>void,click:(x:number,y:number)=>void){
 let current=centre(),want=current,base=current,raf=0,end=0,previous=0
 let hold:{x:number,y:number,moved:boolean}|undefined
 function finish(v:View){
  cancelAnimationFrame(raf);clearTimeout(end)
  raf=end=previous=0
  current=want=base=v
  canvas.style.transform=''
  draw(base)
 }
 function transform(){
  const s=current.scale
  const x=(base.cx-current.cx)*s,y=(base.cz-current.cz)*s
  canvas.style.transform='translate('+x+'px,'+y+'px) scale('+(s/base.scale)+')'
 }
 function frame(t:number){
  const k=exp(-min(61,previous?t-previous:16)*.026)
  previous=t
  const scale=exp(log(current.scale)*k+log(want.scale)*(1-k))
  // Linear interpolation in reciprocal scale keeps the anchor under the cursor.
  const u=abs(want.scale-current.scale)<.0000001?k:(1/scale-1/want.scale)/(1/current.scale-1/want.scale)
  const cx=want.cx+(current.cx-want.cx)*u,cz=want.cz+(current.cz-want.cz)*u
  current={scale,cx,cz}
  if((abs(cx-want.cx)+abs(cz-want.cz))*scale<.46&&abs(1-scale/want.scale)<.0013){
   finish(want);return
  }
  transform()
  raf=requestAnimationFrame(frame)
 }
 function glide(v:View){
  clearTimeout(end)
  want={...v,cx:min(3420,max(-3810,v.cx)),cz:min(397,max(-1783,v.cz))}
  if(!raf)raf=requestAnimationFrame(frame)
 }
 function zoom(by:number,x=innerWidth/2,y=innerHeight/2){
  glide(zoomAt(want,by,x,y,innerWidth,innerHeight))
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(exp(-e.deltaY*(e.deltaMode===1?.041:.00181)),e.clientX,e.clientY)}
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  cancelAnimationFrame(raf);raf=previous=0;clearTimeout(end)
  hold={x:e.clientX,y:e.clientY,moved:false}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!hold)return
  if(!hold.moved&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)<4)return
  const {cx,cz,scale}=current
  current=want={cx:min(3420,max(-3810,cx+(hold.x-e.clientX)/scale)),cz:min(397,max(-1783,cz+(hold.y-e.clientY)/scale)),scale}
  hold={x:e.clientX,y:e.clientY,moved:true}
  transform()
  clearTimeout(end);end=window.setTimeout(()=>finish(current),129)
 }
 canvas.onpointerup=e=>{
  if(!hold)return
  const {moved}=hold;hold=undefined
  if(current!==base)finish(current)
  if(!moved)click(e.clientX,e.clientY)
 }
 canvas.onpointercancel=()=>{hold=undefined;finish(current)}
 return {zoom,glide,finish,redraw:()=>finish(current),get view(){return current},
  world:(x:number,y:number)=>project(innerWidth,innerHeight,current.scale,current.cx,current.cz).toWorld(x,y)}
}

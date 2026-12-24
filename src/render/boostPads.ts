import * as T from 'three/webgpu'
import type {pads} from '../game/boost'
import {direction} from '../game/race'
import type {Survey} from '../game/rounds'
import type {Car} from '../move/car'

function face(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d')!
 const light=g.createLinearGradient(0,0,0,512)
 light.addColorStop(0,'#1de6ff00');light.addColorStop(.25,'#00bfffbd');light.addColorStop(.85,'#1270ee93');light.addColorStop(1,'#17e3ff00')
 g.fillStyle=light;g.fillRect(0,0,512,512)
 g.lineJoin='round'
 g.shadowBlur=26;g.shadowColor='#40ffff'
 for(const y of [31,158,285]){
  g.strokeStyle='#ceffff';g.lineWidth=32;g.beginPath()
  g.moveTo(92,y+109);g.lineTo(256,y+14);g.lineTo(420,y+109);g.stroke()
 }
 g.shadowBlur=9
 for(const x of [21,491]){
  g.fillStyle='#76ffff'
  for(let j=0;j<6;j++)g.fillRect(x-5,29+j*78,10,57)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
function bolt(){
 const shape=new T.Shape()
 shape.moveTo(.024,.46);shape.lineTo(-.26,-.055);shape.lineTo(-.036,-.055);shape.lineTo(-.092,-.46)
 shape.lineTo(.26,.092);shape.lineTo(.05,.092);shape.lineTo(.18,.46);shape.closePath()
 const g=new T.ExtrudeGeometry(shape,{depth:.046,bevelSize:.013,bevelThickness:.016,bevelSegments:2})
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(1.76,3.46,4.2)}))
 const rim=new T.Mesh(new T.TorusGeometry(.588,.021,6,56),new T.MeshBasicMaterial({color:new T.Color(.041,1.39,2.71)}))
 const glass=new T.Mesh(new T.CircleGeometry(.572,56),new T.MeshBasicMaterial({color:0x006eb4,transparent:true,opacity:.74,side:T.DoubleSide}))
 glass.position.z=-.031
 mesh.add(rim,glass)
 return mesh
}
// A broken ring on the road marks a successful pickup even when the
// player is looking through the next corner, away from the charge meter.
function pulse(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const g=canvas.getContext('2d')!
 const gradient=g.createRadialGradient(128,128,0,128,128,128)
 for(const [k,col] of [[0,'#0bd4ff00'],[.42,'#0bd4ff20'],[.76,'#009aff72'],[.86,'#27efffb8'],[.9,'#04e6ff35'],[1,'#07ddff00']] as const)gradient.addColorStop(k,col)
 g.fillStyle=gradient;g.fillRect(0,0,256,256)
 g.strokeStyle='#9afcff';g.lineWidth=2.8
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  g.beginPath();g.arc(128,128,111,a,a+.418);g.stroke()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
  map,blending:T.AdditiveBlending,transparent:true,depthWrite:false
 }))
}
export function boostPads(scene:T.Scene,c:Car){
 const group=new T.Group(),badge=bolt()
 group.name='Charge strips'
 const strip=new T.Mesh(new T.PlaneGeometry(3.32,5.45).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
  map:face(),transparent:true,depthWrite:false,color:new T.Color(1.24,1.94,2.48),polygonOffset:true,polygonOffsetUnits:-3,polygonOffsetFactor:-3
 }))
 strip.renderOrder=4
 group.add(strip,badge)
 group.traverse(o=>o.layers.set(1))
 group.visible=false;scene.add(group)
 let start=-Infinity
 const wave=pulse(),motion=matchMedia('(prefers-reduced-motion: no-preference)')
 wave.visible=false;wave.layers.set(1);scene.add(wave)
 function show(s:Survey,run:ReturnType<typeof pads>,i:number,t:number,gain?:number){
  if(gain!==undefined&&group.visible&&motion.matches){
   start=t
   wave.position.copy(group.position)
   wave.rotation.copy(group.rotation)
   wave.rotateX(strip.rotation.x)
  }
  const phase=(t-start)/.46
  wave.visible=phase>=0&&phase<1
  if(wave.visible){
   wave.scale.setScalar(2.5+3.1*(1-(1-phase)**2))
   wave.material.opacity=(1-phase)**2
  }
  const cell=run.cells.find(a=>!a.taken&&a.index>=i-4&&a.index<i+169)
  group.visible=!!cell
  if(!cell)return
  const {index,at:[x,z]}=cell
  const behind=s.at(index-3),ahead=s.at(index+3)
  const floor=(x:number,z:number)=>c.world.surface(x,z,c.position.y,true).y
  const dy=floor(...ahead)-floor(...behind)
  group.rotation.y=direction(behind,ahead)
  group.position.set(x,floor(x,z)+.116,z)
  badge.position.y=1.22+.116*Math.sin(t*4.5)
  badge.rotation.y=Math.sin(t*2.7)*.51
  strip.rotation.x=T.MathUtils.clamp(Math.atan2(dy,6),-.17,.17)
 }
 return {show,hide(){group.visible=wave.visible=false;start=-Infinity}}
}

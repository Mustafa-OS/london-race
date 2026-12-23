import * as T from 'three/webgpu'
import type {Car} from './car'
import {part} from './bike'
import {radial} from '../render/post'
export function boat(){
 const root=new T.Group()
 const hull=new T.Shape()
 hull.moveTo(-1.06,2.63);hull.lineTo(-1.08,-.45)
 hull.quadraticCurveTo(-1,-2.15,0,-3.35);hull.quadraticCurveTo(1,-2.15,1.08,-.45)
 hull.lineTo(1.06,2.63);hull.closePath()
 const g=new T.ExtrudeGeometry(hull,{depth:.76,bevelSize:.086,bevelThickness:.105,bevelSegments:4})
 g.rotateX(Math.PI/2).translate(0,.513,0)
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xfcf1d3,metalness:.3,roughness:.19}));root.add(m)
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>{
  const b=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.29}))
  root.add(b);b.position.set(x,y,z);return b
 }
 box(0,.64,1.23,1.96,.09,2.62,0x925337)
 for(const s of [-1,1]){
  box(.48*s,.76,.64,.72,.28,.79,0xbf3822)
  box(.48*s,1,.96,.72,.55,.22,0xc4482d)
  part(root,[s*1.05,.66,2.44],[s*1.05,.66,-.74],.094,0x19283f)
  part(root,[s*1.04,.66,-.74],[s*.04,.66,-3.15],.074,0x19283f)
  box(s*.384,.54,2.74,.55,.91,.67,0x192335)
  box(s*.384,.68,3.08,.51,.09,.036,0xdef5fc)
 }
 box(0,.79,-.52,1.96,.42,.6,0x32405a)
 box(0,1.13,-.42,1.86,.55,.11,0x547a8b).rotation.x=.54
 const wake=new T.Group(),map=radial()
 for(let i=0;i<28;i++){
  const sp=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,color:0xd9f5ff,transparent:true,opacity:.44,depthWrite:false}))
  sp.rotation.x=-Math.PI/2;wake.add(sp)
 }
 root.add(wake)
 return {root,update(car:Car){
  const t=performance.now()/1000
  root.position.y=Math.sin(t*2)*.039;root.rotation.z=car.steer*-.14+.018*Math.sin(t*3.1)
  wake.visible=Math.abs(car.speed)>1
  wake.children.forEach((m,i)=>{
   const f=(t+i/28)%1
   m.position.set((i%2?1:-1)*(.82+f*2.6),.23,1+f*Math.abs(car.speed)*.6)
   m.scale.setScalar(1.2+f*2.9)
  })
 }}
}

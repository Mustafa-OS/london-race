import * as T from 'three/webgpu'
import {corners,finishArch} from './bends'
import {direction} from '../game/race'
import {speeds,type marshal} from '../game/progress'
import type {Survey} from '../game/rounds'
import type {Car} from '../move/car'

function arrow(){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([
   -.78,0,.85,0,0,-.68,.78,0,.85,.77,0,.29,0,0,-1.41,-.77,0,.29
 ],3))
 g.setIndex([0,1,4,4,5,0,1,2,3,3,4,1])
 return g
}
function pennant(finish:boolean,sign:number){
 const c=document.createElement('canvas');c.width=128;c.height=768
 const ctx=c.getContext('2d')!
 ctx.fillStyle=finish?'#fff':'#eaff44';ctx.fillRect(0,0,c.width,c.height)
 ctx.fillStyle='#0a1527'
 if(finish){
  for(let j=0;j<24;j++)for(let i=0;i<4;i++)if((j+i)%2)ctx.fillRect(32*i,32*j,32,32)
  ctx.fillRect(0,126,128,516)
  ctx.fillStyle='white'
 }else{
  for(const offset of [22,77,615,670]){
   ctx.beginPath();ctx.moveTo(0,offset);ctx.lineTo(128,offset+35);ctx.lineTo(128,offset+68);ctx.lineTo(0,offset+33);ctx.fill()
  }
 }
 ctx.translate(64,384);ctx.rotate(sign*Math.PI/2)
 ctx.font='italic 1000 82px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(finish?'FINISH':'CHECK',0,4)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const m=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 const flag=new T.Mesh(new T.PlaneGeometry(.73,4.38),m)
 flag.position.set(sign*.05,2.29,0);flag.rotation.z=-sign*.082
 return flag
}

export function raceLine(scene:T.Scene,c:Car){
 const root=new T.Group()
 root.name='Course markers';root.visible=false;scene.add(root)
 const mesh=new T.InstancedMesh(arrow(),new T.MeshBasicMaterial({
  transparent:true,opacity:.69,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
 }),26)
 mesh.frustumCulled=false;mesh.renderOrder=1;mesh.layers.set(1)
 root.add(mesh)
 const arch=finishArch()
 const gates=[false,false,true].map(finish=>{
  const group=new T.Group()
  const sides=[-1,1].map(sign=>{
   const o=pennant(finish,sign);group.add(o);return o
  })
  if(finish)group.add(arch)
  root.add(group)
  return {group,sides,finish}
 })
 const helper=new T.Object3D()
 const cyan=new T.Color(0x42efff),hot=new T.Color(0xff3a26),warm=new T.Color(0xffbe23)
 let safe:number[]=[],ref:Survey|undefined
 const ground=(x:number,z:number,h:number)=>{
  const level=c.world.surface(x,z,h,true).y
  const contact=c.world.contact(x,z,level)
  return contact&&Math.abs(contact.y-level)<.53?Math.max(contact.y,level-.03):level
 }
 const signposts=corners(root,c,ground)
 function show(s:Survey,m:ReturnType<typeof marshal>){
  if(ref!==s){ref=s;safe=speeds(s,c.tune.brake)}
  root.visible=true
  signposts(s,m.index)
  const {at,last}=s
  let count=0,y=c.position.y
  for(let i=Math.ceil((m.index+3)/6)*6;i<Math.min(last,m.index+158);i+=6){
   const [x,z]=at(i),[u,v]=at(i+2),[a,b]=at(i-2)
   y=ground(x,z,y)
   if(Math.abs(y-c.position.y)>14)continue
   const front=ground(u,v,y),rear=ground(a,b,y)
   const grade=T.MathUtils.clamp(Math.atan2(front-rear,Math.hypot(u-a,v-b)),-.17,.17)
   helper.position.set(x,y+.093,z)
   helper.rotation.set(grade,direction([a,b],[u,v]),0,'YXZ')
   helper.updateMatrix()
   mesh.setMatrixAt(count,helper.matrix)
   const over=c.speed-safe[i]
   mesh.setColorAt(count++,over>4?hot:over>.5||safe[i]<16?warm:cyan)
  }
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true
  if(count)mesh.instanceColor!.needsUpdate=true
  for(const [j,{group,sides,finish}] of gates.entries()){
   const i=finish?last:m.gates[m.passed+j]
   group.visible=i!==undefined&&(i===last)===finish&&i-m.index<255&&i>=m.index-9
   if(!group.visible)continue
   const [x,z]=at(i),a=direction(at(i-5),at(i+4))
   const level=ground(x,z,c.position.y)
   group.position.set(x,level,z);group.rotation.y=a
   if(finish)arch.visible=true
   for(let k=0;k<2;k++){
    let width=5.97
    const side=sides[k],sign=2*k-1
    side.visible=false
    for(;width>3.21;width-=.5){
     const u=x+sign*width*Math.cos(a),v=z-sign*width*Math.sin(a),h=ground(u,v,level)
     if(Math.abs(h-level)>.65||c.blocked?.(u,h+.23,v,.38,4.3))continue
     side.visible=true
     side.position.set(width*sign,h-level+2.19,0)
     break
    }
    if(finish&&(!side.visible||width<5.9||Math.abs(side.position.y-2.19)>.23))arch.visible=false
   }
   if(finish&&arch.visible){
    if(c.blocked?.(x,level+4.57,z,2.5,1.6))arch.visible=false
    else for(const side of sides)side.visible=false
   }
  }
 }
 return {show,hide(){root.visible=false}}
}

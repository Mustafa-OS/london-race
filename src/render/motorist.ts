import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {Model} from './coachwork'
import {seatedDriver} from './helmsman'

// Wheel centre, foot level, longitudinal hip offset and upright height.
const fit={
 hatch:[.89,-.457,.022,-.348,.895],
 sport:[.736,-.446,.012,-.381,.79],
 electric:[1.003,-.546,.125,-.37,.9393],
 taxi:[1.017,-.515,.148,-.356,.9393]
}

function helm(){
 const parts:T.BufferGeometry[]=[]
 function add(shape:T.BufferGeometry,color:number){
  const g=shape.index?shape.toNonIndexed():shape
  const rgb=new Float32Array(g.attributes.position.count*3)
  const shade=new T.Color(color)
  for(let i=0;i<rgb.length;i+=3)shade.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(g)
 }
 add(new T.TorusGeometry(.166,.018,9,42),0x1d2025)
 add(new T.TorusGeometry(.166,.019,9,4,.133).rotateZ(Math.PI*.5-.066),0xc3a565)
 for(const angle of [0,Math.PI,-Math.PI*.5]){
  add(new RoundedBoxGeometry(.121,.035,.026,1,.01).translate(.102,0,0).rotateZ(angle),0x232632)
  add(new T.BoxGeometry(.077,.006,.017).translate(.086,.009,.009).rotateZ(angle),0x93999e)
 }
 add(new RoundedBoxGeometry(.135,.107,.054,2,.024),0x292f36)
 add(new T.CylinderGeometry(.018,.018,.013,12).rotateX(Math.PI*.5).translate(0,0,.028),0x46474a)
 const wheel=new T.Group()
 wheel.name='Steering rim'
 wheel.add(new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.24})))
 return wheel
}
export function motorist(body:T.Group,mode:Model){
 const wheel=helm(),[y,z,h,b,scale]=fit[mode]
 wheel.position.set(.377,y,z);wheel.rotation.x=-.316
 body.add(wheel)
 let action:Awaited<ReturnType<typeof seatedDriver>>|undefined
 let pending:Promise<void>|undefined
 return {
  ready(){
   return pending??=seatedDriver(body,wheel,new T.Vector3(.377,h,b),scale).then(f=>{action=f})
  },
  turn(angle:number,speed:number){
   wheel.rotation.z=-.468*angle
   action?.(performance.now()/1000,angle,Math.min(1,Math.abs(speed)/30))
  }
 }
}

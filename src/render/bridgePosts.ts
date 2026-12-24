import * as T from 'three/webgpu'
import {deck} from '../world/tiles'
import {posts,type Breakaways} from '../world/breakaways'
import {FallingInstances} from './fallen'

// The Blender export merges the ironwork into the parapet. Separate the
// repeated pieces once on load, keeping the exported colours and normals.
export function movablePosts(iron:T.Group){
 const batches:{mesh:T.InstancedMesh,kind:string,glass:boolean}[]=[]
 const stationary:T.Mesh[]=[]
 iron.updateMatrixWorld()
 iron.traverse(m=>{if(m instanceof T.Mesh)stationary.push(m)})
 for(const obj of stationary){
  const g=obj.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color
  const indices=g.index!.array
  const pins:number[]=[],lamps:number[]=[]
  const point=new T.Vector3()
  // Classify vertices in bridge-local coordinates. The lamp feet start
  // 22 cm above deck. Exclude the stonework and balustrade behind them.
  const flags=new Int16Array(p.count)
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld)
   const x=point.x+35,z=point.z+11.8
   const u=(x+.019*z)/1.000361,v=(z-.019*x)/1.000361
   if(Math.abs(Math.abs(v)-6.59)<.11){
    const pin=Math.round(u/4)
    if(Math.abs(pin*4-u)<.12&&point.y>=deck(4*pin-35)-.012)
     flags[i]=1+(v>0?63:0)+pin+31
   }else if(Math.abs(Math.abs(v)-11.88)<.35){
    const lamp=Math.round(u*7/125+6.5),centre=(lamp-6.5)*125/7
    if(lamp>=0&&lamp<14&&Math.abs(u-centre)<1.14&&point.y>=deck(centre-35)+.21)
     flags[i]=127+(v>0?14:0)+lamp
   }
  }
  let kept=0
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],d=indices[i+2],id=flags[a]
   if(id&&flags[b]===id&&flags[d]===id){
    if(id===32)pins.push(a,b,d)
    if(id===133)lamps.push(a,b,d)
   }else{
    indices[kept++]=a;indices[kept++]=b;indices[kept++]=d
   }
  }
  if(kept)g.setIndex(new T.BufferAttribute(indices.subarray(0,kept),1))
  else obj.removeFromParent()
  function instance(kind:string,source:number[],centre:number){
   if(!source.length)return
   const set=posts.filter(o=>o.kind===kind),anchor=set[centre]
   const geometry=new T.BufferGeometry(),positions:number[]=[],normals:number[]=[],colors:number[]=[]
   const ids=new Map<number,number>()
   geometry.setIndex(source.map(i=>{
    if(!ids.has(i)){
     ids.set(i,ids.size)
     point.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld)
     positions.push(point.x-anchor.x,point.y-deck(anchor.x),point.z-anchor.z)
     normals.push(n.getX(i),n.getY(i),n.getZ(i))
     if(c)colors.push(c.getX(i),c.getY(i),c.getZ(i))
    }
    return ids.get(i)!
   }))
   geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   if(c)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   const mesh=new T.InstancedMesh(geometry,obj.material,set.length)
   mesh.name=kind+(c?'/iron':'/bulbs')
   iron.add(mesh)
   batches.push({mesh,kind,glass:!c})
  }
  instance('bridgePin',pins,31)
  instance('bridgeLamp',lamps,6)
 }
 const falling=new FallingInstances(),rest=new T.Matrix4()
 let initial=true
 return (damage:Breakaways)=>{
  if(initial||falling.changed(damage)){
   initial=false
   falling.rebuild(damage)
   for(const {mesh,kind,glass} of batches){
    let i=0
    for(const post of posts){
     if(post.kind!==kind)continue
     const {x,z}=post,hit=damage.get(kind,x,z)
     if(hit&&glass)continue
     rest.makeTranslation(x,deck(x),z)
     mesh.setMatrixAt(i,rest)
     if(hit)falling.attach(mesh,i,hit,rest)
     i++
    }
    mesh.count=i
    mesh.instanceMatrix.needsUpdate=true
    mesh.computeBoundingSphere()
   }
  }
  falling.animate(damage)
 }
}

import {fallMatrix} from './fallen'
import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {labels,sites} from '../world/roadNames.json'
import type {TileWorld} from '../world/tiles'
import {neighbourhood} from '../game/locality'

// Each street name takes one tile. Repeated signs reuse the same paint,
// including on the back of the case for reverse runs.
const cols=10,rows=Math.ceil(labels.length/cols),width=200,height=54
function enamel(){
 const canvas=document.createElement('canvas')
 canvas.width=width*cols;canvas.height=height*rows
 const g=canvas.getContext('2d')!
 g.fillStyle='#1f2831';g.fillRect(0,0,canvas.width,canvas.height)
 g.textAlign='center'
 const district=labels.map(()=> '')
 for(const [x,z,,label] of sites){
  const area=neighbourhood(x,z)
  district[label]=district[label]&&district[label]!==area?'London':area
 }
 for(const [i,name] of labels.entries()){
  const x=i%cols*width,y=Math.floor(i/cols)*height
  g.fillStyle='#fffff8';g.fillRect(x+3,y+3,194,48)
  g.strokeStyle='#28313e';g.lineWidth=1;g.strokeRect(x+5.5,y+5.5,189,43)
  g.fillStyle='#111622'
  g.font='900 25px Arial'
  g.fillText(name.toUpperCase(),x+100,y+32,177)
  g.fillStyle='#ad1532';g.font='bold 11px Arial'
  g.fillText(district[i].toUpperCase(),x+100,y+45,168)
  g.fillStyle='#5f6973'
  for(const dx of [8,189])g.fillRect(x+dx,y+26,3,3)
 }
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace
 atlas.anisotropy=4
 return atlas
}
function build(scene:T.Scene){
 const pole=mergeGeometries([
  new T.CylinderGeometry(.047,.065,2.68,8).translate(0,1.34,0),
  new T.CylinderGeometry(.081,.113,.38,8).translate(0,.19,0),
  new T.CylinderGeometry(.084,.084,.065,8).translate(0,2.32,0),
  new T.BoxGeometry(2.29,.638,.094).translate(0,2.69,0)
 ])
 const slots=sites.length
 const posts=new T.InstancedMesh(pole,new T.MeshStandardMaterial({color:0x28353c,metalness:.48,roughness:.49}),slots)
 const geometry=new T.BufferGeometry()
 const attr=(n:number)=>new T.BufferAttribute(new Float32Array(8*slots*n),n).setUsage(T.DynamicDrawUsage)
 const position=attr(3),uv=attr(2)
 geometry.setAttribute('position',position);geometry.setAttribute('uv',uv)
 const indices=[]
 for(let i=0;i<slots*8;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
 geometry.setIndex(indices)
 const faces=new T.Mesh(geometry,new T.MeshBasicMaterial({map:enamel()}))
 posts.name='Street name posts';faces.name='Street name plates'
 posts.frustumCulled=faces.frustumCulled=false
 posts.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(posts,faces)
 let revision=-1
 const matrix=new T.Matrix4(),point=new T.Vector3(),visible:number[]=[]
 return (p:T.Vector3,world:TileWorld)=>{
  let count=0,dirty=false
  for(let i=0;i<slots;i++){
   const s=sites[i],dx=s[0]-p.x,dz=s[1]-p.z
   if(dx*dx+dz*dz>147*147||!world.readyAt({x:s[0],z:s[1]}))continue
   if(visible[count]!==i)dirty=true
   visible[count++]=i
  }
  if(!dirty&&posts.count===count&&!world.damage.size&&revision===world.damage.revision)return
  revision=world.damage.revision
  let falling=false
  posts.visible=faces.visible=count>0;posts.count=count
  let v=0
  for(let k=0;k<count;k++){
   const [x,z,angle,index,y]=sites[visible[k]]
   matrix.makeRotationY(angle).setPosition(x,y,z)
   const hit=world.damage.get('streetPlate',x,z)
   if(hit&&world.damage.time-hit.start<5.1)falling=true
   const pose=hit?fallMatrix(matrix,hit,world.damage.time):matrix
   posts.setMatrixAt(k,pose)
   for(const side of [1,-1]){
    for(const i of [0,1,3,2]){
     const left=i&1,up=i>>1,u=(left-.5)*2.26
     point.set(u*side,2.385+up*.61,.051*side).applyMatrix4(pose)
     position.setXYZ(v,point.x,point.y,point.z)
     uv.setXY(v++,(index%cols+.011+.978*left)/cols,1-(Math.floor(index/cols)+.96-.92*up)/rows)
    }
   }
  }
  for(const a of [position,uv,posts.instanceMatrix]){
   a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize*(a===posts.instanceMatrix?1:8));a.needsUpdate=true
  }
  geometry.setDrawRange(0,12*count)
  return falling
 }
}
export function roadPlates(scene:T.Scene,world:TileWorld){
 let refresh:ReturnType<typeof build>|undefined,x=Infinity,z=Infinity,revision=-1,moving=false
 return (p:T.Vector3)=>{
  if(!world.expanded||!moving&&revision===world.damage.revision&&Math.abs(p.x-x)+Math.abs(p.z-z)<9)return
  revision=world.damage.revision
  x=p.x;z=p.z
  refresh??=build(scene)
  moving=!!refresh(p,world)
 }
}

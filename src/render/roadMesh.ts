import * as T from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export type Point=[number,number,number]
const origin=new T.Matrix4(),up=new T.Vector3(0,1,0)
const white=new T.Color(1,1,1)

// One indexed mesh per finish. The optional grid is in metres, independent
// of any quantisation scale applied by the glTF exporter. Reset it for each
// source primitive to keep a dark gasket from merging into adjacent paint.
export class RoadMesh{
 private p:number[]=[]
 private n:number[]=[]
 private c:number[]=[]
 private indices:number[]=[]
 add(g:T.BufferGeometry,tint:number|T.Color=white,local=origin,grid=0){
  const {position,normal,color}=g.attributes
  const pt=new T.Vector3(),n=new T.Vector3(),normals=new T.Matrix3().getNormalMatrix(local)
  const col=typeof tint==='number'?new T.Color(tint):tint
  const first=this.p.length/3
  const cells=grid?new Map<number,number>():undefined
  const remap=cells?new Uint32Array(position.count):undefined
  for(let i=0;i<position.count;i++){
   pt.fromBufferAttribute(position,i).applyMatrix4(local)
   if(cells&&remap){
    const hash=Math.round(pt.x/grid)*4194304+Math.round(pt.y/grid)*2048+Math.round(pt.z/grid)
    const prev=cells.get(hash)
    if(prev!==undefined){remap[i]=prev;continue}
    cells.set(hash,remap[i]=this.p.length/3)
   }
   n.fromBufferAttribute(normal,i).applyNormalMatrix(normals)
   this.p.push(pt.x,pt.y,pt.z)
   this.n.push(n.x,n.y,n.z)
   if(color)this.c.push(col.r*color.getX(i),col.g*color.getY(i),col.b*color.getZ(i))
   else this.c.push(col.r,col.g,col.b)
  }
  const count=g.index?.count??position.count
  const at=(i:number)=>{
   const v=g.index?g.index.getX(i):i
   return remap?remap[v]:v+first
  }
  for(let j=0;j<count;j+=3){
   const a=at(j),b=at(j+1),c=at(j+2)
   if(a!==b&&b!==c&&a!==c)this.indices.push(a,b,c)
  }
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,r=0,rx=0,ry=0){
  const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
  this.add(g.rotateX(rx).rotateY(ry).translate(x,y,z),col)
 }
 line(path:Point[],r:number,col:number,n=6){
  for(let i=1;i<path.length;i++){
   const a=new T.Vector3(...path[i-1]),b=new T.Vector3(...path[i])
   const axis=b.clone().sub(a),mid=a.lerp(b,.5)
   const q=new T.Quaternion().setFromUnitVectors(up,axis.clone().normalize())
   this.add(new T.CylinderGeometry(r,r,axis.length()+r*.55,n,1,true)
    .applyQuaternion(q).translate(mid.x,mid.y,mid.z),col)
  }
 }
 // Each row is a station across the panel. Orient the normals toward the
 // requested outside, regardless of which half of the vehicle is being built.
 grid(rows:Point[][],out:Point,col=0xffffff){
  const g=new T.BufferGeometry(),points=rows.flat(),n=rows[0].length,index:number[]=[]
  const dir=new T.Vector3(...out)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){
   const k=(i-1)*n+j-1
   a.fromArray(points[k]);b.fromArray(points[k+1]).sub(a);c.fromArray(points[k+n]).sub(a)
   if(b.cross(c).dot(dir)>0)index.push(k,k+1,k+n,k+n,k+1,k+n+1)
   else index.push(k,k+n,k+1,k+1,k+n,k+n+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.setIndex(index)
  g.computeVertexNormals()
  this.add(g,col)
 }
 geometry(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  geo.setIndex(this.indices)
  return geo
 }
}

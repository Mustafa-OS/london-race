import * as T from 'three/webgpu'

export type Point3=[number,number,number]
export type Rect=[number,number,number,number]
export type Aperture=[number,number,number,number,number]
export type Surface=(u:number,v:number,depth:number)=>Point3
const pigment=new T.Color()
const unit:Rect=[0,0,1,1]

// One indexed mesh per finish. Each uninterrupted patch shares its
// normals, alongside UVs and the occlusion baked into the vertex colours.
export class Skin{
 private xyz:number[]=[]
 private uv:number[]=[]
 private rgb:number[]=[]
 private faces:number[]=[]
 constructor(private finish:T.Material){}
 grid(n:number,m:number,colour:number,at:(u:number,v:number,i:number,j:number)=>Point3,
      uv:Rect=unit,shade?:(u:number,v:number,i:number,j:number)=>number,warp?:(i:number,j:number)=>[number,number]){
  const base=this.xyz.length/3
  pigment.setHex(colour)
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,[x,y,z]=at(u,v,i,j),ao=shade?shade(u,v,i,j):1
   this.xyz.push(x,y,z)
   this.rgb.push(ao*pigment.r,ao*pigment.g,ao*pigment.b)
   if(warp){
    const [s,t]=warp(i,j)
    this.uv.push(s,t)
   }else this.uv.push(uv[0]+u*(uv[2]-uv[0]),uv[1]+v*(uv[3]-uv[1]))
   if(i<n&&j<m){
    const a=base+j*(n+1)+i,b=a+n+1
    this.faces.push(a,a+1,b,a+1,b+1,b)
   }
  }
 }
 tint(shade:(x:number,y:number,z:number)=>number,red=1,green=1,blue=1){
  for(let i=0;i<this.xyz.length;i+=3){
   const amount=shade(this.xyz[i],this.xyz[i+1],this.xyz[i+2])
   this.rgb[i]*=amount*red
   this.rgb[i+1]*=amount*green
   this.rgb[i+2]*=amount*blue
  }
 }
 sheet(colour:number,a:Point3,b:Point3,c:Point3,d:Point3,uv:Rect=unit,lo=1,hi=lo){
  this.grid(1,1,colour,(u,v)=>v?u?c:d:u?b:a,uv,(_,v)=>v?hi:lo)
 }
 box(colour:number,x:number,y:number,z:number,w:number,h:number,d:number,lo=1,hi=lo){
  const a=x-.5*w,b=x+.5*w,c=y-.5*h,e=y+.5*h,f=z-.5*d,g=z+.5*d
  const A:Point3=[a,c,f],B:Point3=[b,c,f],C:Point3=[b,e,f],D:Point3=[a,e,f]
  const E:Point3=[a,c,g],F:Point3=[b,c,g],G:Point3=[b,e,g],H:Point3=[a,e,g]
  this.sheet(colour,B,A,D,C,unit,lo,hi); this.sheet(colour,E,F,G,H,unit,lo,hi)
  this.sheet(colour,A,E,H,D,unit,lo,hi); this.sheet(colour,F,B,C,G,unit,lo,hi)
  this.sheet(colour,D,H,G,C,unit,hi); this.sheet(colour,A,B,F,E,unit,lo)
 }
 // A continuous tube along a centreline, including the elbows. The
 // supplied axis is normal to its plane and keeps the rings aligned.
 pipe(colour:number,r:number,points:Point3[],up:Point3,n=10){
  const a=new T.Vector3(...up)
  const rings=points.map((c,i)=>{
   const before=points[Math.max(i-1,0)],after=points[Math.min(i+1,points.length-1)]
   const t=new T.Vector3(...after).sub(new T.Vector3(...before)).normalize()
   const b=new T.Vector3().crossVectors(t,a).normalize()
   return {c,b,a:new T.Vector3().crossVectors(b,t)}
  })
  this.grid(n,points.length-1,colour,(u,_,i,j)=>{
   const theta=u*Math.PI*2,x=Math.cos(theta)*r,y=Math.sin(theta)*r,{c,b,a}=rings[j]
   return [c[0]+a.x*x+b.x*y,c[1]+a.y*x+b.y*y,c[2]+a.z*x+b.z*y]
  })
 }
 rod(colour:number,r:number,a:Point3,b:Point3,n=10,cap=false){
  const axis:Point3=a[0]===b[0]?[1,0,0]:[0,0,1]
  if(a[1]===b[1]&&a[2]!==b[2]){axis[0]=0;axis[1]=1;axis[2]=0}
  this.pipe(colour,r,[a,b],axis,n)
  if(!cap)return
  const i=this.xyz.length/3-2*(n+1),j=i+n+1
  for(let k=1;k<n;k++)this.faces.push(i,i+k+1,i+k,j,j+k,j+k+1)
 }
 // Rectangular surround with a real rounded opening. Matching rings
 // can step across the depth of the skin to form bevels and seals.
 ring(colour:number,map:Surface,outer:Aperture,inner:Aperture,start:number,end=start,lo=1,hi=lo,n=5){
  this.grid(4*(n+1),1,colour,(_,v,i)=>{
   const [x,y,w,h,r]=v?inner:outer
   const k=Math.floor(i/(n+1))%4,a=(k+i%(n+1)/n)*Math.PI*.5
   return map(x+(k===0||k===3?1:-1)*(w*.5-r)+Math.cos(a)*r,
    y+(k<2?1:-1)*(h*.5-r)+Math.sin(a)*r,v?end:start)
  },unit,(_,v)=>v?hi:lo)
 }
 append(root:T.Group,name:string){
  if(!this.xyz.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.faces)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,this.finish)
  mesh.name=name
  root.add(mesh)
  this.xyz=[];this.rgb=[];this.uv=[];this.faces=[]
 }
}

// The collision grid smooths the terrain for tyres at speed. At walking
// distance use the actual paving and kerb triangles, including grade changes.
// The index points into the original GLB buffers and dies with its near mesh.
const n=64,unit=n/250
export type Pavement={positions:Float32Array,index:Uint32Array,colors:Uint8Array,addresses:Uint32Array,grass:boolean,railings?:Float32Array}
export type Sample={y:number,finish:number,slopeX:number,slopeZ:number}
const bin=(coordinate:number)=>Math.max(0,Math.min(n-1,Math.floor(coordinate*unit)))

export function paving(positions:Float32Array,index:Uint32Array,colors:Uint8Array):Pavement{
 const counts=new Uint32Array(n*n+1)
 const faces:number[]=[]
 let grass=false
 for(let k=0;k<index.length;k+=3){
  const slot=colors[index[k]*4+3]
  if(!(slot>=11&&slot<=16||slot>=28&&slot<=31||slot===10||slot===24))continue
  const a=index[k]*3,b=index[k+1]*3,c=index[k+2]*3
  const x=positions[a],z=positions[a+2]
  const u=positions[b],v=positions[b+2],s=positions[c],t=positions[c+2]
  if(Math.abs((u-x)*(t-z)-(s-x)*(v-z))<1e-8)continue
  if(slot===16)grass=true
  const left=bin(Math.min(x,u,s)),right=bin(Math.max(x,u,s))
  const top=bin(Math.min(z,v,t)),bottom=bin(Math.max(z,v,t))
  for(let row=top;row<=bottom;row++){
   for(let j=row*n+left;j<=row*n+right;j++){
    counts[j]++
    faces.push(j,k)
   }
  }
 }
 const addresses=new Uint32Array(n*n+1+faces.length/2)
 let p=counts.length
 for(let j=0;j<counts.length;j++){
  addresses[j]=p
  p+=counts[j]
  counts[j]=addresses[j]
 }
 for(let j=0;j<faces.length;j+=2)addresses[counts[faces[j]]++]=faces[j+1]
 return {positions,index,colors,addresses,grass}
}

export function underfoot({positions:g,index,colors,addresses}:Pavement,x:number,z:number,y?:number):Sample|undefined{
 const cell=bin(x)+n*bin(z)
 let best=Infinity,found:Sample|undefined
 for(let j=addresses[cell];j<addresses[cell+1];j++){
  const k=addresses[j]
  const a=index[k]*3,b=index[k+1]*3,c=index[k+2]*3
  const ax=g[a],az=g[a+2],ay=g[a+1],ux=g[b]-ax,uz=g[b+2]-az,vx=g[c]-ax,vz=g[c+2]-az
  const det=ux*vz-uz*vx
  const s=((x-ax)*vz-(z-az)*vx)/det
  if(s<-.000002||s>1.000002)continue
  const t=((z-az)*ux-(x-ax)*uz)/det
  if(t<-.000002||s+t>1.000002)continue
  const uy=g[b+1]-ay,vy=g[c+1]-ay
  const height=ay+uy*s+vy*t
  // Default to the uppermost surface. A prior elevation selects underpasses.
  const error=y===undefined?-height:Math.abs(y-height)
  if(error>=best)continue
  const slopeX=(uy*vz-vy*uz)/det,slopeZ=(vy*ux-uy*vx)/det
  if(Math.max(Math.abs(slopeX),Math.abs(slopeZ))>1.27)continue
  found={y:height,finish:colors[index[k]*4+3],slopeX,slopeZ}
  best=error
 }
 return found
}

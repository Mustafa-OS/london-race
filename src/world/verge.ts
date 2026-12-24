import type {Point} from './tiles'

// Share an exact index of the race line between parked cars and spectators.
// Keep segment end caps at bends so pedestrians cannot cut corners.
export function verge(course:Point[]){
 type Edge={x:number,z:number,u:number,v:number,inverse:number}
 const tiles=new Map<number,Edge[]>()
 const cell=(x:number)=>Math.floor(x/16)
 for(let i=1;i<course.length;i++){
  const [x,z]=course[i-1],[a,b]=course[i],u=a-x,v=b-z
  const edge={x,z,u,v,inverse:1/(u*u+v*v||1)}
  for(let j=cell(Math.min(x,a)-16);j<=cell(Math.max(x,a)+16);j++)
   for(let k=cell(Math.min(z,b)-16);k<=cell(Math.max(z,b)+16);k++){
    const id=j*65536+k
    let bin=tiles.get(id)
    if(!bin)tiles.set(id,bin=[])
    bin.push(edge)
   }
 }
 return (x:number,z:number)=>{
  const edges=tiles.get(cell(x)*65536+cell(z))
  let d=Infinity
  if(edges)for(const e of edges){
   const dx=e.x-x,dz=e.z-z
   const t=Math.min(1,Math.max(0,-(dx*e.u+dz*e.v)*e.inverse))
   d=Math.min(d,(dx+t*e.u)**2+(dz+t*e.v)**2)
  }
  return d
 }
}
export type Margin=ReturnType<typeof verge>

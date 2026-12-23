import data from './crossings.json'

// Shared with pipeline/crossings.py and the Blender export. Positive r is the
// right-hand side of the span when travelling from its first survey station.
export const crossings=data.map(row=>{
 const {x,z,u,v,w,heights}=row
 const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
 function height(s:number){
  const f=Math.max(0,Math.min(length,s))*.05,i=Math.floor(f)
  return heights[i]+(heights[i+1]-heights[i])*(f-i)
 }
 return {...row,length,dx,dz,height,
  west:Math.min(x,u)-w-7,east:Math.max(x,u)+w+7,north:Math.min(z,v)-w-7,south:Math.max(z,v)+w+7,
  along:(a:number,b:number)=>(a-x)*dx+(b-z)*dz,
  across:(a:number,b:number)=>(b-z)*dx-(a-x)*dz}
})

export function onCrossing(x:number,z:number){
 if(x< -130||x>2380||z< -1210||z> -500)return
 for(const c of crossings){
  if(x<c.west||x>c.east||z<c.north||z>c.south)continue
  const s=c.along(x,z)
  if(s<0||s>c.length)continue
  const r=Math.abs(c.across(x,z))
  if(r>c.w||!c.carriage&&r<21.95)continue
  const walk=r>c.carriage||!c.carriage
  return {y:c.height(s)+(walk?.145:0),kind:walk?3:1}
 }
}

// Clearance from a caisson, in horizontal metres, for hulls and ferry lanes.
export function pierDistance(x:number,z:number){
 let d=Infinity
 for(const c of crossings){
  if(x<c.west-38||x>c.east+38||z<c.north-38||z>c.south+38)continue
  const s=c.along(x,z),r=Math.max(0,Math.abs(c.across(x,z))-c.w-1)
  for(const t of c.piers)d=Math.min(d,Math.hypot(s-t,r)-3.2)
 }
 return d
}

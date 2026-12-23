// Keep iteration order within a cell. At a crossing, ties must resolve the same way
// as in the full collision list. Do not mistake a tunnel for its overlying street.
type Roads=number[][]
const slots=10,step=250/slots
const slot=(local:number)=>Math.min(slots-1,Math.max(0,Math.floor(local/step)))
const indexes=new WeakMap<Roads,Roads[]>()
export function atRoads(x:number,z:number,roads:Roads){
 const ox=Math.floor(x/250)*250,oz=Math.floor(z/250)*250
 let index=indexes.get(roads)
 if(!index){
  index=Array.from({length:slots*slots},()=>[])
  for(const r of roads){
   const [a,b,u,v,radius]=r
   const l=slot(Math.min(a,u)-radius-ox),h=slot(Math.max(a,u)+radius-ox)
   const n=slot(Math.min(b,v)-radius-oz),s=slot(Math.max(b,v)+radius-oz)
   for(let j=n;j<=s;j++)for(let i=l;i<=h;i++)index[i+j*slots].push(r)
  }
  indexes.set(roads,index)
 }
 return index[slot(x-ox)+slot(z-oz)*slots]
}

type Ring=[number,number][]
const bounds=new WeakMap<Ring[],{l:number,n:number,h:number,s:number,p:Ring}[]>()
// Many queries share a tile and come from the same camera ray. Reject
// distant walls before doing an exact point-in-polygon and edge distance.
export function wallBounds(walls:Ring[]){
 let list=bounds.get(walls)
 if(!list){
  list=walls.map(p=>{
   let l=Infinity,n=Infinity,h=-Infinity,s=-Infinity
   for(const [x,z] of p){
    l=Math.min(x,l);n=Math.min(z,n);h=Math.max(x,h);s=Math.max(z,s)
   }
   return {l,n,h,s,p}
  })
  bounds.set(walls,list)
 }
 return list
}

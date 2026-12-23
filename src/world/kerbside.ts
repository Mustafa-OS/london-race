import type {TileWorld} from './tiles'

// Club cars may occupy a kerb lane, never the centre of a road or a crossing.
// Collect nearby centrelines once, including those across a tile boundary.
export function kerbside(w:TileWorld,cx:number,cz:number){
 const roads:number[][]=[]
 for(let i=Math.floor((cx-46)/250);i<=Math.floor((cx+46)/250);i++){
  for(let j=Math.floor((cz-46)/250);j<=Math.floor((cz+46)/250);j++){
   for(const r of w.loaded.get(i+'_'+j)?.roads??[]){
    if((r[5]!==0&&r[5]!==1)||Math.min(r[0],r[2])>cx+46||Math.max(r[0],r[2])<cx-46||
     Math.min(r[1],r[3])>cz+46||Math.max(r[1],r[3])<cz-46)continue
    roads.push(r)
   }
  }
 }
 return (x:number,y:number,z:number)=>{
  for(const [a,b,u,v,width,,start,end] of roads){
   const dx=u-a,dz=v-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   if(Math.abs(start+(end-start)*t-y)>2.24)continue
   const limit=Math.max(3.23,width-1.61)
   if((x-a-t*dx)**2+(z-b-t*dz)**2<limit*limit)return false
  }
  return true
 }
}

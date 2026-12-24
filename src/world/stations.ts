import portals from './portals.json'
import survey from './undergroundSigns.json'
import type {Point} from './tiles'

export const entrances=portals.map(row=>{
 const [name,x,z,angle,type]=row as [string,number,number,number,'wall'|'arcade'|'steps']
 const c=Math.cos(angle),s=Math.sin(angle)
 const at=(u:number,v:number):Point=>[x+c*u+s*v,z-s*u+c*v]
 return {pt:[x,z] as Point,name,angle,type,at,exit:at(0,2.52)}
})
export type Entrance=typeof entrances[number]
export const exitFor=(name:string)=>entrances.find(e=>e.name===name)!

// Street furniture only. Keep the collision footprint of the twenty original
// station buildings separate from map pins and signs at secondary entrances.
export const stationNames=survey.names
export const streetSigns=survey.sites.map(([x,z,angle,index,a,b,metres])=>({
 x,z,angle,index,metres,target:[a,b] as Point,name:stationNames[index].name
}))
export const signedEntrances:{name:string,pt:Point}[]=entrances.map(({name,pt})=>({name,pt}))
for(const {name,target,metres} of streetSigns){
 if(metres||entrances.some(e=>Math.hypot(e.pt[0]-target[0],e.pt[1]-target[1])<2))continue
 signedEntrances.push({name,pt:target})
}

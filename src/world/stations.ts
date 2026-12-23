import portals from './portals.json'
import type {Point} from './tiles'

export const entrances=portals.map(row=>{
 const [name,x,z,angle,type]=row as [string,number,number,number,'wall'|'arcade'|'steps']
 const c=Math.cos(angle),s=Math.sin(angle)
 const at=(u:number,v:number):Point=>[x+c*u+s*v,z-s*u+c*v]
 return {pt:[x,z] as Point,name,angle,type,at,exit:at(0,2.52)}
})
export type Entrance=typeof entrances[number]
export const exitFor=(name:string)=>entrances.find(e=>e.name===name)!

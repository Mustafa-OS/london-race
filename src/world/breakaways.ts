// An address survives collision-tile eviction and renderer LOD changes.
export interface Fixture {kind:string,x:number,z:number}
export interface Fall extends Fixture {dx:number,dz:number,start:number,speed:number}
const loose=new Set(['lamp','streetPlate','bridgeLamp','bridgePin','postbox','bin','bollard','planter','bench','cafe',
 'works','twenty','thirty','oneway','noentry','signal','stop'])
export function breakable(kind:string,x:number,z:number):Fixture|undefined{
 return loose.has(kind)?{kind,x,z}:undefined
}
export const address=(kind:string,x:number,z:number)=>kind+'@'+x+','+z
export class Breakaways{
 private falls=new Map<string,Fall>()
 revision=0
 time=0
 keys(){return [...this.falls.keys()]}
 get size(){return this.falls.size}
 get(kind:string,x:number,z:number){
  if(this.falls.size)return this.falls.get(address(kind,x,z))
 }
 strike(prop:Fixture,dx:number,dz:number,speed:number){
  const {kind,x,z}=prop
  if(!loose.has(kind)||this.get(kind,x,z))return false
  this.falls.set(address(kind,x,z),{kind,x,z,dx,dz,speed,start:this.time})
  this.revision++
  return true
 }
 reset(){
  if(this.falls.size)this.revision++
  this.falls.clear()
  this.time=0
 }
}

// Use exactly the same points for the bridge model and the solid grid.
export function bridgePosts(){
 const posts:Fixture[]=[]
 for(const sign of [-1,1]){
  for(let u=-124;u<=124;u+=4){
   const v=6.59*sign
   posts.push({kind:'bridgePin',x:-35+u*Math.cos(.019)-v*Math.sin(.019),z:-11.8+v*Math.cos(.019)+u*Math.sin(.019)})
  }
  for(let j=0;j<14;j++){
   const u=(j-6.5)*125/7,v=sign*11.88
   posts.push({kind:'bridgeLamp',x:-35+u-.019*v,z:-11.8+v+.019*u})
  }
 }
 return posts
}
export const posts=bridgePosts()

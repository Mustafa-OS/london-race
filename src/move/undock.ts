import {Vector3} from 'three/webgpu'
import type {WalkSpace} from './onFoot'
import type {TileWorld} from '../world/tiles'
import type {Parked} from '../world/parking'

// Wheel a newly hired bike away from its lock. A few racks face a wall,
// rail or play-area edge, so look along the kerb before mounting there.
// An already ridden bike always retains the exact position it was left in.
export function undock(row:Parked,w:TileWorld,space:WalkSpace){
 const {position:p,id}=row,away=row.angle+Math.PI
 function room(x:number,y:number,z:number,a:number,locked=false){
  const u=-Math.sin(a),v=-Math.cos(a)
  for(let j=-5;j<=15;j++){
   const d=.12*j,px=x+d*u,pz=z+d*v
   // A narrow front wheel passes between the posts on the way out.
   if((!locked||d>=.48)&&space.blocked(px,y+.106,pz,.246,1.671,id))return false
   if(d>=0&&d<1.31&&w.solid(px,pz,.405))return false
   if(j%3===0){
    const floor=space.floor(px,pz,y)
    if(floor===undefined||Math.abs(floor-y)>.46)return false
   }
  }
  return true
 }
 if(room(p.x,p.y,p.z,away,true))return {position:p,angle:away}
 // A rider can first turn a front wheel out of a rack, then roll clear.
 for(const r of [0,.48,.94,1.35,1.77]){
  for(const side of (r?[0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,8]:[0])){
   const theta=away+side*Math.PI/8
   const x=p.x-r*Math.sin(theta),z=p.z-r*Math.cos(theta)
   const y=space.floor(x,z,p.y)
   if(y===undefined||Math.abs(y-p.y)>.448)continue
   let path=true
   for(let j=.41;j<r;j+=.21){
    if(space.blocked(p.x-j*Math.sin(theta),p.y+.16,p.z-j*Math.cos(theta),.136,1.15,id)){
     path=false;break
    }
   }
   if(!path)continue
   for(const turn of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,7,-7,8]){
    const a=away+turn*Math.PI/8
    const rearX=x+Math.sin(a)*.586,rearZ=z+Math.cos(a)*.586
    if(space.blocked(rearX,y+.11,rearZ,.18,1.1,id)||space.floor(rearX,rearZ,y)===undefined)continue
    if(room(x,y,z,a))return {position:new Vector3(x,y,z),angle:a}
   }
  }
 }
 return {position:p,angle:away}
}

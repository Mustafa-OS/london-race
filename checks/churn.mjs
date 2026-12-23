// Replay observed turn radii and velocities against tile residency policy.
import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const label=process.argv[2]
assert.match(label,/^[a-zA-Z0-9-]+$/)
const {frames}=JSON.parse(readFileSync('checks/out/'+label+'/profile.json'))
const {tiles}=JSON.parse(readFileSync('public/tiles/index.json'))
const entries=tiles.map(id=>{
 const [x,z]=id.split('_').map(Number)
 const sizes=[0,...['far','mid','near'].map(level=>statSync('public/tiles/'+id+'/'+level+'.glb').size)]
 return {x:x*250+125,z:z*250+125,sizes}
})
function report(linger){
 const previous=new Uint8Array(entries.length),counts=[0,0,0,0]
 let atX=Infinity,atZ=Infinity,read=0,peak=0,active=0,held=0,samples=0
 for(let n=2;n<frames.length;n++){
  const [,,,x,z]=frames[n]
  if(Math.hypot(atX-x,atZ-z)<30)continue
  atX=x;atZ=z
  const [,,,,lastZ]=frames[n-1]
  const vx=60*(x-frames[n-1][3]),vz=60*(z-lastZ)
  for(let i=0;i<entries.length;i++){
   const t=entries[i],dx=t.x-x,dz=t.z-z
   const distance=Math.hypot(dx,dz)
   const d=distance-6*Math.max(0,Math.min(39,(dx*vx+dz*vz)/(distance||1)))
   const last=previous[i]
   const next=d<500+(last===3?linger:0)?3:d<1500+(last>=2?linger:0)?2:d<2580+(last?linger:0)?1:0
   if(last===next)continue
   counts[next]++
   previous[i]=next
   read+=t.sizes[next]
   active+=t.sizes[next]-t.sizes[last]
  }
  peak=Math.max(peak,active);held+=active;samples++
 }
 console.log(linger,{counts,MB:Math.round(read/1e6),peak:Math.round(peak/1e6),mean:Math.round(held/(samples*1e6))})
}
for(const metres of [0,20,40,60,90,120,180])report(metres)

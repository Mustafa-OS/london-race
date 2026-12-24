import * as T from 'three/webgpu'
import type {Car} from '../move/car'

// A short shower at the contact point, in world space. Keep the tracks
// of the individual sparks continuous even as the chase camera turns.
export function contactSparks(scene:T.Scene,c:Car){
 const count=52
 const geometry=new T.BufferGeometry()
 const points=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
 const colours=new T.BufferAttribute(new Float32Array(count*8),4).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',points);geometry.setAttribute('color',colours)
 const mat=new T.LineBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending})
 const lines=new T.LineSegments(geometry,mat)
 lines.name='Metal sparks';lines.frustumCulled=false;lines.visible=false
 scene.add(lines)
 const sparks=Array.from({length:count},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,span:0}))
 let id=0,seed=28345
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 return (dt:number,active:boolean)=>{
  const impact=c.impact
  if(!active){
   if(lines.visible)for(const p of sparks)p.life=0
   lines.visible=false;id=impact.id
   return
  }
  const h=Math.min(dt,.065)
  if(impact.id!==id){
   id=impact.id
   if(impact.strength>.32&&performance.now()-impact.time<200){
    const s=Math.sin(c.angle),f=Math.cos(c.angle)
    const side=impact.source==='wall'?impact.side:-impact.side
    const front=impact.forward
    const w=(c.radius+.09)*side,l=(c.reach+c.radius)*front
    const strength=impact.strength
    for(let i=0;i<count*strength;i++){
     const p=sparks[i]
     const width=w+(rand()-.5)*.32
     p.x=c.position.x+f*width-s*l
     p.z=c.position.z-s*width-f*l
     p.y=.19+.29*rand()
     const sideways=rand()*19-9.5
     const back=front*(1.8+rand()*9)*strength-c.speed*(.38+rand()*.29)
     p.vx=f*sideways+s*back;p.vz=-s*sideways+f*back
     p.vy=rand()*4.5-1.8
     p.life=p.span=.17+rand()*.29
    }
   }
  }
  let n=0
  for(const p of sparks){
   if(p.life<=0)continue
   p.life-=h;p.vy-=9.81*h
   p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h
   if(p.y<.03){p.y=.03;p.vy=-.47*p.vy;p.vx*=.68;p.vz*=.68}
   const floor=c.world.surface(p.x,p.z,c.position.y,true).y
   const t=Math.max(0,p.life/p.span),tail=.008+.019*t
   points.setXYZ(2*n,p.x,p.y+floor,p.z)
   points.setXYZ(2*n+1,p.x-tail*p.vx,Math.max(.02,p.y-tail*p.vy)+floor,p.z-tail*p.vz)
   colours.setXYZW(2*n,6,1.1+2.4*t,.31*t,t)
   colours.setXYZW(2*n+1,3,.26,.02,0)
   n++
  }
  lines.visible=n>0
  if(n){
   geometry.setDrawRange(0,2*n)
   points.needsUpdate=colours.needsUpdate=true
  }
 }
}

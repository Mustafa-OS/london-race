// Oriented footprint with rounded bumper corners. The normal points
// from the opponent towards the player. Reject overpasses before testing.
type Body={x:number,y:number,z:number,angle:number,w:number,l:number,speed:number,slip?:number}
export function overlap(a:Body,b:Body){
 const x=a.x-b.x,z=a.z-b.z
 if(x*x+z*z>32||Math.abs(a.y-b.y)>1.3)return
 const ac=Math.cos(a.angle),as=Math.sin(a.angle),bc=Math.cos(b.angle),bs=Math.sin(b.angle)
 let depth=Infinity,nx=0,nz=0
 const r=.24
 const axis=(u:number,v:number)=>{
  const d=u*x+v*z
  const size=(a.w-r)*Math.abs(u*ac-v*as)+(a.l-r)*Math.abs(u*as+v*ac)+
   (b.w-r)*Math.abs(u*bc-v*bs)+(b.l-r)*Math.abs(u*bs+v*bc)+2*r
  const gap=size-Math.abs(d)
  if(gap<=0)return false
  if(gap<depth){depth=gap;nx=d<0?-u:u;nz=d<0?-v:v}
  return true
 }
 if(!axis(ac,-as)||!axis(as,ac)||!axis(bc,-bs)||!axis(bs,bc))return
 // Test the closest pair of corner arcs for diagonal glances.
 if(depth<.5){
  const sign=(v:number)=>v>=0?1:-1
  const aw=(a.w-r)*sign(x*ac-z*as),al=(a.l-r)*sign(x*as+z*ac)
  const bw=(b.w-r)*sign(x*bc-z*bs),bl=(b.l-r)*sign(x*bs+z*bc)
  const dx=x-aw*ac-al*as-bw*bc-bl*bs,dz=z+aw*as-al*ac+bw*bs-bl*bc
  const d=Math.hypot(dx,dz)
  if(d>.001&&!axis(dx/d,dz/d))return
 }
 const forwardA=-nx*as-nz*ac,forwardB=-nx*bs-nz*bc
 const approach=(v:Body)=>-v.speed*(nx*Math.sin(v.angle+(v.slip??0))+nz*Math.cos(v.angle+(v.slip??0)))
 const closing=Math.max(0,approach(b)-approach(a))
 // Slight inelastic rebound and a scrub penalty when rubbing doors.
 const push=closing*.61
 const drag=Math.min(3.4,closing*.17)*(1-Math.abs(forwardA))
 const playerSpeed=Math.max(-7,Math.min(30,a.speed+push*forwardA-Math.sign(a.speed)*drag))
 const rivalSpeed=Math.max(0,Math.min(30,b.speed-push*forwardB-drag))
 return {depth,nx,nz,closing,forward:-forwardA,playerSpeed,rivalSpeed,side:nx*ac-nz*as}
}

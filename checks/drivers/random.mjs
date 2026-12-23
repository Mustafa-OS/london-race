// The browser and the offline reproduction use identical input and start-point sequences.
export function randomDrive(c,nodes){
 let seed=20261223,steer=0,left=0,reverse=0,x=0,z=0,stuck=0,ticks=0,lastY=0
 const rand=()=>{seed=1664525*seed+1013904223>>>0;return seed/4294967296}
 const metrics={ticks:0,metres:0,reversals:0,resets:0,falls:0,maxSpeed:0,maxHeightChange:0}
 function next(i){
  ticks=stuck=reverse=left=0
  const mode=['hatch','sport','bike','electric','taxi'][i%5]
  const minX=-3770+((i*7)%12)*590
  const candidates=nodes.filter(([x])=>x>=minX&&x<minX+590)
  const [a,b]=candidates[Math.floor(rand()*candidates.length)]
  return {a,b,mode,angle:rand()*Math.PI*2}
 }
 function input(){
  if(!Number.isFinite(c.position.length())||c.position.y< -15)throw Error('bad coordinate')
  if(ticks)metrics.maxHeightChange=Math.max(metrics.maxHeightChange,Math.abs(c.position.y-lastY))
  lastY=c.position.y
  if(ticks%180===0){
   if(ticks&&Math.hypot(x-c.position.x,z-c.position.z)<2){
    reverse=80;metrics.reversals++;stuck++
    steer=rand()>.5?1:-1
    if(stuck>=4){c.reset();stuck=0;metrics.resets++}
   }else stuck=0
   x=c.position.x;z=c.position.z
  }
  if(--left<=0){
   left=20+Math.floor(rand()*130)
   steer=(rand()-.5)*(rand()>.75?1.5:.21)
  }
  metrics.metres+=Math.abs(c.speed)/60
  metrics.maxSpeed=Math.max(metrics.maxSpeed,Math.abs(c.speed))
  ticks++;metrics.ticks++
  if(reverse>0){reverse--;return {throttle:0,brake:1,steer:-steer,handbrake:false}}
  return {throttle:1,brake:0,steer,handbrake:false}
 }
 return {next,input,metrics,get count(){return ticks}}
}

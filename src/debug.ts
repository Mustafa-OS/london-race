import type {WebGPURenderer} from 'three/webgpu'
export const game={ready:false,backend:'',adapter:'',aspect:0,benchmark:async()=>[] as number[]}
Object.assign(window,{__game:game})
// Wait for completed GPU work per frame so display refresh doesn't cap the throughput test.
export function run(r:WebGPURenderer,draw:(dt:number)=>void){
 let last=performance.now(),testing=false
 function tick(){
  const now=performance.now()
  if(!testing)draw((now-last)/1000)
  last=now
  requestAnimationFrame(tick)
 }
 tick()
 game.benchmark=async()=>{
  testing=true
  const queue=(r.backend as any).device.queue
  const frames:number[]=[],pending:Promise<void>[]=[]
  let t=performance.now(),start=t
  try{
   while(t-start<5000){
    draw((frames.at(-1)??8)/1000)
    pending.push(queue.onSubmittedWorkDone())
    if(pending.length<3)continue
    await pending.shift()
    const now=performance.now()
    if(t-start>1000)frames.push(now-t)
    t=now
   }
  }finally{await Promise.all(pending);testing=false}
  return frames
 }
}

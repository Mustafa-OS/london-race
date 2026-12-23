import {RenderTarget,SRGBColorSpace,WebGPURenderer,MeshBasicNodeMaterial,QuadMesh} from 'three/webgpu'
export const game={ready:false,backend:'',adapter:'',aspect:0,benchmark:async()=>[] as number[]}
Object.assign(window,{__game:game})
// Wait for completed GPU work per frame so display refresh doesn't cap the throughput test.
export function run(r:WebGPURenderer,draw:(dt:number,driveAt?:number)=>void){
 let display:QuadMesh|undefined
 let last=performance.now(),testing=false
 function tick(){
  const now=performance.now()
  if(!testing)draw((now-last)/1000)
  else if(display){
   const output=r.getOutputRenderTarget()
   r.setOutputRenderTarget(null)
   r.setRenderTarget(null)
   display.render(r)
   r.setOutputRenderTarget(output)
   r.setRenderTarget(null)
  }
  last=now
  requestAnimationFrame(tick)
 }
 tick()
 game.benchmark=async()=>{
  testing=true
  // Keep the full-size final colour pass running independently of the Windows compositor.
  const target=new RenderTarget(r.domElement.width,r.domElement.height,{colorSpace:SRGBColorSpace})
  const copy=new MeshBasicNodeMaterial({map:target.texture,toneMapped:false})
  display=new QuadMesh(copy)
  r.setOutputRenderTarget(target)
  const queue=(r.backend as any).device.queue
  const frames:number[]=[],pending:Promise<void>[]=[]
  // Each post-processing pass is cached for one Three frame. Explicitly step
  // each offline draw too, otherwise the benchmark times copies of a cached scene.
  r.frameAutoUpdate=false
  let t=performance.now(),start=t
  try{
   while(t-start<50000){
    r.updateFrame()
    draw((frames.at(-1)??8)/1000,(t-start)/1000)
    pending.push(queue.onSubmittedWorkDone())
    if(pending.length<3)continue
    await pending.shift()
    r.setRenderTarget(null)
    const now=performance.now()
    if(t-start>5000)frames.push(now-t)
    t=now
   }
  }finally{r.frameAutoUpdate=true;await Promise.all(pending);testing=false
   r.setOutputRenderTarget(null)
   r.setRenderTarget(null)
   display=undefined
   copy.dispose()
   target.dispose()}
  return frames
 }
}


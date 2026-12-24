import {WebGPURenderer,ACESFilmicToneMapping} from 'three/webgpu'
export async function createRenderer(canvas:HTMLCanvasElement,{forceWebGL=false}={}):Promise<WebGPURenderer>{
 // The HDR scene pass owns 4x MSAA. Its resolved, graded output is
 // a single full-screen triangle. A second multisample resolve here adds
 // bandwidth, but cannot improve any edge in the already resolved image.
 const r=new WebGPURenderer({canvas,forceWebGL,antialias:false})
 const ready=r.init()
 if(forceWebGL)await ready
 else{
  // A second Chrome window can wait indefinitely for a WebGPU device.
  // Give WebGL its own canvas so a late adapter cannot take it back.
  let timer=0
  const timeout=new Promise<false>(resolve=>{timer=window.setTimeout(()=>resolve(false),5500)})
  const started=await Promise.race([ready.then(()=>true),timeout]).finally(()=>clearTimeout(timer))
  if(!started){
   const fresh=canvas.cloneNode(false) as HTMLCanvasElement
   canvas.replaceWith(fresh)
   void ready.then(()=>{r.dispose();(r.backend as any).device?.destroy()}).catch(()=>{})
   return createRenderer(fresh,{forceWebGL:true})
  }
 }
 r.toneMapping=ACESFilmicToneMapping
 return r
}
export function info(r:WebGPURenderer){
 const b=r.backend as any
 if(b.device){
 b.device.addEventListener('uncapturederror',(e:any)=>console.error(e.error.message))
 const a=b.device.adapterInfo??b.adapter.info
 return {backend:'webgpu',adapter:a.isFallbackAdapter?'software':a.vendor+' '+a.architecture}
 }
 const gl=b.gl,ext=gl.getExtension('WEBGL_debug_renderer_info')
 return {backend:'webgl2',adapter:gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}
}

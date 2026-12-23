import {RenderPipeline,type PerspectiveCamera,type Scene,type WebGPURenderer} from 'three/webgpu'
import {pass,smoothstep,mix,vec3,vec4,screenUV,uniform} from 'three/tsl'
import {ao} from 'three/addons/tsl/display/GTAONode.js'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'
import {prefs} from './quality'

// Work in scene-linear light. Resolve MSAA before sampling depth and carry
// highlights above one into bloom. The pipeline applies ACES and sRGB once.
export function finish(renderer:WebGPURenderer,scene:Scene,camera:PerspectiveCamera){
 const pipeline=new RenderPipeline(renderer)
 const colour=pass(scene,camera,{samples:4})
 const hdr=colour.getTextureNode()
 const depth=colour.getTextureNode('depth')
 // With no normal target GTAO recovers the surface orientation from depth.
 const occlusion=ao(depth,null!,camera)
 occlusion.radius.value=1.25
 occlusion.thickness.value=.85
 occlusion.samples.value=12
 occlusion.scale.value=1.12
 const glow=bloom(hdr,.11,.31,1.22)
 glow.setResolutionScale(.5)
 const weight=uniform(.54)
 const aoFactor=mix(1,occlusion.getTextureNode().r,weight)
 const lit=hdr.rgb.mul(aoFactor).add(glow.rgb)
 const luma=lit.dot(vec3(.2126,.7152,.0722))
 const shadows=smoothstep(.025,.36,luma).oneMinus()
 const cool=lit.mul(vec3(.97,1.035,1.095)).add(vec3(.0034,.005,.008))
 const sun=lit.mul(vec3(1.015,.992,.963))
 const split=mix(sun,cool,shadows)
 const grade=mix(vec3(luma),split,1.075)
 const edge=smoothstep(.28,.76,screenUV.sub(.5).length()).mul(.105).oneMinus()
 pipeline.outputNode=vec4(grade.mul(edge),1)
 return ()=>{
  occlusion.resolutionScale=({low:.34,normal:.5,high:.67,ultra:1})[prefs.quality]
  weight.value=prefs.quality==='low'?.38:.54
  pipeline.render()
 }
}

import {expect,test} from 'vitest'
import {Matrix4,Vector3} from 'three/webgpu'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'

const height=(z:number)=>13.64-.0137*Math.abs(z)-.0115*Math.max(0,z-46)

// The approach gates and both towers each have three through routes.
// Sample the shipped, decoded positions, including the packing transforms.
test('Tower Bridge keeps all three portals open and all chains on the side spans',async()=>{
 await MeshoptDecoder.ready
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
 const model=await io.read('public/art/towerbridge.glb')
 const local=new Matrix4().makeRotationY(.3721).multiply(new Matrix4().makeTranslation(-3173.07,0,615.04))
 const v=new Vector3(),p=[0,0,0],bars=[new Set<number>(),new Set<number>()]
 let blocked=0,chains=0
 for(const node of model.getRoot().listNodes()){
  const m=new Matrix4().multiplyMatrices(local,new Matrix4().fromArray(node.getWorldMatrix()))
  for(const mesh of node.getMesh()?.listPrimitives()??[]){
   const pos=mesh.getAttribute('POSITION')!
   for(let i=0;i<pos.getCount();i++){
    v.fromArray(pos.getElement(i,p)).applyMatrix4(m)
    const x=Math.abs(v.x),z=Math.abs(v.z),y=v.y-height(v.z)
    if(x<5&&y>.1&&y<4.5)blocked++
    if(Math.abs(x-6.96)<.775&&y>.3&&y<2.52)blocked++
    if(z<34&&y>6&&v.y<42)chains++
    if(Math.abs(x-5.14)<.05&&y>.29&&y<.34)bars[Number(v.x>0)].add(Math.floor(v.z*4))
   }
  }
 }
 expect(blocked).toBe(0)
 expect(chains).toBe(0)
 // The regular vertical blades below the top rail cover each 25 cm
 // interval, even on the changing gradients through the four openings.
 for(const side of bars)for(let i=-163*4;i<158*4;i++)expect(side.has(i)).toBe(true)
})

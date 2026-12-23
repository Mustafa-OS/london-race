import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import {statSync} from 'node:fs'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
for(const name of process.argv.slice(2)){
 if(!/^[a-z0-9-]+$/.test(name))throw Error('asset name')
 const doc=await io.read('checks/out/'+name+'.glb')
 await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16}))
 const path='public/art/'+name+'.glb'
 await io.write(path,doc)
 await io.read(path)
 console.log(name,statSync(path).size)
}

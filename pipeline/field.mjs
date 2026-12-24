// Rebuild distant grids and wet-road silhouettes from our own car meshes.
// Reduce each material separately to keep the window openings and lamp arcs.
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Document,NodeIO} from '@gltf-transform/core'
import {EXTMeshoptCompression} from '@gltf-transform/extensions'
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier as simplify} from 'meshoptimizer'
import * as T from 'three'
import assert from 'node:assert/strict'
const cars=JSON.parse(await readFile('src/game/chassis.json','utf8'))
const io=new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
await Promise.all([simplify.ready,MeshoptEncoder.ready,MeshoptDecoder.ready])
for(const car of cars){
 const bytes=await readFile('public/art/gt-'+car.id+'.glb')
 const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 scene.updateMatrixWorld()
 const batches=new Map()
 let full=0,low=0
 scene.traverse(o=>{
  if(!o.isMesh)return
  const {material:m,geometry:g}=o
  const {position,normal,color}=g.attributes
  const v=new T.Vector3(),p=new Float32Array(position.count*3),n=new Float32Array(p.length)
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).toArray(p,i*3)
   v.fromBufferAttribute(normal,i).transformDirection(o.matrixWorld).toArray(n,i*3)
  }
  const name=['Paint','Glass','Beam','Tail'].includes(m.name)?m.name:'Metal'
  const key=batches.get(name)??{p:[],n:[],c:[],i:[]}
  batches.set(name,key)
  const ratio=({Paint:.2,Tail:.43,Beam:.31,Glass:.49,Trim:.041,Cabin:.063,Chrome:.12,Rim:.08,Rubber:.11})[m.name]??.15
  const input=Uint32Array.from(g.index.array)
  const target=3*Math.ceil(input.length*ratio/3)
  const [ix]=simplify.simplifyWithAttributes(input,p,3,n,3,[.019,.019,.019],null,target,
   name==='Metal'?.016:.004,['Permissive','Prune','RegularizeLight'])
  full+=input.length/3;low+=ix.length/3
  const ids=new Map()
  for(const i of ix){
   if(!ids.has(i)){
    ids.set(i,key.p.length/3)
    key.p.push(...p.subarray(3*i,3*i+3))
    key.n.push(...n.subarray(3*i,3*i+3))
    const source=color?new T.Color().fromBufferAttribute(color,i):new T.Color()
    if(name==='Metal')source.multiply(m.color)
    key.c.push(...source.toArray())
   }
   key.i.push(ids.get(i))
  }
 })
 const doc=new Document(),root=doc.createScene(),buf=doc.createBuffer()
 function attr(type,values,ArrayType=Float32Array){
  return doc.createAccessor().setType(type).setArray(new ArrayType(values)).setBuffer(buf)
 }
 for(const [name,{p,n,c,i}] of batches){
  assert(i.length&&p.length/3<65535)
  const shape=doc.createPrimitive().setIndices(attr('SCALAR',i,Uint16Array))
   .setAttribute('POSITION',attr('VEC3',p))
   .setAttribute('NORMAL',attr('VEC3',n))
   .setAttribute('COLOR_0',attr('VEC3',c))
  root.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(shape)))
 }
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER})
 console.log(car.id,full,low)
 await io.write('public/art/field-'+car.id+'.glb',doc)
}

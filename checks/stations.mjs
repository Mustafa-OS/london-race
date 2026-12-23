import {readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
try{
 const [{TileWorld},{clearance},{stock},{unpack},{entrances},{safeFeet,outdoors}]=await Promise.all(['src/world/tiles','src/world/clearance','src/world/parking','src/world/readTile','src/world/stations','src/move/onFoot'].map(path=>server.ssrLoadModule('/'+path+'.ts')))
 const w=new TileWorld(read('tiles/index.json'),read('map/places.json'))
 for(const id of w.index.tiles)w.loaded.set(id,read('tiles/'+id+'/collision.bin'))
 const rides=stock(w,new Vector3(),18000)
 const {blocked}=clearance(w,()=>rides)
 const floor=(x,z)=>{
  const id=Math.floor(x/250)+'_'+Math.floor(z/250)
  if(!w.drawn.has(id)&&w.loaded.has(id)){
   const bytes=readFileSync('public/tiles/'+id+'/near.glb')
   const {floor}=unpack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'near')
   w.drawn.set(id,{floor})
  }
  return w.contact(x,z)
 }
 const space=outdoors(w,blocked,{floor:()=>undefined,blocked:()=>false})
 const bad=[]
 for(const {name,pt,at,type,exit} of entrances){
  const [a,b]=at(0,1.46)
  floor(a,b)
  const y=w.heightAt(a,b)
  const good=safeFeet(space,a,b,y)
  if(!good)bad.push([name,pt,'street'])
  const finish=floor(...exit)?.finish
  if(!safeFeet(space,...exit,w.heightAt(...exit))||![13,14].includes(finish))
   bad.push([name,pt,'exit pavement',finish])
  if(type==='arcade'){
   for(let k=-6;k<=7;k++){
    const [u,v]=at(4.56*k-2.28,.71)
    if(!blocked(u,w.heightAt(u,v),v,.25,1.78))bad.push([name,pt,'pillar',k])
   }
  }
  if(type==='steps'){
   for(const x of [-1,0,1])for(let i=1;i<=9;i++){
    const [u,v]=at(x,-i*.5)
    const contact=floor(u,v)
    if(contact&&Math.abs(contact.y-w.heightAt(u,v))<1.38)bad.push([name,pt,'covered well',x,i])
    if(!blocked(u,w.heightAt(u,v),v,.27,1.72))bad.push([name,pt,'collision'])
   }
  }
 }
 console.log(entrances.length,'entrances',bad.length,'defects',bad.slice(0,8))
 assert.deepEqual(bad,[])
}finally{await server.close()}

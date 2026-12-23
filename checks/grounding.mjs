// Independently check the shipped slope heights, without the GIS environment.
// Test actual centres on the client triangles, including tile seams.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {paving,underfoot} from '../src/world/pavement.ts'
import {palette} from '../src/world/palette.ts'
const json=path=>JSON.parse(readFileSync('public/'+path))
const {tiles}=json('tiles/index.json')
const {lamps,trees}=json('map/places.json')
const rows=new Map(),hits=[],misses=[],totals={}
function place(row){
 const [,x,,z]=row
 const key=Math.floor(x/250)+'_'+Math.floor(z/250)
 if(!rows.has(key))rows.set(key,[])
 rows.get(key).push(row)
}
for(const id of tiles)for(const r of json('tiles/'+id+'/collision.bin').props??[])place(r)
for(const [x,z,,y] of lamps)place(['lamp',x,y,z])
for(const [x,z,y] of trees)place(['tree',x,y,z])

for(const [key,items] of rows){
 const [i,j]=key.split('_').map(Number)
 const data=Uint8Array.from(readFileSync('public/tiles/'+key+'/near.glb')).buffer
 const n=new DataView(data).getUint32(12,true)
 const d=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,n)))
 const attr=(Type,k,channels)=>new Type(data,28+n+d.bufferViews[k].byteOffset,d.accessors[k].count*channels)
 const points=attr(Float32Array,0,3),colors=attr(Uint8Array,1,4),indices=attr(Uint32Array,2,1)
 palette(colors,indices,false)
 const surface=paving(points,indices,colors)
 for(const prop of items){
  const [kind,x,y,z]=prop
  const p=underfoot(surface,x-i*250,z-j*250,y)
  if(!p){misses.push(prop);continue}
  const error=y-p.y
  const t=totals[kind]??(totals[kind]={count:0,gap:0,sunk:0,worst:0})
  t.count++
  if(error>.062)t.gap++
  if(error<-.096)t.sunk++
  t.worst=Math.max(t.worst,Math.round(Math.abs(error)*1e3)/1e3)
  if(error>.062||error<-.096)hits.push({error,prop,p})
 }
}
hits.sort((a,b)=>Math.abs(b.error)-Math.abs(a.error))
const count=Object.values(totals).reduce((a,v)=>a+v.count,0)
const output={count,totals,misses,hits}
writeFileSync('checks/out/grounding.json',JSON.stringify(output,null,1))
console.table(totals)
console.log({count,unknown:misses.length,outliers:hits.length})
assert.ok(count>48000)
assert.equal(misses.length,0,'A fixture has no supporting triangle')
assert.equal(hits.length,0,'Inspect checks/out/grounding.json for clearance errors')

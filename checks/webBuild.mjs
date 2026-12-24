// Build a clean, independent static distribution. Never include source checkout
// data, the general dist folder (which may contain earlier versions), or captures.
import {build} from 'vite'
import {readdir,readFile,writeFile,mkdir,lstat,rename,realpath} from 'node:fs/promises'
import {join,resolve,dirname,relative} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const base=resolve('checks/out')
const live=join(base,'racing-release-web','dist')
assert.equal(await realpath(live),live)
const run=String(Date.now()),dir=join(base,'release-'+run)
await mkdir(dir)
const generated=await build({publicDir:false,define:{__PACKED_TILES__:'true'},build:{outDir:dir,emptyOutDir:false,sourcemap:false,write:true}})
const names=new Set([generated].flat().flatMap(chunk=>chunk.output.map(f=>f.fileName)))
let before=0,total=0
for(const entry of await readdir('public',{recursive:true,withFileTypes:true})){
 assert(!entry.isSymbolicLink())
 if(entry.isDirectory())continue
 const path=join(entry.parentPath,entry.name)
 const key=relative('public',path).replaceAll('\\','/')
 if(key==='map/rail.json')continue
 assert(/^(start\.json|credits\.txt|art\/fx-(?:idle|v8|v12|motor|impact|skid|spray|boost)\.wav|(map|art|materials|tiles)\/[\w./-]+\.(glb|jpg|png|hdr|bin|gz|json))$/.test(key),key)
 const bytes=await readFile(path)
 const pack=/^tiles\/.+\.(glb|bin)$/.test(key)||/^art\/.+\.glb$/.test(key)
 const dest=pack?key+'.pack':key==='tiles/facades.bin.gz'?'tiles/facades.pack':key
 const output=pack?gzipSync(bytes,{level:6}):bytes
 if(pack)assert(bytes.equals(gunzipSync(output)))
 const out=join(dir,dest)
 assert(!names.has(dest))
 names.add(dest)
 await mkdir(dirname(out),{recursive:true})
 await writeFile(out,output)
 before+=bytes.length;total+=output.length
}
for(const entry of await readdir(dir,{recursive:true,withFileTypes:true})){
 if(entry.isDirectory())continue
 const path=join(entry.parentPath,entry.name)
 const name=relative(dir,path).replaceAll('\\','/')
 assert(!entry.isSymbolicLink()&&names.has(name),'Unexpected release entry '+name)
}
// Keep the previous complete pack available outside the site checkout.
const previous=join(base,'previous-'+run)
assert.equal(await realpath(base),base)
assert.equal(await realpath(dir),dir)
assert.equal(dirname(previous),base)
console.log({before,total,files:names.size,previous,dir,live})
await rename(live,previous)
try{await rename(dir,live)}catch(error){await rename(previous,live);throw error}

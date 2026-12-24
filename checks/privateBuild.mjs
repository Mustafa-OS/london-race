// Build the room service beside the static game. No source repository,
// previous builds or recordings are served by the resulting application.
import {build} from 'vite'
import {mkdir,realpath} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const target=resolve('checks/out/club-'+Date.now())
await mkdir(target)
assert.equal(await realpath(target),target)
await build({configFile:false,publicDir:false,build:{
 ssr:'src/online/server.ts',outDir:target,emptyOutDir:false,sourcemap:false,
 rollupOptions:{output:{entryFileNames:'server.mjs'}}
}})
const publicDir=resolve('public')
assert.equal(await realpath(publicDir),publicDir)
await build({configFile:false,publicDir,build:{outDir:resolve(target,'game'),emptyOutDir:false,sourcemap:false}})
console.log(target)

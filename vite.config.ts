import {defineConfig} from 'vite'

// Local captures and temporary Chrome data are never game assets.
export default defineConfig({server:{
 watch:{ignored:['**/checks/out/**']},
 fs:{deny:['.env','.env.*','*.{crt,pem,key,p12,pfx,cer,der}','.npmrc','.yarnrc.yml','**/.git/**','**/checks/out/chrome-*/**']}
}})

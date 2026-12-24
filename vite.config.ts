import {defineConfig} from 'vite'
import {racingService} from './src/online/rooms'

// Local captures and temporary Chrome data are never game assets.
export default defineConfig({
 plugins:[{
  name:'london-private-races',
  configureServer(server){server.middlewares.use(racingService())},
  configurePreviewServer(server){server.middlewares.use(racingService())}
 }],
 server:{
 watch:{ignored:['**/checks/out/**']},
 fs:{deny:['.env','.env.*','*.{crt,pem,key,p12,pfx,cer,der}','.npmrc','.yarnrc.yml','**/.git/**','**/checks/out/chrome-*/**']}
}})

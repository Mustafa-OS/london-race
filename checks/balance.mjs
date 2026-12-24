import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const load=n=>server.ssrLoadModule('/src/game/'+n+'.ts')
 const {rounds,coursePath,racePath,survey}=await load('rounds')
 const {advance,grid}=await load('pack')
 const {Roads}=await load('places')
 const roads=new Roads(JSON.parse(readFileSync('public/map/roads.json','utf8')))
 const results=process.argv[2]?JSON.parse(readFileSync('checks/out/'+process.argv[2]+'/results.json','utf8')):[]
 for(const [index,r] of rounds.entries()){
  const s=survey(racePath(coursePath(roads,r),r.laps))
  const averages=[]
  for(const wet of [0,1]){
   const data=results.filter(t=>t.index===index&&t.wet===wet).map(t=>t.best.time).sort((a,b)=>a-b)
   for(const mode of ['Club','Expert','Pro']){
    const pack=grid(s,mode,wet)
    for(let t=0;t<r.par*120&&pack.some(a=>!Number.isFinite(a.time));t++)advance(s,pack,1/60,t/60,{metres:0,x:0,z:0,speed:0})
    const winner=pack.sort((a,b)=>a.time-b.time)[0]
    assert(Number.isFinite(winner.time))
    averages.push(winner.name[0]+(winner.time/(data[6]??r.par)).toFixed(2))
   }
  }
  console.log(r.name,(s.bends.reduce((sum,b)=>sum+Math.abs(b),0)/s.total).toFixed(4),averages.join(' '))
 }
}finally{await server.close()}

// Compare turn-in distances and braking envelopes on the actual collision
// model. Only accept a lap with no contact, no reset and a crossed finish.
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label='calibration',models='1,2,3,4,5,6,7,8,9,10,11,12',weather='0,1']=process.argv.slice(2)
assert.match(label,/^[\w-]+$/)
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {driveRound}=await server.ssrLoadModule('/checks/drivers/survey.ts')
 const {rounds}=await server.ssrLoadModule('/src/game/rounds.ts')
 const {garage}=await server.ssrLoadModule('/src/game/garage.ts')
 const results=[]
 for(const wet of weather.split(',').map(Number))for(const j of models.split(',').map(Number)){
  const model=j-1
  for(let index=0;index<rounds.length;index++){
   let best
   const tries=[]
   function sample(bend,look,brake){
    const tune=[bend,+look.toFixed(3),+brake.toFixed(3)]
    if(tries.some(t=>String(t.tune)===String(tune)))return
    const {complete,time,contacts,at,finish}=driveRound(index,model,wet,tune)
    const row={tune,time,at,finish,clean:complete&&!contacts.length,contacts}
    tries.push(row)
    if(row.clean&&(!best||time<best.time))best=row
   }
   sample(32,.39,1.35)
   // Coarse pass at three preview times. On tight courses pivot to a
   // shorter preview if the next exit wall catches the front bumper.
   for(const bend of [46,65,85])for(const look of [.29,.37,.46])sample(bend,look,1.56)
   if(!best)sample(24,.32,1.16)
   if(best){
    const [b,l]=best.tune
    for(const delta of [-6,8])for(const preview of [-.035,.035])sample(b+delta,l+preview,1.72)
    const [v,d]=best.tune
    sample(v,d,1.82);sample(v+6,d,1.84)
   }
   results.push({car:garage[model].id,track:rounds[index].id,index,model,wet,best,tries})
   await writeFile(dir+'/'+model+'-'+wet+'-'+index+'.json',JSON.stringify(results.at(-1)))
  }
  console.log(new Date().toISOString(),wet,garage[model].name,results.slice(-rounds.length).map(o=>o.best?.time.toFixed(1)??'fail').join(' '))
  await writeFile(dir+'/results.json',JSON.stringify(results.map(({tries,...r})=>r)))
 }
 assert(results.every(r=>r.best))
}finally{await server.close()}

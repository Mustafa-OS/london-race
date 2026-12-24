import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {inspect,summary,driveRound}=await server.ssrLoadModule('/checks/drivers/survey.ts')
 if(process.argv.includes("--all")){
  const rows=[]
  for(let wet of [0,1])for(let model=0;model<12;model++){
   for(let i=0;i<12;i++){
    const {inputs,times,...entry}=driveRound(i,model,wet);rows.push({...entry,wet})
    if(!entry.complete)console.log("FAIL",JSON.stringify(rows.at(-1)))
   }
   const fs=await import("node:fs");fs.writeFileSync("checks/out/survey.json",JSON.stringify(rows))
   console.log({wet,model,total:rows.length,failed:rows.filter(r=>!r.complete).length})
  }
  if(rows.some(r=>!r.complete||r.contacts.length))throw Error('Incomplete or contacted street furniture')
 }else for(const row of [...inspect(),...summary()])console.log(JSON.stringify(row))
}finally{await server.close()}

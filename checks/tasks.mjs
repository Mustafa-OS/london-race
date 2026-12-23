// Group CPU profile samples over an individual slow frame, limiting to this game page.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [label='profile',count='6']=process.argv.slice(2)
assert.match(label,/^[a-zA-Z0-9-]+$/)
const data=file=>JSON.parse(readFileSync('checks/out/'+label+'/'+file+'.json','utf8'))
const {epoch,profile:{nodes,samples,timeDeltas}}=data('cpu')
const {frames}=data('profile')
const parent=new Map(),names=new Map()
for(const n of nodes){
 for(const id of n.children??[])parent.set(id,n.id)
 const f=n.callFrame
 names.set(n.id,(f.functionName||'(unnamed)')+(f.url?' '+f.url.split('/').at(-1).split('?')[0]+':'+(f.lineNumber+1):''))
}
let time=epoch
const times=timeDeltas.map(us=>time+=us/1000)
function range(start,end,n){
 const totals=new Map()
 for(let i=0;i<times.length;i++){
  if(times[i]<start)continue
  if(times[i]>end)break
  const stack=new Set()
  let id=samples[i]
  while(id){
   const name=names.get(id)
   if(!stack.has(name))totals.set(name,(totals.get(name)??0)+timeDeltas[i]/1000)
   stack.add(name)
   id=parent.get(id)
  }
 }
 console.log(Math.round(end),Math.round(end-start),[...totals].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>Math.round(v)+' '+k).join(' / '))
}
range(frames[0][0],frames.at(-1)[0],25)
for(const [t,ms] of frames.sort((a,b)=>b[1]-a[1]).slice(0,+count))range(t-ms,t,14)

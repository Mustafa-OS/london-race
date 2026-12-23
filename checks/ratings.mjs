// Use the locked stems so a dropped or duplicate view cannot raise the average.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import spec from './views.json' with {type:'json'}
const {views}=spec
export function ratings(name){
 assert.match(name,/^[a-zA-Z0-9-]+$/)
 const text=readFileSync('docs/reviews/'+name+'.md','utf8')
 const scores=new Map()
 for(const row of text.split(/\r?\n/)){
  const [key,...fields]=row.replace(/^\s*\|/,'').split('|').map(x=>x.trim())
  const stem=key.replace(/[`*]/g,'').replace(/\.jpg$/,'')
  if(!views.some(v=>v.name===stem))continue
  assert.ok(!scores.has(stem),'Duplicate '+stem)
  const marks=fields.slice(0,3).map(Number)
  assert.ok(marks.length===3&&marks.every(v=>v>=1&&v<=10),'Invalid scores for '+stem)
  scores.set(stem,marks)
 }
 const mean=values=>values.reduce((a,b)=>a+b,0)/values.length
 const rows=views.map(({name,category})=>{
  assert.ok(scores.has(name),'Missing '+name)
  const marks=scores.get(name)
  return {name,category,marks,average:mean(marks)}
 })
 const totals=rows=>[0,1,2].map(i=>+mean(rows.map(r=>r.marks[i])).toFixed(2))
 const categories=Object.fromEntries([...new Set(rows.map(r=>r.category))].map(k=>[k,totals(rows.filter(r=>r.category===k))]))
 return {rows,totals:totals(rows),categories}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const name of process.argv.slice(2)){
  const {totals,categories,rows}=ratings(name)
  const lowest=rows.toSorted((a,b)=>a.average-b.average).slice(0,6)
  console.log(name,totals,categories,lowest.map(r=>r.name+' '+r.average.toFixed(2)))
 }
}

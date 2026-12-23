import type {Point} from '../world/tiles'
export type Graph={nodes:Point[],edges:number[][],names?:string[],classes?:string[]}
export const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function project(w:number,h:number,scale:number,cx:number,cz:number){
 return {
  toMap:(x:number,z:number):Point=>[w/2+(x-cx)*scale,h/2+(z-cz)*scale],
  toWorld:(u:number,v:number):Point=>[cx+(u-w/2)/scale,cz+(v-h/2)/scale]
 }
}
export class Roads{
 adj:number[][]
 constructor(public graph:Graph){
  this.adj=graph.nodes.map(()=>[])
  for(const [a,b] of graph.edges){this.adj[a].push(b);this.adj[b].push(a)}
 }
 private surfaceGraph?:Roads
 surface(){
  return this.surfaceGraph??=new Roads({...this.graph,edges:this.graph.edges.filter(e=>!(e[3]<0))})
 }
 nearest(p:Point){
  let d=Infinity,best=0
  this.graph.nodes.forEach((n,i)=>{const delta=distance(p,n);if(delta<d){d=delta;best=i}})
  return best
 }
 route(start:Point,end:Point){
  const nodes=this.graph.nodes,src=this.nearest(start),dst=this.nearest(end)
  const costs=new Float64Array(nodes.length).fill(Infinity)
  const parent=new Int32Array(nodes.length).fill(-1)
  costs[src]=0
  const queue=[[src,0]]
  while(queue.length){
   const [id]=queue.pop()!
   if(id===dst)break
   for(const n of this.adj[id]){
    const d=costs[id]+distance(nodes[id],nodes[n])
    if(costs[n]<=d)continue
    costs[n]=d;parent[n]=id
    const score=d+distance(nodes[n],nodes[dst])
    let l=0,r=queue.length
    while(l<r){const i=(l+r)>>1;if(queue[i][1]>score)l=i+1;else r=i}
    queue.splice(l,0,[n,score])
   }
  }
  const path:Point[]=[]
  for(let id=dst;id!==-1;id=parent[id])path.push(nodes[id])
  return path.reverse()
 }
}

import type {Graph} from '../game/places'
import type {Places,Point} from '../world/tiles'
import {streetRank,type RailData} from '../game/gazetteer'

export type View={cx:number,cz:number,scale:number}
export type Canvas=CanvasRenderingContext2D
type Paths={nodes:Point[],edges:number[][]}
type Piece={ink:Path2D,l:number,r:number,t:number,b:number}
const line=(p:Path2D,ring:Point[])=>{
 p.moveTo(...ring[0])
 for(let i=1;i<ring.length;i++)p.lineTo(...ring[i])
}
function outline(polygons:Point[][]){
 const p=new Path2D()
 for(const ring of polygons){
  line(p,ring);p.closePath()
 }
 return p
}
function ink(){
 const bins=new Map<string,Piece>()
 return {
  add(x:number,y:number,r:number,d:number){
   const id=Math.floor(x/360)+'.'+Math.floor(y/360)
   let piece=bins.get(id)
   if(!piece)bins.set(id,piece={ink:new Path2D(),l:x,t:y,r:x,b:y})
   piece.l=Math.min(piece.l,x,r);piece.r=Math.max(piece.r,x,r)
   piece.t=Math.min(piece.t,y,d);piece.b=Math.max(piece.b,y,d)
   return piece.ink
  },
  visible(x:number,y:number,w:number,h:number){
   const path=new Path2D()
   for(const p of bins.values())if(p.l<=x+w&&p.r>=x-w&&p.t<=y+h&&p.b>=y-h)path.addPath(p.ink)
   return path
  }
 }
}
function routes(graph:Graph){
 const keys=new Map<string,{rank:number,width:number,kind:number,draw:ReturnType<typeof ink>}>()
 for(const [a,b,w,kind,,,ci] of graph.edges){
  const rank=streetRank(graph.classes?.[ci]??''),width=Math.round(w)
  const id=rank+'-'+width+'-'+kind
  let row=keys.get(id)
  if(!row)keys.set(id,row={draw:ink(),rank,width,kind})
  const [x,z]=graph.nodes[a],[r,d]=graph.nodes[b]
  const path=row.draw.add(x,z,r,d)
  path.moveTo(x,z);path.lineTo(r,d)
 }
 return [...keys.values()].sort((a,b)=>a.kind-b.kind||a.rank-b.rank)
}
function footways(p:Paths){
 const paths=[ink(),ink(),ink(),ink()]
 for(const [a,b,k,flags] of p.edges){
  const [x,z]=p.nodes[a],[r,d]=p.nodes[b]
  const group=paths[k===1?2:k===-1?3:flags&8?1:0]
  const path=group.add(x,z,r,d)
  path.moveTo(x,z);path.lineTo(r,d)
 }
 return paths
}
function footprints(blocks:number[][]){
 const table=ink()
 for(const b of blocks){
  let minX=b[0],maxX=b[0],minZ=b[1],maxZ=b[1]
  for(let i=2;i<b.length;i+=2){
   minX=Math.min(minX,b[i]);maxX=Math.max(maxX,b[i])
   minZ=Math.min(minZ,b[i+1]);maxZ=Math.max(maxZ,b[i+1])
  }
  const pen=table.add(minX*.5,minZ*.5,maxX*.5,maxZ*.5)
  pen.moveTo(b[0]*.5,b[1]*.5)
  for(let i=2;i<b.length;i+=2)pen.lineTo(b[i]*.5,b[i+1]*.5)
  pen.closePath()
 }
 return table
}
function rails(data:RailData){
 const lines=new Map<string,{color:string,path:Path2D}>()
 for(const row of data.lines){
  let l=lines.get(row.name)
  if(!l)lines.set(row.name,l={color:row.color,path:new Path2D()})
  for(const segment of row.paths)if(segment.length>1)line(l.path,segment)
 }
 const order=['District','Circle','Hammersmith & City','Jubilee','Piccadilly']
 return [...lines].sort(([a],[b])=>order.indexOf(a)-order.indexOf(b))
}
export function artwork(p:Places,graph:Graph,blocks:number[][],paths:Paths,rail:RailData){
 const land=outline([p.bounds]),parks=outline(p.parks),river=outline([...p.river,...p.lakes])
 const blocksInk=footprints(blocks),roads=routes(graph),pathsInk=footways(paths)
 const lines=rails(rail)
 const trees=ink()
 for(const [x,z] of p.trees){
  const pen=trees.add(x,z,x,z),radius=1.54+.67*Math.cos(x*7)
  pen.moveTo(x+radius,z)
  pen.arc(x,z,radius,0,2*Math.PI)
 }
 return function paint(g:Canvas,view:View,width:number,height:number,tube:boolean,cycle:boolean,highlight?:string){
  const {scale:s,cx,cz}=view
  const visible=(bin:ReturnType<typeof ink>)=>bin.visible(cx,cz,width/(2*s)+10,height/(2*s)+10)
  function stroke(path:Path2D,c:string,w:number){
   g.lineWidth=w/s;g.strokeStyle=c;g.stroke(path)
  }
  function fill(path:Path2D,c:string){
   g.fillStyle=c;g.fill(path)
  }
  g.save()
  g.translate(width/2,height/2);g.scale(s,s);g.translate(-cx,-cz)
  g.lineJoin='round';g.lineCap='round'
  stroke(land,'#9c886652',6);stroke(land,'#836c52',1.5)
  fill(land,'#f8f2e4');g.clip(land)
  fill(parks,'#bfd6a8');stroke(parks,'#7b9a6a',.62)
  g.save();g.clip(parks);stroke(parks,'#5f8e473a',s*7);g.restore()
  const block=visible(blocksInk)
  fill(block,s<.36?'#ded4c3':'#dbcdbb')
  if(s>.49)stroke(block,'#b6a892',Math.min(1.1,.58*s))
  fill(river,'#96cbd9')
  g.save();g.clip(river)
  for(const d of [40,27,13,4])stroke(river,'#3b7e9525',s*d+1.7)
  stroke(river,'#eefdfab8',2)
  g.restore()
  stroke(river,'#568e9d',.75)
  const [trail,cycleway,over,under]=pathsInk.map(visible)
  if(s>.34)stroke(trail,'#fffdf6',Math.max(.83,s*1.93))
  if(s>.86){
   g.setLineDash([1.87/s,2.75/s]);stroke(trail,'#b49b7f',.73)
   stroke(under,'#8d8786',1.1);g.setLineDash([])
  }
  const ribbons=roads.map(({rank,width,draw,kind})=>{
   const size=Math.max([.61,1.56,2.05,2.53][rank],width*s*1.03)
   return {rank,kind,size,path:visible(draw)}
  })
  // Casing and fill in separate passes to leave junctions open. A bridge
  // keeps both parapets when it crosses another street or the river.
  for(const level of [-1,0,1]){
   const group=ribbons.filter(r=>r.kind===level)
   for(const {path,size,rank} of group){
    if(level===-1){
     g.setLineDash([4/s,3/s]);stroke(path,'#a7a39a',Math.max(.92,size*.61));g.setLineDash([])
    }else if(rank||s>.42||level)stroke(path,level?'#948a75':rank?'#ceab76':'#c3b7a6',size+(level?2.4:s>.53?1.68:.96))
   }
   if(level===-1)continue
   for(const {path,rank,size} of group)stroke(path,['#fffef8','#fff8e1','#ffe3a9','#ffc66e'][rank],size)
  }
  if(cycle||s>.38){
   stroke(cycleway,'#fffff4',s*2.67+.63)
   stroke(cycleway,cycle?'#207e70':'#93b4a5',Math.max(cycle?1.8:.78,s*1.29))
  }
  stroke(over,'#918e7e',Math.max(2.48,s*3.62+1.75))
  stroke(over,'#fffdf6',Math.max(1.21,s*3.62))
  if(s>.58){
   const crowns=visible(trees)
   fill(crowns,'#8fb7799c')
   if(s>1.3)stroke(crowns,'#67865a',.53)
  }
  if(tube){
   const weight=s<.36?2.35:s<.73?2.9:3.62
   for(const [name,{path,color}] of lines){
    if(highlight&&name!==highlight)continue
    const size=highlight?weight*2.27:name==='District'?weight*2.04:name==='Circle'?weight*.77:weight
    if(highlight){
     stroke(path,'#fffef9',size+4)
     stroke(path,'#192e41',size+1.68)
    }else if(name!=='Circle')stroke(path,'#fff9e8df',size+1.95)
    const ink=name==='Jubilee'?'#727d8a':name==='Piccadilly'?'#273eab':color
    stroke(path,ink,size)
   }
  }
  g.restore()
 }
}

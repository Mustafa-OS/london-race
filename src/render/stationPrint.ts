import * as T from 'three/webgpu'
import {lines} from '../game/transit'
import {entrances} from '../world/stations'
import type {Point,TileWorld} from '../world/tiles'
import type {Rect} from './tubeMesh'

// The face, public map case, line diagram and lateral signs occupy one
// sheet per station. Keep the same material across all of its entrances.
export const prints={
 name:[.003,.671,.997,.996],
 area:[.004,.005,.371,.661],
 route:[.379,.005,.746,.661],
 side:[.754,.53,.996,.66]
} satisfies Record<string,Rect>
const ink='#11203a',opal='#fff8e7',red='#d53b30',gold='#fdbf4b'
const tints=['#808896','#2749ae']
type Pen=CanvasRenderingContext2D
function label(g:Pen,s:string,x:number,y:number,h:number,max:number,c=ink,align:CanvasTextAlign='left'){
 g.font='bold '+h+'px Arial';g.textAlign=align;g.textBaseline='middle'
 g.fillStyle=c;g.fillText(s,x,y,max)
}
function disc(g:Pen,x:number,y:number,r:number,c:string){
 g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
function line(g:Pen,c:string,width:number,...p:Point[]){
 g.beginPath();g.strokeStyle=c;g.lineWidth=width
 for(const [x,y] of p)g.lineTo(x,y)
 g.stroke()
}
function header(g:Pen,title:string){
 g.fillStyle=opal;g.fillRect(0,0,384,512)
 g.fillStyle=ink;g.fillRect(0,0,384,63)
 label(g,title,19,35,28,339,opal)
}
function connections(g:Pen,name:string){
 header(g,'Tube services')
 g.lineCap='round';g.lineJoin='round'
 const stops=lines.map(row=>row.stops.map((stop,j):Point=>{
  if(stop==='Green Park')return [81,179]
  if(row.name==='Piccadilly')return [j?238:51,112]
  return [81,179+67*j]
 }))
 stops.forEach((path,i)=>line(g,tints[i],11,...path))
 const pin=(x:number,y:number,here:boolean)=>{
  disc(g,x,y,13,ink);disc(g,x,y,9,here?gold:opal)
 }
 for(const [i,row] of lines.entries()){
  label(g,row.name,21+i*121,484,16,103,ink)
  line(g,tints[i],8,[23+121*i,463],[114+121*i,463])
  for(let j=0;j<row.stops.length;j++){
   const s=row.stops[j]
   if(i&&s==='Green Park')continue
   const [x,y]=stops[i][j]
   pin(x,y,s===name)
   if(i)label(g,s,j?227:74,85,15,127,s===name?red:ink,'center')
   else label(g,s,110,y,20,224,s===name?red:ink)
  }
 }
 pin(270,474,true)
 label(g,'You are here',290,474,14,76)
}
const range=184
export function district(name:string,w:TileWorld){
 const [x,z]=w.places.stations.find(p=>p[2]===name)!
 const keys:string[]=[]
 for(let i=Math.floor((x-range)/250);i<=Math.floor((x+range)/250);i++)
  for(let j=Math.floor((z-range)/250);j<=Math.floor((z+range)/250);j++){
   const id=i+'_'+j
   if(w.index.tiles.includes(id))keys.push(id)
  }
 return {x,z,keys}
}
function area(g:Pen,name:string,w:TileWorld,focus:ReturnType<typeof district>){
 header(g,'Local streets')
 const {x,z}=focus
 // North up. A one-pixel metre keeps the two scale ticks measurable.
 g.save();g.beginPath();g.rect(8,66,368,368);g.clip()
 g.fillStyle='#e3dacc';g.fillRect(8,66,368,368)
 g.translate(192-x,250-z)
 function fill(rings:Point[][],colour:string){
  g.fillStyle=colour
  for(const ring of rings){
   g.beginPath()
   for(const [a,b] of ring)g.lineTo(a,b)
   g.fill()
  }
 }
 fill(w.places.parks.filter(poly=>poly.some(([a,b])=>Math.abs(a-x)<300&&Math.abs(b-z)<300)),'#9fca99')
 fill(w.places.river,'#79b5d1')
 const tiles=focus.keys.map(k=>w.loaded.get(k)).filter(t=>!!t)
 for(const t of tiles)fill(t.walls,'#ad9e90')
 g.lineCap='round'
 for(const t of tiles)for(const [a,b,u,v,r,k] of t.roads){
  if(k!==0&&k!==1)continue
  if(Math.min(a,u)>x+189||Math.max(a,u)<x-189||Math.min(b,v)>z+189||Math.max(b,v)<z-189)continue
  line(g,'#fffcf3',Math.max(3,r*2),[a,b],[u,v])
 }
 for(const e of entrances)if(e.name===name){
  const [a,b]=e.pt
  disc(g,a,b,8,opal);disc(g,a,b,6,red);disc(g,a,b,2,opal)
 }
 g.restore()
 disc(g,341,101,20,ink);label(g,'N',341,103,18,21,opal,'center')
 line(g,ink,3,[295,464],[345,464])
 for(const u of [295,345])line(g,ink,3,[u,459],[u,469])
 label(g,'50 m',320,486,15,56,ink,'center')
 disc(g,30,464,8,red)
 label(g,'Station entrances',48,464,18,220)
 label(g,name,48,488,15,220)
}

export function enamel(name:string,world:TileWorld){
 const c=document.createElement('canvas');c.width=1024;c.height=768
 const g=c.getContext('2d')!
 const routes=lines.filter(row=>row.stops.includes(name))
 g.fillStyle=ink;g.fillRect(0,0,c.width,c.height)
 g.fillStyle=red;g.fillRect(0,0,191,256)
 label(g,name,214,93,113,689,opal)
 const lineNames=routes.length===1?routes[0].name+' line':routes.map(row=>row.name).join('  +  ')
 label(g,'Tube    •    '+lineNames,220,192,53,651,'#dbe4ef')
 for(const [i,row] of routes.entries()){
  g.fillStyle=row.color
  const span=(1024-191)/routes.length
  g.fillRect(191+i*span,233,span,23)
 }
 line(g,opal,17,[953,61],[953,158])
 line(g,opal,17,[910,123],[953,166],[996,123])
 g.save();g.translate(384,256);connections(g,name);g.restore()
 label(g,'TUBE',896,307,72,220,opal,'center')
 g.fillStyle=red;g.fillRect(768,344,256,10)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const material=new T.MeshBasicMaterial({map,toneMapped:false})
 const focus=district(name,world)
 // The first entrance can appear a few frames before its neighbouring
 // tiles. Reprint any missing streets once the district finishes loading.
 let complete=false,printed=false
 return {material,refresh(){
  if(complete)return
  complete=focus.keys.every(k=>world.loaded.has(k))
  if(printed&&!complete)return
  g.save();g.translate(0,256);area(g,name,world,focus);g.restore()
  printed=true;map.needsUpdate=true
 }}
}

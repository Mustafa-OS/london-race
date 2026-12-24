import type {Places,Point,TileWorld} from '../world/tiles'

// Reuse cartography across frames. Avoid scanning the entire tile cache on
// every update as the driver crosses London.
export function radar(g:CanvasRenderingContext2D,places:Places){
 function polygons(rings:Point[][]){
  const path=new Path2D()
  for(const ring of rings){
   if(!ring.length)continue
   path.moveTo(...ring[0])
   for(let j=1;j<ring.length;j++)path.lineTo(...ring[j])
   path.closePath()
  }
  return path
 }
 const water=polygons([...places.river,...places.lakes]),parks=polygons(places.parks)
 const roads=new WeakMap<object,Path2D[]>()
 function paint(w:TileWorld,x:number,z:number){
  g.fillStyle='#275449bb';g.fill(parks)
  g.fillStyle='#245c83cf';g.fill(water)
  g.strokeStyle='#6190af99';g.lineWidth=1.2;g.stroke(water)
  const local:Path2D[][]=[]
  for(let i=Math.floor((x-177)/250);i<=Math.floor((x+177)/250);i++)
   for(let j=Math.floor((z-177)/250);j<=Math.floor((z+177)/250);j++){
    const tile=w.loaded.get(i+'_'+j)
    if(!tile)continue
    let lines=roads.get(tile)
    if(!lines){
     lines=[new Path2D(),new Path2D()]
     for(const [a,b,u,v,r,k] of tile.roads){
      if(k<0||k>1)continue
      const path=lines[r>=3.6||k===1?1:0]
      path.moveTo(a,b);path.lineTo(u,v)
     }
     roads.set(tile,lines)
    }
    local.push(lines)
   }
  for(const [layer,size,colour] of [[0,4,'#687584'],[1,10,'#121f31'],[1,7.5,'#9eacbb']] as const){
   g.strokeStyle=colour;g.lineWidth=size
   for(const path of local)g.stroke(path[layer])
  }
 }
 function flag(x:number,z:number,yaw:number){
  g.save();g.translate(x,z);g.rotate(-yaw)
  g.fillStyle='#132133';g.fillRect(-17,-16,34,32)
  g.fillStyle='#ebff48'
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2===0)g.fillRect(-14+i*7,-14+j*7,7,7)
  g.restore()
 }
 function north(yaw:number){
  const x=208+Math.sin(yaw)*181,y=208-Math.cos(yaw)*181
  g.beginPath();g.arc(x,y,17,0,Math.PI*2);g.fillStyle='#081624dc';g.fill()
  g.fillStyle='#fff';g.font='bold 22px Arial';g.textAlign='center';g.fillText('N',x,y+8)
 }
 return {paint,flag,north}
}

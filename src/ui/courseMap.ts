import type {Places,Point} from '../world/tiles'
import {distance,type Roads} from '../game/places'
import {signedEntrances as entrances} from '../world/stations'
import type {Round} from '../game/rounds'

export function courseMap(canvas:HTMLCanvasElement,route:Point[],course:Round,roads:Roads,places:Places){
 const width=canvas.clientWidth||800,height=canvas.clientHeight||260
 const scale=Math.min(2,devicePixelRatio||1)
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)
 const g=canvas.getContext('2d')!
 g.scale(scale,scale)
 const xs=route.map(p=>p[0]),zs=route.map(p=>p[1])
 const left=Math.min(...xs),top=Math.min(...zs)
 const w=Math.max(...xs)-left,h=Math.max(...zs)-top
 const s=Math.min(width*.81/w,height*.69/h)
 const ox=width/2-(left+w/2)*s,oy=height/2-(top+h/2)*s
 const at=([x,z]:Point):Point=>[ox+x*s,oy+z*s]
 const path=(p:Point[])=>{
  g.beginPath()
  for(const a of p)g.lineTo(...at(a))
 }
 g.fillStyle='#131f2f';g.fillRect(0,0,width,height)
 g.fillStyle='#15352f'
 for(const park of places.parks){path(park);g.fill()}
 g.fillStyle='#124262'
 for(const river of places.river){path(river);g.fill()}
 const {edges,nodes}=roads.graph
 g.lineCap=g.lineJoin='round'
 for(const major of [false,true]){
  g.beginPath()
  for(const [a,b,r] of edges){
   if((r>=7)!==major)continue
   const [x,y]=at(nodes[a]),[u,v]=at(nodes[b])
   if(x<0&&u<0||x>width&&u>width||y<0&&v<0||y>height&&v>height)continue
   g.moveTo(x,y);g.lineTo(u,v)
  }
  g.strokeStyle=major?'#516274':'#2d4053'
  g.lineWidth=major?1.36:.88;g.stroke()
 }
 const diagram=new Path2D()
 for(const [i,p] of route.entries()){
  const [x,y]=at(p)
  if(!i)diagram.moveTo(x,y)
  else diagram.lineTo(x,y)
 }
 const line=Math.min(5,Math.max(2.75,height*.021))
 for(const [color,weight] of [['#09131d',line+3.8],['#4cf7ff',line]] as const){
  g.strokeStyle=color;g.lineWidth=weight;g.stroke(diagram)
 }
 const used:[number,number,number,number][]=[]
 // Keep lettering off the highlighted road even at the widest zoom.
 const routeLine=route.map(at)
 const reserve=(x:number,y:number,w:number,h:number)=>{
  if(x<3||x+w>width-3||y<3||y+h>height-3||used.some(([u,v,a,b])=>x<u+a+5&&x+w+5>u&&y<v+b+5&&y+h+5>v))return false
  for(let i=1;i<routeLine.length;i++){
   const [a,b]=routeLine[i-1],[u,v]=routeLine[i]
   if(Math.max(a,u)<x-4||Math.min(a,u)>x+w+4||Math.max(b,v)<y-4||Math.min(b,v)>y+h+4)continue
   const n=Math.ceil(Math.hypot(a-u,b-v)/4)
   for(let k=0;k<=n;k++){
    const f=k/(n||1),cx=a+(u-a)*f,cy=b+(v-b)*f
    if(cx>x-4&&cx<x+w+4&&cy>y-4&&cy<y+h+4)return false
   }
  }
  used.push([x,y,w,h]);return true
 }
 const size=Math.max(11,Math.min(15,width/52))
 const flag=(pt:Point,finish:boolean)=>{
  const [x,y]=at(pt)
  g.fillStyle=finish?'#ff6648':'#fff'
  g.beginPath();g.arc(x,y,line+2,0,Math.PI*2);g.fill()
  g.strokeStyle='#0a1721';g.lineWidth=2;g.stroke()
  used.push([x-7,y-7,14,14])
 }
 const loop=distance(route[0],route.at(-1)!)<8
 if(!loop)flag(route.at(-1)!,true)
 flag(route[0],false)
 g.font='600 '+size+'px "Segoe UI", Arial, sans-serif'
 g.textBaseline='middle';g.textAlign='center'
 function tag(name:string,[x,y]:Point,important=false){
  const w=g.measureText(name).width
  for(const [dx,dy] of [[0,-size*1.47],[0,size*1.58],[w/2+16,0],[-w/2-16,0],[0,-size*2.73],[0,size*2.73]]){
   if(!reserve(x+dx-w/2,y+dy-size*.6,w,size*1.2))continue
   g.strokeStyle='#101e2c';g.lineWidth=4;g.strokeText(name,x+dx,y+dy)
   g.fillStyle=important?'#fff':'#bdcddc';g.fillText(name,x+dx,y+dy)
   return true
  }
 }
 tag(course.from,at(route[0]),true)
 if(!loop)tag(course.to,at(route.at(-1)!),true)
 if(width<520||height<155)return
 for(const [name,p] of Object.entries(places.landmarks)){
  if([course.from,course.to].includes(name))continue
  const [x,y]=at(p)
  if(x<15||x>width-15||y<15||y>height-15)continue
  if(!reserve(x-3,y-3,6,6))continue
  if(tag(name,[x,y])){g.fillStyle='#bccbd7';g.fillRect(x-2,y-2,4,4)}
 }
 const seen=new Set<string>()
 for(const {pt,name} of entrances){
  if(seen.has(name))continue
  const [x,y]=at(pt)
  if(!reserve(x-7,y-7,14,14))continue
  seen.add(name)
  g.fillStyle='#a32c3e';g.fillRect(x-7,y-7,14,14)
  g.font='bold 11px Arial';g.fillStyle='#fff';g.fillText('T',x,y+1)
 }
}

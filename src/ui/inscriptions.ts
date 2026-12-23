import type {Point} from '../world/tiles'
import {distance,project} from '../game/places'
import {along,canRide,type Entry,type Street,type RailData} from '../game/gazetteer'
import type {Canvas,View} from './paper'
import type {Plan} from '../game/directions'
import {monument} from './silhouettes'

export type Layer='Places'|'Tube'|'Vehicles'|'Races'
export const layer=(kind:Entry['kind']):Layer=>kind==='Station'||kind==='Entrance'?'Tube':kind==='Race'?'Races':
 kind==='Pier'||kind==='Bike dock'||kind==='Car bay'?'Vehicles':'Places'
export type Hit={x:number,y:number,w:number,h:number,entry:Entry}
export type Scene={highlight?:string,here:Point,yaw:number,focus?:Entry,layers:Set<Layer>,plan?:Plan,mark?:Point,blocked:number[][]}

const navy='#1c3043',paper='#fffaec',vermillion='#d5472b',bottle='#186958',ocean='#216681'
const {hypot,abs,min,max,sin,cos,PI}=Math
const districts:[string,number,number][]=[
 ['MAYFAIR',-1775,-1093],['SOHO',-1027,-1420],['COVENT GARDEN',-132,-1146],
 ['WESTMINSTER',-623,163],['SOUTH BANK',557,-683],['SOUTHWARK',1705,-528],
 ['THE CITY',2230,-1512],['ST JAMES’S',-941,-544],['BAYSWATER',-3502,-1423],
 ['BELGRAVIA',-2083,154],['THE STRAND',226,-1031],['BOROUGH',1941,-248]
]
export function connectingPoint([x,y]:Point,rail:RailData,name:string){
 const paths:Point[]=[]
 for(const service of rail.lines){
  if(!service.stops.includes(name))continue
  let best=180,p:Point|undefined
  for(const row of service.paths)for(let i=1;i<row.length;i++){
   const [a,b]=row[i-1],u=row[i][0]-a,v=row[i][1]-b
   const t=max(0,min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
   const tx=a+t*u,ty=b+t*v,d=hypot(x-tx,y-ty)
   if(d<best){best=d;p=[tx,ty]}
  }
  if(p&&best>4&&!paths.some(q=>distance(p!,q)<8))paths.push(p)
 }
 return paths
}
export function lettering(entries:Entry[],streets:Street[],rail:RailData){
 const glyphs=entries.filter(e=>e.kind!=='Street')
 const connections=new Map<Entry,Point[]>()
 for(const e of glyphs)if(e.kind==='Station')connections.set(e,connectingPoint(e.pt,rail,e.name))
 return function print(g:Canvas,view:View,w:number,h:number,scene:Scene){
  const {cx,cz,scale:s}=view
  const {toMap:xy}=project(w,h,s,cx,cz)
  const hits:Hit[]=[],boxes=scene.blocked.slice()
  const overview=s<.345,show=(x:number,y:number,d=24)=>x>-d&&y>-d&&x<w+d&&y<h+d
  function fits(x:number,y:number,r:number,b:number){
   if(x<r+5||y<b+5||x>w-r-5||y>h-b-5)return false
   for(const rect of boxes)if(abs(rect[0]-x)<rect[2]+r&&abs(rect[1]-y)<rect[3]+b)return false
   return true
  }
  function reserve(x:number,y:number,r:number,b:number,e?:Entry){
   boxes.push([x,y,r,b])
   if(e)hits.push({x,y,w:r,h:b,entry:e})
  }
  g.textBaseline='middle';g.textAlign='center';g.lineJoin='round';g.lineCap='round'
  function stroke(c:string,r:number){
   g.strokeStyle=c;g.lineWidth=r;g.stroke()
  }
  function fill(c:string){g.fillStyle=c;g.fill()}
  function circle(x:number,y:number,r:number,c:string,border=paper,thick=1.6){
   g.beginPath();g.arc(x,y,r,0,PI*2);fill(c)
   if(thick)stroke(border,thick)
  }
  function rule(x:number,y:number,u:number,v:number,c:string,r:number){
   g.beginPath();g.moveTo(x,y);g.lineTo(u,v);stroke(c,r)
  }
  function label(text:string,x:number,y:number,ink:string,halo=paper,thick=3.6){
   g.strokeStyle=halo;g.fillStyle=ink;g.lineWidth=thick
   g.strokeText(text,x,y);g.fillText(text,x,y)
  }
  function tag(e:Entry,x:number,y:number,d:number,ink:string,size:number,font='Arial'){
   g.font='bold '+size+'px '+font
   const r=g.measureText(e.name).width/2+3,b=size*.55+2
   if(e.pt===(scene.focus?.pt??scene.mark))d+=5
   for(const [u,v] of [[0,d+b+1],[0,-d-b-1],[d+r,0],[-d-r,0],[r*.62,d+b+1],[-r*.62,d+b+1]]){
    if(!fits(x+u,y+v,r,b))continue
    reserve(x+u,y+v,r,b,e);label(e.name,x+u,y+v,ink)
    return
   }
  }
  const [px,py]=xy(...scene.here)
  reserve(px,py,16,16)
  const on=scene.layers,filter=scene.highlight
  const service=filter?rail.lines.filter(l=>l.name===filter):undefined
  if(on.has('Tube'))for(const [e,all] of connections){
   const paths=service?connectingPoint(e.pt,{lines:service,stations:[]},e.name):all
   const [x,y]=xy(...e.pt)
   for(const point of paths){
    const [u,v]=xy(...point)
    if(!show(x,y)&&!show(u,v)||hypot(u-x,v-y)<5)continue
    const width=s<.54?2.7:4.1
    rule(x,y,u,v,navy,width+1.8);rule(x,y,u,v,paper,width)
    circle(u,v,width*.67,paper,navy,1)
   }
  }
  if(scene.plan)for(const leg of scene.plan.legs){
   if(!leg.points.length)continue
   const c=leg.mode==='tube'?leg.line==='Jubilee'?'#415569':'#2536a5':leg.mode==='bike'?bottle:vermillion
   g.beginPath()
   for(const v of leg.points)g.lineTo(...xy(...v))
   stroke(paper,8.6);stroke(navy,6.2)
   if(leg.mode==='foot')g.setLineDash([1.4,5.8])
   stroke(leg.mode==='foot'?paper:c,4.3)
   g.setLineDash([])
   if(leg.mode==='tube'){
    circle(...xy(...leg.points[0]),6,paper,navy,2.3)
    circle(...xy(...leg.points.at(-1)!),6,paper,navy,2.3)
   }
  }
  const places:Hit[]=[],stations:Hit[]=[]
  const flags=new Map(glyphs.filter(e=>e.kind==='Race').map((e,i)=>[e,i+1]))
  for(const e of glyphs){
   if(!on.has('Tube')||e.kind!=='Station'||service&&!service.some(l=>l.stops.includes(e.name)))continue
   const [x,y]=xy(...e.pt)
   if(!show(x,y))continue
   const active=canRide(e.name)
   const r=overview&&!service?4.2:active?7.35:5.45
   if(hypot(x-px,y-py)<r+13)continue
   circle(x,y,r,paper,navy,active?2.7:1.7)
   if(active)circle(x,y,r*.53,vermillion,paper,0)
   reserve(x,y,r+1,r+1,e)
   stations.push({entry:e,x,y,w:r,h:r})
  }
  // Landmarks may share a street corner with a station or a race start.
  // Move an illustration aside only if its true position is already occupied.
  for(const e of glyphs){
   if(filter||!on.has(layer(e.kind))||e.kind!=='Landmark')continue
   const [x,y]=xy(...e.pt)
   if(!show(x,y,42))continue
   const size=overview?34:s<.66?42:s<1.9?51:62,r=size*.5
   let chosen=false
   for(const [dx,dy] of [[0,0],[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,-1],[-1,1],[1,1],[0,-1.63],[0,1.63],[-1.65,0],[1.65,0]]){
    const a=x+(size+5)*dx,b=y+(size+4)*dy
    if(!fits(a,b,r+1,r+1))continue
    if(dx||dy){
     rule(x,y,a,b,paper,3);rule(x,y,a,b,'#405267',1)
     circle(x,y,2.7,navy,paper,1)
    }
    reserve(a,b,r+1,r+1,e)
    places.push({entry:e,x:a,y:b,w:r,h:r})
    chosen=true;break
   }
   if(!chosen)circle(x,y,4,navy)
  }
  for(const {x,y,w:r,entry:e} of places)tag(e,x,y,r+1,navy,overview?13:s<.63?14:16,'Georgia')
  if(!overview||service)for(const {entry:e,x,y,w:r} of stations){
   if(filter||e.name!=='Hyde Park Corner'&&e.name!=='Piccadilly Circus'||!on.has('Places')||s>1.35)tag(e,x,y,r+1,navy,canRide(e.name)?14:12)
  }
  for(const e of glyphs){
   const {kind,pt}=e
   if(filter||kind==='Station'||kind==='Landmark'||!on.has(layer(kind)))continue
   const [x,y]=xy(...pt)
   if(!show(x,y))continue
   if(kind==='Entrance'){
    if(s<1.14||!fits(x,y,5,5))continue
    g.fillStyle=navy;g.fillRect(x-7,y-7,14,14);g.font='bold 10px Arial'
    g.fillStyle=paper;g.fillText('E',x,y)
    reserve(x,y,8,8,e);continue
   }
   if(kind==='Race'){
    const r=overview?8:10
    for(const [a,b] of [[x,y],[x+18,y-14],[x-18,y-14],[x+22,y+15],[x-22,y+15],[x,y-36],[x+33,y-32],[x-34,y-31],[x+44,y]]){
     if(!fits(a,b,r+1,r+1))continue
     rule(x,y,a,b,paper,3);rule(x,y,a,b,vermillion,1.45)
     circle(a,b,r,vermillion)
     g.font='bold '+(overview?11:13)+'px Arial';g.fillStyle='white'
     g.fillText(String(flags.get(e)),a,b+.55)
     reserve(a,b,r+1,r+1,e);break
    }
    continue
   }
   const pier=kind==='Pier',bike=kind==='Bike dock'
   const radius=s<.56?pier?4:2.55:s<1.15?5:8.1
   if(!fits(x,y,radius+1,radius+1))continue
   if(bike&&s<.39&&hits.some(a=>a.entry.kind===kind&&hypot(a.x-x,a.y-y)<32))continue
   const colour=pier?ocean:bike?bottle:'#ad682a'
   circle(x,y,radius,colour,paper,radius<4?.99:1.64)
   if(radius>7){
    g.fillStyle='white';g.font='bold 10.5px Arial'
    g.fillText(pier?'P':bike?'B':'C',x,y+.54)
   }
   reserve(x,y,radius+2,radius+2,e)
   if(pier&&s>.7||s>1.84)tag(e,x,y,radius+2,colour,12)
  }
  // Keep the engravings intact where race leaders meet their pins.
  for(const {x,y,w:r,entry:e} of places)monument(g,e.name,x,y,2*r)
  if(s>.39){
   const riverNames:Point[]=[]
   const text='R i v e r   T h a m e s'
   const px=min(20,12.4+s*2)
   g.font='italic '+px+'px Georgia'
   const r=g.measureText(text).width*.5
   for(const [a,b,angle] of [[775,-1009,-.087],[-23,-239,-1.47],[2812,-762,.302],[-53,162,-1.49],[1763,-994,.274]]){
    const [x,y]=xy(a,b)
    const dx=abs(cos(angle))*r+abs(sin(angle))*px*.62
    const dy=abs(sin(angle))*r+abs(cos(angle))*px*.62
    if(s<.71&&angle===-1.49||!fits(x,y,dx,dy)||riverNames.some(([u,v])=>hypot(x-u,y-v)<660))continue
    riverNames.push([x,y]);reserve(x,y,dx,dy)
    g.save();g.translate(x,y);g.rotate(angle)
    label(text,0,0,'#215671','#b7e1e9',3)
    g.restore()
   }
  }
  if(s>.3&&s<1.29){
   for(const [name,a,b] of districts){
    const [x,y]=xy(a,b)
    g.font='bold '+(s<.6?12:16)+'px Georgia'
    const text=name.split('').join(' '),r=g.measureText(text).width/2
    if(!fits(x,y,r,11))continue
    label(text,x,y,'#81664d','#fffbe9dd',3.7);reserve(x,y,r,11)
   }
  }
  if(s>.39){
   const printed=new Map<string,Point[]>()
   for(const road of streets){
    if(road.rank<1&&s<.98||road.rank===1&&s<.71)continue
    const {name,length}=road
    const px=road.rank>=2?min(15,10+2.5*s):min(13,9.8+1.8*s)
    if(length*s<name.length*px*.35)continue
    g.font=(road.rank>1?'bold ':'')+px+'px Arial'
    const width=g.measureText(name).width
    if(length*s<width*.95)continue
    const gap=width*.5/s
    const count=max(1,Math.floor(length*s/(width+58)))
    for(let i=0;i<count;i++){
     const m=(i+.5)*length/count
     const [x,y]=xy(...along(road,m))
     if(!show(x,y)||printed.get(name)?.some(([a,b])=>hypot(x-a,y-b)<max(280,2*width)))continue
     const [x0,y0]=xy(...along(road,m-gap)),[x1,y1]=xy(...along(road,m+gap))
     const dx=x1-x0,dy=y1-y0
     if(hypot(dx,dy)<.923*width||hypot(x-(x0+x1)/2,y-(y0+y1)/2)>px*.74)continue
     const angle=Math.atan2(dx<0?-dy:dy,abs(dx)),a=cos(angle),b=sin(angle)
     const r=abs(a)*width/2+abs(b)*px/2+2,t=abs(b)*width/2+abs(a)*px/2+3
     if(!fits(x,y,r,t))continue
     reserve(x,y,r,t)
     if(!printed.has(name))printed.set(name,[])
     printed.get(name)!.push([x,y])
     g.save();g.translate(x,y);g.rotate(angle)
     label(name,0,0,'#594b3e',road.rank>=2?'#ffdfa0':'#fffdf2',2.9)
     g.restore()
    }
   }
  }
  const active=scene.focus?.pt??scene.mark
  if(active){
   const [x,y]=xy(...active)
   const plate=places.find(p=>hypot(x-p.x,y-p.y)<3)
   const d=plate?plate.w+1:11
   circle(x,y,d,'#ffffff00',paper,6)
   circle(x,y,d,'#ffffff00','#da4728',3)
   if(!plate)circle(x,y,4,vermillion)
  }
  g.save();g.translate(px,py);g.rotate(-scene.yaw)
  circle(0,0,18,'#2865ff32','#2158cf66',1)
  g.beginPath();g.moveTo(0,-15);g.lineTo(10.6,11);g.lineTo(0,6.8);g.lineTo(-10.6,11);g.closePath()
  fill('#1559d1');stroke(navy,4.7);stroke('white',2.57)
  g.restore()
  return hits
 }
}

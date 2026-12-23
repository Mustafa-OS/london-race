import * as T from 'three/webgpu'
import {towerCoords,type TileWorld,type Spot} from './tiles'
import {pierGate} from './quay'
import {shipClearance} from './moored'
import type {Parked} from './parking'

// Pier-local X runs along the quay and +Z points out into the river.
// The same plane and perimeters drive the gangway mesh and all foot contacts.
type Berth={x:number,z:number,c:number,s:number,length:number}
type Pier=Berth&{rise:number,deck:number,heading:number}
const half=1.35,sill=1.12,end=7.5,width=4.4,gate=4.1,off=1.6
const originX=(a:Berth,u:number,v:number)=>a.x+a.c*u-a.s*v
const originZ=(a:Berth,u:number,v:number)=>a.z+a.s*u+a.c*v
const across=(a:Berth,x:number,z:number)=>(x-a.x)*a.c+(z-a.z)*a.s
const along=(a:Berth,x:number,z:number)=>(z-a.z)*a.c-(x-a.x)*a.s
const height=(a:Pier,v:number)=>a.deck+a.rise*T.MathUtils.clamp(1-v/a.length,0,1)
function point(a:Pier,u:number,v:number,y=height(a,v)){
 return new T.Vector3(originX(a,u,v),y,originZ(a,u,v))
}

// The data includes both ferry terminals and the centres of pier ways, some
// on top of other walkways. Project onto long enough bank segments first,
// then move along the bank to find the nearest unobstructed walk.
function candidates(w:TileWorld,[x,z]:Spot){
 const list:(Berth&{cost:number})[]=[]
 for(const line of w.places.river)for(let i=0;i<line.length;i++){
  const [a,b]=line[i],[u,v]=line[(i+1)%line.length]
  if(x<Math.min(a,u)-90||x>Math.max(a,u)+90||z<Math.min(b,v)-90||z>Math.max(b,v)+90)continue
  const d=Math.hypot(u-a,v-b)
  if(d<5)continue
  const c=(u-a)/d,s=(v-b)/d
  const centre=T.MathUtils.clamp((x-a)*c+(z-b)*s,2,d-2)
  const out=(z-b)*c-(x-a)*s
  if(Math.abs(out)<7||Math.abs(out)>82)continue
  const length=Math.max(18,Math.abs(out)-width/2)
  for(let t=centre-50;t<=centre+50;t+=2.5){
   if(t<1.99||t>d-1.99)continue
   const px=a+t*c,pz=b+t*s,dir=Math.sign(out)
   // The London Eye's surveyed concrete plinth projects over the water.
   if(Math.abs((px-104.08)*.995+(pz+293.24)*.104-13)<10&&
      Math.abs((pz+293.24)*.995-(px-104.08)*.104)<43)continue
   const cost=Math.hypot(px-(length+width+off)*s*dir-x,pz+(length+width+off)*c*dir-z)+length*.08
   if(cost<60)list.push({x:px,z:pz,c:c*dir,s:s*dir,length,cost})
  }
 }
 return list.sort((a,b)=>a.cost-b.cost)
}

function fit(w:TileWorld,a:Berth):Pier|undefined{
 const {x,z,length}=a
 const X=(u:number,v:number)=>originX(a,u,v),Z=(u:number,v:number)=>originZ(a,u,v)
 const ox=X(0,-sill),oz=Z(0,-sill)
 if(w.wet(ox,oz)||!w.wet(X(0,.6),Z(0,.6))||w.solid(ox,oz,1.55)||w.solid(X(0,-2),Z(0,-2),1))return
 for(const objects of [w.places.lamps,w.places.trees])for(let i=0;i<objects.length;i++){
  const p=objects[i]
  if(Math.abs(p[0]-ox)<3&&Math.abs(p[1]-oz)<3&&Math.hypot(p[0]-ox,p[1]-oz)<2.16)return
 }
 // A shore fence can straddle a tile seam. Include its full span.
 for(let i=Math.floor((x-6)/250);i<=Math.floor((x+6)/250);i++){
  for(let j=Math.floor((z-6)/250);j<=Math.floor((z+6)/250);j++){
   for(const [kind,u,,v,,span] of w.loaded.get(i+'_'+j)?.props??[]){
    if(Math.abs(u-x)>8||Math.abs(v-z)>8)continue
    const radius=kind==='railing'?span/2:kind==='bollard'?.22:1.45
    if(Math.abs(across(a,u,v))<half+radius+.15&&Math.abs(along(a,u,v)+1.15)<1.4+radius)return
   }
  }
 }
 const bank=w.surface(ox,oz),base=w.contact(ox,oz,bank.y)
 if(!base||bank.kind===1||bank.kind===3)return
 let high=base.y,low=base.y
 for(const u of [-1.24,0,1.24]){
  for(const v of [-sill-.23,-sill,-.51,-.13]){
   const sample=w.contact(X(u,v),Z(u,v),base.y)
   if(!sample||Math.abs(sample.y-base.y)>.42)return
   high=Math.max(high,sample.y)
   if(v<=-sill)low=Math.min(low,sample.y)
  }
 }
 const deck=w.index.water+.78,rise=high+.045-deck
 if(high-low>.125||rise<0||rise/length>.22)return
 const pier:Pier={...a,rise,deck,heading:1}
 // Reject bridges and low paths at walking height. The elevated walk at
 // Blackfriars has headroom to pass underneath it.
 for(let v=.7;v<length+width;v+=1){
  const r=v<length?half:end
  for(let u=-r;u<=r+.01;u+=v<length?half:1.5){
   const px=X(u,v),pz=Z(u,v),p=w.contact(px,pz)
   const tower=towerCoords(px,pz)
   if(shipClearance(px,pz)<.62||p&&p.y<height(pier,v)+2.65||Math.abs(tower.u)<24&&Math.abs(tower.s)<170)return
  }
 }
 const berth=length+width+off
 for(const u of [-end,0,end]){
  for(const v of [length,berth]){
   const px=X(u,v),pz=Z(u,v)
   if(shipClearance(px,pz)<1.45||!w.wet(px,pz)||w.solid(px,pz,1.2)||w.surface(px,pz).kind===1)return
  }
 }
 for(const sign of [1,-1]){
  let clear=true
  for(let k=-3;k<=13;k+=2){
   const px=X(k*sign,berth),pz=Z(k*sign,berth)
   if(shipClearance(px,pz)<1.84||!w.wet(px,pz)||w.solid(px,pz,1.3)||w.surface(px,pz).kind===1){
    clear=false;break
   }
  }
  if(clear){pier.heading=sign;return pier}
 }
}

export function jetty(scene:T.Scene,w:TileWorld){
 const piers:Pier[]=[],boats:Parked[]=[]
 const sites:Spot[]=[]
 for(const p of w.places.piers)if(!sites.some(([x,z])=>Math.hypot(p[0]-x,p[1]-z)<=40))sites.push(p)
 const pending=new Map(sites.map(p=>[p,[] as Berth[]]))
 const meshes:T.Mesh[]=[]
 let paint:T.MeshStandardMaterial|undefined
 const progress=finish(sites)
 function* prepare(){
  while(!paint){
   const next=progress.next()
   if(next.done)paint=next.value
   else yield
  }
  return paint
 }
 async function sample(){
  // Match the normalised vertex types used for the pier without building a berth.
  for(const _ of prepare())await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
  const g=new T.BoxGeometry()
  const n=g.attributes.position.count
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(n*4),4,true))
  g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(n*2),2,true))
  const mesh=new T.Mesh(g,paint!)
  mesh.name='Pier finishes';mesh.receiveShadow=true
  return mesh
 }
 function* install(site:Spot,pier:Pier){
  const [x,z,name]=site
  paint??=yield* prepare()
  const mesh=yield* draw(pier,sites.indexOf(site),paint,rows(sites.length))
  mesh.name=name
  scene.add(mesh)
  meshes.push(mesh)
  piers.push(pier)
  pierGate(w,pier.x,pier.z)
  const position=point(pier,0,pier.length+width+off,w.index.water)
  const angle=Math.atan2(-pier.c*pier.heading,-pier.s*pier.heading)
  boats.push({id:'boat@'+x+'/'+z,position,mode:'boat',angle})
 }
 let building:Generator<void>|undefined
 function update(p:T.Vector3){
  // Spread placement and geometry work across frames after Play. Once built,
  // the small permanent installations and their vehicle IDs never change.
  for(const mesh of meshes)mesh.visible=mesh.position.distanceToSquared(p)<440**2
  if(building){
   if(building.next().done)building=undefined
   return
  }
  let closest:Spot|undefined,distance=320**2
  for(const [spot,choices] of pending){
   const [x,z]=spot,d=(x-p.x)**2+(z-p.z)**2
   if(d>=distance||!w.readyAt({x,z}))continue
   const a=choices[0]
   if(a&&(!w.readyAt(a)||w.expanded&&!w.pavement(Math.floor(a.x/250),Math.floor(a.z/250))))continue
   closest=spot;distance=d
  }
  if(!closest)return
  const list=pending.get(closest)!
  if(!list.length){
   list.push(...candidates(w,closest))
   if(!list.length)pending.delete(closest)
   return
  }
  const pier=fit(w,list.shift()!)
  if(!pier){if(!list.length)pending.delete(closest);return}
  pending.delete(closest)
  building=install(closest,pier)
 }
 function floor(x:number,z:number){
  for(const a of piers){
   const u=Math.abs(across(a,x,z)),v=along(a,x,z)
   if(v>=-sill&&v<=a.length+width&&u<=(v<a.length?half:end))return height(a,v)
  }
 }
 function blocked(x:number,y:number,z:number,r:number){
  for(const a of piers){
   const u=Math.abs(across(a,x,z)),v=along(a,x,z),d=v-a.length
   const b=r+.09
   if(u>end+b||v< -sill-b||d>width+b||y<height(a,v)-1.85)continue
   if(y<a.deck+3.3&&(u-end+.59)**2+Math.min((d-.416)**2,(d-width+.44)**2)<(r+.238)**2)return true
   if(y>height(a,v)+1.16)continue
   if(d<b&&Math.abs(u-half)<b||Math.abs(d)<b&&u>half-b||
      d> -b&&Math.abs(u-end)<b||Math.abs(d-width)<b&&u>gate-b)return true
  }
  return false
 }
 function landing(p:T.Vector3){
  if(Math.abs(p.y-w.index.water)>1.5)return
  for(const a of piers){
   const u=across(a,p.x,p.z),v=along(a,p.x,p.z)-a.length-width
   if(Math.abs(u)<gate&&v>0&&v<=2.65)return point(a,T.MathUtils.clamp(u,-2.75,2.75),a.length+width-.89)
  }
 }
 return {update,sample,get boats():readonly Parked[]{return boats},floor,landing,blocked}
}

const enamel=0,alloy=1,rubber=2,light=3,wood=4,plates=8
const rows=(n:number)=>Math.max(16,2**Math.ceil(Math.log2(plates+n)))

// One narrow atlas for the whole river. The grooves, fixings and lamp flutes
// stay sharp at walking distance without hundreds of additional meshes.
function* finish(sites:Spot[]){
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.23})
 if(typeof document==='undefined')return paint
 const sheet=document.createElement('canvas'),emit=document.createElement('canvas')
 const count=rows(sites.length)
 sheet.width=512;sheet.height=count*64
 emit.width=256;emit.height=count*32
 const g=sheet.getContext('2d')!,e=emit.getContext('2d')!
 let seed=77231
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 function rect(x:number,y:number,w:number,h:number,c:string){
  g.fillStyle=c;g.fillRect(x,y,w,h)
 }
 rect(0,0,512,sheet.height,'#fafafa')
 e.fillStyle='black';e.fillRect(0,0,emit.width,emit.height)
 yield
 for(let i=0;i<plates;i++){
  g.setTransform(1,0,0,1,0,i*64)
  if(i===light){
   for(let j=0;j<512;j+=32)rect(j,0,12,64,'#fff0ca')
   e.fillStyle='#ffbe73';e.fillRect(0,i*32,256,32)
  }else if(i>=wood){
   for(let j=0;j<1100;j++){
    rect(rng()*512,rng()*63,2+rng()*140,.25+rng()*1.25,rng()<.4?'#40302027':'#916c4e16')
   }
   for(let j=11;j<56;j+=6){
    rect(0,j,512,1,'#26160651');rect(0,j+1,512,.83,'#ffffff66')
   }
   for(const x of [19,493])for(const y of [17,47]){
    g.beginPath();g.arc(x,y,2.6,0,Math.PI*2);g.fillStyle='#403a33';g.fill()
    rect(x-1,y-1.6,2,2,'#e8e1cb')
   }
  }else{
   for(let j=0;j<550;j++)rect(rng()*512,rng()*63,rng()*18,.83,'#68594c22')
  }
  if(i>=wood||i%2)yield
 }
 sites.forEach(([, ,name],i)=>{
  const slot=plates+i
  g.setTransform(1,0,0,1,0,slot*64)
  rect(0,0,512,64,'#0b3443');rect(5,4,61,56,'#207c82')
  // Boat silhouette, individual boarding number and actual place name.
  rect(24,22,23,10,'#fff5dc');rect(29,16,12,7,'#fff5dc')
  g.fillStyle='#fff5dc';g.beginPath()
  g.moveTo(14,34);g.lineTo(56,34);g.lineTo(45,44);g.lineTo(21,44);g.fill()
  rect(16,48,39,2,'#fff5dc')
  g.textAlign='center';g.textBaseline='middle';g.font='bold 31px Arial'
  g.fillText(name,253,33,350)
  rect(438,13,1,38,'#d79e5a')
  g.fillStyle='#ffca72';g.font='bold 29px Arial'
  g.fillText('P'+String(i+1).padStart(2,'0'),471,33,53)
  e.globalAlpha=.41;e.drawImage(sheet,0,slot*64,512,64,0,slot*32,256,32)
 })
 const channels=new Uint8Array(count*4)
 for(let i=0;i<count;i++){
  const rough=i===alloy?66:i===rubber?198:i>=wood&&i<plates?122:92
  channels.set([0,rough,i===alloy?183:i===enamel?58:5,255],(count-1-i)*4)
 }
 const surface=new T.DataTexture(channels,1,count)
 surface.needsUpdate=true
 paint.roughnessMap=paint.metalnessMap=surface
 paint.roughness=paint.metalness=1
 paint.map=new T.CanvasTexture(sheet);paint.map.colorSpace=T.SRGBColorSpace
 paint.map.anisotropy=4
 paint.emissiveMap=new T.CanvasTexture(emit);paint.emissiveMap.colorSpace=T.SRGBColorSpace
 paint.emissive.setScalar(1.74)
 return paint
}

const navy=0x184054,steel=0xa8b2b4,iron=0x344046,black=0x191e21,ivory=0xf0eee2
const amber=0xf3b343,red=0xe24b1c
const planks=[0x9d8068,0x997964,0xab8c70,0x937766,0xb79376,0xa58467]
const cube=new T.BoxGeometry(),pin=new T.CylinderGeometry(1,1,1,12)
const ring=new T.TorusGeometry(.318,.077,10,48),cord=new T.TorusGeometry(.425,.013,6,40)
const label=new T.PlaneGeometry(),up=new T.Vector3(0,1,0)
const reverse=new T.Quaternion().setFromAxisAngle(up,Math.PI)

// Bake scaled and sheared primitives directly into one indexed draw per pier.
function* draw(a:Pier,number:number,paint:T.MeshStandardMaterial,count:number){
 const parts:{g:T.BufferGeometry,m:T.Matrix4,tint:number,tile:number}[]=[]
 let vertices=0,triangles=0
 const p=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3()
 const q=new T.Quaternion(),identity=new T.Quaternion(),color=new T.Color()
 function part(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,
               tint:number,tile=enamel,slope=0,rotation=identity){
  const m=new T.Matrix4().compose(p.set(x,y,z),rotation,n.set(w,h,d))
  m.elements[9]+=slope*d
  parts.push({g,m,tint,tile})
  vertices+=g.attributes.position.count
  triangles+=g.index!.count/3
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,tile=enamel,slope=0)=>
  part(cube,x,y,z,w,h,d,tint,tile,slope)
 const post=(x:number,y:number,z:number,r:number,h:number,tint:number,tile=enamel)=>
  part(pin,x,y,z,r,h,r,tint,tile)
 function pipe(x:number,y:number,z:number,u:number,v:number,t:number,r:number,tint=steel,tile=alloy){
  p.set(u-x,v-y,t-z)
  const h=p.length()
  q.setFromUnitVectors(up,p.normalize())
  part(pin,(x+u)/2,(y+v)/2,(z+t)/2,r,h,r,tint,tile,0,q)
 }
 function sign(z:number,y:number,w:number){
  box(0,y,z,w+.08,.48,.165,navy)
  for(const side of [-1,1]){
   part(label,0,y,z+side*.085,w,.437,1,0xffffff,plates+number,0,side===1?identity:reverse)
  }
  box(0,y-.247,z,w-.12,.02,.128,ivory,light)
  box(0,y+.246,z,w+.12,.025,.23,steel,alloy)
 }
 const L=a.length,r=a.rise,edge=L+width,slope=-r/L
 const level=(v:number)=>height(a,v)-a.deck
 // A short flat hinge plate on dry land, then a rigid open-web steel ramp.
 box(0,r-.13,-sill/2,half*2,.26,sill,iron,alloy)
 for(let i=0;i<7;i++)box(0,r-.006,-(i+.5)*sill/7,2*half,.018,.14,i===6?amber:steel,alloy)
 box(0,r/2-.152,L/2,half*2,.225,L,iron,alloy,slope)
 const boards=Math.ceil(L/.178)
 for(let i=0;i<boards;i++){
  const z=(i+.5)*L/boards
  box(0,level(z)-.025,z,2*half-.13,.05,L/boards-.008,planks[(i*7+number)%planks.length],wood+i%4,slope)
 }
 const bays=Math.ceil(L/2.55)
 for(const side of [-1,1]){
  const x=side*half
  box(x,r/2-.113,L/2,.155,.41,L,navy,enamel,slope)
  box(x,r/2+.106,L/2,.119,.033,L,steel,alloy,slope)
  for(let i=0;i<=bays;i++){
   const z=i*L/bays,y=level(z)
   box(x,y+.513,z,.077,1.012,.085,ivory)
   box(x,y+.136,z,.106,.21,.104,navy)
   if(i<bays){
    const t=(i+1)*L/bays
    pipe(x,y+(i%2?.126:.91),z,x,level(t)+(i%2?.91:.126),t,.032,ivory,enamel)
   }
   if(i%3===1)box(x-side*.062,y+.175,z,.029,.07,.26,ivory,light)
  }
  for(const h of [.36,.64,1.043]){
   const radius=h===1.043?.044:.013
   pipe(x,r+h,0,x,h,L,radius)
   pipe(x,r+h,-sill,x,r+h,0,radius)
  }
  box(x,r+1.4,-sill+.07,.12,2.8,.14,navy)
  box(x,r+.073,-sill+.07,.21,.16,.22,steel,alloy)
  box(x,r+1.44,-sill+.07,.141,.18,.153,amber)
  box(x,r+2.327,-sill+.07,.147,.065,.157,steel,alloy)
 }
 sign(-sill+.07,r+2.697,2.93)
 yield
 // Floating tray, hardwood deck, toothed safety edge and rubber rubbing strakes.
 box(0,-.563,L+width/2,2*end,.974,width,navy)
 box(0,-.104,L+width/2,2*end+.043,.11,width+.082,steel,alloy)
 for(let i=0;i<24;i++){
  const z=L+(i+.5)*width/24
  let left=-end
  for(let j=0;j<5;j++){
   const right=j===4?end:left+(j===0?1+(i%3)*.95:3.57)
   box((left+right)/2,-.033,z,right-left-.009,.066,width/24-.008,planks[(i*5+j*7+number)%6],wood+(i+j)%4)
   left=right
  }
 }
 box(0,.005,edge-.201,2*gate,.011,.126,amber)
 for(let i=-19;i<=19;i++)box(i*.208,.007,edge-.307,.086,.014,.055,amber)
 for(const z of [L,edge]){
  box(0,-.429,z,2*end+.12,.208,.178,black,rubber)
  box(0,-.296,z,2*end+.046,.064,.13,ivory)
 }
 for(let j=-3;j<=3;j++){
  const x=j*2.17
  box(x,-.508,edge+.098,.28,.863,.177,black,rubber)
  for(const s of [-1,1])box(x+s*.085,-.505,edge+.188,.026,.776,.023,iron,rubber)
 }
 function fence(x:number,z:number,u:number,v:number){
  const steps=Math.ceil(Math.hypot(x-u,z-v)/2.2)
  for(let j=0;j<=steps;j++){
   const t=j/steps,c=x+(u-x)*t,s=z+(v-z)*t
   post(c,.523,s,.042,1.04,ivory)
   post(c,.063,s,.082,.13,navy)
  }
  for(const y of [.267,.49,.72,1.042])pipe(x,y,z,u,y,v,y>1?.042:.014)
 }
 for(const side of [-1,1]){
  const x=side*(end-.067)
  fence(side*half,L,x,L)
  fence(x,L+.094,x,edge-.094)
  fence(x,edge,side*gate,edge)
  // A pair of guide piles with water stains, a roller collar, and a caged lantern.
  const b=side*(end-.59)
  for(const z of [L+.416,edge-.44]){
   post(b,.751,z,.191,3.92,navy)
   post(b,.185,z,.253,.37,iron,alloy)
   post(b,.38,z,.26,.056,steel,alloy)
   post(b,2.28,z,.197,.24,ivory)
   post(b,2.537,z,.203,.115,amber)
   post(b,2.729,z,.238,.109,iron)
   post(b,2.982,z,.183,.416,ivory,light)
   for(let i=0;i<6;i++){
    const t=i*Math.PI/3
    post(b+Math.sin(t)*.182,2.982,z+Math.cos(t)*.182,.013,.42,iron)
   }
   post(b,3.209,z,.228,.052,iron)
   post(b,3.268,z,.151,.072,steel,alloy)
  }
  // Twin-horn cleats, fender mounts and a lifebuoy with a white grab line.
  for(const z of [L+.29,edge-.49]){
   const c=side*3.37
   box(c,.023,z,.46,.049,.19,iron,alloy)
   for(const h of [-1,1]){
    post(c+h*.085,.101,z,.039,.166,steel,alloy)
    pipe(c+h*.06,.16,z,c+h*.319,.21,z,.039)
   }
   pipe(c-.09,.164,z,c+.09,.164,z,.039)
  }
  const pos=side*4.964
  box(pos,.68,L+.093,.218,.789,.092,navy)
  box(pos,.993,L+.197,.196,.065,.205,steel,alloy)
  part(ring,pos,.596,L+.234,1,1,1,red)
  part(cord,pos,.596,L+.234,1,1,1,ivory)
  for(const s of [-1,1])for(const h of [-1,1]){
   pipe(pos+s*.253,.596+h*.253,L+.234,pos+s*.301,.596+h*.301,L+.234,.014,ivory)
  }
 }
 yield
 // Fill final buffers directly in bounded batches, including on first visit.
 const xyz=new Float32Array(vertices*3),normal=new Float32Array(vertices*3)
 const rgb=new Uint8Array(vertices*4),uv=new Uint16Array(vertices*2)
 const indices=new Uint16Array(triangles*3)
 let k=0,j=0,limit=0
 for(const {g,m,tint,tile} of parts){
  if(k>=limit){yield;limit=k+3072}
  nm.getNormalMatrix(m)
  const {position,normal:ns,uv:coords}=g.attributes
  const ids=g.index!
  for(let i=0;i<ids.count;i++)indices[j++]=ids.getX(i)+k
  color.setHex(tint)
  for(let i=0;i<position.count;i++,k++){
   p.fromBufferAttribute(position,i).applyMatrix4(m).toArray(xyz,k*3)
   n.fromBufferAttribute(ns,i).applyNormalMatrix(nm).toArray(normal,k*3)
   const u=coords.getX(i),v=coords.getY(i)
   const shade=255*(.74+.26*Math.min(1,Math.max(0,p.y+.38)))
   if(g===ring)color.setHex(Math.abs(Math.cos(u*Math.PI*4))<.28?ivory:red)
   rgb[k*4]=color.r*shade;rgb[k*4+1]=color.g*shade;rgb[k*4+2]=color.b*shade;rgb[k*4+3]=255
   uv[k*2]=65535*(.018+u*.964);uv[k*2+1]=65535*(1-(tile+.91-.82*v)/count)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
 geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
 geometry.setAttribute('color',new T.BufferAttribute(rgb,4,true))
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 geometry.setIndex(new T.BufferAttribute(indices,1))
 geometry.boundingBox=new T.Box3(new T.Vector3(-end-.1,-1.21,-sill-.2),new T.Vector3(end+.1,r+3.31,edge+.21))
 geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere())
 const mesh=new T.Mesh(geometry,paint)
 mesh.position.set(a.x,a.deck,a.z)
 mesh.rotation.y=-Math.atan2(a.s,a.c)
 mesh.castShadow=mesh.receiveShadow=true
 mesh.updateMatrix()
 mesh.matrixAutoUpdate=false
 return mesh
}

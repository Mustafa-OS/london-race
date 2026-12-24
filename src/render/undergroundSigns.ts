import * as T from 'three/webgpu'
import {Skin,type Rect} from './tubeMesh'
import {stationNames,streetSigns} from '../world/stations'
import type {TileWorld} from '../world/tiles'

// A shared backlit enamel atlas. Headers, names and distances are independent
// strips, so a new site doesn't require a new texture or material.
function enamel(){
 const canvas=document.createElement('canvas')
 canvas.width=2048
 canvas.height=1024
 const g=canvas.getContext('2d')!
 const navy='#0c234b',white='#fffef5',red='#d81c35'
 const rect=(x:number,y:number,w:number,h:number):Rect=>[
  (x+2)/2048,1-(y+h-2)/1024,(x+w-2)/2048,1-(y+2)/1024,
 ]
 g.textAlign='center'
 g.textBaseline='middle'
 g.fillStyle=navy
 g.fillRect(0,0,2048,1024)
 const names=stationNames.map(({name,colours},i)=>{
  const x=(i%4)*512,y=Math.floor(i/4)*88
  g.fillStyle=white
  g.font='bold 55px Arial'
  g.fillText(name,x+256,y+37,472)
  const w=488/colours.length
  colours.forEach((colour,j)=>{
   g.fillStyle=colour
   g.fillRect(x+12+j*w,y+71,w-4,12)
  })
  return rect(x,y,512,88)
 })
 // The angled slashes echo the larger entrance fascias. No transport logos.
 const y=714
 g.fillStyle=red
 g.fillRect(0,y,512,114)
 g.fillStyle=white
 for(let i=0;i<3;i++){
  const x=16+20*i
  g.beginPath()
  g.moveTo(x,y+83);g.lineTo(x+15,y+83)
  g.lineTo(x+35,y+31);g.lineTo(x+20,y+31)
  g.fill()
 }
 g.font='900 59px Arial'
 g.fillText('UNDERGROUND',297,y+60,397)
 const entrance=rect(0,y,512,114)
 const directions=[false,true].map((ahead,i)=>{
  const x=530+i*384
  g.fillStyle=red
  g.fillRect(x,y,346,114)
  g.fillStyle=white
  g.font='900 79px Arial'
  g.fillText('TUBE',x+220,y+61,202)
  // A driver looking into the +z face is travelling against the route.
  // That side shows a return arrow instead of a misleading forward arrow.
  g.strokeStyle=white
  g.lineWidth=12
  g.lineJoin='round'
  g.beginPath()
  if(ahead){
   g.moveTo(x+58,y+92);g.lineTo(x+58,y+22)
   g.moveTo(x+26,y+53);g.lineTo(x+58,y+22);g.lineTo(x+90,y+53)
  }else{
   g.moveTo(x+89,y+92);g.lineTo(x+89,y+50)
   g.bezierCurveTo(x+89,y+12,x+36,y+12,x+36,y+50)
   g.lineTo(x+36,y+83)
   g.moveTo(x+14,y+60);g.lineTo(x+36,y+83);g.lineTo(x+58,y+60)
  }
  g.stroke()
  return rect(x,y,346,114)
 })
 const distances=Array.from({length:26},(_,i)=>{
  const x=(i%13)*156,y=832+Math.floor(i/13)*96
  g.fillStyle=white
  g.fillRect(x,y,156,96)
  g.fillStyle=navy
  g.font='bold 52px Arial'
  g.fillText(i*10+' m',x+78,y+50,136)
  return rect(x,y,156,96)
 })
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=8
 const material=new T.MeshBasicMaterial({map,toneMapped:false})
 return {material,names,entrance,directions,distances}
}

function casting(paint:T.Material){
 const body=new Skin(paint)
 const black=0x17212a,gold=0xba995d,steel=0x81858a,blue=0x1d3351
 body.rod(black,.075,[0,-.1,0],[0,2.67,0],12)
 body.rod(black,.142,[0,-.1,0],[0,.54,0],12,true)
 for(const h of [.12,.49,.57,2.31,2.51])body.rod(h===.57||h===2.31?gold:steel,.107,[0,h,0],[0,h+.037,0],12,true)
 for(const side of [-1,1]){
  body.rod(black,.043,[0,2.22,0],[side*.68,2.61,0],8)
  body.rod(black,.026,[side*.33,2.42,0],[side*.33,2.61,0],8)
 }
 body.box(blue,0,3.13,0,2.55,1.06,.176,.38,1.15)
 body.box(black,0,2.594,0,2.58,.056,.205)
 body.box(gold,0,3.654,0,2.57,.034,.204)
 body.box(black,0,3.702,0,2.64,.067,.282)
 for(const s of [-1,1])body.box(steel,1.252*s,3.13,0,.022,1.04,.204)
 const group=new T.Group()
 body.append(group,'Enamel post')
 return (group.children[0] as T.Mesh).geometry
}

// Only two draws across the network. Repack the lettering on a change of
// visible sites, not every frame. The street survey already checked clearance.
function batch(scene:T.Scene,paint:T.Material){
 const atlas=enamel()
 const capacity=streetSigns.length
 const posts=new T.InstancedMesh(casting(paint),paint,capacity)
 posts.instanceMatrix.setUsage(T.DynamicDrawUsage)
 posts.name='Underground posts'
 const g=new T.BufferGeometry()
 const attr=(width:number)=>new T.BufferAttribute(new Float32Array(capacity*24*width),width).setUsage(T.DynamicDrawUsage)
 const pos=attr(3),uv=attr(2)
 g.setAttribute('position',pos)
 g.setAttribute('uv',uv)
 const faces=[]
 for(let i=0;i<capacity*24;i+=4)faces.push(i,i+1,i+2,i,i+2,i+3)
 g.setIndex(faces)
 const text=new T.Mesh(g,atlas.material)
 text.name='Underground lettering'
 posts.frustumCulled=text.frustumCulled=false
 scene.add(posts,text)
 const frame=new T.Matrix4()
 const active:number[]=[],levels:number[]=[]
 return (p:T.Vector3,w:TileWorld)=>{
  let k=0,changed=false
  for(let i=0;i<capacity;i++){
   const {x,z}=streetSigns[i]
   if((x-p.x)**2+(z-p.z)**2>185**2)continue
   const ground=w.contact(x,z)
   if(!ground)continue
   if(active[k]!==i||levels[k]!==ground.y)changed=true
   active[k]=i
   levels[k++]=ground.y
  }
  if(!changed&&posts.count===k)return
  posts.visible=text.visible=k>0
  posts.count=k
  let ptr=0
  for(let i=0;i<k;i++){
   const {x,z,angle,index,metres}=streetSigns[active[i]],y=levels[i]
   frame.makeRotationY(angle).setPosition(x,y,z)
   posts.setMatrixAt(i,frame)
   const dx=Math.sin(angle),dz=Math.cos(angle)
   for(const side of [-1,1]){
    const sheet=(a:number,b:number,c:number,d:number,[u,v,s,t]:Rect)=>{
     const edge=(across:number,h:number,l:number,m:number)=>{
      pos.setXYZ(ptr,x+side*(.094*dx+across*dz),y+h,z+side*(.094*dz-across*dx))
      uv.setXY(ptr++,l,m)
     }
     edge(a,b,u,v);edge(c,b,s,v);edge(c,d,s,t);edge(a,d,u,t)
    }
    sheet(-1.22,2.65,1.22,3.07,atlas.names[index])
    if(metres){
     sheet(-1.22,3.07,.45,3.61,atlas.directions[side===1?0:1])
     sheet(.45,3.07,1.22,3.61,atlas.distances[metres/10])
    }else sheet(-1.22,3.07,1.22,3.61,atlas.entrance)
   }
  }
  posts.instanceMatrix.needsUpdate=pos.needsUpdate=uv.needsUpdate=true
  g.setDrawRange(0,ptr/4*6)
 }
}

export function undergroundSigns(scene:T.Scene,paint:T.Material){
 let draw:ReturnType<typeof batch>|undefined
 return (p:T.Vector3,w:TileWorld)=>{
  if(!w.expanded)return
  draw??=batch(scene,paint)
  draw(p,w)
 }
}

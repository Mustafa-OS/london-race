import * as T from 'three/webgpu'
import {uv,vec2,vec3,texture,positionWorld,cameraPosition,normalWorldGeometry,min,max,mix,smoothstep} from 'three/tsl'

let preview:((frame?:HTMLCanvasElement|OffscreenCanvas)=>void)|undefined
export function hallPreview(frame?:HTMLCanvasElement|OffscreenCanvas){preview?.(frame)}

function wayfinding(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=768
 const g=c.getContext('2d')!
 g.fillStyle='#0e172b';g.fillRect(0,0,1024,768)
 g.font='bold 58px Arial'
 for(const sign of [-1,1]){
  const x=sign===-1?0:512
  const dark=sign===1?'#253453':'#1f4150'
  g.fillStyle=dark;g.fillRect(x+12,12,488,744)
  g.fillStyle='#fff7e9';g.font='bold 63px Arial'
  g.fillText(sign===1?'City journeys':'After hours',x+40,109,432)
  g.font='bold 35px Arial'
  g.fillText(sign===1?'Take the train':'Music by the water',x+43,160,408)
  g.fillStyle=sign===1?'#4986bd':'#c46047';g.fillRect(x+33,217,446,410)
  g.fillStyle='#f5bb63';g.beginPath();g.arc(x+222,405,132,0,Math.PI*2);g.fill()
  g.fillStyle=dark
  if(sign===1){
   g.fillRect(x+68,492,380,125)
   g.beginPath();g.arc(x+258,502,190,Math.PI,2*Math.PI);g.fill()
   g.fillStyle='#f4e9cc'
   g.fillRect(x+112,445,115,96);g.fillRect(x+287,445,115,96)
   g.fillRect(x+178,380,165,20)
   for(const u of [138,374]){
    g.beginPath();g.arc(x+u,580,13,0,2*Math.PI);g.fill()
   }
  }else{
   for(let k=0;k<44;k++){
    const h=65+42*Math.sin(k*.393)+74*Math.pow(Math.sin(k*.892),6)
    g.fillRect(x+34+k*10.1,559-h,10.5,h)
   }
   for(let i=0;i<7;i++)g.fillRect(x+33,553+i*11,446,7-i*.61)
  }
  g.fillStyle='#fff1d4';g.font='bold 26px Arial'
  g.fillText(sign===1?'JUBILEE    /    PICCADILLY':'RIVERLIGHT     /     SOUTH BANK',x+44,709,411)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 map.anisotropy=8
 return map
}

// A short view into a vestibule, projected from the viewer. Streetside
// buildings retain their closed shell. Parallax keeps the floor, ceiling,
// tiled walls and ticket machines behind the plane of the door.
export function passage(){
 const c=document.createElement('canvas')
 c.width=c.height=1024
 const g=c.getContext('2d')!
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{
  g.fillStyle=col;g.fillRect(x,y,w,h)
 }
 rect(0,0,1024,1024,'#363c4a')
 for(let j=0;j<21;j++)for(let i=0;i<9;i++)rect(i*128-64*(j%2),j*49,127,47,j===4?'#313751':j<2?'#64605e':'#797b78')
 rect(95,187,834,546,'#232934')
 for(let i=0;i<9;i++){
  const x=114+i*91
  rect(x,205,80,506,'#404652')
  rect(x,205,77,135,'#c2b9a3')
  rect(x,221,74,7,'#f1e4cb')
  for(let j=0;j<7;j++)rect(x,500+30*j,82,4,'#606266')
 }
 rect(131,171,766,150,'#141c32')
 rect(131,171,766,12,'#c6ccd1')
 g.font='bold 66px Arial';g.fillStyle='#fff9ed';g.textAlign='center';g.fillText('↑   All trains',512,280)
 for(let j=0;j<3;j++){
  const x=74+j*389
  rect(x,532,111,418,'#3b424b');rect(x+4,538,93,390,'#888c96')
  rect(x+6,571,88,83,'#151925');rect(x+15,546,70,8,'#ffe686')
  g.fillStyle=j===2?'#fe6545':'#71ffad';g.fillText(j===2?'×':'↑',x+49,638)
  for(let i=0;i<6;i++)rect(x+13,846+i*9,72,4,'#39404c')
  if(j>0){
   rect(x-276,565,270,217,'#142333')
   rect(x-272,568,264,11,'#348593')
   rect(x-150,566,8,218,'#070c1b')
  }
 }
 const surface=new T.CanvasTexture(c);surface.colorSpace=T.SRGBColorSpace
 const base=document.createElement('canvas')
 base.width=base.height=1024
 base.getContext('2d')!.drawImage(c,0,0)
 preview=frame=>{
  if(frame){
   // Use our freshly drawn hall as the view through the passage.
   // Copy on the rendering tick before the swapchain is presented.
   const w=Math.min(frame.width,frame.height*1.125),h=w/1.125
   g.drawImage(frame,(frame.width-w)/2,(frame.height-h)/2,w,h,0,0,1024,1024)
  }else g.drawImage(base,0,0)
  surface.needsUpdate=true
 }
 const d=positionWorld.sub(cameraPosition).normalize()
 const n=normalWorldGeometry
 const x=uv().x.sub(.5).mul(2.89),y=uv().y.sub(.5).mul(2.57)
 const u=d.x.mul(n.z).sub(d.z.mul(n.x))
 // A signed epsilon changes sides for near-parallel rays, producing
 // negative travel and an intense line in the wet ground reflection.
 const tx=x.mul(u.sign()).negate().add(1.45).div(u.abs().max(.000001))
 const ty=y.mul(d.y.sign()).negate().add(1.29).div(d.y.abs().max(.000001))
 const speed=max(.001,d.dot(n).negate())
 const far=speed.reciprocal().mul(5.1)
 const t=min(far,min(tx,ty))
 const z=t.mul(speed)
 const a=x.add(u.mul(t)),b=y.add(d.y.mul(t))
 const lamp=z.mul(.72).fract().lessThan(.143).and(a.abs().lessThan(1.07))
 const seam=(c:typeof z)=>smoothstep(.012,.045,c.fract().sub(.5).abs())
 const tile=seam(z.mul(2).add(b.mul(5).floor().mod(2).mul(.5))).mul(seam(b.mul(5).add(.5)))
 const wall=mix(vec3(.17,.177,.198),vec3(.57,.536,.48),tile)
 const band=b.add(.05).abs().lessThan(.123).or(b.add(1.18).abs().lessThan(.118))
 const shade=smoothstep(-1.32,-.16,b).mul(.67).add(.31)
 const enamel=band.select(vec3(.016,.031,.077),wall).mul(shade)
 const su=z.sub(2.1).negate().mul(u.sign()).div(1.05).add(.5),sv=b.sub(.224).div(1.43).add(.5)
 const size=max(su.sub(.5).abs(),sv.sub(.5).abs())
 const print=texture(wayfinding(),vec2(su.clamp(.002,.998).add(u.greaterThan(0).select(1,0)).mul(.5),sv.clamp(.002,.998))).rgb
 const frame=size.lessThan(.52).select(vec3(.56,.52,.48),enamel)
 const side=size.lessThan(.5).select(print,frame).mul(smoothstep(0,.21,b.abs().oneMinus().add(.26)).mul(.35).add(.65))
 const sky=lamp.select(vec3(3.4,3.28,3.07),vec3(.18,.18,.17))
 const pool=smoothstep(.31,.49,z.mul(.72).fract().sub(.5).abs()).mul(.054)
 const floor=vec3(.355,.333,.305).add(pool).mul(seam(a.mul(1.9)).mul(seam(z.mul(1.9))).mul(.21).add(.79))
  .mul(smoothstep(1.08,1.46,a.abs()).mul(-.46).add(1))
 const rear=texture(surface,vec2(a.div(2.9).add(.5),b.div(2.58).add(.5))).rgb
 const colour=t.equal(far).select(rear.mul(1.52),tx.lessThan(ty).select(side,b.greaterThan(0).select(sky,floor)))
 const material=new T.MeshBasicNodeMaterial()
 material.colorNode=colour.mul(mix(1,.57,z.div(5.1)))
 return material
}

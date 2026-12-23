import * as T from 'three/webgpu'
import {uv,vec2,vec3,texture,positionWorld,cameraPosition,normalWorldGeometry,min,max,mix,smoothstep} from 'three/tsl'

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
 const d=positionWorld.sub(cameraPosition).normalize()
 const n=normalWorldGeometry
 const x=uv().x.sub(.5).mul(2.89),y=uv().y.sub(.5).mul(2.57)
 const u=d.x.mul(n.z).sub(d.z.mul(n.x))
 const tx=u.sign().mul(1.45).sub(x).div(u.add(.000001))
 const ty=d.y.sign().mul(1.29).sub(y).div(d.y.add(.000001))
 const speed=max(.001,d.dot(n).negate())
 const far=speed.reciprocal().mul(5.1)
 const t=min(far,min(tx,ty))
 const z=t.mul(speed)
 const a=x.add(u.mul(t)),b=y.add(d.y.mul(t))
 const lamp=z.mul(.72).fract().lessThan(.143).and(a.abs().lessThan(1.07))
 const seam=(c:typeof z)=>smoothstep(.012,.045,c.fract().sub(.5).abs())
 const tile=seam(z.mul(2).add(b.mul(5).floor().mod(2).mul(.5))).mul(seam(b.mul(5)))
 const wall=mix(vec3(.17,.177,.198),vec3(.57,.536,.48),tile)
 const band=b.add(.05).abs().lessThan(.123).or(b.add(1.18).abs().lessThan(.118))
 const side=band.select(vec3(.016,.031,.077),wall).mul(smoothstep(-1.45,-.16,b).mul(.67).add(.31))
 const sky=lamp.select(vec3(3.4,3.28,3.07),vec3(.18,.18,.17))
 const floor=vec3(.235,.222,.209).mul(seam(a.mul(1.9)).mul(seam(z.mul(1.9))).mul(.31).add(.7))
 const rear=texture(surface,vec2(a.div(2.9).add(.5),b.div(2.58).add(.5))).rgb
 const colour=t.equal(far).select(rear,tx.lessThan(ty).select(side,b.greaterThan(0).select(sky,floor)))
 const material=new T.MeshBasicNodeMaterial()
 material.colorNode=colour.mul(mix(1,.57,z.div(5.1)))
 return material
}

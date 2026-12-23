import * as T from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function sign(text:string,bg='#131728',fg='#ffb544'){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128
 const g=canvas.getContext('2d')!;g.fillStyle=bg;g.fillRect(0,0,1024,128)
 g.fillStyle=fg;g.font='bold 84px Arial';g.textAlign='center';g.textBaseline='middle'
 g.fillText(text,512,68,968)
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:texture,toneMapped:false})
}
function upholstery(){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')!
 g.fillStyle='#142751';g.fillRect(0,0,256,256)
 for(let i=0;i<6000;i++){
  const x=i*313%256,y=Math.floor(i*13.93)%256
  g.fillStyle=['#17305f','#34588a','#142759','#1b244c','#24527e'][i%5]
  g.fillRect(x,y,2,5)
 }
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  g.fillStyle=['#b13037','#3979ac','#37628e','#c17940'][(i*3+j)%4]
  g.fillRect(i*32,j*32+4,5,17);g.fillRect(i*32+5,j*32+11,10,4)
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map:t,roughness:.92})
}
export function carriage(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(71,1,.035,50)
 scene.background=new T.Color(0x040715)
 const groups=new Map<T.Material,T.BufferGeometry[]>()
 const mat=(color:number,metalness=.05,roughness=.51)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const wall=mat(0xe8e1cf),steel=mat(0x9fa6ae,.56,.28),sill=mat(0x383e4d),rubber=mat(0x161d26),rail=mat(0x2845a1,.23,.23),floor=mat(0x53586a,.2,.35),cloth=upholstery(),light=new T.MeshBasicMaterial({color:0xfff4da,toneMapped:false})
 function add(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
  if(!groups.has(m))groups.set(m,[])
  groups.get(m)!.push(g.translate(x,y,z))
 }
 function box(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,bevel=0){
  const g=bevel?new RoundedBoxGeometry(w,h,d,2,bevel):new T.BoxGeometry(w,h,d).toNonIndexed()
  add(g.rotateZ(rz),m,x,y,z)
 }
 function pole(m:T.Material,x:number,y:number,z:number,r:number,len:number,horizontal=false){
  const g=new T.CylinderGeometry(r,r,len,12).toNonIndexed()
  if(horizontal)g.rotateX(Math.PI/2)
  add(g,m,x,y,z)
 }
 box(floor,0,-.04,0,2.63,.08,19)
 box(wall,0,2.25,0,1.5,.09,19)
 for(let i=-9;i<=9;i++){
  box(sill,0,.002,i,2.5,.003,.008);box(steel,0,2.2,i,1.56,.013,.022)
  for(let j=0;j<11;j++)box(sill,j*.023-.115,2.2,i+.49,.012,.006,.72)
 }
 for(const s of [-1,1]){
  box(wall,s*1.29,.42,0,.12,.84,19)
  box(wall,s*1.28,1.608,0,.11,.22,19)
  box(wall,s*1.025,1.953,0,.092,.76,19,s*.8)
  box(steel,s*.654,2.18,0,.25,.09,19)
  box(light,s*.654,2.123,0,.189,.038,19)
  box(sill,s*1.226,.805,0,.05,.07,19)
  box(rubber,s*1.226,1.505,0,.067,.062,19)
  pole(rail,s*.53,1.97,0,.023,18.8,true)
  for(let i=-9;i<=9;i++){
   box(sill,s*.66,2.107,i,.201,.018,.026)
   if(i%2===0)box(steel,s*.53,2.07,i,.038,.23,.064)
  }
  for(let bay=-2;bay<=2;bay++){
   const z=bay*4
   for(let j=-2;j<=2;j++){
    const k=z+j*.49
    box(wall,s*.965,.26,k,.57,.35,.485)
    box(cloth,s*.962,.469,k,.56,.139,.486,0,.049)
    box(cloth,s*1.17,.696,k,.16,.495,.488,-s*.16,.055)
    box(rubber,s*.964,.55,k+.239,.322,.054,.04,0,.017)
   }
   for(const d of [-1,1]){
    pole(rail,s*.641,1.1,z+d*1.266,.025,2.2)
    pole(steel,s*.641,.062,z+d*1.266,.042,.124)
    box(wall,s*1.268,1.16,z+d*1.257,.16,.72,.148)
    box(steel,s*1.233,1.158,z+d*1.156,.052,.7,.062)
    box(wall,s*.943,.49,z+d*1.259,.59,.17,.058)
    box(rail,s*.953,.68,z+d*1.259,.52,.05,.06)
   }
   box(wall,s*1.24,1.169,z,.064,.69,.098)
   if(bay<2){
    for(const d of [-1,1]){
     const a=z+2+d*.34
     box(steel,s*1.231,.929,a,.058,1.85,.664)
     box(rubber,s*1.189,1.233,a,.052,.86,.544,0,.024)
     box(sill,s*1.161,1.233,a,.025,.78,.481,0,.012)
     box(rubber,s*1.193,.924,z+2+d*.012,.07,1.85,.022)
    }
    box(floor,s*1.07,.004,z+2,.42,.006,1.36)
    box(light,s*.889,.012,z+2,.046,.006,1.38)
   }
   for(let j=0;j<8;j++)box(sill,s*(.795+j*.018),2.095-j*.018,z,.023,.014,2.21,s*.77)
  }
 }
 for(const s of [-1,1]){
  box(wall,0,1.11,s*9.48,2.66,2.28,.22)
  box(steel,0,1,s*9.34,.85,2,.13)
  box(rubber,0,1.23,s*9.253,.62,.84,.06)
 }
 const display=new T.Mesh(new T.PlaneGeometry(1.25,.16),sign('Next stop'))
 display.position.set(0,1.971,-2.05)
 scene.add(display)
 box(rubber,0,1.98,-2.09,1.32,.218,.068)
 for(const [m,parts] of groups)scene.add(new T.Mesh(mergeGeometries(parts),m))
 const lights=new T.Group()
 for(let i=-6;i<=6;i++)for(const s of [-1,1]){
  const lamp=new T.Mesh(new T.BoxGeometry(.15,.11,.94),light)
  lamp.position.set(s*2,1.26,i*2.2);lights.add(lamp)
 }
 scene.add(new T.HemisphereLight(0xffffee,0x7f889a,1.6),lights)
 for(let i=-2;i<=2;i++){
  const bulb=new T.PointLight(0xfff0ce,4.2,4.5)
  bulb.position.set(0,2.02,i*4);scene.add(bulb)
 }
 const platform=new T.Group()
 for(const s of [-1,1]){
  const panel=new T.Mesh(new T.BoxGeometry(.2,3,22),wall)
  panel.position.set(s*2.4,1.2,0);platform.add(panel)
 }
 scene.add(platform)
 let last=''
 return (r:T.WebGPURenderer,t:number,label:string,moving:boolean,pose?:number[])=>{
  if(last!==label){
   display.material.map?.dispose();display.material.dispose()
   display.material=sign(label);last=label
  }
  lights.visible=moving;platform.visible=!moving
  lights.position.z=(t*14)%2.2
  cam.position.set(moving?.026*Math.sin(t*3):0,1.32,1.92)
  cam.lookAt(0,1.24,-6)
  if(pose){
   cam.position.fromArray(pose)
   cam.lookAt(pose[3],pose[4],pose[5]);cam.fov=pose[6]
  }
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  r.render(scene,cam)
 }
}

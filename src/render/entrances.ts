import * as T from 'three/webgpu'
import {cameraPosition,normalWorldGeometry,positionWorld,uv,smoothstep,texture,vec2} from 'three/tsl'
import {interiors} from './shopfronts'
import {passage} from './passage'
import {Skin} from './tubeMesh'
import {entrances,type Entrance} from '../world/stations'
import type {TileWorld} from '../world/tiles'

let vestibule:T.Material|undefined
const navy=0x151f38,iron=0x233035,steel=0xa29f94,rim=0xd0b56e,basalt=0x525255
const brass=0xd2a958,pale=0xd6cdbb
function enamel(name:string){
 const c=document.createElement('canvas')
 c.width=1024;c.height=256
 const g=c.getContext('2d')!
 const line=['Hyde Park Corner','Green Park','Piccadilly Circus'].includes(name)
 g.fillStyle='#151f38';g.fillRect(0,0,1024,256)
 g.fillStyle=line?'#355dcb':'#a5aab6';g.fillRect(0,234,1024,22)
 if(name==='Green Park'){g.fillStyle='#a5aab6';g.fillRect(512,234,512,22)}
 g.fillStyle='#fff9e9';g.font='bold 91px Arial';g.fillText(name,197,121,795)
 g.font='bold 43px Arial';g.fillStyle='#becbe2'
 g.fillText(name==='Green Park'?'JUBILEE    •    PICCADILLY':line?'PICCADILLY LINE':'JUBILEE LINE',202,188)
 g.save();g.translate(72,62);g.transform(1,0,-.31,1,0,0)
 for(let i=0;i<3;i++){
  g.fillStyle=['#fff9e9','#f55d4d','#fff9e9'][i];g.fillRect(i*40,0,28,112)
 }
 g.restore()
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map,toneMapped:false})
}

// Each neighbouring pair of structural bays frames one original nine-metre
// retail interior. Apply the same view-dependent parallax to both banks.
function shopDisplay(){
 const glass=new T.MeshStandardNodeMaterial({metalness:.24,roughness:.194})
 const film=uv().mul(4)
 const eye=positionWorld.sub(cameraPosition).normalize()
 const lateral=eye.x.mul(normalWorldGeometry.z).sub(eye.z.mul(normalWorldGeometry.x))
 const q=film.fract().sub(.5).mul(vec2(.811,.788)).add(.5)
 const far=q.add(vec2(lateral.mul(.106),eye.y.mul(-.128))).clamp(.009,.991)
 const room=texture(interiors().display,film.floor().add(far).div(4)).rgb
 const edge=smoothstep(.128,.416,q.y).mul(-.23).add(.81)
 glass.colorNode=room.mul(.186)
 glass.emissiveNode=room.mul(edge)
 return new Skin(glass)
}

// Ground-floor colonnade of Portcullis House. One flat soffit spans the
// sloping walk. The individual shop sills step with the local pavement.
function westArcade(root:T.Group,m:Skin,light:Skin){
 const ash=0xad9780,stone=0xc1ad91,bronze=0x523c32
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const g=c.getContext('2d')!
 const display=shopDisplay()
 const labels=[
  'J O N A H   &   W E S T','M E N S W E A R',
  'T H E   D I V I S I O N   B E L L','A L E S   •   S U P P E R',
  'B R I D G E   C O F F E E','R O A S T E R S',
  'T H A M E S   R O O M S','G U E S T   E N T R A N C E',
  'P A P E R   &   I N K','B O O K S   •   N E W S',
  'M I L L   C O U R T','B R E A D   &   P A S T R Y'
 ]
 for(let j=0;j<labels.length;j++){
  const h=c.height/labels.length
  g.fillStyle=['#141e28','#2d2623','#143439','#432e25','#2d393b','#432330'][Math.floor(j/2)];g.fillRect(0,h*j,2048,h+1)
  g.fillStyle='#fff0ce';g.font='bold '+(j%2?43:57)+'px Georgia';g.textAlign='center'
  g.fillText(labels[j],1024,h*j+(j%2?58:63),1890)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const lettering=new Skin(new T.MeshBasicMaterial({map}))
 m.box(0x695d51,0,4.402,-1.598,59.91,1.09,5.1,.5,.82)
 for(const [h,d,w,col] of [[3.82,1.056,.173,iron],[3.969,1.126,.08,bronze],[4.621,1.179,.09,brass],[4.752,1.214,.16,stone],[4.987,1.231,.13,iron],[5.125,1.195,.132,ash]]){
  m.box(col,0,h,d-.14,60.08,w,.42)
 }
 for(let j=-24;j<=24;j++)m.box(j%3?ash:stone,1.216*j,4.316,1.014,1.193,.579,.308,.78,1)
 for(let j=-6;j<=6;j++){
  const x=4.56*j,z=.71
  const y=Math.max(-.62,Math.min(.755,x*(x>0?.036:.021)))
  if(j!==0){
   m.box(bronze,x,1.515,-1.958,4.548,5.1,.87)
   m.box(iron,x,3.23,-1.341,4.405,.568,.26)
   const bay=j<0?j+6:j+5,shop=Math.floor(bay/2)
   const v=1-bay/12,u0=(bay%2)*.5
   const id=[1,12,9,15,7,10][shop]
   lettering.sheet(0xffffff,[x-2.14,2.988,-1.193],[x+2.14,2.988,-1.193],[x+2.14,3.509,-1.193],[x-2.14,3.509,-1.193],[0,v-.082,1,v])
   const hu=id%4,hv=Math.floor(id/4),wide=4.285
   const lo=y+.135,hi=2.903
   display.sheet(0xffffff,[x-wide/2,lo,-1.279],[x+wide/2,lo,-1.279],
    [x+wide/2,hi,-1.279],[x-wide/2,hi,-1.279],[(hu+u0+.004)/4,(hv+.99)/4,(hu+u0+.496)/4,(hv+.01)/4])
   for(let i=-2;i<=2;i++){
    const a=x+i*.854
    const door=i===(bay%2?-2:2)
    m.box(bronze,a-.428,1.508+y*.5,-1.169,.062,2.953-y,.106)
    m.box(0x988675,a-.428,1.508+y*.5,-1.113,.009,2.953-y,.006)
    light.box(shop%2?0xffc580:0xffedcc,a,2.85,-1.286,.76,.047,.057)
    m.box(iron,a,y+(door?.007:.09),-1.138,.856,door?.104:.234,.174)
    if(door){
     m.box(bronze,a,2.46,-1.14,.858,.059,.14)
     const u=a+(bay%2?-.273:.273)
     m.rod(rim,.018,[u,y+.79,-1.035],[u,y+1.283,-1.035],10,true)
     for(const k of [.825,1.248])m.rod(brass,.015,[u,y+k,-1.19],[u,y+k,-1.028])
    }else{
     for(const h of [.823,.881])m.box(steel,a,h+y,-1.151,.839,.017,.073)
     m.box(brass,a,y+.208,-1.113,.856,.045,.168)
    }
   }
   light.box(0xffdeb4,x,3.79,-.257,2.99,.096,.31)
   for(const a of [-1.73,1.73])m.box(iron,x+a,3.768,-1.736,.098,.147,5.14)
  }
  for(const side of [-1,1]){
   if(side===-1&&j!==-6)continue
   const u=x+side*2.28
   m.box(0x746553,u,1.331,z,.633,5.06,.625)
   for(let k=0;k<11;k++)m.box(k%3===0?stone:ash,u,3.441-.432*k,z,.691,.416,.69,.86,1)
   m.box(iron,u,3.72,z,.75,.137,.778)
   m.box(0x645447,u,y-.292,z,.812,1.008,.836)
   m.box(0x9c8870,u,y+.215,z,.769,.072,.782)
   m.box(0x493831,u,2.605,z+.381,.174,.668,.087)
   light.box(0xffedbd,u,2.605,z+.432,.106,.517,.052)
  }
 }
 display.append(root,'Arcade windows')
 lettering.append(root,'Arcade lettering')
}

function headhouse(site:Entrance,mat:T.Material,top:T.Material,banner:T.Material){
 const root=new T.Group(),m=new Skin(mat),light=new Skin(top)
 const stair=site.type==='steps',arcade=site.type==='arcade'
 if(arcade)westArcade(root,m,light)
 const sign=new Skin(banner)
 function board(x:number,y:number,z:number,w:number){
  const h=w/4
  m.box(iron,x,y,z,w+.084,h+.093,.215)
  for(const t of [-1,1]){
   m.box(steel,x,y+t*(h/2+.02),z,w+.11,.02,.24)
   const a=x-t*w/2,b=x+t*w/2,d=z+.11*t
   sign.sheet(0xffffff,[a,y-h/2,d],[b,y-h/2,d],[b,y+h/2,d],[a,y+h/2,d])
  }
 }
 if(stair){
  // The actual opening is cut into both levels of pavement by paving.py.
  // Lip overhangs the cut on slopes. The flight continues under the landing.
  for(let j=0;j<16;j++){
   const y=-j*.172+.036,z=-.145-j*.301
   m.box(j%2?0x777575:0x807e79,0,y-.1,z,2.66,.2,.308,.47,1)
   m.box(0xe7d698,0,y+.002,z-.118,2.62,.009,.045)
  }
  m.box(basalt,0,-1.66,-4.88,2.99,3.48,.18)
  m.box(steel,0,-.167,-4.712,2.597,.231,.16)
  light.box(0xffefd9,0,-.243,-4.609,2.37,.08,.087)
  for(const side of [-1,1])for(let i=0;i<14;i++){
   m.box(i===2?navy:0xb8afa1,side*1.287,-.071-i*.194,-2.41,.037,.187,4.81,.76-i*.033,.79-i*.033)
  }
  m.box(iron,0,.13,-4.88,2.99,.11,.28)
  for(const side of [-1,1]){
   const x=side*1.362
   m.box(0x8c8981,x,-1.38,-2.41,.16,3.07,4.95,.38,.96)
   m.box(iron,x,.18,-2.41,.224,.108,4.96)
   for(let i=0;i<9;i++){
    m.box(steel,x,.41,-.08-i*.594,.067,.4,.074)
    m.box(0xbdb1a4,x,.63,-.08-i*.594,.13,.046,.14)
   }
   for(let j=0;j<35;j++){
    m.rod(iron,.023,[x,.215,-.06-j*.14],[x,1.09,-.06-j*.14],7)
   }
   for(const h of [.29,.92,1.07])m.rod(iron,h===1.07?.052:.03,[x,h,.07],[x,h,-4.93])
   m.pipe(steel,.045,[[x*.897,.17,.07],[x*.897,.89,.07],[x*.897,.95,-.19],[x*.897,-1.55,-4.63]],[1,0,0])
   m.rod(iron,.067,[x,-.17,0],[x,3.31,0],12,true)
   for(const h of [.27,1.11,2.22,3.13])m.rod(rim,.082,[x,h,0],[x,h+.064,0],12,true)
   m.box(iron,x,.27,0,.21,.66,.22)
   m.rod(brass,.028,[x,1.96,0],[x*.65,2.44,0])
   light.box(0xffefce,x,3.37,0,.152,.145,.152)
  }
  for(let j=-9;j<=9;j++)m.rod(iron,.026,[j*.14,.165,-4.86],[j*.14,1.09,-4.86],7)
  for(const h of [.29,.92,1.07])m.rod(iron,h===1.07?.052:.03,[-1.4,h,-4.86],[1.4,h,-4.86])
  board(0,2.817,0,2.608)
  light.box(0xfff1d3,0,2.43,0,2.47,.041,.13)
 }else{
  const back=arcade?-3.24:.43,front=.632
  const d=front-back
  m.box(0x0e1721,0,1.46,back-.22,3.82,3.44,.43)
  for(let j=-7;j<=7;j++){
   m.box(0x283139,.219*j,1.19,back, .209,2.57,.12,.1,1)
   m.box(0x8d928a,.219*j,2.34,back+.09,.208,.08,.12)
   m.box(0x111626,.219*j,2.17,back+.076,.125,.19,.038)
  }
  for(let j=0;j<8;j++)m.box(steel,0,2.72+j*.065,back+.1,3.56,.019,.25)
  for(const t of [-1,1]){
   const x=t*1.696
   m.box(0x514e4d,x,1.4,front-d/2,.51,3.66,d+.14)
   for(let i=0;i<10;i++){
    m.box(arcade?0xbbae9b:0x84807b,x,i*.303+.13,front,.53,.291,.276)
    m.box(i===1?navy:pale,x-t*.243,i*.303+.13,front-d/2,.061,.291,d,.6,.92)
   }
   m.box(basalt,x,.116,front,.584,.31,.32)
   m.box(iron,x,2.86,front,.74,.16,.38)
   m.box(brass,x,2.742,front,.66,.072,.326)
   m.box(steel,x*.73,.485,front,.06,1,.081)
   m.rod(steel,.043,[x*.73,.947,front+.15],[x*.73,.947,back+.08])
   if(arcade){
    for(let j=0;j<4;j++)m.box(0x393b3d,x,3.19,-.56-j*.85,.64,.69,.83)
    m.box(0x202633,t*.865,1.16,-2.74,1.519,2.35,.135,.19,.47)
    m.box(steel,t*.865,.046,-2.63,1.44,.096,.28)
    m.box(rim,t*.865,2.325,-2.63,1.43,.046,.27)
    m.box(iron,t*.88,2.494,-2.51,1.43,.238,.18)
    light.box(0xffcb46,t*.88,2.494,-2.39,1.18,.085,.13)
   }
  }
  m.box(basalt,0,3.21,front-d/2,4.17,.61,d+.4)
  m.box(iron,0,3.59,front-d/2,4.38,.162,d+.59)
  for(let j=0;j<7;j++){
   m.box(steel,.465*(j-3),2.873,front-d/2,.089,.062,d)
  }
  if(arcade)for(let j=0;j<3;j++){
   light.box(0xffe9ba,0,2.835,-.39-j,2.72,.044,.172)
   for(const t of [-1,1]){
    m.box(steel,.72*t,.408,-.7*j-.84,.23,.828,.57)
    m.box(navy,.72*t,.81,-.7*j-.84,.26,.086,.57)
    light.box(0x71efbb,.72*t,.746,-.7*j-.536,.149,.06,.034)
   }
  }
  board(0,2.865,front+.28,3.079)
  light.box(0xfff0cb,0,2.403,front+.28,2.85,.046,.155)
 }
 const opening=new T.Mesh(new T.PlaneGeometry(stair?2.55:2.89,stair?2.263:2.57),vestibule??=passage())
 opening.position.set(0,stair?-1.415:1.179,stair?-4.777:arcade?-2.6:.537)
 root.add(opening)
 m.append(root,'Subway • '+site.name);light.append(root,'Lamps');sign.append(root,'Enamel')
 root.rotation.y=site.angle
 return root
}

export function stationEntrances(scene:T.Scene,w:TileWorld){
 const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.46})
 const top=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.8,2.8,2.8)})
 const boards=new Map<string,T.Material>()
 const objects=new Map<Entrance,T.Group>()
 return (p:T.Vector3)=>{
  for(const e of entrances){
   const [x,z]=e.pt
   let root=objects.get(e)
   // Stream the arcade on Play, while the player can still see the entire
   // bridge. Waiting until the last block compiled its glass mid-drive.
   const reach=e.type==='arcade'?385:205
   if((x-p.x)**2+(z-p.z)**2>reach**2||!w.readyAt({x,z})){
    if(root)root.visible=false
    continue
   }
   if(!root){
    if(!boards.has(e.name))boards.set(e.name,enamel(e.name))
    objects.set(e,root=headhouse(e,paint,top,boards.get(e.name)!))
    scene.add(root)
   }
   root.visible=true
   root.position.set(x,w.contact(...e.at(0,.18))?.y??w.heightAt(x,z),z)
  }
 }
}

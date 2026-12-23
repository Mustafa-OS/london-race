import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {coated} from './coachwork'
import {RoadMesh,type Point} from './roadMesh'

export const vanSize={w:.995,l:2.71,axle:1.69,r:.374}
const rubber=0x171d27,soot=0x272b32,silver=0xb3bdc2,alloy=0x525962,dark=0x101418
const {abs,cos,sin,PI}=Math
const {lerp,clamp}=T.MathUtils
const span=(n:number,a=0,b=1)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n))
const hood=1.154,top=2.204

// The bonnet, curved screen and roof are consecutive sections of the
// same surface. The matching side openings start on the corner tangents.
const contour=[
 [.222,-2.561,.922],[.29,-2.636,.952],[.39,-2.646,.957],
 [.637,-2.62,.966],[.765,-2.626,.969],[.874,-2.612,.971],
 [.981,-2.555,.973],[1.055,-2.498,.974],[hood,-2.177,.974],
 [1.229,-2.125,.972],[2.024,-1.603,.915],[2.086,-1.554,.91],
 [2.147,-1.472,.906],[top,-1.328,.899]
]
function profile(y:number,j:number){
 for(let i=1;i<contour.length;i++)if(y<=contour[i][0]){
  const a=contour[i-1],b=contour[i]
  return lerp(a[j],b[j],clamp((y-a[0])/(b[0]-a[0]),0,1))
 }
 return contour.at(-1)![j]
}
const width=(y:number)=>profile(y,2)
function end(u:number,y:number,s:number,out=0):Point{
 const f=abs(u),v=Math.max(0,(f-.79)/.21)
 const corner=1-Math.sqrt(Math.max(0,1-v*v))
 const z=s<0?profile(y,1)+.072*f*f+.141*corner:2.632-.012*f*f-.151*corner
 return [width(y)*u,y,z+s*out]
}
function side(s:number,z:number,y:number,d=0):Point{return [s*(width(y)+d),y,z]}
function bow(y:number,s=-1){return end(1,y,s)[2]}

function shell(coat:RoadMesh,trim:RoadMesh,glass:RoadMesh){
 const across=[...span(9,-1,-.79),...span(22,-.79,.79).slice(1),...span(9,.79,1).slice(1)]
 const face=(mesh:RoadMesh,s:number,ys:number[],tint=0xffffff,a=across)=>{
  mesh.grid(ys.map(y=>a.map(u=>end(u,y,s))),[0,0,s],tint)
 }
 // Fascias and the rolled edge of the cowl.
 const bands=contour.map(a=>a[0])
 face(trim,-1,bands.slice(0,4),soot)
 face(coat,-1,bands.slice(3,9))
 face(coat,-1,bands.slice(11))
 face(trim,-1,[hood,1.229],rubber)
 face(trim,-1,[2.024,2.086],rubber)
 face(glass,-1,span(10,1.229,2.024),0xffffff,span(24,-.823,.823))
 for(const s of [-1,1]){
  face(trim,-1,span(10,1.229,2.024),rubber,span(9,s*.876,s))
  face(trim,-1,span(10,1.229,2.024),rubber,span(1,s*.876,s*.823))
  const seam=span(10,1.226,2.027).map(y=>end(.841*s,y,-1,.007))
  trim.line(seam,.011,soot)
 }
 face(coat,1,bands.slice(1))
 // A continuous arch lip and dark return into each wheel tub. Duplicate
 // the station just outside each cut so the skirt drops almost vertically.
 for(const s of [-1,1]){
  const out:Point=[s,0,0]
  const arch=.438
  const sill=.247
  const join=bow(1.014),stations:[number,number][]=[[join,sill]]
  for(const center of [-vanSize.axle,vanSize.axle]){
   const path=span(26,PI,0).map(t=>[center+arch*cos(t),.396+arch*sin(t)])
   stations.push([center-arch-.001,sill])
   for(const [z,y] of path)stations.push([z,y])
   stations.push([center+arch+.001,sill])
   const rim=span(30,PI,0).map(t=>[cos(t),sin(t)])
   const strip=(radius:number,d:number)=>rim.map(([x,y])=>side(s,center+x*radius,.396+y*radius,d))
   trim.grid([strip(arch-.004,-.264),strip(arch-.004,.017),strip(arch+.012,.02)],out,rubber)
   coat.grid([strip(arch+.009,.019),strip(arch+.034,.014),strip(arch+.062,.001)],out)
   for(const k of [-1,1]){
    trim.box(s*.854,.318,center+k*arch,.267,.163,.015,rubber)
   }
   trim.box(s*.87,.252,center+.462,.228,.267,.035,soot)
  }
  stations.push([bow(.31,1),sill])
  const flank=(a:number,b:number,ys:number[],paint:RoadMesh,c=0xffffff)=>{
   paint.grid(ys.map(y=>[side(s,Math.max(a,bow(y)),y),side(s,b,y)]),out,c)
  }
  coat.grid(stations.map(([z,a])=>span(10).map(t=>{
   const y=lerp(a,1.014,t)
   return side(s,z,y)
  })),out)
  flank(-3,join,bands.slice(0,4),trim,soot)
  flank(-3,join,[.637,.765,.874,.981,1.014],coat)
  flank(-3,bow(.4,1),[1.014,1.055,hood],coat)
  // Upper side, tapered A-post, quarter light and recessed main window.
  const pillar=-.332,bay=bow(1,1)
  flank(pillar,bay,bands.slice(8),coat)
  flank(-3,pillar,[hood,1.229],trim,rubber)
  flank(-3,pillar,[2.024,2.086],trim,rubber)
  flank(-3,pillar,bands.slice(11),coat)
  const levels=span(10,1.229,2.024)
  const edge=(offset:number)=>levels.map(y=>side(s,bow(y)+offset,y))
  trim.grid([edge(0),edge(.064)],out,rubber)
  glass.grid([edge(.064),levels.map(y=>side(s,pillar-.054,y))],out)
  trim.grid(levels.map(y=>[side(s,pillar-.054,y),side(s,pillar,y)]),out,rubber)
  trim.line(levels.map(y=>side(s,-1.324,y)),.014,rubber)
  for(const z of [-.321,-.235,1.234,2.267]){
   const low=z<0?.332:z<1.3?.874:1.064
   trim.line([low,hood,1.229,2.024,2.127].map(y=>side(s,z,y,.004)),.0048,soot)
  }
  trim.line([side(s,-.321,.332),side(s,-1.182,.332),side(s,-1.182,.566),
   side(s,-1.34,.881),side(s,-1.706,1.153)],.005,soot)
  // Pressed rebates in the sliding door and quarter panel. The upper
  // reveal is relieved into the roof, the bottom lip catches sunset.
  for(const [a,b] of [[-.19,1.196],[1.272,2.229]]){
   const frame=(extra:number,d:number)=>{
    const points:Point[]=[]
    for(let j=0;j<4;j++)for(const t of span(6,j*PI/2,(j+1)*PI/2)){
     const z=(j===0||j===3?b-.063:a+.063)+(.063+extra)*cos(t)
     const y=(j<2?2.037:1.25)+(.063+extra)*sin(t)
     points.push(side(s,z,y,d))
    }
    points.push(points[0])
    return points
   }
   coat.grid([frame(0,.003),frame(.014,.013),frame(.021,.013),frame(.033,.002)],out,0xe1e0dd)
  }
  // Lower rubbing strips, sill step, loading rail, latches and fuel flap.
  for(const [z,d] of [[-2.23,.166],[-.778,.871],[.447,1.345],[2.293,.301]]){
   trim.box(s*.973,.586,z,.04,.12,d,soot,.015)
  }
  trim.box(s*.965,.283,0,.071,.086,2.456,soot,.016)
  trim.box(s*.963,.231,-.721,.144,.037,.974,alloy,.014)
  trim.box(s*.975,1.106,1.634,.018,.057,1.442,rubber,.007)
  trim.box(s*.987,1.103,1.636,.009,.015,1.385,silver)
  const belt=span(16,-.208,1.213)
  coat.grid([.657,.687,.701,.72].map((y,j)=>belt.map(z=>side(s,z,y,j===2?.011:.001))),out)
  trim.box(s*.983,.941,-1.726,.028,.054,.116,0xf9a736,.014)
  trim.box(s*.982,.579,2.306,.031,.038,.099,0xf58828,.014)
  for(const z of [-.531,-.063]){
   trim.box(s*.975,1.011,z,.022,.108,.247,alloy,.012)
   trim.box(s*.998,1.023,z,.042,.041,.228,soot,.019)
   trim.box(s*1.017,1.025,z+.071,.011,.024,.05,silver)
  }
  if(s>0)trim.box(.978,.865,2.231,.012,.152,.167,alloy,.006)
 }
 // Top crown, capping the shallow fillets at the corner posts.
 coat.grid(span(12,-1,1).map(u=>span(14).map(v=>{
  const rim=end(u,top,-1),z=lerp(rim[2],end(u,top,1)[2],v)
  return [rim[0],top+.117*Math.pow(Math.max(0,(1-u*u)*4*v*(1-v)),.29),z] as Point
 })),[0,1,0])
 for(const s of [-1,1]){
  for(const z of [-.147,1.766]){
   trim.box(.702*s,2.301,z,.147,.103,.253,rubber,.036)
   trim.box(.702*s,2.341,z,.133,.056,.247,alloy,.021)
   trim.box(0,2.376,z,1.767,.05,.105,silver,.021)
   trim.box(.872*s,2.377,z,.048,.053,.112,soot,.02)
  }
  trim.box(.702*s,2.348,.809,.047,.033,2.616,alloy,.015)
 }
 trim.box(0,.28,0,1.488,.156,5.021,dark)
 trim.box(0,.465,.013,1.485,.225,4.9,rubber)
}

function cab(trim:RoadMesh){
 // Coordinates relative to the driver's hip. Match the cab's angled steering column.
 trim.box(0,1.053,-1.839,1.834,.374,.579,soot,.113)
 trim.box(0,1.166,-1.596,1.781,.119,.277,alloy,.045)
 trim.box(.469,1.249,-1.567,.457,.184,.306,rubber,.071)
 trim.line([[.469,1.211,-1.571],[.469,1.249,-1.355]],.053,dark)
 trim.box(0,1.188,-1.486,.252,.157,.062,rubber,.027,-.257)
 trim.box(0,1.194,-1.442,.219,.113,.011,0x688ca3,0,-.257)
 trim.box(0,1.266,-.313,1.794,1.793,.119,alloy,.048)
 for(let i=-4;i<=4;i++)trim.box(i*.18,1.483,-.376,.062,.915,.03,0x424957,.014)
 trim.box(0,1.965,-1.449,.219,.077,.027,rubber,.012)
 trim.line([[0,1.969,-1.453],[0,2.029,-1.546]],.009,alloy)
 for(const s of [-1,1]){
  const x=s*.469
  trim.box(.895*s,.886,-1.061,.124,.601,1.526,rubber,.061)
  trim.box(.813*s,.952,-.894,.115,.089,.774,alloy,.031)
  trim.box(x,.666,-.941,.519,.168,.552,soot,.066)
  trim.box(x,1.059,-.721,.521,.717,.153,soot,.061,-.172)
  trim.box(x,1.079,-.798,.323,.578,.068,alloy,.033,-.172)
  for(const a of [-1,1])trim.line([[x+a*.069,1.38,-.673],[x+a*.069,1.54,-.673]],.012,silver)
  trim.box(x,1.526,-.668,.307,.216,.161,rubber,.059,-.11)
  // Split wing mirrors on swept stems, with blind-spot glass.
  trim.line([[s*.941,1.235,-1.712],[s*1.089,1.254,-1.72],[s*1.112,1.318,-1.721]],.032,soot,10)
  trim.box(s*1.117,1.451,-1.724,.219,.326,.136,rubber,.054,0,-s*.206)
  trim.box(s*1.104,1.491,-1.664,.189,.21,.015,silver,.007,0,-s*.206)
  trim.box(s*1.104,1.348,-1.663,.183,.061,.015,0x657480,.007,.19,-s*.206)
  // Wiper blades parked on the curved screen.
  const u=.436*s
  trim.line([end(u+.21,1.179,-1,.043),end(u+.141,1.271,-1,.038),end(u,1.282,-1,.037)],.012,rubber)
  trim.line(span(8,-.319,.319).map(x=>end(u+x,1.273+.079*x,-1,.028)),.013,dark)
 }
}

function lamps(trim:RoadMesh,beam:RoadMesh,tail:RoadMesh,amber:RoadMesh){
 function strip(m:RoadMesh,a:number,b:number,low:number,high:number,d:number,c:number,rise=0){
  // Follow the return of the lamp and both direction changes of the
  // bumper. A single quad would cut through the middle of the bonnet.
  const length=span(Math.ceil((high-low)/.05),low,high)
  m.grid(length.map(y=>span(12,a,b).map(u=>end(u,y+rise*(abs(u)-abs(a)),-1,d))),[0,0,-1],c)
 }
 strip(trim,-.538,.538,.467,.936,.019,dark)
 strip(trim,-.587,.587,.29,.428,.017,dark)
 for(let j=0;j<9;j++){
  const y=j<2?.325+j*.065:.494+(j-2)*.068
  const w=j<2?.565:.512
  strip(trim,-w,w,y,y+.017,.03,j===8||j===2?silver:alloy)
 }
 for(let i=-5;i<=5;i++)strip(trim,i*.091-.006,i*.091+.006,.478,.903,.025,soot)
 for(const s of [-1,1]){
  // Integrated projectors, daytime strips and outboard indicator.
  strip(trim,s*.531,s*.928,.695,.939,.021,rubber,.148)
  strip(trim,s*.547,s*.912,.714,.918,.03,alloy,.148)
  strip(beam,s*.546,s*.905,.899,.926,.043,0xfff1de,.148)
  strip(amber,s*.866,s*.914,.748,.884,.044,0xffae2e,.12)
  strip(trim,s*.638,s*.873,.317,.51,.024,rubber,.129)
  strip(beam,s*.698,s*.816,.362,.409,.032,0xffeec8,.129)
  for(const u of [.636,.795]){
   const ring=(r:number,offset:number)=>span(22,0,2*PI).map(t=>end(s*(u+r*cos(t)),.826+(u-.61)*.122+r*sin(t),-1,offset))
   trim.grid([ring(.078,.034),ring(.069,.052),ring(.06,.051)],[0,0,-1],silver)
   beam.grid([ring(.059,.055),ring(.039,.062)],[0,0,-1],0xfff8ec)
   trim.grid([ring(.039,.062),ring(.026,.048),ring(.001,.057)],[0,0,-1],0x43526b)
  }
  trim.line(span(11,.728,1.137).map(y=>end(s*.949,y,-1,.005)),.005,alloy)
  // Door edges and external hinges, reflector stack and rear fog lamps.
  trim.box(.795*s,1.313,2.638,.146,1.118,.067,soot,.029)
  trim.box(.79*s,1.541,2.67,.103,.575,.037,0x830f18,.016)
  for(const y of [1.28,1.392,1.504,1.616,1.728]){
   tail.box(.79*s,y,2.691,.079,.064,.016,0xf44232,.006)
  }
  amber.box(.79*s,1.168,2.677,.102,.124,.041,0xff8b13,.017)
  trim.box(.79*s,1.018,2.676,.102,.12,.037,silver,.017)
  for(const y of [.859,1.019,1.168])for(let i=-1;i<=1;i++){
   trim.box(.79*s,y+i*.031,2.698,.098,.005,.005,alloy)
  }
  tail.box(.79*s,.849,2.676,.102,.152,.037,0xdf2b20,.017)
  trim.line([[s*.68,.516,2.639],[s*.68,1.954,2.638],[s*.635,2.017,2.638],[0,2.017,2.638]],.008,soot)
  for(const y of [.666,1.864]){
   trim.box(s*.678,y,2.651,.136,.061,.037,alloy,.012)
   trim.box(s*.688,y,2.67,.027,.082,.019,soot,.009)
  }
  trim.box(s*.09,1.038,2.653,.083,.158,.043,soot,.016)
  trim.box(s*.77,.33,2.708,.196,.056,.013,0xa7171d)
  trim.box(s*.781,.34,2.716,.133,.014,.005,0xff7141)
  trim.box(s*.057,.35,2.708,.022,.022,.009,alloy)
  trim.box(s*.517,.35,2.708,.022,.022,.009,alloy)
  trim.box(s*.381,.483,2.658,.586,.022,.122,alloy,.01)
  for(let j=0;j<12;j++)trim.box(s*(.126+.044*j),.492,2.663,.019,.011,.111,dark)
 }
 trim.line(span(6,-.81,.81).map(u=>end(u,1.062,-1,.007)),.005,alloy)
 trim.box(0,1.269,2.644,.013,1.512,.012,soot)
 trim.box(0,.521,2.646,1.427,.024,.017,alloy)
 trim.box(0,.356,2.573,1.871,.279,.268,soot,.075)
 trim.box(0,2.103,2.633,.591,.089,.054,soot,.021)
 tail.box(0,2.103,2.663,.556,.051,.014,0xf53637,.006)
}

// Set the type separately on the two stamped door panels. Each trade gets
// one row of the atlas with its own accompanying botanical illustration.
function lettering(){
 const c=document.createElement('canvas');c.width=1536;c.height=1024
 const g=c.getContext('2d')!
 g.lineWidth=8;g.lineCap='round';g.textAlign='center'
 for(const florist of [false,true]){
  g.save();g.translate(0,florist?512:0)
  g.fillStyle='#fff'
  g.font='bold 51px Arial'
  g.fillText(florist?'B L O O M S B U R Y':'S O H O    •    L O N D O N',512,101)
  g.font='italic bold 179px Georgia'
  g.fillText(florist?'Cut Flowers':'Fresh Bread',512,308,989)
  g.font='bold 44px Arial'
  g.fillText(florist?'BOUQUETS    /    EVENTS    /    GIFTS':'SOURDOUGH   /   ROLLS   /   PASTRIES',512,435,974)
  g.translate(1280,452)
  g.strokeStyle=g.fillStyle=florist?'#fcba8a':'#ffbf72'
  for(const j of [-1,0,1]){
   g.save()
   g.translate(j*13,0);g.rotate(j*.371)
   const h=j===0?408:341
   g.beginPath();g.moveTo(0,0);g.lineTo(0,-h+32);g.stroke()
   if(florist){
    for(const s of [-1,1]){
     g.beginPath();g.ellipse(s*23,-134-s*27,15,47,s*.59,0,2*PI);g.fill()
    }
    g.translate(0,31-h)
    for(let i=0;i<8;i++){
     g.rotate(PI/4)
     g.beginPath();g.ellipse(0,-46,13,27,0,0,2*PI);g.fill()
    }
    g.beginPath();g.arc(0,0,13,0,2*PI);g.fill()
   }else{
    for(let i=0;i<7;i++)for(const s of [-1,1]){
     g.beginPath();g.ellipse(s*19,-h+47+i*33,11,27,s*.689,0,2*PI);g.fill()
    }
    g.beginPath();g.ellipse(0,-h+12,12,26,0,0,2*PI);g.fill()
   }
   g.restore()
  }
  g.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.repeat.y=.5;tex.offset.y=.5
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}

export function panelVan(){
 const body=new T.Group(),coat=new RoadMesh(),trim=new RoadMesh(),windows=new RoadMesh()
 const beam=new RoadMesh(),tail=new RoadMesh(),amber=new RoadMesh()
 shell(coat,trim,windows)
 cab(trim)
 lamps(trim,beam,tail,amber)
 function panel(name:string,parts:RoadMesh,emissive=0){
  const g=parts.geometry()
  const base=new T.MeshStandardMaterial({name,vertexColors:true,metalness:.24,roughness:.405,side:T.DoubleSide,emissive})
  const m=name==='Paint'||name==='Glass'?coated(base,g,name==='Glass'):base
  const mesh=new T.Mesh(g,m)
  mesh.receiveShadow=true;mesh.name=name
  if(name==='Glass'){m.opacity=.39;mesh.renderOrder=2}
  if(name==='Beam')m.emissiveIntensity=2.21
  if(name==='Amber')m.emissiveIntensity=.44
  body.add(mesh)
 }
 panel('Paint',coat);panel('Trim',trim);panel('Glass',windows)
 panel('Beam',beam,0xffefd8);panel('Tail',tail,0xff1806);panel('Amber',amber,0xff8a11)
 const map=lettering()
 const vinyl=new T.MeshStandardMaterial({name:'Lettering',map,roughness:.37,metalness:.19,alphaTest:.32})
 const panels:T.BufferGeometry[]=[]
 for(const s of [-1,1,0])for(const picture of [false,true]){
  const g=new T.PlaneGeometry(s?(picture?.74:1.296):.583,s?(picture?.731:.679):(picture?.555:.352),1,8)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
   const y=1.634+p.getY(i)
   if(s)p.setXYZ(i,s*(width(y)+.006),y,(picture?1.75:.505)-s*p.getX(i))
   else p.setXYZ(i,(picture?.339:-.339)+p.getX(i),y-.046,2.641)
   uv.setX(i,picture?(2+uv.getX(i))/3:uv.getX(i)*2/3)
  }
  g.computeVertexNormals()
  panels.push(g)
 }
 const m=new T.Mesh(mergeGeometries(panels),vinyl);m.receiveShadow=true;body.add(m)
 body.name='Panel van'
 return body
}

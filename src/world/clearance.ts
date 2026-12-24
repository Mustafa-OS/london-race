import {halfDeck} from './millenniumRace'
import {sites} from './roadNames.json'
import {breakable,posts,type Breakaways,type Fixture} from './breakaways'
import {retaining,upperLane} from './grade'
import {entrances} from './stations'
import {crossings} from './crossings'
import {guardAt} from './quay'
import {key} from './origin'
import {deck,type Places,type Point,type TileWorld} from './tiles'
import type {Parked} from './parking'

type Solid={
 x:number,z:number,bottom:number,top:number,c:number,s:number,
 halfX:number,halfZ:number,round:number,gradeX:number,gradeZ:number,id?:string,prop?:Fixture
}
type Obstacle=Solid|Point[]
const cell=(p:number)=>Math.floor(p/10)

// Collision tiles contain complete building rings, including bespoke replacements,
// but no vertical limits. Keep the footprint solid as in TileWorld.solid.
function touchesWall(poly:Point[],x:number,z:number,r:number){
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const ax=poly[j][0]-x,az=poly[j][1]-z,bx=poly[i][0]-x,bz=poly[i][1]-z
  const dx=bx-ax,dz=bz-az
  if((az>0)!==(bz>0)&&ax-az*dx/dz>0)inside=!inside
  if(Math.min(ax,bx)>r||Math.max(ax,bx)<-r||Math.min(az,bz)>r||Math.max(az,bz)<-r)continue
  const t=Math.min(1,Math.max(0,-(ax*dx+az*dz)/(dx*dx+dz*dz||1)))
  if((ax+t*dx)**2+(az+t*dz)**2<=r*r)return true
 }
 return inside
}

// Distance from an upright capsule to a rotated box or round post. For sloping
// rails evaluate the grade at the closest point, including the end of a bay.
function touchesBody(o:Solid,x:number,y:number,z:number,r:number,h:number){
 const dx=x-o.x,dz=z-o.z,u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c
 const a=Math.max(-o.halfX,Math.min(o.halfX,u)),b=Math.max(-o.halfZ,Math.min(o.halfZ,v))
 const base=y-a*o.gradeX-b*o.gradeZ
 if(base>o.top||base+h<o.bottom)return false
 const cap=Math.min(r,h*.5)
 const dy=Math.max(0,base+cap-o.top,o.bottom-(base+h-cap))
 const reach=dy?r-cap+Math.sqrt(Math.max(0,cap*cap-dy*dy)):r
 return (u-a)**2+(v-b)**2<=(reach+o.round)**2
}

class Grid{
 private bins=new Map<number,Obstacle[]>()
 private insert(obstacle:Obstacle,left:number,right:number,north:number,south:number){
  for(let i=cell(left);i<=cell(right);i++)for(let j=cell(north);j<=cell(south);j++){
   const k=i*65536+j
   let bin=this.bins.get(k)
   if(!bin)this.bins.set(k,bin=[])
   bin.push(obstacle)
  }
 }
 wall(poly:Point[]){
  let l=Infinity,r=-Infinity,n=Infinity,s=-Infinity
  for(const [x,z] of poly){
   l=Math.min(l,x);r=Math.max(r,x);n=Math.min(n,z);s=Math.max(s,z)
  }
  this.insert(poly,l,r,n,s)
 }
 // Same local frame as Three's rotation.y. Positions give the base centre.
 at(x:number,y:number,z:number,angle=0,id?:string,prop?:Fixture){
  const c=Math.cos(angle),s=Math.sin(angle)
  const add=(u:number,h:number,v:number,halfX:number,height:number,halfZ:number,round:number,gradeX:number,gradeZ:number)=>{
   const a=x+c*u+s*v,b=z+c*v-s*u
   const w=Math.abs(c)*halfX+Math.abs(s)*halfZ+round,d=Math.abs(c)*halfZ+Math.abs(s)*halfX+round
   this.insert({x:a,z:b,bottom:y+h,top:y+h+height,c,s,halfX,halfZ,round,gradeX,gradeZ,id,prop},a-w,a+w,b-d,b+d)
  }
  return {
   box:(u:number,h:number,v:number,width:number,height:number,depth:number,gradeX=0,gradeZ=0)=>
    add(u,h,v,width*.5,height,depth*.5,0,gradeX,gradeZ),
   post:(u:number,h:number,v:number,radius:number,height:number)=>add(u,h,v,0,height,0,radius,0,0)
  }
 }
 hits(x:number,y:number,z:number,r:number,h:number,ignore?:string,damage?:Breakaways,contacts?:Set<Fixture>){
  for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
   const bin=this.bins.get(i*65536+j)
   if(!bin)continue
   for(const o of bin){
    if(Array.isArray(o)){
     if(touchesWall(o,x,z,r))return true
    }else if((ignore===undefined||o.id!==ignore)&&touchesBody(o,x,y,z,r,h)){
     if(!o.prop||!damage)return true
     if(damage.get(o.prop.kind,o.prop.x,o.prop.z))continue
     if(!contacts)return true
     contacts.add(o.prop)
    }
   }
  }
  return false
 }
}

type Prop=[string,number,number,number,number,number,number?]
// Match fittings.ts, keeping open-sided structures permeable. A car or bike
// from the static prop list may have been taken, so only use live stock for it.
function fitting(grid:Grid,[kind,x,y,z,angle,span,rise=0]:Prop){
 const {box,post}=grid.at(x,y,z,angle,undefined,breakable(kind,x,z))
 switch(kind){
  case 'railing':box(0,-.08,0,span||2.5,1.2,.09,rise/(span||2.5));break
  case 'postbox':post(0,0,0,.27,1.4);break
  case 'phonebox':box(0,0,0,.94,2.4,.94);break
  case 'bin':post(0,0,0,.295,1.04);break
  case 'bollard':post(0,0,0,.101,.97);break
  case 'planter':box(0,0,0,1.55,1.08,.67);break
  case 'shrub':box(0,0,0,1.8,1.09,1.66);break
  case 'bench':box(0,0,0,1.88,.94,.68);break
  case 'cafe':box(0,0,0,1.86,.9,.68);break
  case 'works':
   box(0,.27,0,1.95,.83,.26)
   for(const sign of [-1,1]){
    box(.755*sign,0,0,.205,1.25,.16)
    box(.755*sign,0,0,.205,.1,.64)
    post(.921*sign,0,.187,.13,.57)
   }
   break
  case 'twenty':case 'thirty':case 'oneway':case 'noentry':
   post(0,0,0,.061,2.76)
   box(0,2.19,.07,.64,.64,.05)
   break
  case 'signal':
   post(0,0,-.145,.068,3.31)
   box(0,.96,-.04,.165,.28,.18)
   box(0,2.33,.087,.46,1.02,.31)
   break
  case 'stop':
   post(0,0,0,.05,3.43)
   box(0,1.07,0,.42,.73,.12)
   box(0,2.56,0,.58,.79,.11)
   break
  case 'shelter':
   box(0,0,-.536,3.56,2.4,.13)
   for(const side of [-1,1])box(side*1.732,0,0,.13,2.4,1.1)
   box(-.456,0,-.265,2.2,.65,.33)
   box(0,2.33,0,3.8,.28,1.41)
   break
  case 'scaffold':{
   const width=span||5
   for(const u of [-.48*width,0,.48*width])for(const v of [-.66,.66])post(u,0,v,.064,8.52)
   for(let k=0;k<3;k++)box(0,2.93+2.145*k,0,width,.36,1.5)
   break
  }
  case 'dock':case 'dock2':case 'extension':{
   const count=kind==='dock'?6:2,reach=(count-1)*.4
   for(let i=0;i<count;i++)box(.8*i-reach,0,0,.225,.9,.32)
   if(kind!=='extension')box(-reach-.194,0,-.11,.39,1.72,.12)
   break
  }
  case 'cycle':
   for(const u of [-.409,.409])box(u,0,.823,.068,.77,.73)
   break
 }
}

// Envelope including bumpers, then roof limits along local Z (player_car.py).
const carSizes={
 hatch:[1.85,1.48,4.2,-.42,1.44],sport:[1.97,1.23,4.56,-.22,.88],
 electric:[2,1.735,4.7,-.49,1.56],taxi:[1.94,1.865,4.84,-.55,1.89]
} as const
function fleet(rows:readonly Parked[]){
 const grid=new Grid()
 for(const {id,mode,position:{x,y,z},angle} of rows){
  const {box}=grid.at(x,y,z,angle,id)
  if(mode==='bike'){
   box(0,0,0,.24,1.02,1.93)
   box(0,.97,-.46,.7,.12,.11)
  }else if(mode==='boat'){
   box(0,-.34,.53,2.33,1.11,4.36)
   box(0,-.34,-2.06,1.7,1.11,1.02)
   box(0,-.34,-2.95,.88,1.11,.96)
   box(0,0,2.83,1.33,1,.55)
   box(0,.73,.28,1.98,.68,1.94)
  }else{
   const [width,height,length,front,rear]=carSizes[mode]
   box(0,0,0,width,height*.69,length)
   box(0,height*.65,(front+rear)/2,width*.9,height*.35,rear-front+.7)
   box(0,height*.65,front-.36,width+.32,.18,.22)
   if(mode==='taxi')box(0,height,-.21,.55,.17,.17)
  }
 }
 return grid
}

// Blender's positive plan rotation is the negative of Three's yaw. Match
// westminster_bridge.py and towerbridge.py, including openings below the deck.
function bridges(grid:Grid){
 // Closed pedestrian postern across the dry moat. The side rails
 // run to the low wicket between the last pair of timber posts.
 const stair=grid.at(3095.54,0,-814.69,-Math.atan2(23,94))
 stair.box(0,.4,3.81,2.11,6.16,7.62)
 stair.box(0,5.12,0,3.1,3.92,.926)
 const road=grid.at(175,14.78,-1065,Math.atan2(.475,.88))
 for(let i=0;i<41;i++){
  const t=i/41
  if(t<.23||t>.68&&t<.83)continue
  const s=117.21*(i+.5)/41-117
  for(const sign of [-1,1])road.box(sign*10.52,-.22,s,.57,1.89,117.21/41)
 }
 const west=grid.at(-35,0,-11.8,-.019),span=250/7
 const level=(u:number)=>deck(u-35)
 for(let j=0;j<=7;j++){
  const u=-125+j*span
  west.box(u,-1,0,2.35,level(u)+.68,25.6)
  for(const sign of [-1,1]){
   west.post(u,-1,12.66*sign,1.41,level(u)+1)
   west.box(u,level(u),12.66*sign,1.54,1.54,1.33)
  }
 }
 for(const sign of [-1,1])for(const [a,b,y1,y2] of [[-148,-125,8.47,8.9484],[125,225.4,8.6634,6.12]]){
  west.box((a+b)/2,(y1+y2)*.5-.23,sign*12.12,b-a,1.82,.56,(y2-y1)/(b-a))
 }
 const bank=retaining
 const barrier=grid.at(bank.x,0,bank.z,Math.atan2(bank.s,bank.c))
 for(let a=bank.lo;a<bank.hi;a+=3){
  const base=upperLane(a),end=upperLane(a+3)
  barrier.box(a+1.5,(base+end)/2-7,bank.u,3,8.53,.51,(end-base)/3)
 }
 for(const prop of posts){
  const {x,z,kind}=prop
  const base=grid.at(x,deck(x),z,-.019,undefined,prop)
  if(kind==='bridgePin')base.post(0,0,0,.086,1.03)
  else{
   base.post(0,0,0,.32,1.5)
   base.post(0,1.5,0,.14,3.1)
   base.box(0,4.1,0,2.2,1.63,.58)
   base.post(0,5.2,0,.29,1.02)
  }
 }
 const tower=grid.at(3173.07,0,-615.04,-.3721)
 const height=(s:number)=>13.64-.0137*Math.abs(s)-.0115*Math.max(0,s-46)
 for(const sign of [-1,1]){
  for(let u=-120;u<125;u+=10){
   west.box(u,level(u)-.5,sign*12.41,10,1.94,.32,(level(u+5)-level(u-5))/10)
  }
  // The northern approach meets Tower Bridge Road to the west of
  // the span axis. Match the raked edge of the slab at both ends.
  for(const [a,b,y1,y2,skew] of [[-232,-163,10.17,11.4069,-12.72],[158,174,10.1874,9.83,0]]){
   const u=sign*8.41+skew*.5,s=(a+b)/2,length=Math.hypot(b-a,skew)
   grid.at(3173.07+.93156*u-.36356*s,(y1+y2)*.5,-615.04+.93156*s+.36356*u,-.3721+Math.atan2(-skew,b-a))
    .box(0,-.23,0,.56,1.82,length,0,(y2-y1)/length)
  }
  const plan=[-163,0,46,158]
  for(let i=1;i<plan.length;i++){
   const a=plan[i-1],b=plan[i],s=(a+b)/2,grade=(height(b)-height(a))/(b-a)
   tower.box(5.14*sign,height(s)+.12,s,.09,1.16,b-a,0,grade)
   tower.box(8.82*sign,height(s)-.2,s,.24,1.76,b-a,0,grade)
  }
  for(let s=-125;s<=135;s+=14){
   if(Math.abs(s)<=5||Math.abs(Math.abs(s)-41)<=6)continue
   tower.post(8.56*sign,height(s),s,.157,4.93)
   tower.post(8.56*sign,height(s)+4.86,s,.394,1.07)
  }
  for(const end of [-1,1]){
   // The road and both pavements pass through separate vaults.
   for(const [s,left,right,depth,crown,base] of [[41,5.38,9.91,10.48,54.6,10],[138,5.5,11.18,9.11,25.66,1]]){
    tower.box((left+6)*sign*.5,base,s*end,6-left,crown-base,depth)
    tower.box((right+7.92)*sign*.5,base,s*end,right-7.92,crown-base,depth)
    // Solid stone bearings below the walk through the tower, clear
    // underneath the suspended spans. Match the cross-section at each end.
    const mid=s*end,grade=(height(mid+9)-height(mid-9))/18
    tower.box(7.04*sign,height(mid)-1.29,mid,4.1,1.25,18,0,grade)
    const lintel=height(mid)+3.52
    tower.box(6.96*sign,lintel,s*end,1.92,crown-lintel,depth)
   }
   for(const side of [-1,1])tower.post(9.48*sign,12.3,41*end+4.83*side,1.35,43)
   for(let s=50;s<137;s+=6){
    tower.post(8.13*sign,height(s*end),s*end,.216,1.35)
    tower.post(8.13*sign,height(s*end),s*end,.093,5.3+25.35*((s-102)/61)**2)
   }
  }
  tower.box(0,23,41*sign,19.8,31.6,10.48)
  tower.box(0,21.6,138*sign,21.8,3.02,7.65)
  tower.box(0,-2,41*sign,29,14.64,18)
 }
}

type Station=[number,number,number]
function millennium(grid:Grid){
 // Survey stations and the two separate south ramps in landmarks/millennium.py.
 const route:Station[]=[
  [916,10.26],[935,11.19],[967,12.68],[980,13.05],[1005.64,13.35],[1026.18,13.62],
  [1053.55,13.91],[1087.77,14.12],[1108.3,14.17],[1121.8,13.78],[1155,12.55],[1189.27,11.26]
 ].map<Station>(([s,y])=>[1552.312+(s-916)*.0144,y,-s])
 route.push([1557.12,10.48,-1250])
 function rails(path:Station[],halfWidth:number,outer=0){
  for(let i=1;i<path.length;i++){
   const [x,y,z]=path[i-1],[u,v,w]=path[i],length=Math.hypot(u-x,w-z)
   const joint=outer!==0&&i===path.length-1
   for(const side of [-1,1]){
    if(joint&&side!==outer)continue
    const offset=side*((joint?2.1:halfWidth)+.1)
    const rail=grid.at((x+u)/2+offset,(y+v)/2,(z+w)/2,-Math.atan2(w-z,u-x))
    rail.box(0,-.24,0,length,1.52,.31,(v-y)/length)
   }
  }
 }
 rails(route,2.1)
 rails([[1546.94,5.64,-840],[1546.94,7.96,-864.68],[1550.79,10.1,-912.5],route[0]],1.175,-1)
 rails([[1556.14,5.64,-840],[1556.14,7.96,-864.55],[1553.64,10.1,-912.62],route[0]],1.175,1)
}

// Low projections outside the ordinary building footprints.
function forecourt(grid:Grid){
 // Open fence along the Palace frontage. Keep the flanking streets usable.
 const line:Point[]=[[-1468.23,-114.92],[-1465.48,-110.97],[-1461.99,-113.4],[-1457.89,-115.64],[-1453.48,-116.88],[-1449.07,-117.05],
  [-1444.95,-116.13],[-1441.41,-114.18],[-1438.69,-111.35],[-1434.08,-114.56],[-1392.46,-55.95],[-1351.87,3.37],[-1356.48,6.58],
  [-1354.76,10.12],[-1354.16,14.12],[-1354.72,18.3],[-1356.4,22.38],[-1359.09,26.08],[-1362.6,29.15],[-1366.1,31.59],[-1363.34,35.54]]
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i]
  grid.at((x+u)*.5,4,(z+v)*.5,-Math.atan2(v-z,u-x)).box(0,0,0,Math.hypot(v-z,u-x),6.9,.65)
 }
 for(const [x,z] of [[-1395.48,-60.28],[-1389.44,-51.62]])grid.at(x,4,z).post(0,0,0,1.2,9)
 for(const [x,z] of [[-1422.77,-40.95],[-1435.43,-59.12],[-1444.3,-71.85],
                     [-1416.11,-31.41],[-1403.44,-13.23],[-1394.57,-.51]])grid.at(x,4,z).post(0,0,0,.72,5)
 grid.at(-1342.92,5,-89.15).post(0,0,0,8.26,5)
 for(const side of [-1,1]){
  const rim:Point[]=[]
  for(const r of [26.27,15.82])for(let j=0;j<=12;j++){
   const a=.962+side*Math.PI*.5+1.188*(j/6-1)*(r>20?1:-1)
   rim.push([-1342.92+r*Math.sin(a),-89.15-r*Math.cos(a)])
  }
  grid.wall(rim)
 }
}

function gardens(grid:Grid){
 // Each rail follows the small change in grade between surveyed posts.
 const lines:Station[][]=[
  [[-2425,10.82,-140.2],[-2405.61,11,-149.641],[-2401.344,11.13,-151.643],[-2366.52,11.69,-166.43],[-2331.5,12.55,-176.15]],
  [[-554.04,2.35,-317.23],[-556.28,2.46,-338.15]],
  [[-985.1,4.22,7.27],[-955.47,4.06,1.517]]
 ]
 for(const line of lines)for(let i=1;i<line.length;i++){
  const [x,y,z]=line[i-1],[u,v,w]=line[i],d=Math.hypot(w-z,u-x)
  grid.at((x+u)/2,(y+v)/2,(z+w)/2,-Math.atan2(w-z,u-x)).box(0,-.2,0,d,2.23,.18,(v-y)/d)
 }
 for(const [x,y,z] of lines[0].slice(1,3))grid.at(x,y,z).box(0,-.24,0,.82,3.4,.82)
 for(const [x,y,z,r] of [[-946,1.74,-188.5,.59],[-940,2.23,-137.5,.49],[-913,1.99,-146.4,.72],[-998,1.99,-119.6,.46]]){
  grid.at(x,y,z).post(0,-1,0,r,6)
 }
 const gate=grid.at(-2160.18,16.468,-222.73,.35)
 for(const side of [-1,1]){
  gate.box(side*9.98,-.39,-.756,8.93,6.4,2.349)
  gate.box(side*25.034,-.39,-.813,3.605,2.4,.14)
 }
 const blue=grid.at(-970.91,0,-151.35,-1.219)
 const serpentine=grid.at(-3578.36,0,-518.3,1.13)
 for(const side of [-1,1]){
  for(let k=-8;k<8;k++){
   const u=(k+.5)*22.788/8
   blue.box(u,3.54+.0117*u-.002*u*u-.46,side*1.786,22.788/8,1.59,.18,.0117-.004*u)
   const v=(k+.5)*53/8
   serpentine.box(v,20.359-.0000841*(v+3.8)**2-.6,side*9.179,53/8,1.76,.76,-.0001682*(v+3.8))
  }
  for(const x of [-50.97,-32.49,-11.81,11.81,32.49,50.97]){
   serpentine.box(x,19.5,side*9.297,2.67,2.1,2.07)
   serpentine.post(x,21.5,side*9.297,.34,4.2)
  }
 }
}

function monuments(grid:Grid){
 gardens(grid)
 forecourt(grid)
 const gallery=grid.at(-512.91,12.58,-867.16,.2864)
 for(const x of [-22.9,29.2])gallery.box(x,-3.08,33,24,3.92,1)
 for(let j=0;j<17;j++)gallery.box(3.14,-1,14.63-.393*j,13.33,1.2+.18*j,.421)
 grid.at(-228.2,4.67,9.12,-.099).box(0,-2,0,12.55,69,12.55)
 const wheel=grid.at(104.08,0,-293.24,-.104)
 wheel.box(4,10,0,13,.38,55)
 wheel.box(9.68,-1.62,0,12,5.36,68.8)
 wheel.box(11.67,3.71,0,13.96,.31,65.7)
 for(let i=-13;i<=13;i+=2)wheel.post(14.3,4.02,2.35*i,.137,4.47)
 for(let i=0;i<6;i++)wheel.box(6.34+i*2,9.19-i*.2,0,2,.34,61.7)
 for(const side of [-1,1]){
  wheel.box(24,0,27.8*side,6.15,5.74,6.86)
  wheel.box(9,-1.55,33.5*side,20,5.77,4.15)
  for(let i=1;i<16;i+=2)wheel.post(24.2-i*16.78/66,4+i,side*(27.8-i*27.8/66),2.02,2)
 }
 const piccadilly=grid.at(-930,20.1,-1000)
 for(let i=0;i<7;i++)piccadilly.post(0,.17*i-.23,0,6.8-.55*i,.29)
 piccadilly.post(0,1,0,2.8,3.63)
 piccadilly.post(0,4.63,0,.65,3)
 const nelson=grid.at(-481.26,9.41,-769.6,.292)
 for(let i=0;i<7;i++)nelson.box(0,.266*i-.18,0,22.8-i*1.07,.427,22.8-i*1.07)
 nelson.box(0,1.84,0,10.3,1.36,10.3)
 nelson.box(0,3.2,0,8.14,8.8,8.14)
 nelson.post(0,12,0,2.65,35)
 for(let i=0;i<4;i++){
  const a=Math.PI*(.25+i*.5)-.292
  const lion=grid.at(-481.26-9*Math.sin(a),9.41,-769.6+9*Math.cos(a),-a)
  lion.box(0,1.64,0,3.77,1.72,6.67)
  lion.box(0,3.36,0,2.66,2.3,5)
 }
 for(const [x,y,z] of [[-514.57,9.79,-795.76],[-466.01,9.72,-809.92]]){
  const fountain=grid.at(x,y,z)
  fountain.post(0,-.66,0,14.11,1.37)
  fountain.post(0,.71,0,4.08,2.66)
  fountain.post(0,3.37,0,1.96,1.86)
 }
}

type Planting=Pick<Places,'trees'|'lamps'>
function planting(places:Places){
 const tiles=new Map<string,Planting>()
 function at(x:number,z:number){
  const id=key(x,z)
  let group=tiles.get(id)
  if(!group)tiles.set(id,group={trees:[],lamps:[]})
  return group
 }
 for(const row of places.trees)at(row[0],row[1]).trees.push(row)
 for(const row of places.lamps)at(row[0],row[1]).lamps.push(row)
 return tiles
}

function avenue(grid:Grid,w:TileWorld,{trees,lamps}:Planting){
 for(const [x,z,,y] of lamps){
  const lamp=grid.at(x,y??w.heightAt(x,z),z,0,undefined,breakable('lamp',x,z))
  lamp.post(0,-.1,0,.164,4.1)
  lamp.post(0,3.93,0,.38,1.34)
 }
 // Same species and deterministic scale as render/avenues.ts. Keep the low
 // canopy above walking head height even on the smallest street trees.
 for(const [x,z,y] of trees){
  const seed=Math.abs(Math.floor(x*931+z*713)),park=x< -2200||x< -540&&z> -500
  const species=park&&seed%5<3?2:seed%2
  const scale=(park?.82:.693)+seed%53/(park?118:174)
  const sy=scale*(1+.093*Math.cos(x)),top=[9.87,8.16,15.09][species]*sy
  const tree=grid.at(x,y-.052,z,.191*seed%6.28)
  const low=Math.max(2.13,[2.65,2.43,2.3][species]*sy),middle=[3.8,3.5,5.6][species]*sy
  tree.post(0,0,0,[.54,.46,.98][species]*scale,middle)
  const drift=[-.18,1.3,.8][species]*scale
  tree.post(0,low,drift,[2.64,2.62,4.36][species]*scale,middle-low)
  tree.post(0,middle,drift,[3.68,3.44,7.21][species]*scale,top-middle)
 }
}

export function clearance(w:TileWorld,vehicles:()=>readonly Parked[]){
 const fixed=new Grid()
 bridges(fixed)
 for(const [x,z,a,,y] of sites){
  const post=fixed.at(x,y,z,a,undefined,breakable('streetPlate',x,z))
  post.post(0,0,0,.067,2.68)
  post.box(0,2.37,0,2.29,.64,.094)
 }
 for(const c of crossings){
  const g=fixed.at(c.x,0,c.z,-Math.atan2(c.dz,c.dx))
  for(const s of c.piers)g.box(s,-2,0,6.4,c.height(s)+1.13,c.w*2+2.1)
  for(const side of [-1,1])for(let i=0;i<c.length;i+=20){
   const a=Math.max(i,2),b=Math.min(i+20,c.length-2)
   if(a>=b)continue
   const slope=(c.height(b)-c.height(a))/(b-a)
   for(const z of c.carriage?[c.w-.16]:[22.09,c.w-.16]){
    g.box((a+b)*.5,c.height((a+b)*.5)-.18,side*z,b-a,1.61,.274,slope)
   }
  }
 }
 millennium(fixed)
 monuments(fixed)
 // The Westminster arcade spans two collision tiles. Register the long
 // shopfront and its pillars as one fixed structure at its surveyed height.
 for(const {pt:[x,z],angle,type} of entrances){
  if(type!=='arcade')continue
  const portal=fixed.at(x,6.66,z,angle)
  portal.box(0,-1.5,-1.65,59.4,5.3,1.01)
  for(let k=-6;k<=7;k++)portal.box(4.56*k-2.28,-1.5,.71,.785,5.3,.801)
 }
 // The rest stays local so that each sign clears the actual pavement.
 function platforms(grid:Grid,id:string){
  for(const {pt:[x,z],angle,type} of entrances){
   if(key(x,z)!==id)continue
   const portal=grid.at(x,w.heightAt(x,z),z,angle)
   const low=-1.5,h=5.3
   if(type==='steps')portal.box(0,low,-2.42,2.96,h,5)
   else{
    const arcade=type==='arcade'
    portal.box(0,2.29,arcade?-1.25:.42,4.06,1.56,arcade?4.72:1.37)
    portal.box(0,low,arcade?-2.95:-.68,3.7,h,arcade?3.15:2.14)
    for(const side of [-1,1])portal.box(side*1.67,low,0,.28,h,1.4)
   }
  }
 }
 const plants=planting(w.places)
 const cache=new WeakMap<object,Grid>()
 const railCache=new WeakMap<Float32Array,Grid>()
 function railings(rows:Float32Array){
  let g=railCache.get(rows)
  if(g)return g
  g=new Grid()
  for(let i=0;i<rows.length;i+=7){
   const x=rows[i],z=rows[i+1],u=rows[i+2],v=rows[i+3],a=rows[i+4],b=rows[i+5],r=rows[i+6]
   const d=Math.hypot(u-x,v-z)
   if(d<.001)continue
   g.at((x+u)/2,(a+b)/2,(z+v)/2,-Math.atan2(v-z,u-x))
    .box(0,-.25,0,d,r>.3?1.47:3.17,2*r,(b-a)/d)
  }
  railCache.set(rows,g)
  return g
 }
 let previous:readonly Parked[]|undefined,parked=new Grid(),count=0
 function blocked(x:number,y:number,z:number,radius:number,height:number,ignore?:string,contacts?:Set<Fixture>){
  // In a closed heat the portable barriers replace the lower pedestrian rails.
  const deck=w.raceDeck?.(x,z)
  if(deck&&Math.abs(y-deck.y)<1.65)return deck.d+radius>halfDeck
  // parking.update publishes a new nearby array after pickups and returns.
  const stock=vehicles()
  if(stock!==previous||stock.length!==count){
   previous=stock;count=stock.length;parked=fleet(stock)
  }
  if(guardAt(w,x,y,z,radius,height)||parked.hits(x,y,z,radius,height,ignore)||fixed.hits(x,y,z,radius,height,undefined,w.damage,contacts))return true
  // A tree crown can extend 10.1 m past its owner's tile. Read the actual
  // resident objects, not loaded.size, so an equal-size swap evicts old bins.
  const reach=radius+11
  for(let i=Math.floor((x-reach)/250);i<=Math.floor((x+reach)/250);i++){
   for(let j=Math.floor((z-reach)/250);j<=Math.floor((z+reach)/250);j++){
    const id=i+'_'+j,tile=w.loaded.get(id)
    if(!tile)continue
    let grid=cache.get(tile)
    if(!grid){
     grid=new Grid()
     platforms(grid,id)
     for(const poly of tile.walls)grid.wall(poly)
     for(const prop of tile.props??[])fitting(grid,prop)
     const group=plants.get(id)
     if(group)avenue(grid,w,group)
     cache.set(tile,grid)
    }
    if(grid.hits(x,y,z,radius,height,undefined,w.damage,contacts))return true
    const rails=w.pavement(i,j)?.railings
    if(rails&&railings(rails).hits(x,y,z,radius,height))return true
   }
  }
  return false
 }
 return {blocked}
}

import * as T from 'three/webgpu'
import {Build,Finish as F,hallKit,adverts,dark,gold,ivory,pewter,steel,chrome,iron,black,ink,
 pi,sides,type HallKit,type Line,type Print,type XYZ} from './tubeHallKit'

const {sin,cos,abs,max,min,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const gradient=.6,angle=Math.atan(gradient)
const rise=(x:number)=>clamp((x-9)*gradient,0,9)
const pitch=1/3,run=17
const warm=0xffefd0,cool=0xe5f5ff,green=0x65ffa4,red=0xe73e38

function stairs({solid:y,bulb:l,print,root,base,look}:HallKit){
 const top=look.modern?cool:warm
 // Treads are rigid, horizontal, and turn back underneath the fixed combs.
 // The two short flat runs keep the ascending and descending risers hidden.
 const step=new Build(),s=pitch/2,w=.626
 step.face([s,0,w],[s,0,-w],[-s,0,-w],[-s,0,w],0x929ca2,F.Tread,[.92,.92,1.12,1.12])
 step.face([-s,-.214,-w],[-s,-.214,w],[-s,0,w],[-s,0,-w],0x78848b,F.Riser,[.55,.55,1,1])
 step.box(-s+.011,.0005,0,.022,.005,1.252,gold)
 for(const side of sides)step.box(0,.001,side*.607,pitch-.003,.004,.032,gold)
 const moving=new T.InstancedMesh(step.geometry(),base,153)
 moving.instanceMatrix.setUsage(T.DynamicDrawUsage)
 moving.name='Escalator steps';moving.frustumCulled=false;root.add(moving)
 const matrix=new T.Matrix4()
 let previous=0,centre=0
 const update=(time:number,dir:number)=>{
  centre+=dir*(time-previous)*1.28;previous=time
  for(let j=0;j<3;j++)for(let i=0;i<51;i++){
   const speed=j===0?-1.28*time:j===2?1.28*time:centre
   const x=8+T.MathUtils.euclideanModulo((i+.5)*pitch-speed,run)
   moving.setMatrixAt(j*51+i,matrix.makeTranslation(x,rise(x)+.004,2*j))
  }
  moving.instanceMatrix.needsUpdate=true
 }
 update(0,1)
 for(let j=0;j<3;j++){
  const z=2*j
  y.box(16.5,4.104,z,hypot(15,9)+.25,.583,1.98,iron,F.Cast,angle)
  y.box(16.5,4.294,z,hypot(15,9)+.28,.143,1.393,ink,F.Mesh,angle)
  for(const end of [0,1]){
   const x=end?24.5:8.5,h=9*end,t=end?1:-1
   y.box(x,h-.34,z,1.382,.508,1.929,iron,F.Cast)
   const lip=x+.613*t
   y.box(lip,h+.006,z,.554,.02,1.294,steel,F.Grate)
   y.box(lip-.261*t,h+.017,z,.053,.011,1.26,gold,F.Tread)
   for(const q of [-.474,0,.474])y.rod([lip,h+.015,z+q],[lip,h+.019,z+q],.02,iron)
  }
  for(const side of sides){
   const wall=z+.762*side,skin=z+.655*side
   // Brushed panels with kick strips and a narrow continuous skirt light.
   for(let i=0;i<12;i++){
    const a=i===0?8.172:i===11?24:9+(i-1)*1.5
    const b=i===0?9:i===11?24.828:a+1.5
    const path=(v:number,x:number,n:number):XYZ=>[x,rise(x)+v,wall+n*side]
    const strip=(lo:number,hi:number,n:number,colour:number,f=F.Steel,lamp=false)=>{
     const draw=lamp?l:y
     draw.face(path(lo,a,n),path(lo,b,n),path(hi,b,n),path(hi,a,n),colour,f,[.717,.717,1.063,1.063])
    }
    strip(-.209,.245,-.132,black,F.Cast)
    strip(.203,.286,-.106,steel)
    strip(.289,.349,-.106,top,F.Paint,true)
    strip(.348,.901,-.106,look.modern?chrome:0xf4eee1,look.modern?F.Steel:F.Enamel)
    strip(-.252,.936,.106,pewter)
    y.face(path(.934,a,.106),path(.934,b,.106),path(.934,b,-.106),path(.934,a,-.106),chrome,F.Grain)
    y.rod(path(.295,a,-.109),path(.907,a,-.109),.009,iron)
    const length=hypot(b-a,rise(b)-rise(a)),rot=i===0||i===11?0:angle
    y.box((a+b)/2,(rise(a)+rise(b))/2+1.006,wall,length+.043,.118,.158,black,F.Paint,rot,.036)
    y.rod(path(.928,a,-.093),path(.928,b,-.093),.024,chrome)
    if(i>0&&i<11){
     const m=(a+b)/2,level=rise(m)
     y.rod([m,level+.608,skin],[m,level+.608,skin-.018*side],.105,pewter,F.Steel,true)
     l.rod([m,level+.608,skin-.019*side],[m,level+.608,skin-.025*side],.081,top,F.Paint,true)
     for(const f of [-1,1])y.rod([m+f*.657,level+.616+.394*f,skin],[m+f*.657,level+.616+.394*f,skin-.006*side],.014,ink)
    }
   }
   for(const end of [0,1]){
    const x=end?24.828:8.172,h=end?9:0,k=end?1:-1
    // Semicircular return sheaves. A band of rubber wraps the end of
    // each handrail and continues beneath the landing plate.
    for(let i=0;i<16;i++){
     const pt=(a:number,r:number,f:number):XYZ=>[x+k*sin(a)*r,h+.535+cos(a)*r,wall+f]
     const a=i*pi/16,b=(i+1)*pi/16
     y.face(pt(a,.437,-.107),pt(b,.437,-.107),pt(b,.437,.107),pt(a,.437,.107),steel,F.Steel)
     y.face(pt(a,.534,-.079),pt(b,.534,-.079),pt(b,.534,.079),pt(a,.534,.079),black)
     for(const t of sides)y.face(pt(a,.433,t*.079),pt(b,.433,t*.079),pt(b,.534,t*.079),pt(a,.534,t*.079),black)
    }
    y.rod([x,h+.535,wall-.103],[x,h+.535,wall+.103],.432,steel,F.Steel,true)
    y.box(x+.111*k,h+.123,wall,.221,.245,.206,iron,F.Steel)
    const go=j===1||(end?j===2:j===0)
    y.box(x+.521*k,h+.471,wall,.075,.218,.21,black,F.Paint,0,.028)
    print.label(go?'gate':'closed',x+.561*k,h+.471,wall,.151,.151,k,0)
    if(end&&side===1){
     y.box(x-.205,h+.655,wall-.113,.438,.244,.021,ivory)
     print.label('safety',x-.205,h+.655,wall-.127,.428,.232,0,-1)
    }
   }
  }
 }
 for(const z of [1,3]){
  y.box(16.5,4.815,z,hypot(15,9),.655,.348,pewter,F.Steel,angle)
  for(let i=0;i<10;i++){
   const x=9.75+i*1.5
   y.box(x,rise(x)+.721,z,1.735,.049,.32,steel,F.Grate,angle)
   y.box(x,rise(x)+.76,z,.056,.081,.27,iron,F.Steel,angle)
  }
  for(const t of [-1,1]){
   const x=t===1?24.46:8.54,h=rise(x)
   y.box(x,h+.316,z,1.202,.626,.333,steel,F.Steel,0,.053)
   y.box(x+.51*t,h+.435,z,.263,.033,.187,red,F.Enamel,0,.016)
  }
 }
 return update
}

function gates({solid:y,bulb:l,print,root,base}:HallKit){
 const blade=new Build()
 blade.box(0,.649,.296,.062,.727,.561,0x294963,F.Glass,0,.023)
 blade.box(0,.972,.296,.072,.069,.575,0x52babd,F.Enamel)
 blade.box(0,.626,.571,.077,.695,.048,black,F.Paint)
 blade.box(0,.55,.296,.071,.037,.545,steel,F.Steel)
 const flaps=new T.InstancedMesh(blade.geometry(),base,10)
 flaps.name='Automatic ticket gates';flaps.frustumCulled=false
 flaps.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(flaps)
 for(let j=0;j<6;j++){
  const z=2+(j-2.5)*1.62
  y.box(29,9.088,z,1.731,.154,.34,ink,F.Paint,0,.055)
  y.box(29,9.558,z,1.908,.901,.373,steel,F.Grain,0,.081)
  y.box(29,9.981,z,1.955,.184,.397,iron,F.Steel,0,.077)
  y.box(29,10.053,z,1.762,.084,.351,0x28394c,F.Enamel,0,.041)
  for(const side of sides){
   const face=29+.941*side
   y.box(face,9.742,z,.062,.315,.292,ink,F.Glass,0,.023)
   // The arrow marks the passage to the traveller's left of each reader.
   const open=j===2||j===3
   print.label(open?'gate':'closed',face+.033*side,9.739,z,.202,.202,side,0)
   for(let k=0;k<9;k++)y.box(face+.017*side,9.245+k*.023,z,.023,.011,.174,iron)
   const pad=29+side*.689
   y.rod([pad,10.075,z],[pad,10.124,z],.134,black,F.Paint,true)
   y.rod([pad,10.123,z],[pad,10.126,z],.117,gold,F.Enamel,true)
   print.face([pad+.082*side,10.13,z+.082*side],[pad+.082*side,10.13,z-.082*side],
    [pad-.082*side,10.13,z-.082*side],[pad-.082*side,10.13,z+.082*side],0xffffff,F.Paint,undefined,'tap')
   y.box(29+.408*side,10.096,z,.235,.031,.219,black,F.Glass,0,.014)
   l.box(29+.417*side,10.113,z,.084,.012,.136,open?green:red)
   y.box(29,9.58,z+.184*side,.147,.801,.037,iron,F.Cast)
   for(const x of [28.463,29.537]){
    y.box(x,9.55,z+.187*side,.012,.752,.012,iron)
    y.box(x,9.548,z+.19*side,.044,.108,.014,black)
   }
  }
 }
 for(const side of sides){
  const z=2+side*5.126
  for(const off of [-.794,.04,.764])y.rod([29,9,z+off],[29,10.159,z+off],.052,pewter)
  for(let j=0;j<15;j++)y.rod([29,9.179,z-.73+j*.101],[29,10.121,z-.73+j*.101],.018,steel)
  for(const h of [9.162,10.117])y.rod([29,h,z-.847],[29,h,z+.842],.034,steel)
 }
 const matrix=new T.Matrix4()
 const clearance=(distance:number)=>1-smoothstep(abs(distance),1.031,1.944)
 return (seconds:number,player:T.Vector3)=>{
  for(let lane=0;lane<5;lane++){
   const z=2+(lane-2)*1.62
   // Same journey and phase as the two commuters walking on the outer
   // escalators. Gate position remains deterministic when paused or sought.
   const approach=lane===2||abs(player.z-z)<.604?clearance(player.x-29):0
   const person=lane===1||lane===3?clearance((seconds*1.28+(lane===1?4.5:16.5))%40-19.5):0
   const open=max(approach,person)
   for(let j=0;j<2;j++){
    const side=j===0?1:-1
    matrix.makeRotationY((j===0?0:pi)+(lane===1?1:-1)*side*open*pi*.5)
    matrix.setPosition(29,9,z-(.604+.069*open)*side);flaps.setMatrixAt(2*lane+j,matrix)
   }
  }
  flaps.instanceMatrix.needsUpdate=true
 }
}

function lights(kit:HallKit,x:number,y:number,z:number,r:number){
 kit.solid.rod([x,y,z],[x,y+.111,z],r,pewter,F.Steel,true)
 kit.bulb.rod([x,y-.051,z],[x,y,z],r*.941,kit.look.modern?cool:warm,F.Paint,true)
}
function overhead({solid:y,bulb:l,print}:HallKit,x:number,h:number,z:number,width:number,top:number,front:Print,back:Print){
 const k=width*.19
 y.box(x,h,z,.175,k+.053,width+.075,ink,F.Cast,0,.026)
 for(const s of sides){
  y.rod([x,h+k/2,z+s*width*.356],[x,top,z+s*width*.356],.026,iron)
  y.box(x,top-.059,z+s*width*.356,.194,.117,.192,pewter,F.Steel)
  print.label(s===1?front:back,x+s*.09,h,z,width,k,s,0)
 }
 l.box(x,h-k/2-.029,z,.058,.009,width*.902,warm)
}

function floors({solid:y,look}:HallKit){
 // Broad pools from the overhead lights, cool contact shadows by the
 // casings, and terrazzo laid on the same grid through the barriers.
 function shade(x:number,z:number){
  const side=abs(z-2)
  const wall=.482+.518*smoothstep(6-side,0,.832)
  const dz=abs(T.MathUtils.euclideanModulo(z-2,1.62)-.81)
  const gates=1-.718*(1-smoothstep(abs(x-29),.738,1.331))*(1-smoothstep(dz,.115,.697))*(side<4.61?1:0)
  const counter=1-.538*smoothstep(side,4.468,5.803)
  const lamps=look.modern?.812+.583*((1+cos((x-26)*pi/2))*(1+cos((z-2)*pi/2))*.25)**2:
   1.22-.561*smoothstep(hypot(x-30,z-2),1.63,6.94)
  return wall*gates*lamps*counter
 }
 y.box(30,8.886,2,12,.203,12,iron,F.Stone)
 y.box(8.2,-.167,2,1.6,.324,5.8,iron,F.Stone)
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){
  const x=24+i*1.2,z=-4+j*1.2
  // Subdivide under the gates to give their bases a sharp inner shadow.
  const n=x<31&&x>=27?6:3
  for(let a=0;a<n;a++)for(let b=0;b<n;b++){
   const u=x+1.2*a/n,v=z+1.2*b/n,p=u+1.2/n,q=v+1.2/n
   if(u<25.1&&abs((v+q)/2-2)<3.02)continue
   const border=max(abs((v+q)/2-2),0)>4.8
   const tint=look.modern?(border?0x615f60:0x898781):(border?look.trim:0xb5a899)
   y.face([u,9,q],[p,9,q],[p,9,v],[u,9,v],tint,F.Floor,
    [shade(u,q),shade(p,q),shade(p,v),shade(u,v)],undefined,[a/n,1-(b+1)/n,(a+1)/n,1-b/n])
  }
 }
 for(let i=0;i<5;i++){
  const z=-.9+1.16*i
  y.face([7.4,0,z+1.16],[8.008,0,z+1.16],[8.008,0,z],[7.4,0,z],
   0xcbc7bc,F.Floor,[1.077,.843,.843,1.077])
 }
 for(const s of sides){
  const z=2+4.746*s
  y.box(30,9.003,z,12,.006,.04,look.modern?pewter:gold,F.Steel)
  y.box(30,9.003,z-.061*s,12,.006,.012,iron)
 }
 // Patterned landing plates meet the three sets of comb teeth.
 for(const z of [0,2,4]){
  y.box(25.413,9.004,z,1.142,.021,1.843,iron,F.Grate)
  y.box(25.902,9.018,z,.038,.008,1.813,gold)
  y.box(7.862,.005,z,.714,.015,1.767,iron,F.Grate)
  y.box(7.57,.017,z,.034,.007,1.766,gold)
 }
}

// A ceiling-mounted camera with a hood, lens and jointed drop arm.
function camera({solid:y,bulb:l}:HallKit,x:number,h:number,z:number,s:number){
 y.rod([x,h,z],[x,h-.424,z],.031,steel)
 y.box(x,h-.421,z,.311,.084,.16,pewter,F.Steel)
 y.box(x+s*.111,h-.519,z,.409,.153,.149,ivory,F.Enamel,-.317*s,.026)
 y.box(x+s*.322,h-.594,z,.051,.115,.119,ink,F.Glass,-.317*s)
 l.box(x+s*.352,h-.567,z-.038,.011,.008,.011,red)
}

function machines(kit:HallKit){
 const {solid:y,bulb:l,print,look}=kit
 const bezel=look.modern?0x405975:0x244449
 y.box(32.107,10.283,-3.751,4.1,2.56,.481,iron,F.Grain)
 y.box(32.107,11.481,-3.429,4.16,.633,.492,ink,F.Steel,0,.035)
 print.label('tickets',32.107,11.489,-3.178,3.95,.538,0,1)
 l.box(32.107,11.144,-3.317,3.883,.038,.229,cool)
 for(let i=0;i<3;i++){
  const x=30.798+1.314*i
  y.box(x,9.959,-3.398,1.256,1.883,.618,pewter,F.Grain,0,.058)
  y.box(x,10.072,-3.196,1.214,1.737,.245,steel,F.Steel,0,.038)
  y.box(x-.187,10.443,-3.052,.749,.596,.116,bezel,F.Enamel,0,.026)
  y.box(x-.187,10.433,-2.994,.667,.507,.023,black)
  print.label('ticket',x-.187,10.433,-2.977,.619,.453,0,1)
  y.box(x-.187,10.79,-3.033,.768,.093,.195,iron,F.Steel)
  l.box(x-.187,10.734,-2.972,.635,.021,.048,cool)
  y.box(x+.378,10.341,-3.026,.362,.867,.105,bezel,F.Grain)
  y.box(x+.38,10.526,-2.968,.242,.194,.122,black,F.Enamel,0,.021)
  print.label('screen',x+.38,10.551,-2.904,.216,.068,0,1)
  y.box(x+.38,10.303,-2.962,.224,.281,.051,black,F.Paint,0,.022)
  print.label('keys',x+.38,10.303,-2.934,.202,.256,0,1)
  y.box(x+.378,10.066,-2.961,.224,.063,.067,ink)
  l.box(x+.377,10.076,-2.926,.153,.011,.019,green)
  y.rod([x-.091,9.943,-3.092],[x-.091,9.943,-3.036],.133,ink,F.Steel,true)
  y.rod([x-.091,9.943,-3.035],[x-.091,9.943,-3.029],.108,gold,F.Paint,true)
  print.label('tap',x-.091,9.943,-3.027,.151,.151,0,1)
  for(let k=0;k<6;k++)y.box(x-.389,9.961+k*.022,-3.065,.207,.009,.022,black)
  y.box(x,9.509,-3.073,.96,.315,.081,black,F.Cast,0,.036)
  y.box(x,9.564,-3.008,.818,.134,.064,iron,F.Steel)
  y.box(x,9.407,-3.005,.927,.055,.255,pewter,F.Steel)
  y.box(x,9.402,-2.882,.907,.055,.028,bezel)
  l.box(x,9.609,-2.975,.738,.024,.014,green)
 }

 // Opposite wall carries the line diagram, status board and help point.
 y.box(32.338,10.612,7.873,4.132,1.804,.216,iron,F.Steel,0,.036)
 print.label('network',33.028,10.58,7.757,2.58,1.305,0,-1)
 print.label('board',31.007,10.58,7.757,1.269,.963,0,-1)
 y.box(32.329,11.642,7.853,4.17,.486,.31,ink,F.Steel)
 print.label('info',32.329,11.642,7.691,3.119,.433,0,-1)
 l.box(32.336,11.38,7.718,3.938,.05,.074,warm)
 for(const s of sides){
  const z=2+s*5.803
  y.box(26.094,10.21,z,.848,1.488,.231,iron,F.Steel,0,.055)
  print.label('help',26.094,10.71,z-s*.122,.781,.188,0,-s)
  y.rod([26.094,10.107,z-s*.098],[26.094,10.107,z-s*.184],.303,ivory,F.Enamel,true)
  y.box(26.094,10.226,z-s*.191,.243,.112,.021,black,F.Mesh)
  for(const d of sides)y.rod([26.094+d*.104,10.024,z-s*.181],[26.094+d*.104,10.024,z-s*.222],
   .047,d===1?red:green,F.Enamel)
 }
}

function poster(kit:HallKit,x:number,h:number,z:number,side:number,i:number,hgt=1.618){
 const {solid:y,bulb:l,print}=kit,w=hgt*.535
 y.box(x,h,z,w+.13,hgt+.145,.102,ink,F.Steel,0,.022)
 y.box(x,h,z-side*.05,w+.09,hgt+.089,.047,chrome,F.Steel)
 l.box(x,h,z-side*.075,w+.036,hgt+.036,.014,warm)
 print.label(adverts[i%adverts.length],x,h,z-side*.084,w,hgt,0,-side)
}

function vestibule(kit:HallKit){
 const {solid:y,bulb:l,print,look,glass}=kit
 const park=kit.name==='Green Park'
 const wall=look.modern?0x898f92:0xf1e8d2
 for(const side of sides){
  const z=2+side*6
  y.box(30,11.277,z+side*.117,12.02,4.573,.22,iron,F.Cast)
  for(let j=0;j<12;j++){
   const a=24+j,b=a+1
   if(look.modern){
    const h=11.897
    for(let k=0;k<2;k++){
     const u=a+.015+k*.485,v=u+.485
     const v0=j%2===0?1.72:.672,v1=j%2===0?.672:1.72
     y.face([u,9,z],[v,9,z],[v,h,z],[u,h,z],wall,F.Grain,
      [.667,.667,k===0?1.132:v1,k===0?v0:1.132],undefined,[k*.5,0,k*.5+.5,1])
    }
    y.box(a+.5,12.272,z-.024*side,.933,.772,.057,iron,F.Glass)
    y.box(a+.5,11.893,z-.034*side,1.021,.077,.09,pewter,F.Steel)
    if(j%2===0){
     y.box(a,11.931,z-side*.143,.379,.076,.303,iron,F.Steel)
     l.box(a,11.885,z-side*.193,.254,.021,.188,cool)
    }
    y.box(a,10.73,z-side*.022,.067,3.46,.055,steel,F.Steel)
    for(const h of [9.443,11.931])y.rod([a,h,z-side*.04],[a,h,z-side*.057],.014,iron)
   }else{
    for(let i=0;i<5;i++){
     const h=9+i*.747
     const shade=(v:number)=>.937-.26*(1-smoothstep(v,9.126,10.104))+.181*smoothstep(v,10.4,12.1)
     const tint=park&&i<3?(kit.line==='Jubilee'?0xc85929:0x85aeca):i===0?look.trim:wall
     y.face([a,h,z],[b,h,z],[b,h+.747,z],[a,h+.747,z],tint,park?F.Tile:F.Glaze,
      [shade(h),shade(h),shade(h+.747),shade(h+.747)])
    }
   }
  }
  y.box(30,9.099,z-side*.054,12,.196,.111,iron,F.Steel)
  if(!look.modern){
   for(const h of [park?11.223:9.804,11.891])y.box(30,h,z-side*.038,12,.111,.064,look.trim,F.Enamel)
   for(const h of [park?11.162:9.931,11.78])y.box(30,h,z-side*.024,12,.027,.029,park?steel:0xb99354,F.Steel)
   y.box(30,12.179,z-side*.109,12,.173,.246,look.trim,F.Glaze,0,.061)
  }
  // Locked staff doorway, inset glazing, kick strip and lever handle.
  const x=27.722,n=z-side*.071
  y.box(x,10.222,n,1.4,2.444,.088,ink,F.Steel)
  y.box(x,10.201,n-side*.04,1.274,2.39,.058,look.modern?pewter:look.trim,F.Grain)
  y.box(x,10.584,n-side*.079,.758,.771,.027,black,F.Cast)
  y.box(x,10.584,n-side*.097,.671,.677,.026,0x465a66,F.Glass)
  y.box(x,9.174,n-side*.073,1.228,.31,.037,steel,F.Steel)
  print.label('staff',x,10.554,n-side*.118,.566,.157,0,-side)
  y.rod([x+.464,9.977,n-side*.051],[x+.464,9.977,n-side*.155],.029,chrome)
  y.rod([x+.464,9.977,n-side*.155],[x+.299,9.977,n-side*.155],.022,chrome)
  for(const [u,i] of [[24.821,side===1?1:4],[35.212,side===1?3:2]])poster(kit,u,10.504,z-side*.068,side,i,1.702)
  // The gallery terminates in guard panels either side of the bottleneck.
  const edge=2+side*4.453
  if(look.modern){
   y.box(24.057,9.128,edge,.154,.251,3.095,iron,F.Cast)
   y.box(24.073,11.755,edge,.117,.101,3.09,steel,F.Grain)
   for(let j=0;j<=4;j++){
    const a=edge-1.538+j*.769,b=a+.769
    y.box(24.074,10.845,a,.105,3.312,.058,steel,F.Grain)
    if(j===4)continue
    glass.face([24.07,9.226,a],[24.07,9.226,b],[24.07,12.512,b],[24.07,12.512,a],0xffffff)
    for(const h of [9.681,10.594]){
     y.box(24.074,h,a+.381,.026,.102,.713,look.trim,F.Flute)
     y.box(24.074,h+.079,a+.381,.026,.018,.713,iron,F.Grain)
    }
   }
   for(const h of [9.263,9.607,10.132])y.rod([24.073,h,2+side*2.931],[24.073,h,z],.037,chrome)
  }
  const u=look.modern?24.19:24.277,m=look.modern?edge:2+side*4.914
  for(const f of sides)y.box(u-.098,9.748,m+.632*f,.171,.372,.11,pewter,F.Steel)
  y.box(u,9.752,m,.165,.438,1.671,dark,F.Paint,0,.038)
  print.label(side===1?'stand':'notice',u+.086,9.752,m,1.589,.381,1,0)
  // Street vestibule. A warm landing beyond the transition threshold.
  y.box(36.076,11.257,2+side*3.85,.163,4.53,4.3,wall,look.modern?F.Concrete:F.Glaze)
  y.box(36.035,10.521,2+side*1.686,.325,3.071,.164,look.modern?steel:look.trim,F.Grain)
  y.box(36.987,10.501,2+side*1.766,1.997,3,.197,wall,F.Tile)
  y.rod([36.128,9.928,2+side*1.594],[37.884,9.928,2+side*1.594],.039,chrome)
  for(let j=0;j<4;j++){
   const x=36.295+j*.475
   y.rod([x,9.928,2+side*1.594],[x,9.907,2+side*1.686],.024,steel)
  }
  print.label('station',35.989,10.691,2+side*3.81,3.201,.629,-1,0)
 }
 y.box(36.094,12.747,2,.232,1.536,3.641,wall,F.Concrete)
 y.box(36.969,8.923,2,2.091,.152,3.603,steel,F.Floor)
 y.box(36.987,12.029,2,2.01,.181,3.516,chrome,F.Steel)
 for(let i=0;i<5;i++){
  y.box(36.485+i*.314,9.08+i*.156,2,.329,.158,3.457,pewter,F.Stone)
  l.box(36.319+i*.314,9.137+i*.156,2,.02,.017,3.268,warm)
 }
 l.box(37.941,10.53,2,.059,3.079,3.362,0xffe0b4)
 y.box(35.955,11.871,2,.275,.524,3.685,black,F.Cast)
 print.label('exit',35.813,11.872,2,2.435,.467,-1,0)
 machines(kit)
}

function olderCeiling(kit:HallKit){
 const {solid:y,bulb:l,look}=kit
 if(kit.name==='Green Park'){
  // A lower pressed-metal vault, bolted panel seams and long troughs of
  // light. Orange and blue glazes distinguish the interchange corridors.
  const spring=(z:number)=>13.091-.0225*(z-2)**2
  const pt=(x:number,z:number,inset=0):XYZ=>[x,spring(z)-inset,z]
  for(let i=0;i<10;i++){
   const x=24+i*1.2
   for(let j=0;j<16;j++){
    const a=-4+.75*j,b=a+.75
    const f=(z:number)=>.698+.6*Math.exp(-((abs(z-2)-3.24)**2))
    y.face(pt(x,a),pt(x+1.2,a),pt(x+1.2,b),pt(x,b),0xebede7,F.Enamel,[f(a),f(a),f(b),f(b)])
    y.face(pt(x,a,.026),pt(x+.031,a,.026),pt(x+.031,b,.026),pt(x,b,.026),iron)
    for(const k of [.164,.392,.62,.848,1.076]){
     y.face(pt(x+k,a+.097,.01),pt(x+k+.015,a+.097,.01),
      pt(x+k+.015,b-.097,.01),pt(x+k,b-.097,.01),0x979e99,F.Enamel)
    }
   }
   for(const s of sides){
    const z=2+3.24*s
    y.box(x+.6,12.74,z,1.201,.259,.583,iron,F.Steel)
    l.box(x+.6,12.598,z,1.171,.055,.405,cool)
    y.box(x+.6,12.747,z+s*.345,1.201,.305,.14,look.trim,F.Steel)
   }
  }
  y.box(30,13.008,2,12,.199,1.24,pewter,F.Flute)
  for(let j=0;j<6;j++)lights(kit,25+j*2,12.836,2,.412)
 }else{
  // Hyde Park Corner. Brass-beaded rectangular plaster coffers enclose
  // broad opal ceiling panels, with paired intakes against each wall.
  const brass=0xb28f59
  for(let i=0;i<5;i++){
   const x=25.2+2.4*i
   y.box(x,12.843,2,2.401,.631,11.975,0xe1daba,F.Enamel)
   y.box(x-1.19,12.496,2,.093,.109,11.979,look.trim,F.Enamel)
   for(const s of sides){
    for(const dz of [1.646,3.646,5.577]){
     y.box(x,12.471,2+s*dz,2.397,.13,.132,look.trim,F.Enamel)
     y.box(x,12.39,2+s*dz,2.383,.032,.089,brass,F.Steel)
    }
    y.box(x,12.449,2+s*4.651,1.774,.18,.829,0x6b776d,F.Flute)
    lights(kit,x,12.416,2+s*2.612,.349)
   }
   y.box(x,12.472,2,1.788,.187,2.477,brass,F.Steel,0,.068)
   l.box(x,12.373,2,1.651,.077,2.348,warm,F.Enamel,0,.031)
   for(const q of [-.46,0,.46])y.box(x+q,12.319,2,.041,.047,2.37,brass,F.Steel)
  }
 }
 camera(kit,26.05,12.618,6.32,1)
 camera(kit,34.281,12.594,-2.1,-1)
}

function concourse(kit:HallKit){
 const {solid:y,bulb:l,print,look}=kit
 const tint=look.modern?0xbabfc0:0xf3ebd8
 y.box(30,13.282,2,12.02,.257,12.048,tint,F.Cast)
 if(look.modern){
  // Nine splayed coffers with cast corner fillets, lamp roses and coffers
  // washed with light. Drill marks are part of the cast concrete sheet.
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const x=26+i*4,z=-2+j*4
   const span=look.west?1.332:1.635,r=look.west?.477:.157
   const outline:XYZ[]=[]
   for(let a=0;a<4;a++)for(let k=0;k<=6;k++){
    const t=(a+k/6)*pi/2
    outline.push([x+(a===0||a===3?span:-span)+r*cos(t),12.624,z+(a<2?span:-span)+r*sin(t)])
   }
   for(let k=0;k<outline.length;k++){
    const [u,,v]=outline[k],[c,,d]=outline[(k+1)%outline.length]
    const inset=(a:number,b:number,h:number,f:number):XYZ=>[x+(a-x)*f,h,z+(b-z)*f]
    y.face([u,12.62,v],[c,12.62,d],inset(c,d,13.152,.897),inset(u,v,13.152,.897),tint,F.Concrete,[.572,.572,1.28,1.28])
    y.face([u,12.62,v],[c,12.62,d],inset(c,d,12.62,1.155),inset(u,v,12.62,1.155),0x9ea4a8,F.Cast)
   }
   y.face([x-1.673,13.139,z-1.673],[x+1.673,13.139,z-1.673],[x+1.673,13.139,z+1.673],[x-1.673,13.139,z+1.673],0xe8edf1,F.Cast)
   lights(kit,x,13.016,z,look.west?.777:.48)
   if((j===0&&i===1)||(j===2&&i===0)){
    camera(kit,x,12.973,z,i===1?1:-1)
   }
   if(!look.west)for(const s of sides){
    y.box(x,12.841,z+s*1.016,2.584,.162,.274,iron,F.Grate)
    l.box(x,12.749,z+s*1.016,2.429,.055,.151,cool)
   }
  }
  for(let j=0;j<=3;j++)for(let i=0;i<=3;i++){
   const x=24+4*i,z=-4+4*j
   y.box(x,12.827,z,look.west?.612:.467,.435,look.west?.612:.467,0x979da2,F.Concrete,0,.083)
   if(i<3)y.box(x+2,12.868,z,4.005,.525,.369,0xa5a9aa,F.Concrete)
   if(j<3)y.box(x,12.843,z+2,.369,.49,4.004,0xa1a5a7,F.Concrete)
  }
 }else if(!look.picc)olderCeiling(kit)
 else{
  // A shallow circular ticket rotunda, stepped plaster rings, brass edge
  // strips and an internally lit opal lantern above the barrier line.
  const hub=30.022
  for(let k=0;k<72;k++){
   const a=pi*k/36,b=pi*(k+1)/36
   const p=(angle:number,r:number,h:number):XYZ=>[hub+r*cos(angle),h,2+r*sin(angle)]
   const band=(r:number,outer:number,h:number,top:number,col:number,f=F.Enamel)=>{
    y.face(p(a,r,h),p(b,r,h),p(b,outer,top),p(a,outer,top),col,f)
   }
   band(5.663,5.78,12.257,12.63,look.trim)
   band(5.739,6.016,12.29,12.29,look.trim)
   band(5.281,5.739,12.291,12.29,0xf1dfb7)
   band(5.24,5.281,12.367,12.291,0xb58d57,F.Steel)
   band(4.983,5.24,12.663,12.367,0xdfcfae)
   band(4.823,4.983,12.663,12.663,look.trim)
   band(3.01,4.823,12.847,12.663,0xf8edcf)
   band(2.836,3.01,12.787,12.847,0xc49c58,F.Steel)
   band(2.526,2.836,12.68,12.787,look.trim)
   band(2.479,2.526,12.29,12.68,0xd0b493)
   l.face(p(a,2.482,12.285),p(b,2.482,12.285),p(b,2.78,12.561),p(a,2.78,12.561),warm)
   if(!(k%3)){
    y.rod(p(a,2.982,12.806),p(a,4.865,12.625),.027,0xd6bf8a)
    y.rod(p(a,1.99,12.258),p(a,.618,12.082),.024,0xa88349)
   }
  }
  for(const [r,h,col] of [[2.517,12.358,look.trim],[2.464,12.287,0xaa8552],[.63,12.127,look.trim],[.49,12.071,0xc19f66]]){
   y.rod([hub,h,2],[hub,h+.087,2],r,col,F.Enamel,true)
  }
  l.rod([hub,12.263,2],[hub,12.291,2],2.389,warm,F.Paint,true)
  lights(kit,hub,12.037,2,.422)
  for(const x of [25.432,34.58])for(const z of [-2.609,6.609]){
   lights(kit,x,12.777,z,.482)
   y.rod([x,12.829,z],[x,13.181,z],.08,steel)
  }
  camera(kit,25.411,12.788,6.614,1)
 }
 // Original station signature and public clock over the central pair.
 const edge=24.367
 y.box(edge,12.529,2,.319,.429,11.98,tint,F.Enamel)
 y.box(edge+.157,12.502,2,.201,.399,5.457,dark,F.Grain)
 print.label('local',edge+.262,12.499,2,4.221,.336,1,0)
 overhead(kit,29.139,11.629,2,3.702,look.picc?12.294:13.167,'route','exit')
 const clockX=29.169,clockZ=5.311
 y.rod([clockX,11.657,clockZ],[clockX,13.162,clockZ],.032,iron)
 y.box(clockX,11.689,clockZ,.133,.798,.795,ink,F.Paint,0,.057)
 for(const s of sides)print.label('clock',clockX+s*.068,11.689,clockZ,.694,.694,s,0)
}

// Back wall of the shaft starts directly above the platform agent's
// opening. Keep the bottom 3.2 metres completely unobstructed.
function portal(kit:HallKit){
 const {solid:y,bulb:l,look}=kit
 const tint=look.modern?steel:0xeee6d1
 for(const s of sides){
  y.box(8.182,1.644,2+s*3.037,1.562,3.3,.267,tint,look.modern?F.Grain:F.Tile)
  y.box(7.602,1.593,2+s*2.973,.325,3.232,.136,look.trim,F.Enamel)
  y.box(8.189,.107,2+s*2.891,1.57,.229,.048,iron,F.Cast)
 }
 y.box(7.58,3.32,2,.35,.238,6.13,iron,F.Steel)
 l.box(7.61,3.192,2,.119,.022,5.693,look.modern?cool:warm)
 y.box(8.283,3.494,2,1.162,.563,5.916,tint,look.modern?F.Grain:F.Flute)
 for(const side of sides)y.box(8.338,3.138,2+side*2.522,1.222,.132,.325,iron,F.Grate)
 overhead(kit,9.001,3.055,2,3.41,3.558,'route','exit')
 y.box(8.949,3.571,2,.307,.147,4.771,steel,F.Steel)
}

function strut(y:Build,a:XYZ,b:XYZ,r:number,col:number){
 const line=(t:number):XYZ=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
 y.rod(a,b,r,col,F.Grain,true)
 const m=r/hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
 for(const f of [.05*m,.5-m*.14,1-1.43*m])y.rod(line(f),line(f+(f>.2&&f<.8?.32:1.38)*m),r*1.15,iron,F.Steel,true)
 for(const f of [m,1-1.32*m])y.rod(line(f),line(f+.24*m),r*1.336,steel,F.Steel,true)
}

function gallery(kit:HallKit,x:number,h:number,z:number,length:number,side:number){
 const {solid:y,bulb:l,look}=kit
 const col=look.west?steel:look.trim
 const mid=x+length/2,inner=z-side*.883
 y.box(mid,h-.248,z,length,.469,1.791,pewter,F.Cast)
 y.box(mid,h-.06,inner,length,.116,.314,col,F.Steel)
 y.box(mid,h-.352,inner,length,.187,.272,col,F.Steel)
 y.box(mid,h-.224,inner-side*.045,length,.191,.075,iron,F.Mesh)
 y.box(mid,h+.055,inner,length,.123,.111,pewter)
 const bays=Math.ceil(length/1.568)
 for(let i=0;i<=bays;i++){
  const u=x+i*length/bays
  y.rod([u,h-.069,inner],[u,h+1.227,inner],.046,steel)
  y.box(u,h-.21,inner-side*.059,.134,.446,.195,steel,F.Steel)
  if(i===bays)continue
  const w=length/bays
  y.box(u+w/2,h+.55,inner,w-.115,.788,.034,look.west?0x707984:0x576577,F.Mesh)
  for(const t of [.204,.918,1.227])y.rod([u,h+t,inner],[u+w,h+t,inner],t===1.227?.051:.029,chrome)
  if(!(i%2)){
   y.box(u+w*.5,h-.483,inner+side*.207,w*.961,.094,.243,iron)
   l.box(u+w*.5,h-.539,inner+side*.207,w*.893,.056,.183,cool)
  }
 }
 const back=z+side*.852
 for(let j=0;j<4;j++){
  const u=x+length*(j+.5)/4
  y.box(u,h+1.37,back,length/4-.024,2.715,.283,0x45576a,F.Glass)
  y.box(u,h+2.519,back-side*.155,length/4,.432,.056,pewter,F.Flute)
  for(const t of [-.5,0,.5])y.box(u+t*length/4,h+1.131,back-side*.151,.059,2.267,.052,steel)
  l.box(u,h+2,back-side*.145,length/4-.119,.066,.02,0xadcbdb)
 }
 y.box(mid,h+2.707,z,length,.191,1.941,iron,F.Cast)
 y.box(mid,h+2.609,inner,length,.296,.087,steel,F.Steel)
 y.box(mid,h+2.452,inner,length*.984,.109,.166,pewter,F.Cast)
 l.box(mid,h+2.388,inner,length*.966,.054,.112,cool)
 for(const u of [x+.37,x+length-.37]){
  const c=back-side*.193
  y.box(u,h+1.172,c,.716,2.356,.151,iron,F.Grate)
  y.box(u,h+1.172,c-side*.077,.583,2.198,.121,steel,F.Grain)
 }
}

function shaftWall({solid:y,bulb:l,name,look}:HallKit){
 if(name==='Southwark'){
  // A fan of individually folded blue facets, stepped out of the wall.
  const colours=[0x1c4882,0x2672b4,0x428ed5,0x295aa8,0x64adda,0x386bbb]
  const pt=(r:number,a:number,x:number):XYZ=>[x,5.746+r*sin(a),2+r*cos(a)]
  for(let i=0;i<24;i++){
   const a=i*pi/24,b=(i+1)*pi/24
   for(let j=0;j<6;j++){
    const q=.287+.741*j,p=q+.741,depth=7.632+j*.02
    const a0=pt(q,a,depth),a1=pt(p,a,depth+.02),b0=pt(q,b,depth),b1=pt(p,b,depth+.02)
    const c=pt((p+q)/2,(a+b)/2,depth+.139)
    const tint=colours[(i+j*5)%6]
    for(const [u,v] of [[a0,a1],[a1,b1],[b1,b0],[b0,a0]]){
     y.face(u,v,c,c,tint,F.Enamel,[.884,.816,1.533,1.533])
    }
   }
   y.rod(pt(.284,a,7.798),pt(4.73,a,7.798),.023,steel)
   l.rod(pt(4.79,a,7.805),pt(4.79,b,7.805),.049,cool)
  }
  y.rod([7.528,5.742,2],[7.879,5.742,2],.324,chrome,F.Steel,true)
 }else if(name==='Waterloo'){
  // Paired fixed intake grilles with visible stationary impellers.
  for(const s of sides){
   const z=2+s*1.423,h=7.372
   y.box(7.657,h,z,.285,2.827,2.812,look.trim,F.Flute)
   y.rod([7.756,h,z],[7.888,h,z],1.307,steel,F.Steel,true)
   y.rod([7.886,h,z],[7.893,h,z],1.205,iron,F.Mesh,true)
   for(let j=0;j<11;j++){
    const a=j*2*pi/11
    const pt=(r:number,d:number):XYZ=>[7.927+r*.028,h+r*sin(a+d),z+r*cos(a+d)]
    y.face(pt(.162,0),pt(1.184,.159),pt(1.184,.48),pt(.177,.467),pewter,F.Steel,[.551,.841,1.224,.797])
   }
   y.rod([7.897,h,z],[7.982,h,z],.264,steel,F.Steel,true)
   for(let j=-8;j<=8;j++){
    const d=j*.142,b=Math.sqrt(1.24**2-d*d)
    y.rod([8.044,h+d,z-b],[8.044,h+d,z+b],.026,pewter)
   }
   for(const f of sides)y.rod([8.051,h-1.152,z+f*.49],[8.051,h+1.152,z+f*.49],.043,steel)
  }
 }else if(name==='London Bridge'){
  // Deep round-headed, iron-framed lights set in warm masonry.
  for(const z of [.194,2,3.806]){
   y.box(7.668,7.353,z,.305,3.211,1.774,look.trim,F.Glaze)
   y.rod([7.548,8.955,z],[7.821,8.955,z],.887,look.trim,F.Glaze,true)
   y.box(7.781,7.476,z,.131,2.963,1.352,0xb6a58a,F.Glass)
   y.rod([7.766,8.955,z],[7.849,8.955,z],.676,0xb6a58a,F.Glass,true)
   for(let i=0;i<8;i++){
    const point=(t:number):XYZ=>[7.879,8.958+.724*sin(t),z+.724*cos(t)]
    const p=point(i*pi/8)
    y.rod(p,point((i+1)*pi/8),.054,iron)
    y.rod(p,[7.879,8.958,z],.021,iron)
   }
   for(let i=0;i<5;i++)y.box(7.866,7.453,z+(i-2)*.357,.091,3.043,.059,iron,F.Steel)
   for(let i=0;i<7;i++)y.box(7.866,5.951+i*.5,z,.091,.047,1.48,iron,F.Steel)
   l.box(7.916,5.903,z,.094,.053,1.535,warm)
  }
 }else{
  for(let j=0;j<3;j++){
   const h=7.248+j*3.195
   y.box(7.635,h,2,.244,2.676,5.613,iron,F.Mesh)
   for(let k=-5;k<=5;k++)y.box(7.826,h+k*.214,2,.254,.106,5.441,steel,F.Steel,-.321)
   for(const t of [-1,0,1])y.box(7.97,h,t*1.722+2,.111,2.531,.08,pewter)
  }
 }
}

// Westminster's retained box is seen from the inside. Keep the void open
// down both sides of the escalator raft. The steel pressure struts meet the
// vertical fins at cast bearing shoes, with a catwalk above the lower flight.
function industrial(kit:HallKit){
 const {solid:y,bulb:l,print,look,name}=kit
 const west=look.west,south=name==='Southwark',waterloo=name==='Waterloo'
 const end=7.461,width=west?7.228:south?6.48:5.864,H=west?21.42:south?18.2:16.494
 const span=24-end,col=west?0x959a9b:waterloo?0xc5cacb:south?0xbacbd7:0xb59985
 const arm=west?0xaeb6bb:waterloo?0x73949e:south?0xdbe3e2:0x6d777e
 const rear=west?0x9ba1a5:south?0x98bbd0:waterloo?0xb7bdc2:0x9a8779
 const low=-4.786
 y.box(15.731,low-.18,2,16.66,.354,2*width,iron,F.Mesh)
 y.box(15.731,H+.333,2,16.66,.674,2*width,pewter,F.Concrete)
 y.box(end+.019,(H+3.193)/2,2,.039,H-3.193,width*2,iron,F.Cast)
 y.box(end+.019,-2.393,2,.039,4.786,width*2,iron,F.Cast)
 y.box(24.062,1.949,2,.13,13.634,width*2,pewter,F.Concrete)
 y.box(24.038,13.093+(H-13.093)/2,2,.078,H-13.093,width*2,iron,F.Concrete)
 for(let i=0;i<8;i++){
  const a=end+i*span/8,b=a+span/8
  for(const s of sides){
   const z=2+s*width
   for(let j=0;j<9;j++){
    const h=low+(H-low)*j/9,k=h+(H-low)/9
    const shade=(x:number,t:number)=>{
     const fade=smoothstep(t,-3,5)
     return (.293+.47*fade+.185*cos((x-end)*1.48)+.28*smoothstep(t,12,H))*(.82+.16*cos(j*1.629))
    }
    y.face([a,h,z],[b,h,z],[b,k,z],[a,k,z],col,west?F.Concrete:waterloo?F.Flute:south?F.Tile:F.Concrete,
     [shade(a,h),shade(b,h),shade(b,k),shade(a,k)])
    if(south&&j>1){
     const c=[0x255385,0x3b6989,0x5288a1,0x38609a][(i+j)%4]
     y.face([a,h,z-s*.02],[b,h,z-s*.02],[a,k,z-s*.02],[a,k,z-s*.02],c,F.Glaze)
    }
   }
   y.box(max(7.511,a),(H+low)/2,z-s*.145,.211,H-low,.295,pewter,F.Cast)
  }
 }
 for(const s of sides){
  const n=2+s*width
  y.box(end+.067,1.598,2+s*(width+2.9)/2,.147,3.244,width-2.9,iron,F.Concrete)
  if(width>6)y.box(24.036,11.059,2+s*(width+6)/2,.078,4.138,width-6+.01,pewter,F.Concrete)
  for(let j=0;j<7;j++){
   const h=3.22+(H-3.22)*j/7,k=h+(H-3.22)/7
   for(let i=0;i<4;i++){
    const a=2+s*width*i/4,b=a+s*width/4
    const f=(z:number,t:number)=>.62+.592*smoothstep(t,3,H)+.41*cos((z-2)*1.47)
    y.face([end+.045,h,a],[end+.045,h,b],[end+.045,k,b],[end+.045,k,a],rear,west?F.Concrete:F.Flute,
     [f(a,h),f(b,h),f(b,k),f(a,k)])
   }
  }
  // Deep cast fins, inspection recesses and cable ladders.
  for(let i=0;i<5;i++){
   const x=end+.609+(span-1.118)*i*.25
   y.box(x,(H+low)/2,n-s*.404,.815,H-low,.826,col,F.Concrete)
   y.box(x,(H+low)/2,n-s*.821,.335,H-low,.194,iron,F.Flute)
   y.box(x,(H+low)/2,n-s*.95,.149,H-low,.113,steel,F.Grain)
   for(const h of [1.986,7.16,12.241,H-1.136]){
    y.box(x,h,n-s*.681,1.193,.476,1.346,iron,F.Cast)
    y.box(x,h-.212,n-s*.753,1.298,.089,1.415,steel,F.Steel)
    for(const k of [-.443,0,.443])y.rod([x+k,h,n-s*1.31],[x+k,h,n-s*1.398],.071,chrome)
   }
  }
  const t=2+s*(width-1.337)
  if(west||south){
   gallery(kit,7.688,4.684,t,16.135,s)
   gallery(kit,7.688,13.36,t,16.135,s)
  }else gallery(kit,7.657,7.509,t,16.155,s)
  // Side piping remains visible under and above the footbridges.
  for(const x of [9.486,22.833]){
   for(let k=0;k<4;k++){
    const u=x+(k-1.5)*.233
    y.rod([u,low,t],[u,H,t],k===0?.122:.081,k===1?look.trim:steel)
   }
   for(let h=low+1.859;h<H;h+=2.57)y.box(x,h,t,.968,.121,.312,iron,F.Steel)
  }
  // The structural shell can be seen from both directions.
  const f=2+s*max(3.684,width-2.602)
  for(let j=0;j<=4;j++){
   const a=8.097+j*3.868,b=a+3.868,h=j%2?7.791:1.228
   const k=j%2?1.228:7.791
   for(const offset of west?[0,8.646]:[0]){
    if(j<4)strut(y,[a,h+offset,f],[b,k+offset,f],west?.217:.16,arm)
    y.box(a,h+offset,f,.778,.598,.594,steel,F.Steel,0,.043)
    y.box(a,h+offset,(f+n)/2,.525,.437,abs(n-f),iron,F.Cast)
    y.box(a,h+offset,n-s*1.134,1.193,.955,.492,pewter,F.Steel)
    for(const d of sides)y.rod([a+d*.271,h+offset,f-s*.29],[a+d*.271,h+offset,f-s*.33],.066,iron)
   }
   if(j%2===1){
    const level=rise(a)+2.411
    y.box(a,level,f-s*.328,1.542,2.433,.373,iron,F.Grate)
    for(const d of sides)y.box(a,level+d*.826,(n+f)/2,.415,.208,abs(n-f)+.486,iron,F.Cast)
    poster(kit,a,level,f-s*.524,s,j+(s===1?1:0),2.178)
   }
  }
  const pole=2+s*3.255
  y.box(end+.388,(H+low)/2,pole,.538,H-low,.487,col,F.Concrete)
  y.rod([end+.782,low,pole],[end+.782,H,pole],.178,steel)
  for(let h=.141;h<H-.31;h+=2.519){
   y.rod([end+.782,h,pole],[end+.782,h+.156,pole],.229,iron)
   y.box(end+.486,h,pole,.782,.267,.73,iron,F.Cast)
   l.rod([end+.992,h+.31,pole],[end+.992,min(H,h+2.079),pole],.046,cool)
  }
  // Cable trays and service access below the ascending structure.
  for(let i=0;i<3;i++){
   const z=2+s*(2.606+i*.189)
   y.rod([8.727,-1.43,z],[24,7.73,z],.079,i===1?look.trim:steel)
  }
  for(let j=0;j<9;j++){
   const x=9.238+j*1.796
   y.box(x,rise(x)-.554,2+s*2.903,.128,1.607,.134,pewter,F.Steel,angle)
  }
 }
 // Beam shoes and bulbous collars frame the view across a second level.
 const bridgeH=west?11.33:south?10.946:9.846
 const cx=west?12.388:11.353
 y.box(cx,bridgeH,2,2.344,.674,width*2,pewter,F.Concrete)
 for(const side of sides){
  const x=cx+side*1.156
  y.box(x,bridgeH-.108,2,.278,.448,width*2,steel,F.Grain)
  y.box(x,bridgeH+.758,2,.052,.854,width*2,pewter,F.Mesh)
  for(let j=-5;j<=5;j++){
   const z=2+j*width/5
   y.rod([x,bridgeH+.219,z],[x,bridgeH+1.55,z],.042,chrome)
   y.box(x,bridgeH-.083,z,.347,.501,.148,iron,F.Steel)
  }
  for(const h of [.448,1.237,1.547])y.rod([x,h+bridgeH,2-width],[x,h+bridgeH,2+width],.049,steel)
  l.box(x-side*.262,bridgeH-.374,2,.121,.082,2*width-.64,cool)
  const t=2+side*(width-1.118)
  if(west){
   strut(y,[8.08,17.214,t],[16.375,11.726,t],.294,arm)
   strut(y,[16.375,11.726,t],[23.26,17.214,t],.294,arm)
   for(const [u,v] of [[8.08,17.214],[16.375,11.726],[23.26,17.214]]){
    y.box(u,v,t,.967,.909,.948,pewter,F.Steel,0,.092)
    y.box(u,v,t+side*.782,1.114,1.181,1.068,iron,F.Grain)
   }
  }
 }
 for(let j=0;j<4;j++){
  const x=9.12+j*4.341,h=H-1.13
  const f=width-1.319
  strut(y,[x,h,2-f],[x,h,2+f],west?.358:.224,arm)
  const v=h-3.479
  strut(y,[x,v,2-f],[x,v,2+f],west?.262:.203,arm)
  for(const s of sides){
   const inner=2+s*2.321
   strut(y,[x,h,2+s*f],[x,v,inner],west?.265:.182,arm)
   for(const k of [h,v]){
    y.box(x,k,2+s*f,.965,.973,.782,pewter,F.Steel,0,.071)
    y.box(x,k,2+s*(f+.667),1.175,1.356,1.376,iron,F.Grain)
   }
   y.box(x,v,inner,.757,.727,.825,pewter,F.Steel,0,.082)
   l.box(x,v-.374,inner,.336,.052,.522,cool)
   if(j<3)strut(y,[x,v,inner],[x+4.341,v,inner],.153,arm)
  }
  for(let i=0;i<3;i++){
   const z=2+(i-1)*3.06
   y.box(x,H-.291,z,3.429,.405,2.827,ink,F.Grate)
   l.box(x,H-.501,z,3.123,.087,2.568,west?0xcfe5ff:0xffecd7)
   for(let k=-2;k<=2;k++)y.box(x+k*.51,H-.569,z,.043,.081,2.587,pewter)
  }
 }
 shaftWall(kit)
 y.box(7.912,5.023,2,.328,1.354,5.784,col,F.Concrete)
 y.box(8.073,5.043,2,.173,1.024,5.447,dark,F.Enamel)
 print.label('station',8.164,5.043,2,5.327,.97,1,0)
}

// Older bored station. The crown and tiled springing follow the grade of
// the incline while individual advertising cases and access panels stay level.
function ceramic(kit:HallKit){
 const {solid:y,bulb:l,look,name}=kit
 const {trim}=look,greenPark=name==='Green Park'
 const width=3.559,base=1.823,height=2.353,stone=greenPark?0xebede7:0xf5ecd6
 const accent=look.picc?0xb69062:greenPark?0x415467:0xa89570
 const sample=(x:number,t:number,r=0):XYZ=>[x,rise(x)+base+(height-r)*sin(t),2+(width-r)*cos(t)]
 const detail=greenPark?F.Tile:F.Glaze
 for(let i=0;i<10;i++){
  const a=9+i*1.5,b=a+1.5,h=rise(a),k=rise(b)
  for(const s of sides){
   const z=2+s*width
   const strip=(q:number,r:number,col:number,f=detail,m=.6,n=1.09)=>{
    y.face([a,h+q,z],[b,k+q,z],[b,k+r,z],[a,h+r,z],col,f,[m,m,n,n])
   }
   strip(-1.545,-.01,iron,F.Cast)
   strip(-.01,.198,black,F.Steel)
   strip(.198,.949,trim)
   strip(.949,1.059,accent,F.Enamel)
   const glaze=kit.line==='Jubilee'?0xd55025:0x85aeca
   strip(1.059,base,greenPark?glaze:stone,detail,.61,greenPark?1.65:1.09)
   y.rod([a,h+.225,z-s*.039],[b,k+.225,z-s*.039],.054,pewter)
   y.rod([a,h+.982,z-s*.017],[b,k+.982,z-s*.017],.034,accent)
   // Side service plates close the narrow trough outside the balustrade.
   y.box(a+.75,h+.351,2+s*3.211,1.781,.14,.739,iron,F.Grate,angle)
   const equipment=i===(s===1?3:6)||(greenPark&&i===(s===1?7:2))
   if(equipment){
    // Enamel service cupboards, visible conduit bends and a smaller
    // relay fitted directly to the wall of the older incline.
    const m=a+.597,g=rise(m),n=z-s*.131
    y.box(m,g+1.587,n,.811,.819,.278,0x71777b,F.Cast,0,.032)
    for(const d of sides){
     const x=m+.194*d
     y.box(x,g+1.596,n-s*.148,.376,.787,.052,0xbac4bf,F.Steel,0,.013)
     y.box(x,g+1.646,n-s*.175,.192,.092,.014,d===1?gold:dark,F.Enamel)
     for(let j=0;j<5;j++)y.box(x,g+1.324+j*.032,n-s*.178,.244,.014,.014,iron)
     for(const t of sides)y.rod([x+.147*t,g+1.896,n-s*.172],[x+.147*t,g+1.896,n-s*.191],.019,iron)
    }
    const x=m+.719
    y.box(x,g+1.77,n,.346,.395,.285,dark,F.Enamel,0,.025)
    for(let j=0;j<3;j++){
     const u=m+.633+j*.071
     const p:XYZ=[u,g+1.37,n],q:XYZ=[u-.263,g+1.076,n]
     y.rod([u,g+1.603,n],p,.026,iron)
     y.rod(p,q,.026,iron)
     y.rod(q,[q[0],g+.161,n],.026,iron)
    }
   }else if(i%2===0&&i!==2){
    const m=a+1.412
    poster(kit,m,rise(m)+1.811,2+s*2.996,s,i/2+(s>0?1:3),1.528)
    for(const d of sides){
     y.rod([m,rise(m)+d*.506+1.82,2+s*3.012],[m,rise(m)+d*.506+1.82,z],.048,iron)
    }
   }
  }
  for(let j=0;j<24;j++){
   const t=pi*j/24,u=pi*(j+1)/24
   const shadow=(v:number)=>.874+.137*sin(v)+.43*cos(4*v)**2
   const crown=j>6&&j<17
   const finish=greenPark&&crown?F.Enamel:greenPark||crown?F.Tile:F.Glaze
   const tint=j===4||j===19?trim:j===5||j===18?accent:greenPark&&(j<2||j>21)?
    kit.line==='Jubilee'?0xd55025:0x85aeca:stone
   for(const p of [a,a+.75]){
    y.face(sample(p,t),sample(p+.75,t),sample(p+.75,u),sample(p,u),tint,finish,
     [shadow(t),shadow(t),shadow(u),shadow(u)],undefined,[0,0,1,.5])
   }
   if(greenPark&&crown){
    for(const p of [a+.172,a+.533,a+.894,a+1.255]){
     y.face(sample(p,t+.014,.011),sample(p+.014,t+.014,.011),
      sample(p+.014,u-.014,.011),sample(p,u-.014,.011),0x968d7d,F.Enamel)
    }
   }
   const strut=i%2===0
   const r=strut?.074:.024
   y.face(sample(a,t,r),sample(a+r,t,r),sample(a+r,u,r),sample(a,u,r),strut?trim:steel,F.Enamel)
  }
  for(const s of sides){
   const z=2+s*2.537
   y.box(a+.75,h+3.769,z,1.764,.314,.624,look.picc?0xe0c698:steel,F.Enamel,angle)
   y.box(a+.75,h+3.62,z,1.763,.129,.54,black,F.Grate,angle)
   l.box(a+.75,h+3.54,z,1.692,.064,.353,greenPark?cool:warm,F.Paint,angle)
   for(const [j,t] of [[0,2.969],[1,3.055],[2,3.144]]){
    const level=2.789-.142*j
    const c=j===1?trim:iron,start=i===0?a+.15:a,end=i===9?b-.15:b
    y.rod([start,rise(start)+level,2+s*t],[end,rise(end)+level,2+s*t],.033,c)
    if(i===0||i===9){
     const x=i===0?start:end,q=rise(x)+level
     y.rod([x,q,2+s*t],[x,q,2+s*(width+.01)],.033,c)
     y.rod([x,q,2+s*(t+.215)],[x,q,2+s*(t+.287)],.053,steel)
    }
   }
   y.box(a+.75,h+3.099,2+s*3.036,.091,.526,.121,steel,F.Steel,0,0,-s*.48)
   y.box(a+.75,h+4.133,2+s*.612,1.761,.148,.426,trim,F.Flute,angle)
  }
  // Central access strip with recessed downlights.
  y.box(a+.75,h+4.332,2,1.75,.313,.916,stone,F.Enamel,angle)
  if(i%2===1){
   const p:XYZ=[a+.75,h+4.118,2]
   y.rod(p,[p[0]-.069,p[1]+.12,2],.246,accent,F.Steel,true)
   l.rod(p,[p[0]+.015,p[1]-.027,2],.196,greenPark?cool:warm,F.Paint,true)
  }
 }
 // Close both portals against annular reveals. At the ticket hall the
 // circular opening is cut out of a full-height tiled screen.
 for(const x of [9,24])for(const s of sides){
  const z=2+s*width,k=x===24?1:-1,h=rise(x)
  y.box(x+k*.01,h+.869,z+s*.126,.326,1.914,.316,trim,F.Glaze)
  y.box(x+k*.01,h+base,z+s*.126,.359,.093,.36,accent,F.Steel)
  if(x===24){
   y.box(24.015,11.203,2+s*4.735,.161,4.496,2.519,trim,F.Cast)
   for(let i=0;i<3;i++)for(let j=0;j<5;j++){
    const a=2+s*(3.54+.82*i),b=a+s*.82
    const u=9+j*.747,v=u+.747
    y.face([24.109,u,a],[24.109,u,b],[24.109,v,b],[24.109,v,a],j?stone:trim,detail)
   }
   y.box(24.115,9.099,2+s*4.781,.118,.196,2.443,iron,F.Steel)
   for(const v of [9.804,11.891])y.box(24.143,v,2+s*4.797,.077,.111,2.408,trim,F.Enamel)
   for(const v of [9.931,11.78])y.box(24.117,v,2+s*4.797,.064,.027,2.408,accent,F.Enamel)
   y.box(24.119,12.179,2+s*4.797,.122,.173,2.408,trim,F.Glaze,0,.033)
  }else{
   y.box(8.438,1.676,2+s*3.294,1.191,3.394,.808,trim,F.Glaze)
   if(s===1)y.box(8.229,3.701,2,1.312,.981,7.019,stone,F.Flute)
  }
  for(let i=0;i<16;i++){
   const a=pi*i/32,b=pi*(i+1)/32
   const u=s>0?a:pi-a,v=s>0?b:pi-b
   const rim=(t:number,r:number,d:number):XYZ=>{
    const p=sample(x,t,r);p[0]+=k*d;return p
   }
   const cap=(t:number):XYZ=>{
    const p=rim(t,0,0);p[1]=h+4.395;return p
   }
   y.face(rim(u,0,0),rim(v,0,0),cap(v),cap(u),stone,F.Tile)
   y.face(rim(u,.032,.173),rim(v,.032,.173),rim(v,-.284,.173),rim(u,-.284,.173),trim,F.Glaze)
   y.face(rim(u,.032,.172),rim(v,.032,.172),rim(v,.032,-.153),rim(u,.032,-.153),accent,F.Grain)
   y.face(rim(u,-.284,.172),rim(v,-.284,.172),rim(v,-.284,0),rim(u,-.284,0),trim,F.Enamel)
  }
 }
}

export function tubeHall(name:string,line:Line,destination:string){
 const kit=hallKit(name,line,destination)
 const move=stairs(kit),open=gates(kit)
 floors(kit);vestibule(kit);concourse(kit);portal(kit)
 if(kit.look.modern)industrial(kit)
 else ceramic(kit)
 kit.finish()
 open(0,new T.Vector3(35.7,9,2))
 return {
  root:kit.root,
  update(seconds:number,player:T.Vector3,direction:1|-1=1){
   move(seconds,direction)
   open(seconds,player)
  }
 }
}

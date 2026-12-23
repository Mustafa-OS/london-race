import * as T from 'three/webgpu'
import { type Kit, type Style, sequence, repeat, signs, face, flat, extrusion, silver, steel,
  chrome, white, black, charcoal, navy, graphite, ivory, pi } from './tubePlatformWorks'
import { type Point3 } from './tubeMesh'

function trackWall(k:Kit,style:Style){
  const {modern,accent}=style
  const s=k.steel,p=k.paint
  // The wall opposite the platform curves under the ventilation gallery.
  // Follow the curve with the posters, their edge bars and the name panels.
  const wall=(y:number)=>modern?-2.405:-2.455+.16*(y-1.213)**2
  const y0=.04,y1=2.802
  const lining=modern?k.stone:k.ceramic
  lining.grid(80,20,modern?0x525860:0xddcfb7,(u,v)=>{
    const y=y0+v*(y1-y0)
    return [wall(y),y,-50+u*100]
  },[0,0,modern?25:50,1.38],(u,v)=>(.31+.45*Math.sin(pi*v))*(.95+.09*Math.sin(u*40*pi)))
  k.stone.grid(1,3,0x3a3531,(u,v)=>[wall(y0)+(1-v)*.851,y0-(1-v)*1.35,-50+u*100],
    [0,0,25,.677],(_,v)=>.145+.31*v)
  if(modern){
    k.stone.grid(40,2,0x717676,(u,v)=>[-2.406,y1+v*1.73,-50+u*100],[0,0,25,.93],(_,v)=>.57-.21*v)
    face(k.vent,steel,-2.385,3.407,0,100,.712,-1,[0,0,140,1.84])
  }else {
    p.grid(20,3,ivory,(u,v)=>[wall(y1)-.428*v,2.802-.205*v,-50+u*100],undefined,(_,v)=>.69-.14*v)
  }
  for(const y of [y0,y1])s.box(silver,wall(y)+.027,y,0,.094,.046,100,.66,.92)
  function placard(id:string,z:number,w:number,lo:number,hi:number) {
    const steps=modern?1:Math.ceil((hi-lo)*6)
    k.labels.grid(1,steps,white,(u,v)=>{
      const y=lo+v*(hi-lo)
      return [wall(y)+.032,y,z+w*(.5-u)]
    },k.art.uv[id],(_,v)=>.637+.215*v)
    for(const edge of [lo,hi]){
      s.box(modern?steel:graphite,wall(edge)+.04,edge,z,.057,.029,w+.037,.63,.96)
    }
    for(const dir of signs){
      s.grid(1,steps,modern?steel:graphite,(u,v)=>{
        const y=lo+v*(hi-lo)
        return [wall(y)+.049,y,z+dir*(w*.5+u*.021)]
      })
    }
  }
  let print=style.name.charCodeAt(0)%4
  for(const [i,z] of sequence(10,-45,10).entries()){
    const start=z-4.903,end=z+4.903
    for(const q of [start,end])s.grid(1,24,modern?silver:accent,(u,v)=>{
      const y=y0+v*(y1-y0)
      return [wall(y)+.037,y,q+u*.041]
    })
    const tall=(i+style.name.length)%3
    const station=z+1.518
    placard('name',station,3.854,1.025,1.697)
    for(const y of [.836,1.884]){
      s.box(accent,wall(y)+.034,y,station,.128,.055,3.923)
      s.box(style.tint,wall(y+.077)+.028,y+.077,station,.103,.037,3.923)
    }
    if(i%4===2){
      placard('map',z-2.794,3.734,.471,2.313)
    }else if(tall){
      for(const q of [-3.737,-1.827])placard('print'+(print++%4),z+q,1.731,.171,2.669)
    }else{
      placard('print'+(4+i%2),z-2.787,3.822,.836,1.876)
      placard('frieze',z-2.787,3.824,1.977,2.42)
    }
    placard(i%2?'notice':'time',z+4.198,1.098,.797,1.914)
  }
  // Three cable runs below the advertising boards. Steel saddles follow
  // the angled base and turn into the tunnel service brackets at each end.
  for(const [y,r,c] of [[-.11,.044,0x524940],[-.253,.061,0x211e1b],[-.423,.053,0x342d24]]){
    const x=wall(y0)+.155-y*.629
    s.rod(c,r,[x,y,-50],[x,y,50],8)
  }
  for(const z of sequence(40,-48.75,2.5)){
    s.rod(steel,.029,[wall(y0)+.016,-.01,z],[wall(y0)+.426,-.587,z],6)
    for(const [j,y] of [-.11,-.253,-.423].entries()){
      const x=wall(y0)+.155-y*.629
      s.box(graphite,x,y-(j===1?.081:.062),z,.236,.026,.079)
    }
  }
}

function ducts(k:Kit,style:Style) {
  const {modern}=style
  const p=k.paint,s=k.steel
  const c=modern?steel:0xc8c5be
  const y=modern?3.297:3.011
  // Fresh air intake above the train. Tapered lower edges pick up the
  // overhead lighting and protect against the passage of a train.
  extrusion(s,c,0,100,[[-.995,y+.087],[-.886,y],[.736,y],[.861,y+.103],[.861,y+.774],[-.995,y+.774]],false,.87)
  for(const x of [-.87,.728])s.box(silver,x,y-.022,0,.094,.047,100,.71,.98)
  for(const x of [-1.556,-1.286,1.091]){
    const r=x>0?.096:.119
    s.rod(x<0?graphite:steel,r,[x,y+.122,-50],[x,y+.122,50],14)
    for(const z of sequence(25,-48,4))s.rod(charcoal,r+.023,[x,y+.122,z],[x,y+.122,z+.049],14,true)
  }
  for(const [i,z] of sequence(40,-48.75,2.5).entries()){
    flat(k.vent,silver,-.715,.536,y-.012,z,1.994,[0,0,4.8,2.91])
    face(k.vent,silver,.871,y+.427,z,2.214,.472,-1,[0,0,5.3,1])
    for(const q of [z-.579,z,z+.579])s.box(c,.896,y+.429,q,.044,.577,.061,.62,.95)
    for(const q of [-1.106,1.106]){
      s.box(c,.891,y+.426,z+q,.067,.646,.075,.68,1)
      for(const yy of [y+.143,y+.692])s.rod(graphite,.013,[.92,yy,z+q],[.934,yy,z+q],6,true)
    }
    s.box(charcoal,-.051,y-.037,z-1.233,1.723,.044,.037)
    if(i%2){
      s.box(steel,-.246,y-.071,z,3.15,.071,.127,.68,1)
      for(const x of [-1.815,1.304])s.rod(steel,.035,[x,y-.071,z],[x,modern?4.518:4.59,z],8)
      p.box(black,-.246,y-.116,z,1.481,.03,.13)
    }
  }
}

function modernCeiling(k:Kit,style:Style){
  const s=k.steel,p=k.paint
  const {vault,accent}=style
  k.stone.grid(16,80,vault,(u,v)=>[-2.407+9.807*u,4.52,-50+100*v],
    [0,0,2.45,50],(_,v)=>.48+.18*Math.cos((v*100-2)*2*pi/5))
  // Cast edge girders, divided into independently poured five-metre bays.
  for(const x of [2.77,6.113]){
    k.stone.box(0xb7b6b0,x,4.269,0,.337,.5,100,.63,.84)
    s.box(steel,x,4.029,0,.421,.081,100,.76,.92)
  }
  for(const z of sequence(20,-45.5,5)){
    const c=style.name==='Westminster'?0xc9c6be:vault
    k.stone.box(c,2.491,4.139,z,9.794,.747,.381,.69,.91)
    // Flared structural knees cast with the lintel, split by shadow gaps.
    for(const side of signs){
      const x=side>0?7.386:1.528
      const path:[number,number][]=[[x,3.749],[x,2.836]]
      for(let j=0;j<=8;j++){
        const a=j*pi/16
        path.push([x-side*(.153+.93*(1-Math.cos(a))),2.836+.93*Math.sin(a)])
      }
      extrusion(k.stone,c,z,.372,path,true,.76)
      s.box(graphite,x-side*.102,3.013,z,.217,.28,.438,.61,1)
      for(const q of signs){
        const y=3.89
        s.box(steel,x-side*.535,y,z+q*.198,.68,.435,.035,.71,.95)
        for(const a of [-.236,.236])for(const b of [-.135,.135]){
          const offset=x-side*.535+a
          s.rod(graphite,.031,[offset,y+b,z+q*.211],[offset,y+b,z+q*.244],6,true)
        }
      }
    }
    s.box(steel,4.421,3.747,z,3.73,.043,.28,.78,.95)
    s.box(accent,4.421,3.713,z,2.832,.026,.109,.63,1)
  }
  // Ribbed suspended backpan and shallow acoustic baffles.
  for(const x of [3.121,5.77]){
    flat(k.vent,steel,x-.198,x+.198,4.16,0,100,[0,0,238,.76])
    for(const side of signs)s.box(graphite,x+.218*side,4.195,0,.047,.126,100)
  }
  for(const x of [3.571,3.714,5.138,5.281])p.box(0x626870,x,4.135,0,.043,.371,100,.63,1)
  for(const z of sequence(40,-49.25,2.5)){
    const x=4.414
    s.rod(steel,.043,[x,3.499,z],[x,4.511,z],10)
    s.rod(graphite,.369,[x,3.407,z],[x,3.558,z],24,true)
    s.rod(silver,.348,[x,3.363,z],[x,3.413,z],24,true)
    k.light.rod(0xeaf4ff,.307,[x,3.34,z],[x,3.368,z],24,true)
    s.rod(0x8997a2,.054,[x,3.332,z],[x,3.356,z],12,true)
  }
}

function oldCeiling(k:Kit,style:Style){
  const s=k.steel,p=k.paint
  const {accent,vault}=style
  const hoop=(angle:number,z:number,recess=0):Point3=>[
    2.46+(4.94-recess)*Math.cos(angle),2.597+(2.074-recess)*Math.sin(angle),z,
  ]
  // Longitudinal enamel segments with a wider raking opening at the exit.
  for(const [a,b] of [[-50,-.9],[-.9,4.9],[4.9,50]]){
    const cut=a===-.9?.418:0
    for(let j=0;j<16;j++){
      const lo=Math.max(cut,j*pi/16),hi=(j+1)*pi/16
      if(hi<=lo)continue
      const color=j%2?0xe3ded3:vault
      p.grid(4,Math.ceil((b-a)*.8),color,(u,v)=>hoop(lo+(hi-lo)*u,a+(b-a)*v),undefined,
        (u,v)=>.86-.12*Math.sin((lo+(hi-lo)*u)*3)-.09*Math.cos((a+(b-a)*v)*2*pi/5))
      s.grid(1,1,j===0?accent:0x706f65,(u,v)=>hoop(lo+.0047*u,a+(b-a)*v,.008))
    }
    for(let z=a+.5;z<b;z+=1.25){
      s.grid(48,1,0x9b998d,(u,v)=>hoop(cut+(pi-cut)*u,z+.009*v,.006))
    }
  }
  for(const z of sequence(20,-45.5,5)){
    if(z>-.95&&z<4.95)continue
    // Localised stiffening of a two-piece structural arch.
    const paint=style.name==='Piccadilly Circus'?accent:style.tint
    p.grid(42,1,paint,(u,v)=>hoop(pi*u,z+(v-.5)*.151,.089),undefined,(_,v)=>.57+.23*v)
    for(const side of signs){
      p.grid(42,1,graphite,(u,v)=>hoop(pi*u,z+side*.0755,.089*v),undefined,(_,v)=>.89-.25*v)
      s.grid(42,1,silver,(u,v)=>hoop(pi*u,z+side*(.058+.014*v),.094))
    }
    for(const angle of sequence(9,.12,.355)){
      s.rod(steel,.023,hoop(angle,z,.087),hoop(angle,z,.12),6,true)
    }
  }
  const lip=hoop(.418,2)
  p.box(0xc8c1ac,(7.4+lip[0])*.5,3.547,2,7.4-lip[0],.234,5.8,.76,1)
  // Recessed centre lighting trough with a tapered valance.
  extrusion(s,vault,0,100,[[3.531,4.371],[3.691,3.896],[4.179,3.896],[4.179,4.5]],false,.81)
  flat(s,steel,4.151,4.793,4.117,0,100)
  for(const x of [4.22,4.753])s.box(graphite,x,4.034,0,.041,.218,100)
  for(const z of sequence(40,-48.75,2.5)){
    k.light.box(0xfff4cf,4.479,4.061,z,.264,.091,1.974)
    s.box(steel,4.479,4.024,z+1.227,.619,.171,.118)
    s.rod(chrome,.027,[4.223,4.041,z],[4.223,4.583,z],8)
  }
  for(const z of sequence(10,-43,10)){
    p.box(accent,-.13,3.638,z,4.214,.998,.133,.57,.94)
    s.box(black,-.127,3.126,z,4.24,.076,.196)
  }
}

function strips(k:Kit,modern:boolean) {
  const s=k.steel
  const y=modern?3.126:3.034
  for(const x of [2.269,6.538]){
    const colour=modern?silver:ivory
    // Trough, housings, lamp diffusers, bay joints and suspension brackets.
    s.box(steel,x,y+.169,0,.431,.173,100,.68,.91)
    for(const side of signs){
      s.box(colour,x+side*.177,y+.071,0,.067,.142,100,.86,1)
      s.box(graphite,x+side*.207,y+.107,0,.024,.051,100,.77,.92)
    }
    for(const [i,z] of sequence(64,-50+50/64,100/64).entries()){
      k.light.box(modern?0xecf5ff:i%9===0?0xffe1bd:0xfff7e0,x,y+.042,z,.302,.087,1.449)
      s.box(0xabaea7,x,y+.044,z-.765,.336,.087,.077)
      if(i%2){
        const top=modern?4.52:2.57+2.065*Math.sqrt(1-((x-2.46)/4.94)**2)
        s.rod(graphite,.022,[x-.088,y+.252,z],[x-.088,top,z],8)
        s.rod(graphite,.022,[x+.088,y+.252,z],[x+.088,top,z],8)
        s.box(steel,x,top-.059,z,.27,.107,.154)
      }
    }
  }
}
function cameras(root:T.Group,k:Kit){
  const metal=k.steel,x=2.661
  // Dome camera with a tilted lens and a small status diode.
  metal.box(graphite,x-.129,3.243,0,.418,.113,.157)
  metal.rod(steel,.034,[x,3.133,0],[x,3.257,0],10)
  metal.rod(ivory,.142,[x,3.024,0],[x,3.133,0],18,true)
  metal.grid(18,7,0x22262b,(u,v)=>[x+.127*Math.cos(v*pi*.5)*Math.cos(u*pi*2),
    3.026-.127*Math.sin(v*pi*.5),.127*Math.cos(v*pi*.5)*Math.sin(u*pi*2)])
  metal.rod(black,.048,[x,2.97,.03],[x,2.946,.117],12,true)
  k.light.rod(0xff391f,.009,[x+.126,3.062,0],[x+.149,3.062,0],8,true)
  const group=new T.Group()
  k.flush(group,'Platform surveillance')
  repeat(root,group,[-47,-35,-23,-11,1,13,25,37,49])
}
export function vault(root:T.Group,k:Kit,style:Style) {
  cameras(root,k)
  trackWall(k,style)
  ducts(k,style)
  if(style.modern)modernCeiling(k,style)
  else oldCeiling(k,style)
  strips(k,style.modern)
  k.flush(root,'Station vault')
}

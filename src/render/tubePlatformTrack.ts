import * as T from 'three/webgpu'
import { Skin, type Point3 } from './tubeMesh'
import type { Line } from './tubePlatformArt'
import { standard,boreFinish,lit,signs,sequence,repeat,black,charcoal,graphite,silver,steel,yellow,
  white,pi,extrusion,across,face,type Kit } from './tubePlatformWorks'

const centre=.765
const radius=2.42
function bore(theta:number,z:number,r=radius):Point3{
  return [r*Math.cos(theta),centre+r*Math.sin(theta),z]
}

// Running steel, insulating shoes and the raised centre and return rails.
// This short section repeats on the same half-metre grid as the wall rings.
function permanentWay(root:T.Group,offsets:number[],mk:(roughness:number,metalness:number)=>T.Material=standard){
  const piece=new T.Group(),m=new Skin(mk(.33,.58)),d=new Skin(mk(.92,.015))
  d.box(0x29261f,0,-1.306,0,3.55,.25,4,.19,.42)
  for(const x of [-.717,.717]){
    m.box(0x57463c,x,-1.074,0,.135,.028,4,.45,.87)
    m.box(0x665342,x,-1.021,0,.029,.113,4,.57,.91)
    extrusion(m,0x918580,0,4,[
      [x-.034,-.97],[x-.036,-.923],[x-.027,-.91],[x+.027,-.91],[x+.036,-.923],[x+.034,-.97],
    ],false)
  }
  for(const x of [-1.169,0]){
    const y=x?-.756:-.862
    m.box(0x4d4039,x,y-.096,0,.15,.017,4)
    m.box(0x624a3d,x,y-.067,0,.041,.064,4)
    m.box(0x908378,x,y-.022,0,.086,.044,4,.62,.92)
    for(const z of [-1,1]){
      const h=y+.991
      d.rod(0x716753,.075,[x,-1.096,z],[x,y-.105,z],10,true)
      for(const u of [.24,.52,.8])d.rod(0x827963,.104,[x,-1.096+h*u,z],[x,-1.08+h*u,z],10,true)
      m.box(graphite,x,-1.112,z,.246,.065,.28)
    }
  }
  for(const z of sequence(6,-5/3,2/3)){
    d.box(0x6a6151,0,-1.142,z,2.25,.106,.237,.35,.86)
    for(const x of [-.717,.717]){
      m.box(0x564539,x,-1.095,z,.304,.032,.2,.52,.83)
      for(const side of signs){
        m.box(0x8f623a,x+side*.097,-1.058,z,.066,.05,.126)
      }
    }
  }
  d.append(piece,'Sleepers and insulators')
  m.append(piece,'Running and conductor rails')
  repeat(root,piece,offsets)
}

function braces(m:Skin,z:number) {
  for(const side of signs){
    for(const y of [.12,.42,1.84]){
      const x=Math.sqrt(radius*radius-(y-centre)**2)
      m.box(0x454950,side*(x-.22),y,z,.44,.047,.067,.53,.83)
      m.box(0x292e31,side*(x-.06),y,z,.082,.32,.072,.62,1)
      m.box(steel,side*(x-.405),y+.03,z,.039,.081,.09)
    }
  }
}
function services(m:Skin,old:boolean){
  for(const side of signs){
    for(const [i,colour] of [
      0x331e1b,0x2c2d32,0x131416,0x1b1c21,0x463228,0x7d3626,0xb0a39a,0x413128,
    ].entries()){
      const top=i>=6
      const y=top?1.901:i<3?.18:.48
      const x=side*((top?1.983:i<3?2.242:2.298)-(i%3)*.12)
      const points:Point3[]=sequence(41,-10,.5).map((z,j)=>[x,y-(j%4===0?0:j%4===2?.049:.033),z])
      const tone=old&&i===5?0x8b481a:old&&i===4?0x522823:colour
      m.pipe(tone,top?.039:.051,points,[1,0,0],7)
      if(i===5||i===2){
        for(const z of sequence(10,-10,2)){
          m.rod(0x393737,.057,[x,y,z],[x,y-.008,z+.048],8)
          m.rod(0x312f2d,.057,[x,y-.008,z+1.952],[x,y,z+2],8)
        }
        for(const z of [-7,1,5])for(const dz of [-.09,0,.09]){
          m.rod(dz===0?black:0xbc9753,.054,[x,y-.048,z+dz],[x,y-.048,z+dz+.062],8)
        }
      }
    }
    // Smaller signalling cables climb to junctions between the rings.
    // The installation on the opposite side is staggered by ten metres.
    for(const i of [0,1,2]){
      const z=5*side+2.51+.071*i
      m.pipe([0x23242a,0x453c31,0x817462][i],.023,[
        [2.156*side,.468,z-.59],[2.156*side,.476,z-.186],
        [2.166*side,.513,z-.069],[2.184*side,.581,z],
        [2.216*side,.843,z],[2.216*side,1.254,z],[2.126*side,1.562,z],
        [2.069*side,1.728,z+.053],[1.98*side,1.818,z+.137],
        [1.921*side,1.867,z+.38],[1.921*side,1.871,z+.68],
      ],[1,0,0],6)
    }
    for(const y of [.821,1.143,1.432]){
      const x=(y>1.25?2.162:2.218)*side,z=side*5+2.585
      m.box(0x34383b,x,y,z,.097,.061,.299)
      m.box(0x444240,x+.068*side,y,z,.203,.094,.129)
      for(const dz of [-.117,.117])m.rod(steel,.019,[x-.05*side,y,z+dz],[x-.062*side,y,z+dz],6,true)
    }
    m.rod(0x564737,.07,[side*1.686,-.42,-10],[side*1.686,-.42,10],8)
    for(const z of sequence(5,-8,4)){
      m.box(0x363638,side*1.81,-.48,z,.36,.046,.09)
      m.box(0x5d6464,side*1.69,-.416,z,.177,.146,.049)
    }
  }
  for(const z of sequence(10,-10,2))braces(m,z)
}

function tunnelSegment(root:T.Group,line:Line,offsets:number[]){
  const old=line==='Piccadilly'
  const piece=new T.Group(),wall=new Skin(boreFinish(old))
  const hardware=new Skin(standard(.54,.23)),lights=new Skin(lit(3.15))
  const step=old?.8:1,segments=old?25:20
  const glow=(x:number,y:number,z:number)=>{
    const side=x<0?-1:1
    const near=Math.abs(z-side*5)
    const dz=Math.min(near,20-near)
    return .118+1.75/(1+.63*(dz*dz+(y-1.37)**2)+.67*(2.2-Math.abs(x))**2)
  }
  for(let ring=0;ring<segments;ring++){
    const a=-10+step*ring,b=a+step
    for(let j=0;j<10;j++){
      const angle=(j*.2-.5)*pi
      const theta=(u:number)=>angle+u*.2*pi
      const tone=old?(j%2?0x49463e:0x514d46):((ring+j)%3?0x62696f:0x74777a)
      wall.grid(5,2,tone,(u,v)=>bore(theta(u),a+v*step),
        [j*.5,ring*.25,(j+1)*.5,(ring+1)*.25],(u,v)=>{
        const [x,y,z]=bore(theta(u),a+v*step)
        return glow(x,y,z)*(v===.5?1:.65)*(u===0||u===1?.66:1)
      })
      const lo=old?2.29:2.33
      // Radial stiffeners and dark segmented joints. Stagger the
      // segment seam behind the horizontal cable hangers.
      const colour=old?0x343735:0x494c4b
      hardware.grid(5,1,colour,(u,v)=>bore(theta(u),a,radius-v*(radius-lo)))
      hardware.grid(5,1,colour,(u,v)=>bore(theta(u),a+.036*v,lo),undefined,(_,v)=>v?.87:.59)
      hardware.grid(5,1,colour,(u,v)=>bore(theta(u),a+.036,lo+v*(radius-lo)))
      hardware.grid(1,1,0x1c1d1d,(u,v)=>bore(angle+.021*u,a+v*step,radius-.025))
      if(j!==0&&j!==9){
        const t=theta(.76)
        hardware.rod(0x574f46,.032,bore(t,a+.036,lo+.044),bore(t,a+.063,lo+.044),6,true)
      }
    }
  }
  services(hardware,old)
  for(const side of signs){
    const z=5*side
    hardware.box(black,side*2.247,1.39,z,.23,.286,2.06,.7,1)
    hardware.box(steel,side*2.117,1.39,z,.075,.202,1.97,.62,.91)
    lights.box(old?0xffbf74:0xbfddff,side*2.072,1.39,z,.05,.101,1.87)
    for(const end of signs){
      hardware.box(graphite,side*2.084,1.39,z+.945*end,.106,.171,.051)
      hardware.rod(0x45484a,.023,[side*2.235,.55,z+end*.96],[side*2.235,1.39,z+end*.96],6)
    }
    hardware.box(0x353731,side*2.16,1.15,z-1.59,.32,.65,.675)
    hardware.box(0x5f615e,side*1.973,1.15,z-1.59,.065,.617,.632,.68,1)
    for(const k of sequence(6,.95,.042))hardware.box(black,side*1.929,k,z-1.59,.047,.017,.406)
    face(hardware,yellow,side*1.936,1.333,z-1.59,.131,.122,side)
    face(hardware,black,side*1.934,1.339,z-1.59,.092,.084,side)
    const point=(a:number,b:number):Point3=>[side*1.931,1.339+b,z-1.59+a*side]
    hardware.sheet(yellow,point(-.035,-.03),point(.035,-.03),point(0,.033),point(0,.033))
    face(hardware,black,side*1.928,1.335,z-1.59,.007,.022,side)
    face(hardware,black,side*1.928,1.316,z-1.59,.007,.006,side)
    for(const y of [.924,1.371])for(const dz of [-.257,.257]){
      hardware.rod(graphite,.022,[side*1.944,y,z-1.59+dz],[side*1.922,y,z-1.59+dz],6,true)
    }
    hardware.box(0x171a1f,side*2.125,1.08,z-4,.304,.73,.386)
    for(const i of [0,1]){
      const y=.96+i*.26
      hardware.rod(graphite,.118,[side*2.017,y,z-4],[side*1.89,y,z-4],12,true)
      const lens=side*i>0||side<0&&!i?lights:hardware
      lens.rod(lens===lights?(side<0?0xb30c06:0x18ad78):0x12110e,.085,[side*1.89,y,z-4],[side*1.865,y,z-4],12,true)
    }
  }
  wall.append(piece,'Segmented tunnel lining')
  hardware.append(piece,'Cable racks and ring bolts')
  lights.append(piece,'Passing work lights and signals')
  repeat(root,piece,offsets)
}
function farEnds(root:T.Group,distance:number){
  const m=new Skin(lit())
  for(const side of signs)across(m,0x040505,0,centre,side*distance,6,6,side)
  m.append(root,'Dark bore beyond sight')
}
export function movingTunnel(line:Line){
  const root=new T.Group()
  root.name=line+' running tunnel'
  tunnelSegment(root,line,sequence(9,-80,20))
  permanentWay(root,sequence(45,-88,4))
  farEnds(root,89.94)
  return {
    root,
    update(metres:number,_seconds:number) {
      root.position.z=((metres%20)+20)%20
    }
  }
}
// The station cables and bore conduits pass through sealed channels in
// the portal, above and below the advertising. Keep the running envelope clear.
function glands(k:Kit,z:number,side:number){
  for(const dir of signs){
    for(const [offset,y,w,h] of [[1.995,1.899,.481,.227],[2.196,.325,.523,.587],[1.893,-.289,.684,.572]]){
      const x=dir*offset
      k.steel.box(0x464339,x,y,z,w,h,.284,.4,.82)
      k.steel.box(0x282824,x,y,z-side*.15,w-.039,h-.041,.048,.57,.88)
      for(const a of signs)for(const b of signs){
        const u=x+a*(w*.5-.053),v=y+b*(h*.5-.052)
        k.steel.rod(0x786750,.022,[u,v,z-side*.168],[u,v,z-side*.201],6,true)
      }
    }
  }
}
export function platformTracks(root:T.Group,k:Kit,line:Line){
  permanentWay(root,sequence(35,-68,4),k.train.track)
  tunnelSegment(root,line,[-60,60])
  farEnds(root,129.97)
  for(const side of signs){
    const z=50*side
    // The first twenty metres use the full running-tunnel meshes. Beyond
    // this, a distant train only needs a dark continuous bore and lamp bars.
    k.paint.box(0x1c1918,0,-1.307,100*side,3.56,.25,60)
    for(const x of [-.717,.717,-1.169,0]){
      const y=Math.abs(x)===.717?-.91:x?-.756:-.862
      k.steel.box(0x73645a,x,y-.048,100*side,.075,.096,60,.39,.87)
    }
    // Bake the light falloff into the distant rings. In particular the
    // ambient fill in the station must not brighten the far tunnel.
    const n=line==='Piccadilly'?75:60
    k.light.grid(32,2*n,0x222426,(u,v,_,j)=>bore(2*pi*u,(70+60*v)*side,j%2?radius:2.311),
      undefined,(u,v,_,j)=>{
        const [x,y]=bore(2*pi*u,0)
        const distance=(v*60+20-Math.sign(x)*side*5)%20
        const spill=.15+.68/(1+.55*((distance-10)**2+(y-1.39)**2))
        return (j%2?1:.6)*spill*(1-v*.93)
      })
    for(const direction of signs){
      for(const [x,y,c] of [[2.08,.46,0x311c14],[2.012,.17,0x151415],[1.877,1.89,0x211d17],[1.686,-.42,0x1c1815]]){
        k.light.rod(c,.057,[direction*x,y,70*side],[direction*x,y,130*side],6)
      }
      for(const q of [80,100,120]){
        k.light.box(0xe8e5d8,direction*2.094,1.39,q*side+direction*5,.047,.091,1.818)
      }
    }
    // A rectangular bulkhead with the same bore section as the running tunnel.
    k.stone.grid(64,3,0x958f83,(u,v)=>{
      const t=u*2*pi
      const r=2.31+(2.55/Math.max(Math.abs(Math.sin(t)),Math.abs(Math.cos(t)))-2.31)*v
      return bore(t,z,r)
    },[0,0,9,1],(_,v)=>.28+.54*v)
    k.stone.box(0x77746d,0,4.02,z+.084*side,5.1,1.42,.168)
    k.paint.box(0x635f5a,5.012,2.32,z+.084*side,4.94,4.67,.168)
    k.paint.box(0x52534f,-2.634,1.72,z+.084*side,.173,5.99,.168)
    for(const j of sequence(28,0,1)){
      const angle=j*2*pi/28
      const point=(u:number,r:number,depth:number)=>bore(angle+u*2*pi/28*.98,z-side*depth,r)
      k.paint.grid(3,1,j%2?0x5b5b58:0x63615e,(u,v)=>point(u,2.292+v*.245,.087))
      k.steel.grid(3,1,0x323433,(u,v)=>point(u,2.292,.087-.3*v))
      k.steel.rod(0x363633,.038,point(.5,2.407,.075),point(.5,2.407,.125),6,true)
    }
    glands(k,z,side)
    // Access barrier across the unused end of the platform.
    k.paint.box(0x54565b,1.99,1.48,z-.21*side,1.14,3.08,.153,.4,.75)
    k.steel.box(graphite,1.983,1.921,z-side*.305,.89,1.126,.072,.53,.85)
    across(k.vent,steel,1.983,1.916,z-side*.344,.824,1.043,side,[0,0,2,3])
    for(const u of signs)for(const v of signs){
      const x=1.983+u*.424,y=1.921+v*.539
      k.steel.rod(silver,.012,[x,y,z-side*.339],[x,y,z-side*.357],6,true)
    }
    k.paint.box(0x31456c,3.92,1.16,z-.146*side,1.34,2.32,.17,.57,1)
    k.steel.box(charcoal,3.92,1.17,z-.235*side,1.204,2.26,.065)
    k.paint.box(0x394f79,3.92,1.127,z-.271*side,1.176,2.15,.018,.67,1)
    k.steel.box(silver,3.476,1.05,z-.34*side,.047,.31,.16)
    across(k.labels,white,3.92,1.56,z-.283*side,.476,.358,side,k.art.uv.staff)
    for(let j=0;j<7;j++)k.steel.box(black,3.92,.22+j*.04,z-.294*side,.661,.016,.036)
    for(let j=0;j<5;j++){
      const x=1.58+j*1.32
      k.steel.rod(steel,.047,[x,0,z-side*.79],[x,1.15,z-side*.79])
      k.steel.box(graphite,x,.04,z-side*.79,.15,.08,.15)
    }
    for(const y of [.54,1.145])k.paint.rod(y>1?yellow:steel,.048,[1.58,y,z-side*.79],[6.86,y,z-side*.79],10,true)
    across(k.labels,white,2.486,.825,z-side*.853,.561,.421,side,k.art.uv.staff)
    for(const y of [2.65,2.79,2.93]){
      k.steel.rod(charcoal,.046,[2.117,y,z-side*.119],[7.381,y,z-side*.119],8)
    }
    k.vent.sheet(silver,[5.16,.39,z-side*.026],[6.82,.39,z-side*.026],[6.82,2.31,z-side*.026],[5.16,2.31,z-side*.026],[0,0,4,5])
  }
}

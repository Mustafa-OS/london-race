import * as T from 'three/webgpu'
import { Skin } from './tubeMesh'
import type { Line } from './tubePlatformArt'
import { Kit, station, signs, doorStops, sequence, face, repeat, lit,
  silver, steel, graphite, charcoal, chrome, black, yellow, ivory, navy, type Style } from './tubePlatformWorks'
import { deck } from './tubePlatformDeck'
import { vault } from './tubePlatformVault'
import { movingTunnel, platformTracks } from './tubePlatformTrack'

function slider(k:Kit,side:number) {
  const group=new T.Group(),leaf=new T.Group()
  group.name=side<0?'Screen left':'Screen right'
  const m=k.steel,p=k.paint
  const x=1.473,z=.381*side,w=.762
  // Door leaves run behind the fixed safety glazing, on the track side of
  // the screen. Each car shares the same cutaway, guides and glass marks.
  m.box(graphite,x,.16975,z,.081,.3335,w,.64,.93)
  m.box(silver,x+.034,.181,z,.025,.245,w-.043,.63,.92)
  m.box(steel,x-.036,.181,z,.02,.236,w-.051,.71,1)
  m.box(charcoal,x,2.055,z,.078,.135,w)
  face(k.glass,0x638094,x,1.169,z,w-.081,1.711,-1)
  for(const dir of signs){
    const end=side*(dir<0?.025:.728)
    m.box(dir<0?charcoal:graphite,x,1.064,end,.077,2.106,dir<0?.049:.068,.73,.96)
    m.box(dir<0?black:silver,x+.039,1.058,end,.018,2.063,.014,.63,.95)
    m.box(black,x,dir<0?.344:1.996,z,.082,.031,w)
    const xf=x+.009*dir
    for(const y of [.933,1.704]){
      face(p,ivory,xf,y,z,w-.118,.015,dir)
      for(const q of sequence(6,-.253,.101))face(p,0xc6d4d5,xf,y+.031,z+q,.051,.021,dir)
    }
    k.plaque('keep',x-.014*dir,.573,z,.434,.103,dir)
    for(const q of [-.265,.265]){
      for(const y of [.092,.268,2.062]){
        m.rod(steel,.011,[x+.042*dir,y,z+q],[x+.052*dir,y,z+q],6,true)
      }
    }
  }
  // High-visibility tip on the moving rubber seal.
  for(const y of [.599,1.724]){
    p.box(yellow,x+.041,y,side*.027,.014,.197,.016)
  }
  k.flush(leaf,'Sliding screen')
  repeat(group,leaf,doorStops)
  return group
}

function screen(k:Kit,root:T.Group,style:Style){
  const m=k.steel,p=k.paint
  const left=slider(k,-1),right=slider(k,1)
  root.add(left,right)
  const signal=lit(1.76),lamps=new Skin(signal)
  // Rails and canopy above the leaves. A second set of grilles is visible
  // through the windows from inside the train.
  p.box(graphite,1.545,2.62,0,.243,1.018,100,.61,.88)
  m.box(steel,1.566,2.179,0,.331,.116,100,.68,1)
  p.box(black,1.546,2.118,0,.311,.032,100)
  m.box(silver,1.557,2.809,0,.328,.381,100,.67,.96)
  face(k.vent,silver,1.723,2.822,0,100,.284,-1,[0,0,144,.872])
  face(k.vent,steel,1.383,2.822,0,100,.284,1,[0,0,144,.87])
  p.box(charcoal,1.557,3.475,0,.172,1.05,100,.66,.45)
  face(k.mesh,steel,1.653,3.42,0,100,.728,-1,[0,0,330,2])
  m.box(graphite,1.556,3.998,0,.377,.15,100,.71,.95)
  p.box(charcoal,1.552,4.243,0,.158,.561,100)
  p.box(style.accent,1.685,3.022,0,.122,.062,100)
  for(const z of sequence(50,-49,2)){
    m.box(steel,1.703,2.831,z,.068,.379,.066)
    m.box(graphite,1.647,3.433,z,.107,.77,.083)
    m.box(silver,1.678,2.417,z,.061,.393,.016)
  }
  function fixed(a:number,b:number) {
    // The wider gaps between cars carry a full-height service cabinet.
    const w=b-a,center=(a+b)/2,wide=w>3.81
    const gap=wide?1.203:0
    if(wide){
      m.box(steel,1.539,1.052,center,.183,2.105,gap,.69,.96)
      p.box(graphite,1.623,1.067,center,.061,2.023,gap-.077)
      m.box(silver,1.651,1.067,center,.018,1.938,gap-.136,.69,.96)
      k.plaque('notice',1.664,1.446,center,.545,.536,-1)
      face(k.vent,steel,1.668,.502,center,.833,.437,-1,[0,0,2,1.5])
      m.box(charcoal,1.675,1.114,center-.438,.037,.153,.046)
      k.plaque('name',1.439,1.432,center,1.039,.193,1)
    }
    for(const side of signs){
      const start=center+side*gap*.5
      const panels=Math.max(1,Math.ceil((w-gap)/2/1.6))
      const width=(w-gap)/2/panels
      for(let j=0;j<panels;j++){
        const z=start+side*(j+.5)*width
        m.box(graphite,1.591,.183,z,.102,.366,width,.58,.97)
        m.box(steel,1.641,.179,z,.026,.281,width-.066,.76,1)
        m.box(black,1.585,.355,z,.099,.041,width)
        face(k.glass,0x76909d,1.588,1.246,z,width,1.745,-1)
        for(const y of [.933,1.704]){
          face(p,ivory,1.596,y,z,width,.017,-1)
          face(p,silver,1.596,y+.034,z,width,.016,-1)
        }
        const edge=z+side*width*.5
        m.box(charcoal,1.589,1.049,edge,.104,2.098,.083,.71,.96)
        m.box(silver,1.639,1.047,edge,.025,2.076,.041,.63,.94)
      }
    }
    m.box(graphite,1.591,1.055,center,.102,2.11,.092,.71,1)
    m.box(steel,1.628,1.052,center,.053,2.082,.044,.73,1)
    if(w>2.27){
      k.panel('name',1.717,2.415,center,2.006,.344,-1,.017)
      k.panel('name',1.387,2.415,center,2.006,.344,1,.018)
    }
  }
  let last=-50
  for(const z of doorStops){
    fixed(last,z-.813)
    last=z+.813
    for(const side of signs){
      const edge=z+side*.823
      m.box(silver,1.605,1.054,edge,.126,2.108,.097,.7,.96)
      p.box(charcoal,1.662,1.057,edge,.024,2.083,.057)
      m.box(graphite,1.681,1.951,edge,.012,.183,.039)
      p.box(yellow,1.681,1.137,edge,.021,.097,.042)
      m.box(black,1.694,2.421,z+.679*side,.081,.205,.124,.66,.91)
      lamps.rod(ivory,.041,[1.73,2.438,z+.679*side],[1.748,2.438,z+.679*side],12,true)
      for(const y of [.143,.39,1.751,2.064])m.rod(steel,.012,[1.671,y,edge],[1.692,y,edge],6,true)
    }
    m.box(black,1.728,2.179,z,.022,.069,1.549)
    lamps.box(ivory,1.745,2.177,z,.015,.027,1.445)
    k.plaque('clear',1.694,2.412,z,1.035,.114,-1)
    k.plaque('keep',1.398,2.415,z,.657,.157,1)
  }
  fixed(last,50)
  k.flush(root,'Edge screen')
  lamps.append(root,'Door warning lamps')
  return (open:number,seconds:number)=>{
    const travel=T.MathUtils.clamp(open,0,1)*.772
    left.position.z=-travel
    right.position.z=travel
    signal.color.setHex(open>=.99?0x47f7ab:open>0?0xffbf25:0xff4b28)
      .multiplyScalar(open>0&&open<.99?(2.51+Math.sin(seconds*16)*1.36):1.93)
  }
}

export function tubePlatform(name:string,line:Line,destination:string){
  const root=new T.Group(),style=station(name,line)
  root.name=name+' • '+line+' platform'
  const k=new Kit(style,destination,root.position)
  deck(root,k,style)
  vault(root,k,style)
  platformTracks(root,k,line)
  k.flush(root,'Platform ends')
  const doors=style.modern?screen(k,root,style):undefined
  const update=(open:number,seconds:number,eta:number,trainZ?:number)=>{
    k.led.update(open,eta)
    k.train.update(trainZ??(eta===0?0:400),open)
    doors?.(open,seconds)
  }
  update(0,0,7)
  return {root,update}
}
export function tubeTunnel(line:Line) {
  return movingTunnel(line)
}

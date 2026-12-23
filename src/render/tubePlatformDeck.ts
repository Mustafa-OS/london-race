import * as T from 'three/webgpu'
import { Skin } from './tubeMesh'
import { Kit, type Style, sequence, repeat, signs, benchStops, doorStops,
  face, flat, across, extrusion, standard, silver, steel, chrome, red,
  yellow, white, black, charcoal, navy, graphite, ivory, pi } from './tubePlatformWorks'

function edge(root:T.Group,k:Kit,modern:boolean){
  const p=k.paint
  // Coping stones, non-slip grooving, stripe, warning and tactile paving.
  k.stone.box(0x827e74,1.901,-.465,0,.977,.914,100,.24,.68)
  p.box(0x292a28,1.386,-.609,0,.063,.198,100)
  k.steel.rod(0x171618,.028,[1.365,-.327,-50],[1.365,-.327,50])
  flat(k.grooves,0xd7d6cd,1.41,1.84,0,0,100,[0,0,100,1],.81,modern?.33:.74)
  flat(p,0xe9ae18,1.84,1.95,0,0,100,undefined,.88,.82)
  flat(k.grooves,0x474749,1.95,2.221,0,0,100,[0,0,100,.59])
  flat(k.tactile,modern?0x96958c:0xa49679,2.221,2.59,0,0,100,[0,0,100,1])
  flat(p,steel,2.59,2.61,0,0,100)
  for(const z of doorStops)flat(k.labels,white,1.995,2.174,.002,z,1.436,k.art.uv.gap)
  const unit=new T.Group(),tactile=new Skin(standard(.52,.16))
  for(const [i,x] of sequence(4,2.275,.087).entries())for(const z of sequence(12,-.474+i%2/24,1/12)){
    tactile.grid(7,2,modern?0x8e8c83:0x998965,(u,_v,_a,j)=>{
      const r=[.017,.014,0][j]
      return [x+r*Math.cos(u*pi*2),j===0?.0003:.0044,z+r*Math.sin(u*pi*2)]
    },undefined,(_u,v)=>v===0?.31:1)
  }
  tactile.append(unit,'Staggered tactile studs')
  // Match the raised caps to the low-detail studs printed on the edge.
  // Only the closest bays need the extra geometry and its grazing highlights.
  for(const z of sequence(10,-45,10)){
    const relief=new T.Group(),lod=new T.LOD()
    repeat(relief,unit,sequence(10,-4.5,1))
    lod.position.set(2.4,0,z)
    relief.position.x=-2.4
    lod.addLevel(relief,0)
    lod.addLevel(new T.Group(),13,.09)
    root.add(lod)
  }

  // Continuous floor lighting changes at the edge, the lit exit and the
  // shaded bench alcoves. Preserve the machine-polished surface underfoot.
  const pool=(x:number,z:number)=>{
    const wall=Math.abs(z-2)>2.91
    const beam=Math.cos((z-2)*2*pi/5)*.077+.868
    const ao=wall?1-Math.exp((x-7.4)*2.85)*.88:1-.49*Math.exp((x-7.4)*3.2)
    let bench=1
    for(const center of benchStops){
      const outside=Math.max(0,Math.abs(center-z)-.896)
      if(outside<1.3)bench*=1-.856*Math.exp(-(((x-6.89)*2.61)**2+(outside*2.8)**2))
    }
    const skylight=.86+.125*Math.cos((x-4.42)*pi)
    return ao*bench*beam*skylight
  }
  k.polished.grid(24,200,modern?0xbabbb7:0xbfb8a9,(u,v)=>[7.4-u*4.79,0,-50+100*v],
    [0,0,4.79/2.5,40],(u,v)=>pool(7.4-u*4.79,-50+100*v))
}

function benches(root:T.Group,k:Kit,style:Style){
  const s=k.steel,p=k.paint
  const support=style.modern?graphite:style.accent
  const rail=style.modern?silver:0xe6ac38
  // Flush, four-place bent metal seat with a perforated skin and tube arms.
  for(const x of [6.739,7.048])s.box(support,x,.351,0,.072,.078,2.07,.41,.89)
  for(const z of [-.792,.792]){
    s.box(charcoal,6.91,.012,z,.52,.024,.119)
    s.box(support,6.913,.177,z,.135,.338,.09,.53,1)
    s.box(support,6.918,.308,z,.448,.067,.121,.55,1)
    for(const x of [6.71,7.11])s.rod(chrome,.021,[x,.02,z],[x,.039,z],6,true)
  }
  for(const z of sequence(4,-.78,.52)){
    const tint=style.modern?0xbbc2c5:0xb8bbbe
    s.box(graphite,6.903,.407,z,.453,.05,.499,.55,.84)
    k.mesh.grid(1,1,tint,(u,v)=>[7.133-.459*v,.45,z-.247+.494*u],[0,0,3,3],(_,v)=>.66+.31*v)
    s.rod(tint,.023,[6.675,.427,z-.248],[6.675,.427,z+.248],10,true)
    k.mesh.grid(1,1,tint,(u,v)=>[7.112+v*.064,.47+v*.455,z-.247+.494*u],[0,0,3,3],(_,v)=>.67+.33*v)
    s.rod(silver,.022,[7.177,.925,z-.251],[7.177,.925,z+.251],10,true)
    for(const a of signs){
      const q=z+a*.238
      s.rod(steel,.012,[7.113,.45,q],[7.176,.929,q],6)
    }
  }
  for(const z of sequence(5,-1.04,.52)){
    s.pipe(support,.027,[[6.733,.361,z],[7.115,.361,z],[7.158,.412,z],[7.214,.91,z]],[0,0,1],8)
    p.pipe(rail,.024,[[6.736,.372,z],[6.736,.614,z],[6.741,.645,z],[6.762,.66,z],
      [6.8,.665,z],[7.111,.665,z],[7.15,.638,z]],[0,0,1],12)
  }
  // Low-contrast contact falloff extends beyond the two feet.
  for(const z of [-.792,.792]){
    flat(p,0x5c5752,6.624,7.206,.0012,z,.156)
  }
  const furniture=new T.Group()
  k.flush(furniture,'Bench')
  repeat(root,furniture,benchStops)
}

function equipment(root:T.Group,k:Kit,style:Style) {
  const p=k.paint,s=k.steel
  // Emergency call point and a recessed fire-equipment compartment.
  p.box(0x182439,7.265,1.19,0,.231,1.84,.536,.55,1)
  p.box(0x354c72,7.156,1.195,0,.05,1.812,.499,.64,1)
  k.plaque('help',7.129,1.831,0,.458,.429,1)
  s.box(silver,7.119,1.169,0,.052,.804,.444,.68,1)
  for(const z of sequence(11,-.14,.028))s.box(black,7.087,1.422,z,.016,.103,.012)
  for(const i of [0,1]){
    const y=1.22-i*.238
    s.rod(black,.076,[7.086,y,0],[7.058,y,0],20,true)
    p.rod(i?0x356399:red,.057,[7.058,y,0],[7.046,y,0],20,true)
    k.light.rod(i?0x6cbeff:0xff8e64,.012,[7.092,y,.143],[7.083,y,.143],10,true)
  }
  for(const side of signs){
    s.box(silver,7.133,1.196,.246*side,.031,1.781,.022)
    s.box(charcoal,7.326,.135,side*.152,.098,.27,.051)
  }
  k.vent.box(steel,7.122,.535,0,.035,.33,.381)
  const sign=new T.Group()
  k.flush(sign,'Call point')
  repeat(root,sign,[-32,-4.62,8.62,32.8])
  p.box(style.modern?0x546168:style.accent,7.252,1.1,0,.257,2.2,.734,.67,1)
  s.box(silver,7.13,1.153,0,.04,1.974,.682,.77,1)
  p.box(0x9b2331,7.109,1.153,0,.017,1.917,.639,.56,1)
  k.plaque('fire',7.097,1.72,0,.248,.352,1)
  for(const i of signs){
    p.box(0x181b1f,7.097,1.075,.147*i,.02,.558,.219)
    p.box(0x781028,7.079,1.018,.147*i,.021,.414,.168)
    p.box(white,7.064,1.05,.147*i,.01,.087,.15)
    s.box(steel,7.085,1.217,.335*i,.048,.128,.044)
  }
  s.box(charcoal,7.089,.612,.195,.071,.132,.062)
  const fire=new T.Group()
  k.flush(fire,'Fire cabinet')
  repeat(root,fire,[-46.6,-16.9,17.94,46.05])
}

function wall(k:Kit,style:Style){
  const {modern,accent,wall,tint}=style
  const s=k.steel,p=k.paint
  const top=modern?4.52:2.6
  for(const [a,b] of [[-50,-.9],[4.9,50]]){
    const z=(a+b)*.5,w=b-a
    const material=modern?k.stone:k.ceramic
    material.grid(1,6,wall,(u,v)=>[7.4,v*top,a+u*w],
      [0,0,w/(modern?4:2),top/(modern?2:2)],(_,v)=>.64+.4*Math.sin(Math.sqrt(v)*pi))
    // Shadow gap, sill and continuous station-name frieze.
    p.box(charcoal,7.369,.067,z,.061,.134,w,.53,.92)
    s.box(steel,7.351,.154,z,.075,.039,w)
    p.box(accent,7.373,.212,z,.052,.064,w)
    p.box(modern?graphite:accent,7.361,2.332,z,.076,.455,w,.64,.96)
    p.box(modern?0xaeb6b9:ivory,7.318,2.336,z,.036,.381,w,.82,1)
    for(const y of [2.161,2.507])p.box(tint,7.29,y,z,.022,.038,w)
    for(const y of [2.098,2.579])s.box(modern?silver:accent,7.328,y,z,.13,.041,w,.79,1)
    if(modern){
      p.box(charcoal,7.348,2.696,z,.104,.164,w)
      k.light.box(0xf8fbff,7.284,2.669,z,.032,.052,w)
      face(k.vent,steel,7.346,3.617,z,w,.57,1,[0,0,w/.7,1.6])
      for(const y of [3.298,3.938])s.box(graphite,7.353,y,z,.096,.052,w)
    }
  }
  // Each bay has a single purpose. Vary the print pair and service points
  // while keeping the exit and all bench headroom clear.
  let index=style.name.length%4
  for(const z of sequence(20,-48,5)){
    if(z===2)continue
    const bench=benchStops.includes(z)
    if(bench){
      k.panel('name',7.267,1.596,z,3.24,.556,1)
      k.plaque('priority',7.382,1.121,z,1.077,.254,1)
    }else if(z===-3||z===7||z===-33||z===32){
      const c=z===-3?-.048:z===7?.048:z===32?-.81:-.746
      k.panel('map',7.268,1.303,z+c,2.246,1.10,1)
      const side=z===7?-1:z===-3?1:-1
      k.panel('notice',7.289,1.319,z+c+side*1.656,.617,.628,1)
    }else if(z===-48||z===-18||z===17||z===47){
      const c=z===47?.686:-.612
      for(const side of signs){
        k.panel('print'+(index++%4),7.285,1.211,z+c+side*.585,.989,1.404,1,.048)
      }
    }else if(z===-28||z===22){
      k.panel('print'+(index++%2+4),7.287,1.273,z,3.86,1.052,1,.05)
    }else {
      for(const i of [-1,0,1])k.panel('print'+(index++%4),7.278,1.217,z+i*1.167,.988,1.421,1,.046)
    }
    if(!bench&&z!==-3&&z!==7)k.plaque('frieze',7.271,2.33,z,3.05,.354,1)
    else k.panel('exit'+Math.sign(2-z),7.186,2.342,z,1.212,.399,1)
    if(modern&&Math.abs(z-2)>6){
      s.box(steel,7.345,2.956,z,.107,.235,4.79,.73,.97)
      for(const dz of [-2.353,2.353])s.rod(silver,.025,[7.292,2.956,z+dz],[7.272,2.956,z+dz],8,true)
    }
  }
  for(const z of sequence(20,-45.5,5)){
    if(z>-.957&&z<4.957)continue
    if(modern){
      p.box(graphite,7.372,1.129,z,.062,1.97,.073)
      s.box(steel,7.324,1.125,z,.052,1.968,.036,.55,1)
    }else {
      face(k.ceramic,accent,7.391,1.14,z,.13,1.797,1,[0,0,.072,.9])
      for(const side of signs)face(p,tint,7.386,1.14,z+side*.087,.024,1.797,1)
    }
  }
  // Header over the 5.8 m unobstructed opening. The underside is flush
  // with the ticket hall kit so the sign stays above the walking path.
  p.box(modern?graphite:accent,7.305,3.428,2,.198,.456,5.8,.71,1)
  p.box(modern?silver:ivory,7.34,3.489,2,.118,.568,5.8)
  if(modern)k.stone.box(wall,7.376,4.063,2,.058,.926,5.8)
  k.panel('exit0',7.136,3.467,2,1.704,.553,1)
  for(const z of [-.9,4.9]){
    const dir=Math.sign(z-2)
    p.box(accent,7.273,1.6,z+dir*.085,.249,3.2,.169,.58,1)
    s.box(chrome,7.142,1.603,z+dir*.084,.031,3.197,.052,.62,1)
    for(const y of [.44,2.618])p.box(yellow,7.138,y,z+dir*.085,.019,.078,.165)
    k.light.box(0xfff7de,7.177,3.233,z-dir*1.087,.084,.047,1.647)
  }
  // The older curved wall has a short infill between the rising
  // vault and the portal lintel, with no low arch across the walking path.
  if(!modern)for(const z of [-.9,4.9]){
    across(k.ceramic,wall,7.252,2.919,z,.292,.64,z<2?-1:1,[0,0,.145,.32])
  }
}

function forecasts(root:T.Group,k:Kit,modern:boolean){
  const p=k.paint,s=k.steel
  const x=3.931,y=2.895,top=modern?4.52:4.47
  // Two-sided LED case, deep enough to carry the control gear.
  p.box(black,x,y,0,2.891,.682,.214,.67,.93)
  for(const dir of signs){
    across(k.board,white,x,y,-dir*.112,2.71,.535,dir)
    s.box(graphite,x+dir*1.394,y,0,.047,.66,.23)
    s.box(charcoal,x,y+dir*.321,0,2.891,.042,.23)
    const a=x+dir*.887
    s.rod(graphite,.043,[a,y+.318,0],[a,top,0],10)
    s.rod(steel,.066,[a,y+.318,0],[a,y+.383,0],12,true)
    s.box(steel,a,top-.061,0,.277,.094,.246)
    for(let i=0;i<8;i++)s.box(steel,x+dir*1.45,y-.142+i*.039,0,.016,.012,.137)
  }
  const led=new T.Group()
  k.flush(led,'Live destination display')
  repeat(root,led,[-41.6,-25.8,-6.7,10.7,29.2,44.8])
  // Twin directional boards face a traveller walking in from either hall.
  for(const side of signs){
    const z=2+side*2.74
    s.box(graphite,4.734,2.86,z,2.91,.538,.123,.75,1)
    for(const dir of signs){
      across(k.labels,white,4.734,2.86,z-dir*.063,2.78,.489,dir,k.art.uv.destination)
      const q=4.734+dir*1.061
      s.rod(steel,.033,[q,3.12,z],[q,modern?4.52:4.54,z],10)
    }
  }
  k.flush(root,'Hanging route boards')
}
export function deck(root:T.Group,k:Kit,style:Style){
  benches(root,k,style)
  equipment(root,k,style)
  edge(root,k,style.modern)
  wall(k,style)
  k.flush(root,'Platform')
  forecasts(root,k,style.modern)
}

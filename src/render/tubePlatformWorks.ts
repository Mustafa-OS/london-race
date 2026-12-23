import * as T from 'three/webgpu'
import { cameraPosition, positionWorld, positionGeometry, vec2, vec3, vec4, texture, uv, uniform, float, materialColor } from 'three/tsl'
import { Skin, type Rect, type Point3 } from './tubeMesh'
import { backWall, departures, platformArt, type Line } from './tubePlatformArt'

export const charcoal=0x252931,black=0x111316,graphite=0x404650,silver=0xbcc5ca,chrome=0xdee1da
export const steel=0x7b858e,white=0xffffff,navy=0x151f38,red=0xc83035,yellow=0xffbf29,ivory=0xfff8e5
export const signs=[-1,1],pi=Math.PI
export const benchStops=[-38,-23,-8,12,27,42]
export const doorStops=Array.from({length:5},(_,i)=>[-6,-2,2,6].map(z=>z+19*(i-2))).flat()
export function station(name:string,line:Line){
  const modern=line==='Jubilee'&&name!=='Green Park'
  const swatch:Record<string,[number,number,number]>={
    Westminster:[0x324369,0xb8babe,0xc0c4ca],
    Southwark:[0x285c99,0xc4d4e3,0x9eb9d9],
    Waterloo:[0x236c7a,0xd2d7cf,0x9bb4b0],
    'London Bridge':[0x824437,0xb8bec0,0xc7b9af],
    'Piccadilly Circus':[0x783136,0xf8ebd8,0xfff2e2],
    'Green Park':line==='Jubilee'?[0x96532c,0xd99459,0xf3ede3]:[0x315878,0xd3e2e7,0xf3f4ed],
    'Hyde Park Corner':[0x315951,0xe2e9d9,0xf7efde],
  }
  const [accent,wall,vault]=swatch[name]||swatch.Westminster
  return {name,line,modern,accent,wall,vault,tint:line==='Piccadilly'?0x2646a7:0x858e9a}
}
export type Style=ReturnType<typeof station>
export function standard(roughness:number,metalness:number) {
  return new T.MeshStandardMaterial({roughness,metalness,vertexColors:true,side:T.DoubleSide})
}
export function lit(power=1,map?:T.Texture){
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false})
  if(map)material.map=map
  material.color.multiplyScalar(power)
  return material
}

type Finish='grit'|'tile'|'slab'|'tread'|'vent'|'seat'|'tactile'
const cache=new Map<Finish,T.DataTexture>()
// Sawn terrazzo, ceramic, in-situ concrete and ridged non-slip edge.
// Dark joints, secondary specks and cast shutter holes repeat in local metres.
function finish(kind:Finish){
  const saved=cache.get(kind)
  if(saved)return saved
  let seed=374529
  function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
  const n=kind==='vent'||kind==='seat'?128:512
  const data=new Uint8Array(n*n*4),wave=Array.from({length:512},()=>rand())
  const stone=kind==='grit',slab=kind==='slab',enamel=kind==='tile'
  const dx=stone?128:slab?256:64,dy=stone?128:slab?128:32
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const j=Math.floor(y/dy),i=Math.floor((x+(enamel&&j%2?32:0))/dx)
    const u=(x+(enamel&&j%2?32:0))%dx,v=y%dy
    let q=1,bump=1
    if(stone||slab||enamel){
      q-=.085*wave[(j*17+i*27)%512]
      const edge=Math.min(u,v,dx-u,dy-v)
      if(stone){
        q-=rand()*.12+wave[(x>>1)+((y>>1)%256)]*.036
        if(rand()<.08)q-=rand()*.33
        if(rand()<.035)q+=rand()*.28
      }
      if(slab){
        q-=rand()*.12+wave[x]*.044+wave[x>>2]*.067+wave[y>>2]*.032
        if(rand()<.026)q-=rand()*.23
        const r=Math.hypot(u%128-64,v%64-32)
        if(r<3){q*=r<2?.42:1.16;bump*=.8}
        if(u>2&&u<12)q-=wave[y>>2]*(12-u)*.014
      }
      if(enamel){
        q-=rand()*.035
        if(u<4||v>dy-3)q*=.93
        if(u===dx-2||v===2)q*=1.16
      }
      if(edge<=1){q*=edge===0?.55:.85;bump*=.71}
    }else if(kind==='tactile'){
      const across=2.59-y/n*.369
      const row=T.MathUtils.clamp(Math.round((across-2.275)/.087),0,3)
      const along=1-x/n-.026-row%2/24
      const d=Math.hypot(across-2.275-row*.087,along-Math.round(along*12)/12)
      q=.67-rand()*.115
      if(y%21<5||x<3||x>=n-2)q*=.72
      if(d<.024)q*=.55
      if(d<.0145)q=.94-rand()*.065
    }else if(kind==='tread'){
      q-=rand()*.22
      if(y%23<7){q*=y%23===6?1.12:.54;bump*=.62}
      if(x<5||x>508)q*=.39
    }else if(kind==='vent'){
      q=.58+rand()*.12
      if(y%12<5)q=.12
      if(y%12===5)q=.96
      if(x<8||x>=120)q=.82
    }else {
      q-=rand()*.055
      const d=Math.hypot((x+(y%32>=16?8:0))%16-8,y%16-8)
      if(d<6){q=d<4?.12:.51;bump=.69}
    }
    const p=4*(x+n*y),k=Math.max(0,Math.min(255,q*252))
    data[p]=data[p+1]=data[p+2]=k;data[p+3]=255*bump
  }
  if(stone){
    // Larger coloured inclusions crossing the fine grain.
    for(let j=0;j<4300;j++){
      const x=Math.floor(rand()*n),y=Math.floor(rand()*n),colour=rand()
      const intensity=colour>.6?1.19:colour>.15?.79:.52
      for(let i=0;i<rand()*5+1;i++){
        const p=4*((x+Math.floor(rand()*4))%n+n*((y+Math.floor(rand()*3))%n))
        for(let k=0;k<3;k++)data[p+k]=Math.min(255,data[p+k]*intensity)
      }
    }
  }
  const t=new T.DataTexture(data,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true
  t.anisotropy=8;t.needsUpdate=true
  cache.set(kind,t)
  return t
}
function cladding(kind:Finish,rough:number,metal:number){
  const m=new T.MeshStandardNodeMaterial({roughness:rough,metalness:metal,vertexColors:true,side:T.DoubleSide})
  m.map=finish(kind)
  if(kind==='tile'||kind==='slab'){
    m.bumpMap=m.map;m.bumpScale=kind==='tile'?.005:.014
  }
  return m
}
export function boreFinish(old:boolean){
  return cladding('slab',old?.61:.875,old?.31:.017)
}
// The train is an occluder over the track and the opposite wall. Let the
// saloon spill a little light through each of the twenty open doorways.
// Using the same two uniforms for each finish avoids extra depth passes.
function trainShadow(offset:T.Vector3,modern:boolean){
  const center=uniform(400),opening=uniform(0)
  const local=positionWorld.sub(uniform(offset))
  const z=local.z.sub(center)
  const cover=z.abs().smoothstep(46.2,48.2).oneMinus()
  const lead=z.add(49.03).mul(.59).pow2().add(1).reciprocal()
  const carriage=z.div(19).add(.5).fract().sub(.5).abs().mul(19)
  const door=carriage.sub(2).abs().min(carriage.sub(6).abs()).smoothstep(.45,1.04).oneMinus()
  const reach=local.x.smoothstep(1.39,1.952).oneMinus()
  const wall=local.x.smoothstep(-1.965,-1.67).oneMinus().mul(local.y.smoothstep(1.14,3.23).oneMinus())
  const wallShade=cover.mul(wall).mul(.47).oneMinus().add(lead.mul(wall).mul(.16))
  const printShade=cover.mul(wall).mul(.37).oneMinus()
  return {
    wall:materialColor.mul(wallShade),
    printShade,
    edge:materialColor.mul(cover.mul(reach).mul(modern?.361:.548).oneMinus()),
    spill:vec3(1,.955,.823).mul(door).mul(reach).mul(opening).mul(cover).mul(.141),
    track(roughness:number,metalness:number){
      const mat=new T.MeshStandardNodeMaterial({roughness,metalness,vertexColors:true,side:T.DoubleSide})
      mat.colorNode=materialColor.mul(cover.mul(.917).oneMinus().add(lead.mul(.382)))
      mat.aoNode=cover.mul(.82).oneMinus()
      return mat
    },
    update(trainZ:number,open:number){
      center.value=trainZ
      opening.value=open
    },
  }
}
// Directional polished floor response. Project reflected rays onto the
// parallel fluorescent strips then broaden each image with distance.
function terrazzo(modern:boolean){
  const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.68,metalness:.066,vertexColors:true})
  m.map=finish('grit')
  m.bumpMap=m.map;m.bumpScale=.0026
  m.roughnessMap=m.map
  const ray=positionWorld.sub(cameraPosition)
  const distance=ray.y.abs().max(.2)
  const rx=positionGeometry.x.add(ray.x.mul(modern?3.12:3.02).div(distance))
  const rz=positionGeometry.z.add(ray.z.mul(modern?3.12:3.02).div(distance))
  const spread=ray.length().div(distance).mul(.036).add(.173)
  const lamp=(at:number)=>rx.sub(at).div(spread).pow2().add(1).reciprocal()
  const bay=rz.mul(2*pi/1.5625).cos().mul(.076).add(.92)
  const middle=rz.sub(.75).mul(2*pi/2.5).cos().mul(.34).add(.64)
  const reflection=lamp(2.27).add(lamp(6.54)).mul(.247).mul(bay).add(lamp(4.42).mul(modern?.172:.104).mul(middle))
  const grain=texture(m.map,uv()).r.pow2().add(.11)
  const white=modern?vec3(.87,.95,1):vec3(1,.91,.74)
  m.emissiveNode=white.mul(reflection).mul(grain)
  return m
}
// Reflect onto a simplified elevation and the two bright strips. The
// station offset includes travel while the viewer is seated on the train.
function glazing(wall:T.Texture,stationOffset:T.Vector3) {
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,vertexColors:true})
  const ray=positionWorld.sub(cameraPosition)
  const local=positionWorld.sub(uniform(stationOffset))
  const slope=ray.yz.div(ray.x.abs().max(.075))
  const hit=local.yz.add(slope.mul(local.x.negate().add(7.35)))
  const wallUV=vec2(hit.y.mul(.01).add(.5),hit.x.div(4.5))
  const elevation=texture(wall,wallUV).level(float(1.3)).rgb
  const wallColour=hit.x.lessThan(0).select(vec3(.22,.226,.241),elevation)
  const platform=ray.x.lessThan(0)
  const lamp=(at:number)=>local.y.add(slope.x.mul(at-1.5)).sub(3.12).abs().smoothstep(.025,.108).oneMinus()
  const flare=lamp(2.27).add(lamp(6.54)).mul(platform.select(.472,.08))
  const fresnel=ray.normalize().x.abs().oneMinus().pow2()
  m.colorNode=vec3(.035,.058,.071).add(wallColour.mul(platform.select(.833,.087))).add(flare.mul(1.71))
  m.opacityNode=flare.add(fresnel.mul(.224)).add(platform.select(.239,.114)).min(.83)
  m.forceSinglePass=true
  return m
}
export function repeat(root:T.Group,source:T.Group,offsets:number[]){
  const matrix=new T.Matrix4()
  for(const child of source.children){
    if(!(child instanceof T.Mesh))continue
    const mesh=new T.InstancedMesh(child.geometry,child.material,offsets.length)
    mesh.name=child.name
    offsets.forEach((z,i)=>mesh.setMatrixAt(i,matrix.makeTranslation(0,0,z)))
    root.add(mesh)
  }
}
export function sequence(n:number,start:number,pitch:number){
  return Array.from({length:n},(_,i)=>start+pitch*i)
}
export function face(s:Skin,color:number,x:number,y:number,z:number,w:number,h:number,dir:number,
    rect?:Rect,lo=1,hi=lo) {
  const a=z-dir*w*.5,b=z+dir*w*.5,l=y-h*.5,m=y+h*.5
  s.sheet(color,[x,l,a],[x,l,b],[x,m,b],[x,m,a],rect,lo,hi)
}
export function across(s:Skin,color:number,x:number,y:number,z:number,w:number,h:number,dir:number,rect?:Rect,lo=1,hi=lo) {
  const a=x+dir*w*.5,b=x-dir*w*.5,l=y-h*.5,m=y+h*.5
  s.sheet(color,[a,l,z],[b,l,z],[b,m,z],[a,m,z],rect,lo,hi)
}
export function flat(s:Skin,c:number,a:number,b:number,y:number,z:number,w:number,rect?:Rect,lo=1,hi=lo){
  s.sheet(c,[b,y,z+w*.5],[b,y,z-w*.5],[a,y,z-w*.5],[a,y,z+w*.5],rect,lo,hi)
}
export function extrusion(s:Skin,c:number,z:number,w:number,profile:[number,number][],cap=true,light=1) {
  for(let i=0;i<profile.length;i++) {
    const [x,y]=profile[i],[a,b]=profile[(i+1)%profile.length]
    s.sheet(c,[x,y,z-w*.5],[x,y,z+w*.5],[a,b,z+w*.5],[a,b,z-w*.5],undefined,light)
  }
  if(!cap)return
  for(const side of signs){
    const f=z+side*w*.5
    for(let i=1;i<profile.length-1;i++) {
      const a:Point3=[...profile[0],f],b:Point3=[...profile[i],f],d:Point3=[...profile[i+1],f]
      s.sheet(c,a,b,d,d,undefined,light)
    }
  }
}
export class Kit {
  readonly steel=new Skin(standard(.36,.48))
  readonly paint=new Skin(standard(.5,.12))
  readonly stone:Skin
  readonly ceramic:Skin
  readonly polished:Skin
  readonly grooves:Skin
  readonly train:ReturnType<typeof trainShadow>
  readonly tactile=new Skin(cladding('tactile',.57,.13))
  readonly vent=new Skin(cladding('vent',.48,.25))
  readonly mesh=new Skin(cladding('seat',.43,.37))
  readonly light=new Skin(lit(2.8))
  readonly glass:Skin
  readonly wall:ReturnType<typeof backWall>
  readonly labels:Skin
  readonly board:Skin
  readonly art:ReturnType<typeof platformArt>
  readonly led:ReturnType<typeof departures>
  constructor(style:Style,destination:string,offset:T.Vector3){
    this.train=trainShadow(offset,style.modern)
    const concrete=cladding('slab',.81,0),tiles=cladding('tile',.27,.06),edge=cladding('tread',.56,.15)
    concrete.colorNode=tiles.colorNode=this.train.wall
    edge.colorNode=this.train.edge
    edge.emissiveNode=this.train.spill
    this.stone=new Skin(concrete)
    this.ceramic=new Skin(tiles)
    this.grooves=new Skin(edge)
    this.art=platformArt(style.name,style.line,destination)
    this.wall=backWall(style.modern,this.art)
    this.glass=new Skin(glazing(this.wall.reflection,offset))
    this.led=departures(destination)
    this.polished=new Skin(terrazzo(style.modern))
    const signs=new T.MeshBasicNodeMaterial({
      map:this.art.atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.4,toneMapped:false,
    })
    const print=texture(this.art.atlas,uv())
    signs.colorNode=vec4(print.rgb.mul(this.train.printShade).mul(.924),print.a)
    this.labels=new Skin(signs)
    this.board=new Skin(lit(1.53,this.led.atlas))
  }
  flush(root:T.Group,name:string){
    for(const [key,s] of Object.entries(this))if(s instanceof Skin)s.append(root,name+' '+key)
  }
  plaque(id:string,x:number,y:number,z:number,w:number,h:number,dir:number) {
    if(x>7&&dir===1)this.wall.label(id,y,z,w,h)
    face(this.labels,white,x,y,z,w,h,dir,this.art.uv[id])
  }
  panel(id:string,x:number,y:number,z:number,w:number,h:number,dir:number,border=.034) {
    this.steel.box(graphite,x+dir*.036,y,z,.072,h+border*2,w+border*2,.56,.97)
    this.steel.box(silver,x+dir*.008,y,z,.027,h+border*.85,w+border*.85)
    this.plaque(id,x-dir*.008,y,z,w,h,dir)
  }
}

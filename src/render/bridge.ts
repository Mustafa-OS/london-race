import {movablePosts} from './bridgePosts'
import {splitBanks} from './sections'
import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {deck} from '../world/tiles'
import {patina} from './patina'
import {loader} from './westminster'
export async function bridgeArt(scene:T.Scene){
 const {scene:iron}=await loader.loadAsync('/art/iron.glb')
 const move=movablePosts(iron)
 scene.add(patina(splitBanks(iron,8,1),'pier'))
 iron.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true})
 const root=new T.Group()
 root.position.set(-35,0,-11.8);root.rotation.y=-.019
 scene.add(root)
 const parts:T.BufferGeometry[]=[]
 function strip(x:number,z:number,length:number,width:number,color:number,angle=0,h=.022){
  const g=new T.PlaneGeometry(length,width,Math.ceil(length/1.5)).rotateX(-Math.PI/2).rotateY(angle).translate(x,h,z)
  const attr=g.attributes.position,colors=new Uint8Array(attr.count*4)
  const pigment=new T.Color(color)
  for(let i=0;i<attr.count;i++){
   attr.setY(i,attr.getY(i)+deck(attr.getX(i)-35))
   colors.set([pigment.r*235,pigment.g*235,pigment.b*235,31],4*i)
  }
  parts.push(g.setAttribute('color',new T.BufferAttribute(colors,4,true)))
 }
 for(const s of [-1,1]){
  for(const z of [6.31,6.84])strip(0,s*z,250,.12,0xf1e9d7)
  for(const z of [8.85,9.04])strip(0,s*z,250,.092,0x932e20)
  strip(0,6.58*s,250,.4,0x666661,0,.045)
  for(let x=-120;x<121;x+=6){
   strip(x,s*3.22,2,.12,0xeee3d9)
   if(x%24===0){
    strip(x,s*7.91,2,.12,0xe5dcca)
    for(const side of [-1,1])strip(x+s*.66,s*7.91+.22*side,.86,.13,0xe5dcca,side*s*.6)
    strip(x,s*9.18,1,.38,0x201e1c,0,.055)
    for(let i=-4;i<=4;i++)strip(x+.095*i,s*9.18,.036,.36,0x666461,0,.07)
   }
  }
 }
 for(let x=-122;x<125;x+=6)strip(x,0,3,.15,0xf8f1de)
 const profile=mergeGeometries(parts)
 profile.deleteAttribute('normal')
 profile.setAttribute('uv',new T.BufferAttribute(new Uint8Array(profile.attributes.position.count*2),2,true))
 const markings=new T.Mesh(profile)
 markings.name='Bridge markings'
 markings.receiveShadow=true
 root.add(markings)
 return move
}

import {expect,test} from 'vitest'
import * as T from 'three/webgpu'
import {bays,finishFor,tint,vacant} from '../src/render/parked'
import {bike} from '../src/move/bike'

test('unattended vehicles have no riders, lights, steering input or shared paint state',()=>{
 const car=new T.Group(),body=new T.Group()
 car.add(body)
 body.name='Sprung body';body.rotation.x=.2
 const rider=new T.Group(),effects=new T.Group(),g=new T.BoxGeometry()
 rider.name='Rider';effects.userData.effect=true
 const lamp=new T.Mesh(g,new T.MeshStandardMaterial({name:'Tail',emissiveIntensity:3}))
 const paint=new T.Mesh(g,new T.MeshStandardMaterial({name:'Paint',color:0xacefec}))
 const initial=paint.material.color.clone()
 body.add(rider,effects,lamp,paint)
 const id='sport@619/15'
 tint(car,id)
 const copy=vacant(car),[light,shell]=copy.children[0].children as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]
 expect(copy.children[0].children).toHaveLength(2)
 expect(copy.children[0].rotation.x).toBe(0)
 expect(light.material.emissiveIntensity).toBe(0)
 expect(lamp.material.emissiveIntensity).toBe(3)
 expect(shell.geometry).toBe(paint.geometry)
 expect(shell.material).not.toBe(paint.material)
 expect(finishFor(id)).not.toBe(0xffffff)
 for(let i=0;i<20;i++){
  tint(copy,id);tint(car,'')
  expect(paint.material.color).toEqual(initial)
  tint(car,id)
  expect(shell.material.color).toEqual(paint.material.color)
 }
})

test('close bikes are reused across docks, never sharing the active rider',()=>{
 const scene=new T.Scene(),slots=bays(scene),driver=bike()
 const at=new T.Object3D()
 driver.root.rotation.z=.145
 for(let k=0;k<16;k++){
  slots.reset()
  at.position.set(k,.22*k,k)
  for(let i=0;i<6;i++)expect(slots.show('bike','dock@'+k+'#'+i,driver.root,i,at)).toBe(i<5)
  expect(scene.children).toHaveLength(5)
  for(const item of scene.children){
   expect(item.position).toEqual(at.position)
   expect(item.rotation.z).toBeCloseTo(0)
   expect(item.getObjectByName('Rider')).toBeUndefined()
   expect(item.getObjectByName('Step-through chassis')).toBeTruthy()
  }
 }
 slots.reset()
 expect(slots.show('bike','dock@0',driver.root,121,at)).toBe(false)
 expect(scene.children.every(o=>!o.visible)).toBe(true)
})

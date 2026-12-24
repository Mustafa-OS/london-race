import {riverRace} from './render/riverRace'
import {localSigns} from './ui/locality'
import {roadPlates} from './render/roadPlates'
import {contactSparks} from './render/impact'
import {friendRaces} from './online/friends'
import {resultCamera} from './ui/podium'
import {climate,shower} from './render/climate'
import {localLight} from './render/lacquer'
import {warm} from './render/warm'
import {mirrors} from './render/materials'
import {finish} from './render/finish'
import {events} from './game/events'
import {icons} from './world/landmarks'
import {stationEntrances} from './render/entrances'
import {parking} from './world/parking'
import {clearance} from './world/clearance'
import {jetty} from './world/jetty'
import {showroom} from './ui/showroom'
import {mapUI} from './ui/worldMap'
import {settings,state,hud,show,tip} from './ui/settings'
import {prefs,applyQuality} from './render/quality'
import {mixRace,mixSound,mixStreet} from './ui/audio'
import {neighbourhood} from './world/life'
import {traffic} from './world/traffic'
import {surroundings} from './render/post'
import {surfaces} from './render/wetRoad'
import {bridgeArt} from './render/bridge'
import {westminster} from './render/westminster'
import {sunset} from './render/sky'
import {TileWorld} from './world/tiles'
import {base} from './world/base'
import * as T from 'three/webgpu'
import {createRenderer,info} from './render/renderer'
import {loadError} from './ui/loadError'
import {game,run} from './debug'
import cameras from '../checks/cameras.json'
import {racer} from './move/racer'
import {controls} from './move/input'
import {steering} from './move/pedals'
import {touchControls} from './ui/touch'
import './ui/timing.css'
import './ui/compact.css'
import './ui/podium.css'
import './ui/presentation.css'
performance.setResourceTimingBufferSize(20000)
function stage(label:string,percent:number){
 const bar=document.querySelector<HTMLProgressElement>('#loading')
 if(!bar)return
 bar.value=percent
 document.querySelector('#load label')!.textContent=label
 document.querySelector('#load span')!.textContent=percent+'%'
}
async function start(){
 try{
 stage('Preparing renderer',7)
 const config=await (await fetch('/start.json')).json()
 if(!config.place)throw Error('Missing start point')
 const r=await createRenderer(document.querySelector('#game')!,{forceWebGL:new URLSearchParams(location.search).get('webgl')==='1'})
 Object.assign(game,info(r))
 // Preserve depth precision across the river, where curtain wall glazing
 // and its structural frame are separated by only a few centimetres.
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.42,6000)
 function resize(){
  // On mobile a canvas with its previous inline width can enlarge the
  // layout viewport during rotation. Size from the root box instead.
  const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight
  r.setSize(w,h,false)
  game.aspect=camera.aspect=w/h
  camera.updateProjectionMatrix()
 }
 resize()
 addEventListener('resize',resize)
 const air=climate()
 stage('Setting the sky',14)
 const [light,world]=await Promise.all([sunset(scene,r),TileWorld.create()])
 const showerPass=shower(scene)
 stage('Loading Westminster Bridge',26)
 camera.position.set(62,13.8,-9)
 camera.lookAt(-228,35,5)
 world.update(camera.position,{x:0,z:0})
 const streets=world.settled().then(()=>stage('Loading the skyline',48))
 const [city,monuments,,bridgePosts]=await Promise.all([westminster(scene),icons(scene,world),base(scene,world),bridgeArt(scene),streets])
 stage('Laying the road surface',57)
 const [wet,bus,lamps]=await Promise.all([surfaces(scene,world),traffic(scene),surroundings(scene,world)])
 stage('Lighting the landmarks',70)
 await monuments.stream(camera.position,true)
 const testInputs:import('./move/input').DriveInput[]=[]
 const scripted=import.meta.env.DEV&&new URLSearchParams(location.search).has('driver')
 const driver={control:undefined as undefined|(()=>import('./move/input').DriveInput),testInputs,pace:1,stats:()=>({gpu:r.info.memory.total,geometries:r.info.memory.geometries,triangles:r.info.render.triangles})}
 if(scripted)Object.assign(game,driver,{driver})
 if(import.meta.env.DEV&&new URLSearchParams(location.search).has('profile'))Object.assign(game,{r})
 const streamed=()=>Promise.all([wet.ready(),lamps.ready(),player.ready(),life.ready()])
 if(import.meta.env.DEV)Object.assign(game,{streamed})
 stage('Preparing the garage',81)
 const pad=steering(),physical=controls()
 const player=await racer(scene,camera,world,scripted?()=>driver.control?.()??testInputs.shift()??{throttle:0,brake:0,steer:0,handbrake:false}:()=>pad.read(physical()))
 settings(air)
 addEventListener('keydown',e=>{
  if(e.code==='KeyB'&&!e.repeat&&state.screen==='drive')tip(player.cameraView())
 })
 const map=mapUI(scene,player)
 const where=localSigns(world,map.getRoads),plates=roadPlates(scene,world)
 const bays=parking(scene,world,player)
 const piers=jetty(scene,world)
 const frontages=stationEntrances(scene,world)
 player.car.blocked=clearance(world,()=>bays.nearby).blocked
 map.features.onTravel=()=>{player.car.clearMotion();player.update(0)}
 const life=neighbourhood(scene,player,bus,bays,camera)
 let movementReady=false,opening:Promise<void>|undefined
 const race=events(scene,player,map,{
  ready:launchCity,
  reset(path){where.reset();life.reset(path);bays.update(player.car.position);lamps.reset()},
  open:life.open
 })
 touchControls(pad,race.recover,()=>tip(player.cameraView()))
 const podium=resultCamera(camera,player)
 const wide=matchMedia('(min-width:960px) and (min-height:600px) and (min-aspect-ratio:4/3)')
 const friends=friendRaces(player,air,race)
 const studio=showroom(player,camera,race,map.getRoads,friends.syncCar)
 function launchCity(){
  return opening??=prepareVehicles()
   .catch(e=>console.warn('Deferred pipeline preparation',e))
   .finally(()=>{movementReady=true})
 }
 async function prepareVehicles(){
  if(game.backend!=='webgpu'){await life.ready();return}
  // Keep the arcade's display atlas and the park model off the title
  // path. Begin both alongside the vehicle downloads after Play.
  const [pier,park]=await Promise.all([piers.sample(),monuments.parkLights(),lamps.ready(),life.ready(),warm(r,scene,[frontages.sample()])])
  try{
   const plants=scene.children.filter(o=>o.name==='shrub'||o.name==='Wet grass')
   await warm(r,scene,[...park,...monuments.wheelSamples,scene.getObjectByName('Course markers')!,player.rigs.bike.root,pier,lamps.glassSample(),...plants,player.rigs.boat.root,...life.samples()])
  }finally{pier.geometry.dispose()}
 }
 const photos=location.search.includes('shots=1')
 if(photos)show('photo')
 stage('Warming up shaders',94)
 if(!localStorage.getItem('lr.settings')){
  for(let i=0;i<6;i++){
   r.render(scene,camera)
   await new Promise(requestAnimationFrame)
  }
 }
 applyQuality(prefs.quality)
 let uiTime=0,startedAssets=false
 // Layer 1 is distant skyline detail. Keep it in the main view without
 // submitting thousands of fogged silhouettes into each shallow puddle.
 camera.layers.enable(1)
 for(const m of mirrors){
  const layers=m.reflector.getVirtualCamera(camera).layers
  layers.set(0);layers.enable(2)
 }
 // The city root is fixed. Publish one snapshot of moving transforms per
 // simulation frame so both mirrors, shadows and the main camera use it.
 scene.matrixAutoUpdate=false
 scene.matrixWorldAutoUpdate=false
 const present=finish(r,scene,camera)
 const river=riverRace(scene,world)
 const sparks=contactSparks(scene,player.car)
 const probe=localLight(r,world,scene)
 let view:number[]|undefined
 let interiorShot:(()=>void)|undefined
 if(import.meta.env.DEV&&photos)Object.assign(game,{show,r,scene,camera,monuments,frontages,bays,reviewReady:streamed,async pose(p:number[],interior?:()=>void){
  show('photo')
  if(!view||Math.hypot(view[0]-p[0],view[2]-p[2])>55)life.reset()
  interiorShot=interior;view=p
  if(!interior){
   world.expand()
   world.update({x:p[0],z:p[2]},{x:0,z:0})
   await Promise.all([world.settled(),monuments.stream(new T.Vector3().fromArray(p))])
  }
 }})
 Object.assign(game,{climate:air,world,player,map,bus,life,race,state,prefs,applyQuality,setCamera:async(name:keyof typeof cameras)=>{
  if(String(name)==='menu')show('title')
  else if(photos)show('photo')
  view=cameras[name]
  if(view){
   world.update({x:view[0],z:view[2]},{x:0,z:0})
   await Promise.all([world.settled(),monuments.stream(new T.Vector3().fromArray(view))])
  }
 }} )
 // Static menus only need a refresh on input or a change of screen.
 // Keep room messages and loading independent of the drawing cadence.
 let lastScreen='',lastDraw=0,lastInteraction=performance.now()
 const wake=()=>{lastInteraction=performance.now();lastDraw=0}
 for(const event of ['pointerdown','keydown','change','resize','focus'])addEventListener(event,wake)
 run(r,(dt,at)=>{
  const now=performance.now()
  const still=['pause','friends','map','calendar','raceResults'].includes(state.screen)
  const titleIdle=state.screen==='title'&&now-lastInteraction>6000
  if(at===undefined&&lastScreen===state.screen&&(still||titleIdle)){
   if(now-lastDraw<(still?200:66))return
   dt=(now-lastDraw)*.001
  }
  lastScreen=state.screen;lastDraw=now
  if(interiorShot){interiorShot();return}
  // The orbit camera can face the far bank before the first race. Stream
  // those facades on entering the garage, keeping the title download small.
  if(state.started||photos||state.screen==='garage')world.expand()
  if(state.started&&!startedAssets){
   startedAssets=true
   void launchCity()
   void player.ready().catch(e=>console.warn('Rider unavailable',e))
  }
  player.grip(air.update(Math.min(.12,dt),state.screen==='drive',false,race.online?.elapsed))
  const countdown=race.tick(dt)
  const active=state.screen==='drive'||at!==undefined
  if(!active&&player.gaze.blend)player.resetLook()
  if(at!==undefined){
   const x=-35+102*Math.cos(at*.286)
   player.car.position.set(x,world.heightAt(x,-8),-8+(x+35)*.019)
   player.car.angle=(Math.sin(at*.286)>0?1:-1)*Math.PI/2-.019
  }
  const result=state.screen==='finish'&&wide.matches
  if(camera.filmOffset&&!result){camera.filmOffset=0;camera.updateProjectionMatrix()}
  if(result)podium(dt,prefs.camera)
  else if(!active&&(state.screen==='title'||state.screen==='garage'||!state.started&&!view)){
   player.update(0)
   studio(dt)
  }else if(view){
   camera.position.fromArray(view)
   camera.lookAt(view[3],view[4],view[5])
   camera.fov=view[6];camera.updateProjectionMatrix()
  }else if(active)player.update(countdown?0:dt*driver.pace,countdown?race.elapsed:undefined)
  if(active&&countdown)race.flyover(camera)
  if(bus.bus.visible)bus.update(player.car.position,0)
  if(active)plates(player.car.position)
  if(performance.now()>uiTime){
   uiTime=performance.now()+50
   const car=player.car
   if(active){
    where.update(car.position.x,car.position.z,car.angle,performance.now(),!race.current||race.elapsed>.2)
   }
   if(active){map.discover();frontages(car.position);piers.update(car.position);bays.update(car.position)}
   if(active){
    let nearest=Infinity,place=''
    for(const [name,[x,z]] of Object.entries(world.places.landmarks)){
     const d=Math.hypot(car.position.x-x,car.position.z-z)
     if(d<nearest){nearest=d;place=name}
    }
    hud(car.speed,player.design.name,place+(nearest>240?' · '+Math.round(nearest/10)*10+' m':''),player.mode,car.throttle,car.slip)
   }
   mixSound(car.speed,player.mode,prefs.sound&&active,car.throttle,Number(player.braking),car.slip)
   mixRace(car,player.design.engine,player.wet,active&&prefs.sound,player.braking,race.current?race.pack:undefined,Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]))
   if(active&&prefs.sound)mixStreet(car,life.cars,true,camera)
  }
  if(world.expanded&&!active)bays.update(camera.position)
  const step=active&&!countdown?Math.min(.12,dt):0
  const time=lamps.update(camera.position,step)
  bridgePosts(world.damage)
  river(camera.position)
  if(state.started&&movementReady)life.update(step,time,view?camera.position:undefined)
  wet.update(camera.position,player.car,player.braking)
  monuments.update(dt,camera.position,state.started||photos)
  city(camera.position)
  light(camera.position)
  sparks(step,active&&!countdown)
  showerPass(camera.position,player.car.velocity,active?step:state.screen==='title'?Math.min(dt,.067):0)
  scene.updateMatrixWorld()
  if(active&&race.current){camera.updateMatrixWorld();race.project(camera)}
  if(!view)probe(player.car.position)
  present()
 })
 game.ready=true
 document.querySelector('#load')!.remove()
 }catch(e){loadError(e,()=>location.reload())}
}
start()



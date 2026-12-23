import {beforeAll,afterAll,describe,expect,test,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {directions,loadPaths,loadRail,type Paths,type Mode} from '../src/game/directions'
import {streetNetwork} from '../src/game/routeNetwork'
import {Roads,distance,type Graph} from '../src/game/places'
import type {Places,Point} from '../src/world/tiles'
import {entrances,exitFor} from '../src/world/stations'

const empty:Paths={edges:[],names:[],access:[],nodes:[]}
test('a one way link is traversed downstream only, including between mid-block pins',()=>{
 const network=streetNetwork({nodes:[[0,0],[100,0],[100,60],[0,60]],edges:[
  [0,1,6,0,1],[1,2,6,0,1],[2,3,6,0,1],[3,0,6,0,1]
 ]})
 expect(network('car',[80,0],[20,0])?.points).toEqual([[80,0],[100,0],[100,60],[0,60],[0,0],[20,0]])
 expect(network('bike',[20,0],[80,0])?.metres).toBe(60)
 expect(network('foot',[80,0],[20,0])?.metres).toBe(60)
 const blocked=streetNetwork({nodes:[[0,0],[100,0]],edges:[[0,1,6,0,1]]})
 expect(blocked('car',[100,0],[0,0])).toBeUndefined()
 expect(blocked('bike',[81,0],[4,0])).toBeUndefined()
 expect(blocked('car',[12,0],[12,0])?.metres).toBe(0)
})

test('cycle contraflow, reverse one-way and a signed turn restriction are independent',()=>{
 const graph:Graph={nodes:[[0,0],[50,0],[50,50],[100,0],[100,50]],edges:[
  [0,1,5,0,1],[1,2,7,0,0],[1,3,6,0,1],[3,4,5,0,1],[2,4,6,0,1]
 ]}
 const plan=streetNetwork(graph,{...empty,access:[[0,39],[4,69]],turns:[[0,1,2,32]]})
 expect(plan('bike',[20,0],[10,0])?.metres).toBe(10)
 expect(plan('car',[0,0],[50,50])?.points).toEqual([[0,0],[50,0],[100,0],[100,50],[50,50]])
 expect(plan('bike',[0,0],[50,50])?.metres).toBe(100)
})

test('shared endpoints join paths, grade separated crossings do not',()=>{
 const paths:Paths={...empty,nodes:[[0,0],[50,0],[100,0],[0,90],[100,90],[50,-30],[50,30]],
  edges:[[0,1,1,1,0],[1,2,1,1,0],[0,3,0,14,0],[3,4,0,14,0],[4,2,0,14,0],[5,6,0,1,0]]}
 const plan=streetNetwork({nodes:[[0,0],[0,150],[100,150],[100,0]],edges:[[0,1],[1,2],[2,3]]},paths)
 expect(plan('car',[0,0],[100,0])?.metres).toBe(400)
 expect(plan('foot',[0,0],[100,0])?.metres).toBe(100)
 expect(plan('bike',[0,0],[100,0])?.metres).toBe(280)
 expect(plan('foot',[0,0],[50,-30])).toBeUndefined()
})

describe('playable London',()=>{
 const json=(file:string)=>JSON.parse(readFileSync('public/map/'+file+'.json','utf8'))
 const places:Places=json('places')
 const roads=new Roads(json('roads'))
 let plan:Awaited<ReturnType<typeof directions>>
 const requests:string[]=[]
 const get=async(path:string)=>{
  requests.push(path)
  return {ok:true,json:()=>json(path.slice(5,-5))}
 }
 beforeAll(async()=>{
  vi.stubGlobal('fetch',get)
  plan=await directions(roads,places)
 })
 afterAll(()=>vi.unstubAllGlobals())
 test('routing and drawing share one copy of each data set',async()=>{
  const [paths,rails]=await Promise.all([loadPaths(),loadRail()])
  expect(requests.sort()).toEqual(['/map/paths.json','/map/rail.json'])
  expect(paths.roadCount).toBe(roads.graph.edges.length)
  expect(paths.turns!.length).toBeGreaterThan(300)
  expect(paths.edges.length).toBeGreaterThan(30000)
  expect(paths.edges.some(e=>e[3]&8)).toBe(true)
  expect(rails.lines.some(l=>l.name==='Jubilee')).toBe(true)
 })
 test('a walk from Tate Modern crosses Millennium Bridge, a car does not',()=>{
  const a=places.landmarks['Tate Modern'],b=places.landmarks["St Paul's"]
  const foot=plan('foot',a,b)!,car=plan('car',a,b)!
  expect(foot.legs[0].points.some(([x,z])=>x>1545&&x<1565&&z< -950&&z> -1150)).toBe(true)
  expect(car.legs[0].points.every(([x,z])=>x<1545||x>1565||z> -950||z< -1150)).toBe(true)
  expect(foot.metres).toBeLessThan(car.metres)
 })
 test('the Tube route changes exactly once at Green Park, in either direction',()=>{
  for(const [start,end,expected] of [
   ['Piccadilly Circus','London Bridge',['Piccadilly','Jubilee']],
   ['Southwark','Hyde Park Corner',['Jubilee','Piccadilly']]
  ] as const){
   const trip=plan('tube',exitFor(start).exit,exitFor(end).exit)!
   expect(trip.legs.map(l=>l.mode)).toEqual(['foot','tube','tube','foot'])
   expect(trip.legs.slice(1,-1).map(l=>l.line)).toEqual(expected)
   expect(trip.steps.filter(s=>s.includes('Change at Green Park'))).toHaveLength(1)
   for(let i=1;i<trip.legs.length;i++)expect(trip.legs[i].points[0]).toEqual(trip.legs[i-1].points.at(-1))
   for(const leg of trip.legs.slice(1,-1))expect(leg.points.length).toBeGreaterThan(6)
  }
 })
 test('every playable station portal can board and each trip ends at the actual primary exit',()=>{
  expect(entrances).toHaveLength(20)
  for(const origin of entrances){
   const target=exitFor(origin.name==='Westminster'?'London Bridge':'Westminster')
   const trip=plan('tube',origin.exit,target.exit)!
   expect(trip.legs[0].points.at(-1)).toEqual(origin.exit)
   expect(trip.legs.at(-1)?.points[0]).toEqual(target.exit)
  }
 })
 test('a direct ride follows the tracks to the correct way out even for a map station pin',()=>{
  const station=places.stations.find(s=>s[2]==='Waterloo')!
  const from=exitFor('Westminster').exit,to:Point=[station[0],station[1]]
  const trip=plan('tube',from,to)!
  expect(trip.legs.map(l=>l.mode)).toEqual(['foot','tube','foot'])
  expect(trip.legs[1].line).toBe('Jubilee')
  expect(trip.legs[1].points.length).toBeGreaterThan(5)
  expect(trip.legs.at(-1)!.points.at(-1)).toEqual(exitFor('Waterloo').exit)
  expect(trip.steps).toContain('Jubilee towards London Bridge')
  expect(trip.steps).toContain('Leave at Waterloo · 1 stop')
  expect(plan('tube',from,from)).toBeUndefined()
 })
 test('closely spaced pins on the bridge avoid a trip to the end and back',()=>{
  for(const mode of ['bike','foot'] as const){
   const trip=plan(mode,[-32,-11],places.landmarks['Westminster Bridge'])!
   expect(trip.metres).toBeLessThan(15)
  }
  const east=plan('foot',[-32,-11],places.landmarks['London Eye'])!
  expect(east.steps[0]).toMatch(/^East on Westminster Bridge/)
 })
 test('the last approach to Hyde Park is walkable and joins the street leg',()=>{
  const trip=plan('car',[-32,-11],places.landmarks['Hyde Park'])!
  expect(trip.legs.map(l=>l.mode)).toEqual(['car','foot'])
  expect(trip.legs[0].points.at(-1)).toEqual(trip.legs[1].points[0])
  expect(trip.legs[1].points.at(-1)).toEqual(places.landmarks['Hyde Park'])
  expect(trip.steps.some(s=>s.includes('Continue on foot'))).toBe(true)
 })
 test('landmark routes use finite connected legs and positive travel times',()=>{
  const anchor:Point=[-32,-11]
  for(const mode of ['car','foot','bike','tube'] as Mode[]){
   for(const [name,point] of Object.entries(places.landmarks)){
    if(mode==='tube'&&distance(anchor,point)<500)continue
    const trip=plan(mode,anchor,point)
    expect(trip,mode+' to '+name).toBeDefined()
    expect(trip!.metres).toBeGreaterThan(0)
    expect(Number.isFinite(trip!.seconds)).toBe(true)
    expect(trip!.seconds).toBeGreaterThan(0)
    expect(trip!.steps.length).toBeGreaterThan(0)
    const measured=trip!.legs.reduce((total,{points})=>points.reduce((n,p,i)=>n+(i?distance(points[i-1],p):0),total),0)
    expect(trip!.metres).toBeCloseTo(measured,3)
   }
  }
 })
 test('all dock and landmark approaches are reachable both ways despite clipped one-way streets',()=>{
  for(const mode of ['car','foot','bike'] as const){
   const anchor:Point=[-32,-11]
   const samples=Object.entries(places.landmarks).concat(places.docks.map(([x,z,n]):[string,Point]=>[n,[x,z]]))
   const missing:string[]=[]
   for(const [n,p] of samples){
    for(const [a,b] of [[p,anchor],[anchor,p]]){
     const r=plan(mode,a,b)
     if(!r)missing.push(n+' '+(a===anchor?'to':'from'))
    }
   }
   expect(missing,mode).toEqual([])
  }
 },30000)
})

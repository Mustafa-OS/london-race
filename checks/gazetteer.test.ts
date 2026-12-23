import {readFileSync} from 'node:fs'
import {it,expect} from 'vitest'
import {streets,routeName,gazetteer,canRide,nextBend,along,type RailData} from '../src/game/gazetteer'
import type {Plan} from '../src/game/directions'
import {project,type Graph} from '../src/game/places'
import {layer,connectingPoint} from '../src/ui/inscriptions'
import {zoomAt} from '../src/ui/atlas'
import type {Places} from '../src/world/tiles'

const read=(name:string)=>JSON.parse(readFileSync('public/map/'+name+'.json','utf8'))
const graph=read('roads') as Graph,p=read('places') as Places,rail=read('rail') as RailData
const named=streets(graph)
const index=gazetteer(p,named,rail,{races:[['Big Ben → London Eye',[-180,-21]]],bays:[]})

it('preserves place names in print but accepts common street and saint abbreviations',()=>{
 expect(routeName('St. James’s Square')).toBe('st jamess sq')
 expect(routeName('Saint Paul’s Churchyard')).toBe('st pauls churchyard')
 expect(routeName('King & Queen Street')).toBe('king and queen st')
 expect(routeName('Charing Cross Road')).toBe('charing cross rd')
 expect(index.search('saint pauls',[0,0])[0]).toMatchObject({name:"St Paul's",kind:'Landmark'})
 expect(index.search('victoria embankment',[0,0])[0]).toMatchObject({name:'Victoria Embankment',kind:'Street'})
 expect(index.search('bike dock',[0,0])[0].kind).toBe('Bike dock')
 expect(index.search('Tower Bridge',[0,0])[0].pt).toEqual(p.landmarks['Tower Bridge'])
 expect(index.search('london eye race',[0,0])[0].kind).toBe('Race')
 expect(index.search('        ',[0,0])).toHaveLength(0)
})
it('joins only continuous named roads, preserving direction changes and forks',()=>{
 const graph:Graph={nodes:[[0,0],[2,0],[2,9],[10,9],[3,12],[17,9],[1,9]],names:['A','B'],classes:['primary'],edges:[
  [0,1,4,0,0,0,0],[2,1,4,0,0,0,0],[2,3,4,0,0,0,0],[4,2,4,0,0,0,0],[3,5,4,0,0,1,0],[6,2,4,-1,0,0,0]
 ]}
 const list=streets(graph)
 expect(list).toHaveLength(4)
 expect(list[0].path).toEqual([[0,0],[2,0],[2,9]])
 expect(along(list[0],5)).toEqual([2,3])
 expect(along(list[0],50)).toEqual([2,9])
 expect(named.filter(s=>s.rank>1).length).toBeGreaterThan(50)
})
it('binds surveyed platforms to stations on the same service and distinguishes playable lines',()=>{
 const [x,y,name]=rail.stations.find(e=>e[2]==='Westminster')!
 expect(connectingPoint([x,y],rail,name).length).toBeGreaterThan(0)
 expect(layer('Entrance')).toBe('Tube')
 expect(layer('Pier')).toBe('Vehicles')
 expect(new Set(rail.lines.map(l=>l.name)).size).toBe(11)
 expect(rail.stations.filter(e=>canRide(e[2]))).toHaveLength(7)
 expect(index.search('westminster station',[0,0])[0].hint).toContain('Jubilee')
})
it('keeps the world point underneath the pointer at any zoom, including limits',()=>{
 const w=1920,h=1080,x=482,y=945
 const v={scale:1.35,cx:-345,cz:260}
 const point=project(w,h,v.scale,v.cx,v.cz).toWorld(x,y)
 for(const factor of [.001,.87,1.5,10]){
  const z=zoomAt(v,factor,x,y,w,h)
  const [a,b]=project(w,h,z.scale,z.cx,z.cz).toMap(...point)
  expect(a).toBeCloseTo(x,8);expect(b).toBeCloseTo(y,8)
 }
})
it('guides forward on sparse street segments, past a bend and onto the last footpath',()=>{
 const trip:Plan={metres:370,seconds:40,steps:[],legs:[
  {mode:'car',points:[[0,0],[155,0],[155,0],[155,85]]},
  {mode:'foot',points:[[155,85],[25,85]]}
 ]}
 expect(nextBend([35,-2],trip)).toEqual([47,0])
 expect(nextBend([151,0],trip)).toEqual([155,8])
 expect(nextBend([110,87],trip)).toEqual([98,85])
 expect(nextBend([28,87],trip)).toEqual([25,85])
 expect(nextBend([28,87])).toBeUndefined()
})

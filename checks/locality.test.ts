import {expect,test} from 'vitest'
import {readFileSync} from 'node:fs'
import {neighbourhood,streetFinder} from '../src/game/locality'
import {sites,labels} from '../src/world/roadNames.json'
import {streetSigns} from '../src/world/stations'
test('the neighbourhood cue separates both Thames banks and the Square Mile',()=>{
 expect(neighbourhood(-228,9)).toBe('Westminster')
 expect(neighbourhood(104,-293)).toBe('South Bank')
 expect(neighbourhood(-942,-988)).toBe('West End')
 expect(neighbourhood(1557,-1493)).toBe('City of London')
 expect(neighbourhood(1503,-837)).toBe('Bankside')
 expect(neighbourhood(2420,-465)).toBe('London Bridge')
 expect(neighbourhood(3116,-898)).toBe('Tower Hill')
})
test('street names follow the surface graph and keep the current road across a junction',()=>{
 const find=streetFinder({nodes:[[-10,0],[10,0],[0,-10],[0,10]],edges:[[0,1,6,0,1,0],[2,3,6,0,1,1],[0,1,7,-1,1,2]],names:['East','North','Tunnel']})
 expect(find(0,0,0)).toBe('North')
 expect(find(0,0,Math.PI/2)).toBe('East')
 expect(find(0,0,Math.PI/4,'North')).toBe('North')
 expect(find(120,210,0)).toBe('')
})
test('plate names are mapped and sites are clear of Underground signs',()=>{
 const {names}=JSON.parse(readFileSync('public/map/roads.json','utf8'))
 expect(labels.length).toBeGreaterThan(600)
 expect(labels.every(s=>s&&names.includes(s))).toBe(true)
 expect(sites.length).toBeGreaterThan(940)
 expect(sites.every(([x,z,,i])=>labels[i]&&streetSigns.every(a=>Math.hypot(a.x-x,a.z-z)>8))).toBe(true)
})

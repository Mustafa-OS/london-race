import {expect,test} from 'vitest'
import {itineraries,minutesToSeconds,departIn} from '../src/game/transit'
test('both lines, both directions and transfer',()=>{
 expect(itineraries('Green Park').map(a=>a.stops.at(-1)).sort()).toEqual(['Hyde Park Corner','London Bridge','Piccadilly Circus'])
 expect(itineraries('London Bridge')[0].stops).toEqual(['Southwark','Waterloo','Westminster','Green Park'])
 expect(itineraries('Piccadilly Circus')[0].stops).toEqual(['Green Park','Hyde Park Corner'])
 expect(itineraries('Westminster')).toHaveLength(2)
 expect(departIn(0)).toBe(0)
 expect(departIn(1)).toBe(29)
 expect(departIn(31)).toBe(29)
 expect(minutesToSeconds(20)).toBe(8)
 expect(minutesToSeconds(4000)).toBe(25)
})

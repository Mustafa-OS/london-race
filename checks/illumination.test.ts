import {test,expect} from 'vitest'
import {lightMaps} from '../src/render/contact'

test('lighting follows the camera without stale seams and retains tiles across transfers',()=>{
 const bake=lightMaps({trees:[[0,0,2]],lamps:[[6,0,'',2]],shops:[[-6,0,'cool']]})
 const origin=bake(0,0,[{key:'0_0',data:{walls:[[[0,7],[30,7],[25,10]]],props:[['lamp',6,2,0,0,0]]}}])
 const {bytes,pixels}=origin
 const at=4*(192*384+192)
 expect(bytes[at+3]).toBeGreaterThan(110)
 expect(bytes[at+4*27+3]).toBe(0)
 expect(bytes[at-6*4+2]).toBeGreaterThan(30)
 expect(bytes[at+6*4]).toBeGreaterThan(80)
 const centre=2*(384*768+384)
 expect(pixels[centre+1]).toBeGreaterThan(180)
 expect(pixels[centre+2*(42*768+115)]).toBeGreaterThan(131)
 const shifted=bake(17,0,[{key:'0_0'}])
 expect(shifted.pixels[centre+2*(42*768+115-17*6)]).toBe(pixels[centre+2*(42*768+115)])
 const distant=bake(400,400,[])
 expect(distant.bytes.some(Boolean)).toBe(false)
 expect(distant.pixels.some(Boolean)).toBe(false)
})

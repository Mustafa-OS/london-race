import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import spec from './views.json'

test('locked player-height review positions and before frames',()=>{
 expect(createHash('sha256').update(JSON.stringify(spec)).digest('hex')).toBe('0e65b9a0e9297348bb2622426ae77c7084ccb37d785c60051530036b53d444cf')
 expect(new Set(spec.views.map(v=>v.name)).size).toBe(30)
 expect(['landmark','street','tube','vehicle','map'].map(k=>spec.views.filter(v=>v.category===k).length)).toEqual([10,12,4,2,2])
 for(const {name} of spec.views){
  const data=readFileSync('checks/review/before/'+name+'.jpg')
  expect(data.readUInt16BE()).toBe(0xffd8)
  let offset=2
  while(data.readUInt16BE(offset)!==0xffc0)offset+=2+data.readUInt16BE(offset+2)
  expect([data.readUInt16BE(offset+7),data.readUInt16BE(offset+5)]).toEqual([1920,1080])
  expect(data.readUInt16BE(data.length-2)).toBe(0xffd9)
 }
})

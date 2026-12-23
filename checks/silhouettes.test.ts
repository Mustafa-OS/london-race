import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { monument } from '../src/ui/silhouettes'

const names=Object.keys(JSON.parse(readFileSync('public/map/places.json','utf8')).landmarks)
afterEach(()=>vi.unstubAllGlobals())

// Record the vector artwork rather than snapshotting platform-specific AA.
class Path {
  constructor(readonly d:string){}
}
function recorder(){
  const strokes:string[]=[],calls:string[]=[]
  const g={
    save(){calls.push('save')},
    translate(x:number,y:number){calls.push('translate '+x+' '+y)},
    scale(x:number,y:number){calls.push('scale '+x+' '+y)},
    setLineDash(){},
    stroke({d}:Path){strokes.push(d)},
    fill({d}:Path){strokes.push(d)},
    restore(){calls.push('restore')},
  }
  return {g:g as unknown as CanvasRenderingContext2D,strokes,calls}
}

it('prints a distinct, centred engraving for every named landmark at both map scales',()=>{
  vi.stubGlobal('Path2D',Path)
  expect(names.length).toBeGreaterThanOrEqual(17)
  for(const size of [34,57]){
    const prints=new Set<string>()
    for(const name of names){
      const {g,strokes,calls}=recorder()
      monument(g,name,70,90,size)
      expect(calls).toEqual(['save',`translate ${70-size/2} ${90-size/2}`,`scale ${size/100} ${size/100}`,'restore'])
      const print=strokes.join(' ')
      expect(print,name).toMatch(/^M/)
      expect(print,name).not.toMatch(/NaN|Infinity|undefined/)
      prints.add(print)
    }
    expect(prints.size).toBe(names.length)
  }
})
it('leaves the map untouched for unknown names or zero sizes',()=>{
  vi.stubGlobal('Path2D',Path)
  const {g,strokes,calls}=recorder()
  monument(g,'Unlisted place',1,2,38)
  monument(g,'Parliament',1,2,0)
  expect(calls).toEqual([])
  expect(strokes).toEqual([])
})

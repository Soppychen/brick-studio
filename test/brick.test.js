import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Raycaster, Mesh, MeshBasicMaterial } from 'three'
import { Board, History, empty, settle, decode, replaceBrick } from '../src/world.js'
import { part, pattern, cells, presets, top, dimensions, nearestCell, library, readShape } from '../src/parts.js'
import { cottage, roujiamo } from '../src/scenes.js'
import { contours, shapeGeometry } from '../src/geometry.js'

const block=(id,x,z,y,shape=part(1),turn=0)=>({id,x,y,z,shape,turn,color:'#0477aa'})
const doc=(...bricks)=>({...empty(16),bricks})
const board=(...bricks)=>new Board(doc(...bricks))

test('one brick equals three plates and has a legal stud contact',()=>{
  const plates=[0,1,2].map(n=>block(n+1,0,0,n,part(1,1,'plate')))
  const block2=block(5,1,0,0)
  const lattice=board(...plates,block2)
  assert.equal(top(plates.at(-1)),top(block2))
  assert.equal(lattice.check(block(6,0,0,3,part(4))), '')
  assert.match(lattice.check(block(6,0,0,2)),/挡住/)
  assert.match(lattice.check(block(6,0,0,4)),/凸点/)
})
test('unoccupied cross corners and holes can accept whole bricks',()=>{
  const b=block(1,0,0,0,presets[0])
  const grid=board(b)
  assert.equal(cells(b.shape).length,5)
  for (const [x,z] of [[0,0],[0,2],[2,2],[2,0]]) assert.equal(grid.check(block(2,x,z,0)),'')
  assert.notEqual(grid.check(block(2,1,1,0)),'')
  assert.deepEqual(nearestCell(b.shape,0),[1,1])
  const ring=pattern(['111','101','111'],'环')
  assert.equal(board(block(1,2,2,0,ring)).check(block(2,3,3,0)),'')
  assert.equal(contours(ring).length,2)
})
test('custom brick contour and ray-cast match physical sockets, including holes',()=>{
  const rings=[...presets,pattern(['111','101','111'],'环'),pattern(['11111','10101','11111'],'双环')]
  for (const shape of rings) {
    const geom=shapeGeometry(shape)
    const mesh=new Mesh(geom,new MeshBasicMaterial())
    const cast=new Raycaster()
    for(let z=0;z<shape.d;z++)for(let x=0;x<shape.w;x++){
      cast.set(new Vector3(x+(1-shape.w)/2,4,z+(1-shape.d)/2),new Vector3(0,-1,0))
      assert.equal(!!cast.intersectObject(mesh).length,shape.rows[z][x]==='1',shape.name+' '+x+','+z)
    }
  }
})
test('all moulds have sound normals, finite bounds and integer footprints',()=>{
  for (const s of [...Object.values(library).flat(),...cottage().bricks.map(b=>b.shape)]) {
    const g=shapeGeometry(s)
    assert(g.boundingSphere.radius>0 && Number.isFinite(g.boundingSphere.radius))
    assert(g.attributes.normal.array.every(Number.isFinite))
    assert.deepEqual(readShape(s),s)
    for(let r=0;r<4;r++) {
      const [w,d]=dimensions(s,r)
      for(const [x,z] of cells(s,r)) assert(x>=0 && z>=0 && x<w && z<d)
    }
  }
})
test('designer trims padding, rejects empty, diagonal and disjoint drawings',()=>{
  assert.deepEqual(pattern(['0000','0110','0010','0000'],'拐角').rows,['11','01'])
  assert.throws(()=>pattern(['10','01'],'不相连'),/连/)
  assert.throws(()=>pattern(['000'],'空'),/点亮/)
  assert.throws(()=>pattern(['111','1'],'缺格'))
  assert.throws(()=>pattern(['1'.repeat(10)],'超长'))
})
test('snapping never intersects solids or silently jumps to high roofs',()=>{
  const grid=board(block(1,1,0,0))
  assert.equal(grid.snap(block(2,0,0,0,part(2))).brick.y,3)
  assert.match(board(block(1,0,0,0,part(3,1,'door'))).snap(block(2,0,0,0)).error,/挡住/)
  assert.match(grid.snap(block(3,15,15,0,part(2))).error,/边缘/)
  const flat=board(block(1,0,0,0,part(2,2,'tile')))
  assert.match(flat.snap(block(2,0,0,1)).error,/光面/)
  flat.add(block(2,2,0,0,part(1,1,'plate')))
  assert.equal(flat.check(block(3,0,0,1,part(3))),'')
})
test('corners, rotation and centring work at the edge and near obstacles',()=>{
  const g=board()
  let b=block(1,5,5,0,part(2,1))
  const start={...b}
  for (let i=0;i<4;i++) {
    const answer=g.turn(b)
    assert(!answer.error)
    b=answer.brick
  }
  assert.deepEqual(b,start)
  const outer=block(2,4,0,0,part(4,1))
  assert.match(g.turn(outer).error,/边缘/)
  const next=board(block(2,6,4,0),block(3,5,4,0))
  assert.match(next.turn(block(5,5,5,0,part(4,2))).error,/挡住/)
})
test('remaining stud joints support bridges, and unanchored stacks stay together on descent',()=>{
  const p1=block(1,1,1,0),p2=block(2,3,1,0),bridge=block(3,1,1,3,part(3)),cap=block(4,2,1,6)
  const scene=doc(p1,p2,bridge,cap)
  const first=replaceBrick(scene,1)
  assert.deepEqual(first.bricks.map(b=>b.y),[0,3,6])
  assert.deepEqual(replaceBrick(first,2).bricks.map(b=>b.y),[0,3])
  assert.equal(board(p1,p2,bridge).check(block(6,2,1,0)),'')
  assert.deepEqual(scene.bricks.map(b=>b.y),[0,0,3,6])
})
test('a pendant piece remains joined to a supported overhead beam',()=>{
  const bs=[block(1,2,3,0),block(2,2,3,3),block(3,2,3,6,part(4)),block(4,5,3,3)]
  assert.equal(settle(16,bs),bs)
  const tile=block(5,5,3,0,part(1,1,'tile'))
  assert.deepEqual(settle(16,[tile,bs[3],bs[2]]).map(b=>b.y),[0,1,4])
})
test('undo/redo preserves colour, shape, position and clears the redo branch on new edits',()=>{
  const start=doc(block(1,0,0,0))
  const h=new History(start)
  h.commit(replaceBrick(start,1))
  h.undo()
  assert.equal(h.doc,start)
  h.redo()
  assert.equal(h.doc.bricks.length,0)
  h.undo()
  h.commit({...h.doc,name:'测试'})
  assert(!h.future.length)
  h.undo()
  assert.equal(h.doc,start)
})
test('examples use only valid pieces, can be exported and reimported without moving any brick',()=>{
  for (const scene of [cottage(),roujiamo()]){
    const grid=board()
    grid.size=scene.size
    for (const b of scene.bricks) {assert.equal(grid.check(b),'');grid.add(b)}
    assert.equal(settle(scene.size,scene.bricks),scene.bricks)
    assert.deepEqual(decode(JSON.parse(JSON.stringify(scene))),scene)
    for (const b of scene.bricks) {
      const cut=replaceBrick(scene,b.id)
      const check=new Board(cut)
      assert.equal(settle(scene.size,cut.bricks),cut.bricks)
      for (const stack of check.columns.values()) {
        stack.sort((a,b)=>a.y-b.y)
        for(let i=1;i<stack.length;i++) assert(top(stack[i-1])<=stack[i].y)
      }
    }
  }
})
test('import rejects invalid coordinates, invalid shapes and overlapping solids',()=>{
  const b=block(1,0,0,0)
  for(const bad of [{x:NaN},{turn:4},{color:'not a colour'},{shape:{kind:'window',w:1,d:1}},
    {y:-2},{x:-1},{z:16},{x:1.5},{shape:{w:1,d:1,kind:'__proto__'}}]) {
    assert.throws(()=>decode(doc({...b,...bad})))
  }
  assert.throws(()=>decode(doc(b,b)))
})

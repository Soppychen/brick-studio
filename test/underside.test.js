import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { boardGeometry, sockets, shapeGeometry } from '../src/geometry.js'
import { assemble, plastic, release } from '../src/plastic.js'
import { Board, decode, settle, empty } from '../src/world.js'
import { Stage } from '../src/stage.js'
import { part, presets, height, pattern } from '../src/parts.js'

const brick=(id,shape,x,z,y)=>({id,shape,x,z,y,color:'#3080ff',turn:0})

test('underside tube and pin layout follows the socket geometry',()=>{
  assert.deepEqual(sockets(part(4,2)),{tubes:[[-1,0],[0,0],[1,0]],pins:[]})
  assert.deepEqual(sockets(part(3,1)),{tubes:[],pins:[[-.5,0],[.5,0]]})
  assert.equal(sockets(presets[0]).pins.length,4)
  assert.equal(sockets(presets[0]).tubes.length,0)
  const ring=pattern(['111','101','111'],'方环')
  assert.equal(sockets(ring).pins.length,8)
  assert.equal(sockets(ring).tubes.length,0)
})
test('upward rays enter the open bottom of a 2 x 4 and hit the moulded ring or recessed ceiling',()=>{
  const mesh=new T.Mesh(shapeGeometry(part(4,2)),new T.MeshBasicMaterial())
  function cast(x,z=0) {
    const ray=new T.Raycaster(new T.Vector3(x,-1,z),new T.Vector3(0,1,0))
    return ray.intersectObject(mesh,false)[0].point.y
  }
  assert(cast(0)>.95)
  assert(cast(.345)<.035)
  assert(cast(.5,.5)>.95)
  assert(cast(1.9)<.03)
  assert(boardGeometry(128).index.count>0)
})
test('real underside picking permits an upward attachment under a bridge',()=>{
  const doc=empty(16)
  doc.bricks=[
    brick(1,part(1,1),6,7,0),brick(2,part(1,1),6,7,3),
    brick(3,part(4,1),6,7,6),
  ]
  const board=new Board(doc)
  const world=new T.Group()
  const material=plastic()
  assemble(world,material,doc,board)
  const camera=new T.OrthographicCamera(-8,8,8,-8,.05,60)
  camera.position.set(.5,-20,-.5)
  camera.up.set(0,0,1)
  camera.lookAt(.5,0,-.5)
  camera.updateMatrixWorld()
  world.updateMatrixWorld()
  const view={
    world,doc,board,camera,solid:material,pitch:-Math.PI/2,showBelow:false,
    canvas:{getBoundingClientRect:()=>({left:0,top:0,width:800,height:800})},
    ray:new T.Raycaster(),
  }
  Stage.prototype.syncBase.call(view)
  const point=Stage.prototype.pick.call(view,400,400)
  assert.equal(view.baseVisible,false)
  assert(point.underside)
  assert.deepEqual([point.x,point.z,point.y,point.id],[8,7,6,3])
  const shape=part(1,1)
  const candidate=brick(4,shape,point.x,point.z,point.y-height(shape))
  const result=board.snap(candidate,true)
  assert.equal(result.error,'')
  assert.equal(result.brick.y,3)
  assert.equal(board.snap({...candidate,y:-3},true).error,'底部空间不足，无法扣入这块积木')
  const flat=brick(4,part(1,1,'tile'),8,7,5)
  assert.match(board.snap(flat,true).error,/凸点/)
  const all=doc.bricks.concat(candidate)
  assert.equal(settle(16,all),all)
  release(world)
  material.dispose()
})
test('smallest and largest base plates round trip without truncation',()=>{
  for (const size of [8,23,96,128]) {
    const doc=empty(size)
    doc.bricks.push(brick(1,part(1,1),size-1,size-1,0))
    assert.deepEqual(decode(doc),doc)
  }
  for(const size of [0,7,129,1000,16.1]) assert.throws(()=>decode(empty(size)))
})

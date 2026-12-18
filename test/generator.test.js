import test from 'node:test'
import assert from 'node:assert/strict'
import {Board,empty,decode,settle} from '../src/world.js'
import {cells,top,part} from '../src/parts.js'
import {Sculpture,construct} from '../src/generator/masonry.js'
import {subjects,interpret} from '../src/generator/lexicon.js'
import {fromText} from '../src/generator/text.js'
import {buildSteps,materials} from '../src/generator/plan.js'
import {booklet} from '../src/generator/booklet.js'
import {subjectMask,fromPhoto} from '../src/generator/photo.js'

function validate(doc) {
  const board=new Board(empty(doc.size))
  assert.ok(doc.bricks.length)
  const used=new Set()
  const plan=buildSteps(doc)
  for (const group of plan) {
    assert(group.bricks.length<=28)
    assert(!group.resting)
    for(const b of group.bricks){
      assert(!used.has(b.id))
      assert.equal(board.check(b),'',doc.name+' brick '+b.id)
      used.add(b.id)
      board.add(b)
    }
  }
  assert.equal(used.size,doc.bricks.length)
  assert.equal(settle(doc.size,doc.bricks),doc.bricks)
  assert.deepEqual(decode(JSON.parse(JSON.stringify(doc))),doc)
  assert.equal(materials(doc.bricks).reduce((n,m)=>n+m.n,0),doc.bricks.length)
}

test('all dimensional designs are stable, printable in order and editable after a round trip',()=>{
  for (const {id,title} of subjects) {
    assert.equal(interpret(title)[0].id,id)
    const {doc,items}=fromText(title)
    assert.deepEqual(items,[title])
    validate(doc)
  }
})

test('colour, clothing, counts and mixed scenes are applied per object',()=>{
  const {doc,items}=fromText('蓝色屋顶的房子和两棵树')
  assert.deepEqual(items,['小屋','大树','大树'])
  assert(doc.bricks.some(b=>b.color==='#287ce5'&&b.y>=15))
  validate(doc)
  const cat=interpret('请帮我搭一只戴蓝色围巾的橘猫')[0]
  assert.equal(cat.options.paint,'#ff9226')
  assert.equal(cat.options.scarf,'#287ce5')
  assert.equal(interpret('一座四层宝塔')[0].options.stories,4)
  assert.equal(interpret('一辆红色的双层巴士')[0].options.double,true)
  assert.equal(interpret('an orange cat').length,1)
  assert.equal(interpret('小猫头鹰')[0].glyph,'🦉')
  assert.deepEqual(interpret('小花猫和两只小兔子').map(o=>o.id),['cat','rabbit','rabbit'])
  assert.throws(()=>interpret('凭想象搭个未知物体'),/上传参考图/)
  assert.throws(()=>interpret('一只猫和一台未知设备'),/上传参考图/)
  assert.equal(interpret('一杯咖啡').length,1)
  assert.notDeepEqual(fromText('红色汽车').doc.bricks,fromText('蓝色汽车').doc.bricks)
  for(const input of ['一辆蓝色跑车和两棵树','火箭和宇航员','一座城堡和三朵花','一张桌子和两把椅子','五只小猫']) validate(fromText(input).doc)
  assert.throws(()=>fromText('这是不存在的造型XYZ'),/上传参考图/)
  assert.throws(()=>fromText('九台机器人'),/最多/)
  assert.throws(()=>fromText('  '),/告诉我/)
})

test('a side-only decorative voxel uses a plate tie instead of a visible support column',()=>{
  const s=new Sculpture()
  s.box(0,0,0,2,6,2,'#ffaa00')
  s.put(2,5,0,'#aaaaff')
  const doc=construct(s,'悬挑')
  assert(doc.bricks.some(b=>b.shape.kind==='plate'))
  const board=new Board(doc)
  const x=Math.floor((doc.size-3)/2)+2
  assert(board.at(x,Math.floor((doc.size-2)/2)).every(b=>b.y>=15))
  validate(doc)
})

test('detached islands receive a minimal vertical support and ties stay collision-free',()=>{
  const s=new Sculpture()
  s.put(0,0,0,'#ff0000')
  s.box(4,3,0,2,1,1,'#00ff00')
  const doc=construct(s,'支撑')
  assert.equal(doc.bricks.filter(b=>b.color==='#b6d5e6').length,3)
  validate(doc)
})

function picture(width,height,pixel) {
  const data=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) data.set(pixel(x,y),(x+y*width)*4)
  return {width,height,data}
}
const white=[255,255,255,255],red=[243,34,40,255],green=[32,203,79,255],blue=[21,64,202,255]
test('edge-connected background removal keeps enclosed highlights, alpha, and recoverable masks',()=>{
  const img=picture(12,12,(x,y)=>x<2||y<2||x>=10||y>=10||x===5&&y===5 ? white:red)
  const before=img.data.slice()
  const mask=subjectMask(img)
  assert.equal(mask.filter(Boolean).length,64)
  assert.equal(mask[5*12+5],255)
  assert.equal(subjectMask(img,'keep').filter(Boolean).length,144)
  assert.deepEqual(img.data,before)
  const transparent=picture(9,9,(x,y)=>x===4&&y===4?green:[0,0,0,0])
  assert.equal(subjectMask(transparent).filter(Boolean).length,1)
  assert.throws(()=>fromPhoto(img,{mask:new Uint8Array(144)}),/轮廓/)
})

test('quantisation keeps every sample, including the last colour partition and raster orientation',()=>{
  const img=picture(12,12,(x,y)=>y<4?green:x<6?red:blue)
  const doc=fromPhoto(img,{side:12,mode:'mosaic',mask:subjectMask(img,'keep')})
  const board=new Board(doc)
  assert.equal(board.columns.size,144)
  for(let y=0;y<12;y++) for(let x=0;x<12;x++) {
    assert.equal(board.at(x+1,y+1)[0].color,y<4?'#20cb4f':x<6?'#f32228':'#1540ca')
  }
  const flat=fromPhoto(img,{side:12,mode:'statue',depth:10})
  const thick=fromPhoto(img,{side:12,mode:'statue',depth:95})
  assert(new Board(thick).columns.size>new Board(flat).columns.size)
  for(const model of [doc,flat,thick,fromPhoto(img,{mode:'relief'})]) {
    assert(new Set(model.bricks.map(b=>b.color)).size>=3)
    validate(model)
  }
})

test('a freestanding multicolour image preserves leaf, stem, highlight and full lower silhouette',()=>{
  const img=picture(120,120,(x,y)=>{
    if(x>=59&&x<69&&y>=15&&y<40) return [119,63,27,255]
    if(x>=69&&x<96&&y>=10&&y<25) return green
    if((x-60)**2+(y-73)**2<=40**2) return (x-42)**2+(y-62)**2<=6**2?white:red
    return white
  })
  for (const side of [18,24,32]) {
    const sculpture=fromPhoto(img,{side})
    const silhouette=new Set()
    for(const b of sculpture.bricks) for(const [dx] of cells(b.shape,b.turn))
      silhouette.add([b.x+dx,Math.floor(b.y/3)].join(','))
    assert(silhouette.size>side*side*.32)
    // The boundary of the leaf is antialiased differently at each size.
    const closeToGreen=b=>b.color.slice(1).match(/../g).every((v,i)=>Math.abs(parseInt(v,16)-[32,203,79][i])<=8)
    assert(sculpture.bricks.some(closeToGreen))
    assert(sculpture.bricks.some(b=>b.color==='#f32228'))
    validate(sculpture)
  }
})

test('dense photo, detail, masking and colour range survive packing',()=>{
  const img=picture(96,72,(x,y)=>[(x*63+y*4)%256,(x*y*11)%256,(y*15+x*3)%256,255])
  for(const mode of ['statue','relief','mosaic']) {
    const doc=fromPhoto(img,{mode,side:32,depth:90,mask:subjectMask(img,'keep')})
    assert(doc.bricks.length<=4500)
    assert(new Set(doc.bricks.map(b=>b.color)).size>=8)
    validate(doc)
  }
})

test('smooth contacts never override another valid stud; underside steps are reported',()=>{
  const one=(id,x,y,shape=part(1))=>({id,shape,x,y,z:1,turn:0,color:'#777777'})
  const floor=one(1,1,0,part(1,1,'plate'))
  const smooth=one(2,2,0,part(1,1,'tile'))
  const link=one(3,1,1,part(2))
  assert(!buildSteps({...empty(),bricks:[floor,smooth,link]}).at(-1).resting)
  const doc={...empty(),bricks:[one(1,1,0),one(2,1,3),one(3,1,6,part(3)),one(4,3,3)]}
  const last=buildSteps(doc).at(-1)
  assert.equal(last.under,true)
  assert.equal(last.bricks[0].id,4)
  assert.equal(top(last.bricks[0]),6)
  validate(doc)
})

test('printable plans safely escape file and custom shape names and contain every step',()=>{
  const {doc}=fromText('火箭')
  doc.name='</title><script>oops()</script>'
  const steps=buildSteps(doc),html=booklet(doc,steps)
  assert(!html.includes('<script>'))
  assert(!html.includes('href='))
  assert(html.includes('&lt;script&gt;'))
  assert.equal(html.match(/<section>/g).length,steps.length)
})

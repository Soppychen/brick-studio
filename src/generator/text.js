import {cottage,roujiamo} from '../scenes.js'
import {empty} from '../world.js'
import {dimensions} from '../parts.js'
import {interpret} from './lexicon.js'
import {Sculpture,construct} from './masonry.js'
import {fromPhoto} from './photo.js'

function fromSymbol(subject) {
  const canvas=document.createElement('canvas')
  const size=200
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.font='152px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillText(subject.glyph,size/2,size/2)
  const image=ctx.getImageData(0,0,size,size)
  let colorful=false
  for (let i=0;i<image.data.length;i+=4) {
    const [r,g,b,a]=image.data.subarray(i,i+4)
    if(a>150 && Math.max(r,g,b)-Math.min(r,g,b)>30) {colorful=true;break}
  }
  if(!colorful) throw Error('这台设备没有对应的彩色图符，请上传参考图。')
  const doc=fromPhoto(image,{side:21,depth:56,name:subject.title})
  if(subject.options.paint) {
    for(const b of doc.bricks) {
      const rgb=b.color.slice(1).match(/../g).map(x=>parseInt(x,16))
      if(Math.max(...rgb)-Math.min(...rgb)>70) b.color=subject.options.paint
    }
  }
  return doc
}

function makeItem(subject) {
  const {id,options,make,title,category}=subject
  if(id==='glyph') return fromSymbol(subject)
  if(id==='house') {
    const doc=cottage()
    for(const b of doc.bricks) {
      if(['#f13028','#ff3b2d'].includes(b.color)) b.color=options.roof||options.trim||b.color
      if(['#ffbf25','#ffce38'].includes(b.color)) b.color=options.paint||b.color
    }
    return doc
  }
  if(id==='roujiamo') return roujiamo()
  const sculpture=new Sculpture()
  make(sculpture,id,options)
  const floor=['sail','boat','whale','bridge','fish','shark','lighthouse'].includes(id) ? '#67c5f1' :
    category==='交通'?'#9bb3cc':category==='花园'||category==='建筑'?'#8ed273':
      category==='美食'?'#83d5e6':'#96dad0'
  return construct(sculpture,title,{floor})
}

function packed(doc) {
  let x0=doc.size,z0=doc.size,x1=0,z1=0
  for(const b of doc.bricks) {
    const [w,d]=dimensions(b.shape,b.turn)
    x0=Math.min(x0,b.x); x1=Math.max(x1,b.x+w)
    z0=Math.min(z0,b.z); z1=Math.max(z1,b.z+d)
  }
  return {bricks:doc.bricks,x0,z0,w:x1-x0,d:z1-z0}
}

function compose(items,name) {
  if(items.length===1) return {...items[0],name}
  const rows=[items.slice(0,3).map(packed)]
  if(items.length>3) rows.push(items.slice(3).map(packed))
  const gap=2
  const length=row=>row.reduce((v,item)=>v+item.w+gap,-gap)
  const width=row=>Math.max(...row.map(item=>item.d))
  const depth=rows.reduce((v,row)=>v+width(row)+gap,-gap)
  const size=4+Math.max(depth,...rows.map(length))
  if(size>128 || items.reduce((n,o)=>n+o.bricks.length,0)>4500)
    throw Error('组合太大，请减少物品数量。')
  const doc=empty(size,items[0].color,name)
  let z=Math.floor((size-depth)/2)
  for(const row of rows) {
    let x=Math.floor((size-length(row))/2)
    for(const item of row) {
      const off=z+Math.floor((width(row)-item.d)/2)
      for(const b of item.bricks) doc.bricks.push({...b,id:doc.bricks.length+1,
        x:b.x-item.x0+x,z:b.z-item.z0+off})
      x+=item.w+gap
    }
    z+=width(row)+gap
  }
  return doc
}

export function fromText(text) {
  const items=interpret(text)
  const models=items.map(makeItem)
  const name=text.trim().replace(/^(?:我想要?|请|能不能|可以|帮我|帮忙|设计|搭建|搭出|搭|拼|做|制作|一个|一只|一座|一辆|一台|一架|一艘|一棵|一把|一朵|一份|一头|一条|\s)+/,'')
  const doc=compose(models,(name||items[0].title).slice(0,24))
  const glyph=items.some(o=>o.glyph)
  return {doc,items:items.map(o=>o.title),glyph}
}

import { part, library, cells, height, hex } from '../parts.js'
import { empty, Board } from '../world.js'
import { buildSteps } from './plan.js'

// Sculpt in stud coordinates, then split the solid into reusable parts. A
// layer is a standard brick high, or one plate for a horizontal relief.
export class Sculpture {
  points = new Map()
  put(x,y,z,color) {
    const k = x+','+y+','+z
    if (!color) this.points.delete(k)
    else this.points.set(k,{x,y,z,color})
  }
  box(x,y,z,w,h,d,color) {
    for (let j=0; j<h; j++) for (let k=0; k<d; k++) for (let i=0; i<w; i++)
      this.put(x+i,y+j,z+k,color)
  }
  oval(cx,cy,cz,rx,ry,rz,color,power=2) {
    for (let y=Math.ceil(cy-ry); y<=cy+ry; y++) {
      for (let z=Math.ceil(cz-rz); z<=cz+rz; z++) {
        const rest = 1 - Math.abs((y-cy)/ry)**power - Math.abs((z-cz)/rz)**power
        if (rest<0) continue
        const dx = rx * rest**(1/power)
        for (let x=Math.ceil(cx-dx); x<=cx+dx; x++) this.put(x,y,z,color)
      }
    }
  }
  bounds() {
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for (const {x,y,z} of this.points.values()) {
      x0=Math.min(x,x0); x1=Math.max(x,x1)
      y0=Math.min(y,y0); y1=Math.max(y,y1)
      z0=Math.min(z,z0); z1=Math.max(z,z1)
    }
    return {x0,y0,z0,w:x1-x0+1,h:y1-y0+1,d:z1-z0+1}
  }
}

const rectangles = library.basic.flatMap(({w,d})=> w===d ? [[w,d]] : [[w,d],[d,w]])
function piece(doc,x,y,z,w,d,color,kind) {
  const shape=part(Math.max(w,d),Math.min(w,d),kind)
  const b={id:doc.bricks.length+1,x,y,z,shape,turn:w<d?1:0,color}
  doc.bricks.push(b)
  return b
}

// Offset the direction of the bond on alternating courses. Give a brick
// spanning an overhang priority over simply filling the largest rectangle.
function tile(doc,layer,below,above,y,kind) {
  const n=doc.size
  const used=new Set()
  const reverse = y%2 ? -1 : 1
  const rise=height(part(1,1,kind))
  const order=[...layer.keys()].sort((a,b)=>(a-b)*reverse)
  for (const start of order) {
    if (used.has(start)) continue
    const x=start%n, z=Math.floor(start/n), color=layer.get(start)
    let score=-Infinity, best
    for (const [w,d] of rectangles) {
      const left=x-(reverse<0?w-1:0), back=z-(reverse<0?d-1:0)
      if (left<0 || back<0 || left+w>n || back+d>n) continue
      let valid=true, anchored=0, hanging=0
      for (let j=0;valid && j<d;j++) for (let i=0;i<w;i++) {
        const k=left+i+(back+j)*n
        if (used.has(k) || layer.get(k)!==color) {valid=false;break}
        if (!y || below?.has(k)) anchored++
        if (above?.has(k)) hanging++
      }
      if (!valid) continue
      const rank=(anchored ? 35 : hanging ? 17 : 0)+w*d+(anchored?w*d-anchored:0)*.65+
        (y%2 ? d>w : w>d)*.1
      if (rank>score) {score=rank;best=[left,back,w,d]}
    }
    const [left,back,w,d]=best
    piece(doc,left,y*rise,back,w,d,color,kind)
    for(let j=0;j<d;j++) for(let i=0;i<w;i++) used.add(left+i+(back+j)*n)
  }
}

// If a sculpture only touches sideways, split the two adjacent bricks
// into three courses of plates. A 1x2 tie in the middle course locks them
// together. The two outer plates preserve every original vertical contact.
function tiePlates(doc,links) {
  if (!links.length) return
  const touched=new Set(),seams=new Set()
  for (const {a,b,p,q} of links) {
    touched.add(a); touched.add(b)
    seams.add(p); seams.add(q)
  }
  const original=doc.bricks
  doc.bricks=[]
  for (const b of original) {
    if (!touched.has(b)) {
      doc.bricks.push({...b,id:doc.bricks.length+1})
      continue
    }
    const {w,d}=b.shape
    for (const dy of [0,2]) doc.bricks.push({...b,id:doc.bricks.length+1,
      y:b.y+dy,shape:part(w,d,'plate')})
    for (const [u,v] of cells(b.shape,b.turn)) {
      const x=b.x+u,z=b.z+v
      if (!seams.has(x+doc.size*(z+doc.size*b.y))) piece(doc,x,b.y+1,z,1,1,b.color,'plate')
    }
  }
  for(const {a,b,p,q,color} of links) {
    const x=p%doc.size, z=Math.floor(p/doc.size)%doc.size
    piece(doc,x,b.y+1,z,q-p===1?2:1,q-p===1?1:2,color||a.color,'plate')
  }
}

// Vertical joints first, then invisible ties, then the shortest pillars
// for disconnected details that have no neighbour at all.
function support(doc,kind) {
  const step=height(part(1,1,kind))
  const last=new Map(), edges=[]
  const parent=Array.from({length:doc.bricks.length+1},(_,i)=>i)
  function root(id) {
    while (parent[id]!==id) {
      parent[id]=parent[parent[id]]
      id=parent[id]
    }
    return id
  }
  function join(a,b) {
    a=root(a); b=root(b)
    if (a===b) return false
    parent[b]=a
    return true
  }
  for(const b of doc.bricks) {
    for(const [u,v] of cells(b.shape,b.turn)) {
      const x=b.x+u, z=b.z+v, index=x+z*doc.size
      const lower=last.get(index)
      const y=lower ? lower.y+step : 0
      const id=lower?.id ?? 0
      if (b.y===y) join(id,b.id)
      else edges.push({x,y,z,gap:b.y-y,id,b})
      last.set(index,b)
    }
  }
  const ties=[]
  if (kind==='brick') {
    const n=doc.size, volume=new Map(), candidates=[], used=new Set()
    for (const b of doc.bricks) for (const [u,v] of cells(b.shape,b.turn))
      volume.set(b.x+u+n*(b.z+v+n*b.y),b)
    const visibility=p=>[1,-1,n,-n].reduce((c,dk)=>c+(!volume.has(p+dk)?(dk===n?3:1):0),0)
    for (const [p,a] of volume) for (const q of [p+1,p+n]) {
      const b=volume.get(q)
      if (!b || root(a.id)===root(b.id)) continue
      const left=visibility(p),right=visibility(q)
      const score=(a.color===b.color?0:5+Math.min(left,right))+
        (a.shape.w*a.shape.d+b.shape.w*b.shape.d)/50
      candidates.push({a,b,p,q,score,color:left>=right?a.color:b.color})
    }
    for(const link of candidates.sort((a,b)=>a.score-b.score)) {
      const {a,b,p,q}=link
      if (used.has(p)||used.has(q)||!join(a.id,b.id)) continue
      used.add(p); used.add(q)
      ties.push(link)
    }
  }
  const center=doc.size/2-.5
  const central=p=>Math.abs(p.z-center)+.2*Math.abs(p.x-center)
  edges.sort((a,b)=>a.gap-b.gap || central(a)-central(b))
  for(const edge of edges) {
    const {x,y,z,gap,id,b}=edge
    if (!join(id,b.id)) continue
    for (let i=0;i<gap;i+=step)
      piece(doc,x,y+i,z,1,1,gap===step ? b.color : '#b6d5e6',kind)
  }
  tiePlates(doc,ties)
}

export function construct(sculpture,name,{kind='brick',floor='#89dabb',margin=2}={}) {
  const {x0,y0,z0,w,h,d}=sculpture.bounds()
  const n=Math.max(8,w+margin*2,d+margin*2)
  if (!sculpture.points.size) throw Error('没有找到物品轮廓，请换张图或保留背景。')
  if (n>128 || h>96 || sculpture.points.size>65000) throw Error('模型太大，请降低精细度或减少物品数量。')
  const doc=empty(n,floor,name.trim().slice(0,24))
  const layers=Array.from({length:h},()=>new Map())
  for (const {x,y,z,color} of sculpture.points.values()) {
    const k=x-x0+Math.floor((n-w)/2)+(z-z0+Math.floor((n-d)/2))*n
    if (!hex(color) || !Number.isInteger(k)) throw Error('模型坐标或颜色有误')
    layers[y-y0].set(k,color)
  }
  layers.forEach((layer,y)=>tile(doc,layer,layers[y-1],layers[y+1],y,kind))
  support(doc,kind)
  if (doc.bricks.length>4500) throw Error('所需零件太多，试试更低的精细度或更简单的背景。')
  const board=new Board(empty(doc.size))
  doc.bricks=buildSteps(doc).flatMap(step=>step.bricks).map((b,i)=>{
    const placed={...b,id:i+1}
    const error=board.check(placed)
    if (error) throw Error('拼搭检查未通过，'+error)
    board.add(placed)
    return placed
  })
  return doc
}

import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { UNIT, cells, height, shapeKey, hasStuds } from './parts.js'

const hardware = new Map()
const ivory = '#fffdf7', glass = '#55caff', brass = '#ffcb23'
const gap = 0.026
const bevel = 0.058

// Boundary edges of an orthogonal polyomino. Keep inner contours as holes.
// An ambiguous vertex is followed around the solid on the right.
export function contours(s) {
  const edges = new Map()
  const here = (x,z) => s.rows[z]?.[x] === '1'
  function edge(x,z,dir) {
    const k = z * 16 + x
    if (!edges.has(k)) edges.set(k,new Set())
    edges.get(k).add(dir)
  }
  for (const [x,z] of cells(s)) {
    if (!here(x,z-1)) edge(x,z,0)
    if (!here(x+1,z)) edge(x+1,z,1)
    if (!here(x,z+1)) edge(x+1,z+1,2)
    if (!here(x-1,z)) edge(x,z+1,3)
  }
  const delta = [1,16,-1,-16]
  const paths = []
  while (edges.size) {
    const start = edges.keys().next().value
    let k = start, dir = edges.get(k).values().next().value
    const path = []
    do {
      const choices = edges.get(k)
      const next = [(dir+1)%4,dir,(dir+3)%4].find(d => choices.has(d))
      path.push([k%16, Math.floor(k/16),next])
      choices.delete(next)
      if (!choices.size) edges.delete(k)
      dir = next
      k += delta[dir]
    } while (k !== start)
    paths.push(path.filter((v,i) => v[2] !== path[(i+path.length-1)%path.length][2]))
  }
  return paths
}

function outlineSolid(s, h) {
  const paths = contours(s)
  const inset = bevel + gap/2
  const normal = [[0,1],[-1,0],[0,-1],[1,0]]
  const loops = paths.map(path => path.map(([x,z,d],i) => {
    const a = normal[path[(i+path.length-1)%path.length][2]], b = normal[d]
    return new T.Vector2(x-s.w/2+(a[0]+b[0])*inset, s.d/2-z-(a[1]+b[1])*inset)
  }))
  const shape = new T.Shape(loops[0])
  shape.holes = loops.slice(1).map(loop => new T.Path(loop))
  const geometry = new T.ExtrudeGeometry(shape,{
    steps:1, depth:h-2*bevel, bevelSegments:3,
    bevelEnabled:true, bevelThickness:bevel, bevelSize:bevel, curveSegments:4,
  })
  geometry.rotateX(-Math.PI/2).translate(0,bevel,0)
  // Smooth the shallow chamfers, keeping perpendicular side walls separate.
  return toCreasedNormals(geometry,Math.PI/4)
}

// Retain the bevel of the exterior and replace its flat underside with a
// thin rim, inner walls and a recessed ceiling. The direction of each loop
// also defines the inward normal for walls around holes.
function shell(g, s, h, b=bevel, clearance=gap/2) {
  const boundary = s.rows ? contours(s) : [[[0,0,0],[s.w,0,1],[s.w,s.d,2],[0,s.d,3]]]
  const outer = finish(g,null,true)
  const indices=[], positions=outer.attributes.position
  const index = outer.index.array
  for (let i=0; i<index.length; i+=3) {
    if (Math.max(positions.getY(index[i]),positions.getY(index[i+1]),positions.getY(index[i+2])) > .00001) {
      indices.push(index[i],index[i+1],index[i+2])
    }
  }
  outer.setIndex(indices)
  const insideHeight=h-.135
  const normal=[[0,1],[-1,0],[0,-1],[1,0]]
  const walls=[], rim=[]
  function inset(path,amount) {
    return path.map(([x,z,k],i)=>{
      const prev=path[(i+path.length-1)%path.length][2]
      return [x-s.w/2+(normal[k][0]+normal[prev][0])*amount,
              z-s.d/2+(normal[k][1]+normal[prev][1])*amount]
    })
  }
  function quad(out,a,b,c,d) {
    out.push(...a,...b,...c,...a,...c,...d)
  }
  const at=(v,y)=>[v[0],y,v[1]]
  const holes=boundary.map(path=>{
    const outside=inset(path,b+clearance)
    const inside=inset(path,.176)
    for (let i=0; i<path.length; i++) {
      const j=(i+1)%path.length
      const a=inside[i], c=inside[j]
      quad(rim,at(outside[i],0),at(outside[j],0),at(c,0),at(a,0))
      quad(walls,at(a,0),at(c,0),at(c,insideHeight),at(a,insideHeight))
    }
    return inside.map(([x,z])=>new T.Vector2(x,z))
  })
  function surface(p) {
    const m=new T.BufferGeometry()
    m.setAttribute('position',new T.Float32BufferAttribute(p,3))
    m.computeVertexNormals()
    return m
  }
  const roof=new T.Shape(holes[0])
  for (const loop of holes.slice(1)) roof.holes.push(new T.Path(loop))
  const ceiling=new T.ShapeGeometry(roof).rotateX(Math.PI/2).translate(0,insideHeight,0)
  return [
    outer, finish(surface(rim)), shadeInside(surface(walls),.79), shadeInside(ceiling,.62),
  ]
}

function shadeInside(g,value) {
  const mesh=finish(g)
  const color=mesh.attributes.color
  for(let i=0;i<color.count;i++) color.setXYZ(i,value,value,value)
  return mesh
}

// Tube centres sit between four studs. Thin 1-wide arms instead grip the
// studs with a smaller post midway between each pair.
export function sockets(s) {
  const footprint=cells(s)
  const occupied=new Set(footprint.map(([x,z])=>x+z*256))
  const tubes=[], pins=[]
  const has=(x,z)=>occupied.has(x+256*z)
  const full=(x,z)=>has(x,z) && has(x+1,z) && has(x,z+1) && has(x+1,z+1)
  for (const [x,z] of footprint) {
    const a=x+(1-s.w)/2, c=z+(1-s.d)/2
    if (full(x,z)) tubes.push([a+.5,c+.5])
    if (has(x+1,z) && !full(x,z) && !full(x,z-1)) pins.push([a+.5,c])
    if (has(x,z+1) && !full(x,z) && !full(x-1,z)) pins.push([a,c+.5])
  }
  return {tubes,pins}
}

function tube(h,segments=22) {
  const profile=[[.287,h],[.287,.036],[.303,.012],[.384,.012],[.404,.035],[.404,h]]
  const m=finish(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments))
  const p=m.attributes.position
  for(let i=0;i<p.count;i++) {
    const v=p.getY(i)>.08?.58:Math.hypot(p.getX(i),p.getZ(i))<.30?.68:1
    m.attributes.color.setXYZ(i,v,v,v)
  }
  return m
}

export function baseTubeGeometry(coarse=false) {
  return tube(.51,coarse?10:18)
}
function lathe(r,h,b,segments=32,upper=r) {
  const rings = [[0,0], [r-b,0], [r-b*0.29,b*0.29], [r,b],
    [upper,h-b], [upper-b*0.29,h-b*0.29], [upper-b,h], [0,h]]
  return new T.LatheGeometry(rings.map(([x,y]) => new T.Vector2(x,y)), segments)
}

// Vertex colour holds the moulded trim. Its fourth channel controls which
// regions accept the user's paint and which keep their original material.
function finish(g, trim, studTop = false) {
  g.deleteAttribute('uv')
  g.clearGroups()
  const pos = g.attributes.position
  const color = new T.Color(trim || '#ffffff')
  const data = new Float32Array(pos.count*4)
  for (let i=0; i<pos.count; i++) {
    data.set([color.r,color.g,color.b, trim ? 1 : studTop ? -1 : 0],i*4)
  }
  g.setAttribute('color',new T.BufferAttribute(data,4))
  return g.index ? g : mergeVertices(g)
}
function rounded(w,h,d,b = bevel) {
  return new RoundedBoxGeometry(w,h,d,2,Math.min(b,w/2.1,h/2.1,d/2.1))
}
export function boardGeometry(size) {
  const h=.62
  const base=rounded(size-.02,h,size-.02,.126).translate(0,h/2,0)
  const pieces=shell(base,{w:size,d:size},h,.126,.01)
  return mergeGeometries(pieces,false).translate(0,-h,0)
}
export function studGeometry(coarse=false) {
  const g = coarse ? finish(new T.LatheGeometry([
    new T.Vector2(.3,0),new T.Vector2(.3,.186),new T.Vector2(.28,.21),new T.Vector2(0,.21),
  ],12)) : finish(lathe(0.301,0.21,0.032,24))
  const pos = g.attributes.position
  for (let i=0; i<pos.count; i++) {
    const value = Math.min(1,0.73+pos.getY(i)*1.9)
    g.attributes.color.setXYZ(i,value,value,value)
  }
  return g
}

export function shapeGeometry(s) {
  const key = shapeKey(s)
  if (hardware.has(key)) return hardware.get(key)
  const h = height(s)*UNIT - 0.012, w = s.w-gap, d = s.d-gap
  const bits = []
  function add(g, trim, top) { bits.push(finish(g,trim,top)) }
  function box(x,y,z,dx,dy,dz,c,rad=0.03,top=false) {
    add(rounded(dx,dy,dz,rad).translate(x,y,z),c,top)
  }
  function panel(x, y, z, dx, dy, c) {
    box(x,y,z,dx,dy,0.15,c,0.035)
    const g = new T.BufferGeometry()
    const x0 = x - dx*0.48, y0 = y + dy*0.48, f = z+0.078
    g.setAttribute('position', new T.Float32BufferAttribute([
      x0,y0-dy*0.6,f, x0+dx*0.65,y0,f, x0,y0,f,
      x0,y0-dy*0.85,f, x0+dx*0.93,y0,f, x0+dx*0.76,y0,f,
      x0,y0-dy*0.85,f, x0+dx*0.76,y0,f, x0,y0-dy*0.7,f,
    ],3))
    g.computeVertexNormals()
    add(g, c ? '#b2edff' : '#a0eaff')
  }
  switch(s.kind) {
    case 'disc': case 'round': case 'coin': case 'cone':
      add(lathe(w/2,h,0.04,40,s.kind === 'cone' ? 0.31 : w/2),null,hasStuds(s))
      break
    case 'flower': {
      add(lathe(0.34,0.41,0.026,18),'#279a3f')
      for (let j=0; j<5; ++j) {
        const t = j*Math.PI*0.4
        add(lathe(0.213,0.26,0.066,16).translate(Math.cos(t)*0.285,0.41,Math.sin(t)*0.285))
      }
      add(lathe(0.19,0.16,0.04,18).translate(0,0.63,0),'#ffcf29')
      break
    }
    case 'window': case 'door': {
      const isDoor = s.kind === 'door'
      const thickness = isDoor ? 0.22 : 0.24
      box(0,h-0.14,0,w,0.28,d,ivory,0.036,true)
      box(0,0.14,0,w,0.28,d+(isDoor?0:0.36),ivory)
      for (const side of [-1,1]) box(side*(w/2-thickness/2),h/2,0,thickness,h-0.49,d,ivory)
      if (isDoor) {
        box(0,h/2,-0.035,w-0.4,h-0.45,0.73)
        box(0,h-1.47,0.34,1.92,1.77,0.11,ivory)
        panel(0,h-1.47,0.363,1.65,1.5,glass)
        box(0,h-1.47,0.477,0.12,1.58,0.085,ivory)
        for (const x of [-0.47,0.47]) box(x,1.13,0.339,0.77,1.18,0.095,null,0.042)
        add(new T.SphereGeometry(0.192,20,14).translate(0.91,2.15,0.485),brass)
      } else {
        panel(0,h/2,0.125,w-0.4,h-0.46)
        box(0,h/2,0.31,0.155,h-0.44,0.2,ivory)
        box(0,h/2,0.31,w-0.42,0.16,0.2,ivory)
      }
      break
    }
    case 'port':
      box(0,h/2,0,w,h,d,null,bevel,true)
      add(lathe(0.76,0.07,0.015,40).rotateX(Math.PI/2).translate(0,h/2,0.48),glass)
      add(new T.TorusGeometry(0.787,0.134,12,48).translate(0,h/2,0.57),ivory)
      box(0,h/2,0.61,1.48,0.12,0.1,ivory)
      box(0,h/2,0.61,0.12,1.48,0.1,ivory)
      break
    default: {
      const body=s.rows ? outlineSolid(s,h) : rounded(w,h,d).translate(0,h/2,0)
      const pieces=shell(body,s,h)
      if (!hasStuds(s)) {
        const colors=pieces[0].attributes.color
        for (let i=0;i<colors.count;i++) colors.setW(i,0)
      }
      bits.push(...pieces)
      const {tubes,pins}=sockets(s)
      const socket=tubes.length?tube(h-.13):null
      const pin=pins.length?finish(lathe(.18,h-.15,.02,14)):null
      for (const [x,z] of tubes) bits.push(socket.clone().translate(x,0,z))
      for (const [x,z] of pins) bits.push(pin.clone().translate(x,.018,z))
      break
    }
  }
  const merged = bits.length > 1 ? mergeGeometries(bits,false) : bits[0]
  merged.computeBoundingBox()
  merged.computeBoundingSphere()
  hardware.set(key,merged)
  return merged
}

export function trimGeometryCache(active) {
  if (hardware.size <= 120) return
  for (const [key,g] of hardware) {
    if (active.has(key)) continue
    hardware.delete(key)
    g.dispose()
  }
}

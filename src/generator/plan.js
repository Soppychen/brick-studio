import { cells, dimensions, hasStuds, top, shapeKey, describe, types } from '../parts.js'

// Only a stud contact is a connection. Some decorations must be attached
// from underneath a bridge, so merely sorting by elevation is insufficient.
export function buildSteps(doc) {
  const tops = new Map(), bottoms = new Map(), ready = new Map()
  const pending = new Set(doc.bricks)
  const contacts = new Map()
  const rank=(u,r)=>r?2:u?1:0
  function enqueue(b, under = false, resting = false) {
    if (!pending.has(b)) return
    const previous = ready.get(b)
    if (!previous || rank(under,resting)<rank(previous.under,previous.resting)) ready.set(b, {under, resting})
  }
  for (const b of doc.bricks) {
    if (!b.y) enqueue(b)
    contacts.set(b, [])
    for (const [dx,dz] of cells(b.shape,b.turn)) {
      const at = b.x + dx + (b.z + dz) * doc.size
      const bottom = at + b.y * doc.size ** 2
      const lid = at + top(b) * doc.size ** 2
      tops.set(lid,b)
      bottoms.set(bottom,b)
    }
  }
  for (const [key, lower] of tops) {
    const upper = bottoms.get(key)
    if (!upper) continue
    const smooth = !hasStuds(lower.shape)
    contacts.get(lower).push([upper,false,smooth])
    if (!smooth) contacts.get(upper).push([lower,true,false])
  }
  const steps = []
  while (pending.size) {
    let rank = Infinity, group = []
    for (const [b, state] of ready) {
      const priority = (state.resting ? 1e8 : 0) + b.y * 2 + Number(state.under)
      if (priority < rank) { rank = priority; group = [] }
      if (priority === rank) group.push(b)
    }
    if (!group.length) throw Error('有积木悬空，请先添加支撑。')
    group.sort((a,b)=>a.z - b.z || a.x - b.x)
    const { under, resting } = ready.get(group[0])
    // A dense photo may contain hundreds of bricks on the same level.
    for (let start=0; start<group.length; start+=28) {
      steps.push({ y:group[0].y, under, resting, bricks:group.slice(start,start+28) })
    }
    for (const b of group) {
      pending.delete(b)
      ready.delete(b)
      for (const args of contacts.get(b)) enqueue(...args)
    }
  }
  return steps
}

export function materials(bricks) {
  const rows = new Map()
  for (const {shape:s,color} of bricks) {
    const [w,d] = dimensions(s,s.w>s.d ? 1 : 0)
    const key = (s.rows ? shapeKey(s) : [s.kind,w,d].join(':')) + color.toLowerCase()
    const name = s.rows ? describe(s) : w+' × '+d+' '+types[s.kind][0]
    if (!rows.has(key)) rows.set(key,{shape:s,color,name,n:0})
    rows.get(key).n++
  }
  return [...rows.values()].sort((a,b)=>b.n-a.n || a.name.localeCompare(b.name))
}

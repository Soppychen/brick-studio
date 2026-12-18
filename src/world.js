import { cells, dimensions, hasStuds, height, hex, readShape, top, boards } from './parts.js'

export function empty(size = 24, color = boards[0][1], name = '我的作品') {
  return { name, size, color, bricks: [] }
}
const outside = '超出底板边缘了'
const conflict = '这里被挡住了，试着换个位置或旋转积木'
const unsupported = '至少要扣住一个凸点'
const smooth = '光面上没有凸点，请对准有凸点的地方'

// Each column stores whole bricks, not a solid height field. Bridges can have
// clear space underneath them, and hollow custom outlines keep their holes.
export class Board {
  constructor(doc, omitId) {
    this.size = doc.size
    this.columns = new Map()
    this.bricks = new Map()
    this.maxY = 0
    for (const brick of doc.bricks) {
      if (brick.id !== omitId) this.add(brick)
    }
  }
  at(x, z) { return this.columns.get(x + this.size * z) || [] }
  add(b) {
    this.bricks.set(b.id, b)
    this.maxY = Math.max(this.maxY, top(b))
    for (const [u, v] of cells(b.shape,b.turn)) {
      const k = b.x + u + (b.z + v) * this.size
      const column = this.columns.get(k)
      if (column) column.push(b)
      else this.columns.set(k, [b])
    }
  }
  contains(b) {
    const [w, d] = dimensions(b.shape, b.turn)
    return b.x >= 0 && b.z >= 0 && b.x + w <= this.size && b.z + d <= this.size
  }
  check(b, needSupport = true) {
    if (!this.contains(b)) return outside
    if (b.y<0) return '底部空间不足，无法扣入这块积木'
    let stud = b.y === 0, flat = false
    for (const [u, v] of cells(b.shape,b.turn)) {
      for (const other of this.at(b.x + u, b.z + v)) {
        if (b.y < top(other) && top(b) > other.y) return conflict
        if (top(b)===other.y && hasStuds(b.shape)) stud=true
        if (b.y === top(other)) {
          if (hasStuds(other.shape)) stud = true
          else flat = true
        }
      }
    }
    if (needSupport && !stud) return flat ? smooth : unsupported
    return ''
  }
  // Snap up one nearby step if the edge of the part catches a stud.
  // Do not jump from the ground to a roof above the cursor.
  snap(piece, fromBelow=false) {
    const b = { ...piece }
    if (!fromBelow && this.contains(b)) {
      for (const [u,v] of cells(b.shape,b.turn)) {
        for (const under of this.at(b.x + u, b.z + v)) {
          if (top(under) > b.y && top(under) <= piece.y + 3 && under.y < top(b)) b.y = top(under)
        }
      }
    }
    return { brick: b, error: this.check(b) }
  }
  turn(b) {
    const turn = (b.turn + 1) % 4
    const [w,d] = dimensions(b.shape,b.turn)
    const dx = (w - d) / 2
    // A half-stud tie is resolved in opposite directions on alternate turns.
    const round = b.turn % 2 ? Math.ceil : Math.floor
    const offsets = [...new Set([round(dx), Math.floor(dx), Math.ceil(dx)])]
    let error
    for (const sx of offsets) {
      for (const sz of offsets) {
        const brick = { ...b, x: b.x + sx, z: b.z - sz, turn }
        const reason = this.check(brick)
        if (!reason) return { brick, error: '' }
        error ??= reason
      }
    }
    return { brick: b, error }
  }
}

// Union vertical contacts in both directions. A cantilever joined to a
// supported roof remains attached. A disconnected stack drops as one piece.
export function settle(size, previous) {
  let bricks = previous
  for (;;) {
    const board = new Board({ size, bricks })
    const parent = new Map()
    function root(id) {
      let r = id
      while (parent.has(r)) r = parent.get(r)
      while (parent.has(id)) {
        const next = parent.get(id)
        parent.set(id, r)
        id = next
      }
      return r
    }
    function join(a, b) {
      const p = root(a), q = root(b)
      if (p !== q) parent.set(Math.max(p,q), Math.min(p,q))
    }
    for (const stack of board.columns.values()) {
      stack.sort((a,b) => a.y - b.y)
      if (stack[0].y === 0) join(0, stack[0].id)
      for (let i = 1; i < stack.length; i++) {
        const lower = stack[i - 1], upper = stack[i]
        if (top(lower) === upper.y && hasStuds(lower.shape)) join(lower.id, upper.id)
      }
    }
    if (bricks.every(b => root(b.id) === 0)) return bricks
    // A loose part resting on a smooth tile is supported by gravity only.
    const resting = new Set([0])
    const gaps = []
    for (const stack of board.columns.values()) {
      let last = 0, y = 0
      for (const b of stack) {
        const id = root(b.id)
        if (id !== last) gaps.push([id, last, b.y - y])
        y = top(b)
        last = id
      }
    }
    let changed = true
    while (changed) {
      changed = false
      for (const [id, below, gap] of gaps) {
        if (!gap && resting.has(below) && !resting.has(id)) {
          resting.add(id)
          changed = true
        }
      }
    }
    let step = Infinity
    for (const [id, below, gap] of gaps) {
      if (resting.has(below) && !resting.has(id)) step = Math.min(step, gap)
    }
    if (!Number.isFinite(step) || step <= 0) return bricks
    bricks = bricks.map(b => resting.has(root(b.id)) ? b : { ...b, y: b.y - step })
  }
}
export function replaceBrick(doc, id, replacement) {
  const bricks = replacement
    ? doc.bricks.map(b => b.id === id ? replacement : b)
    : doc.bricks.filter(b => b.id !== id)
  return { ...doc, bricks: settle(doc.size, bricks) }
}
export class History {
  constructor(doc) {
    this.doc = doc
    this.past = []
    this.future = []
  }
  commit(next) {
    if (next === this.doc) return
    this.past.push(this.doc)
    if (this.past.length > 160) this.past.shift()
    this.doc = next
    this.future.length = 0
  }
  undo() { this.travel(this.past, this.future) }
  redo() { this.travel(this.future, this.past) }
  travel(from, to) {
    if (!from.length) return
    to.push(this.doc)
    this.doc = from.pop()
  }
}
export function decode(doc) {
  if (!doc || !Array.isArray(doc.bricks) || !Number.isInteger(doc.size) || doc.size < 8 || doc.size > 128 ||
      !hex(doc.color) || doc.bricks.length > 50000) throw Error('无效的积木工坊作品')
  const safe = empty(doc.size, doc.color, String(doc.name || '新作品').trim().slice(0,24) || '新作品')
  const board = new Board(safe)
  for (const rec of doc.bricks) {
    if (![rec.x,rec.z,rec.y,rec.turn].every(Number.isSafeInteger) || rec.y < 0 || rec.y > 100000 ||
        rec.turn < 0 || rec.turn > 3 || !hex(rec.color)) throw Error('文件中的积木数据有误')
    const { x, z, y, turn, color } = rec
    const b = { id: safe.bricks.length + 1, shape: readShape(rec.shape), x, z, y, turn, color }
    const error = board.check(b, false)
    if (error) throw Error('作品数据有误，' + error)
    safe.bricks.push(b)
    board.add(b)
  }
  safe.bricks = settle(safe.size, safe.bricks)
  return safe
}

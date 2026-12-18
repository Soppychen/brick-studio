// All dimensions are in studs (x/z) or plates (y). A full-height brick is three plates.
export const UNIT = 0.4
export const paints = [
  ['朱红', '#f23d38'], ['橘子', '#ff841e'], ['明黄', '#ffcf20'],
  ['青柠', '#a1d936'], ['草绿', '#32b75e'], ['湖绿', '#12bfa5'],
  ['天蓝', '#4cc8fc'], ['海蓝', '#2886f6'], ['靛蓝', '#3653c5'],
  ['紫罗兰', '#9a68ed'], ['玫粉', '#ef56a0'], ['樱粉', '#ffacc2'],
  ['雪白', '#fcfcf8'], ['浅灰', '#c4d0dc'], ['石墨', '#414d60'],
  ['黑色', '#1c2431'], ['巧克力', '#9c5431'], ['奶油', '#ffdda3'],
]
export const RED = paints[0][1]
export const boards = [
  ['青草绿', '#79ce63'], ['薄荷绿', '#68dabe'], ['湖水蓝', '#65b8ef'],
  ['沙滩黄', '#f5d390'], ['浅灰', '#d7dee7'], ['深灰', '#59647b'],
]

export const types = {
  brick: ['基础砖', 3], plate: ['薄板', 1], tile: ['光面板', 1, true],
  round: ['圆柱', 3], disc: ['圆板', 1], coin: ['光面圆板', 1, true],
  flower: ['小花', 2, true], window: ['方窗', 9], door: ['小门', 12],
  port: ['圆窗', 6], beam: ['厚板', 2], cone: ['圆锥', 3],
}
export const part = (w, d = 1, kind = 'brick') => ({ w, d, kind })
export const hasStuds = (s) => !types[s.kind][2]
export const height = (s) => types[s.kind][1]
export const top = (b) => b.y + height(b.shape)
export const label = (s) => s.name || (['brick', 'plate'].includes(s.kind)
  ? Math.min(s.w, s.d) + ' × ' + Math.max(s.w, s.d)
  : types[s.kind][0])
export const describe = (s) => s.name || (['brick', 'plate'].includes(s.kind)
  ? label(s) + ' ' + types[s.kind][0] : label(s))

export function pattern(rows, name, kind = 'brick') {
  if (!Array.isArray(rows) || !rows.length || rows.length > 9 ||
      !rows.every(r => typeof r === 'string' && /^[01]{1,9}$/.test(r) && r.length === rows[0].length))
    throw Error('积木轮廓格式无效')
  const cells = []
  rows.forEach((row, z) => [...row].forEach((v, x) => { if (v === '1') cells.push([x, z]) }))
  if (!cells.length) throw Error('请先点亮至少一格')
  const key = (x, z) => x * 16 + z
  const connected = new Set([key(...cells[0])])
  const queue = [cells[0]]
  for (const [x, z] of queue) {
    for (const [u, v] of [[x + 1, z], [x - 1, z], [x, z - 1], [x, z + 1]]) {
      if (rows[v]?.[u] !== '1' || connected.has(key(u, v))) continue
      connected.add(key(u, v))
      queue.push([u, v])
    }
  }
  if (connected.size !== cells.length) throw Error('请将所有格子连在一起，斜角相接不算相连')
  const range = i => [Math.min(...cells.map(c => c[i])), Math.max(...cells.map(c => c[i]))]
  const [left, right] = range(0)
  const [near, far] = range(1)
  return { ...part(right - left + 1, far - near + 1, kind),
    rows: rows.slice(near, far + 1).map(r => r.slice(left, right + 1)), name }
}

export const presets = [
  pattern(['010','111','010'], '十字'),
  pattern(['10','10','11'], 'L 形'),
  pattern(['111','010','010'], 'T 形'),
  pattern(['01010','11111','11111','01110','00100'], '爱心'),
]
const sizes = [[1,1], [2,1], [3,1], [4,1], [2,2], [3,2], [4,2], [6,2], [4,4]]
export const library = {
  basic: sizes.map(([w,d]) => part(w,d)),
  plates: [
    ...sizes.map(([w,d]) => part(w,d,'plate')),
    ...[[1,1],[2,1],[2,2],[4,2],[4,4]].map(([w,d]) => part(w,d,'tile')),
    part(2,1,'beam'), part(4,1,'beam'),
  ],
  special: [
    ...presets.slice(0,3), part(1,1,'round'), part(2,2,'round'), part(2,2,'disc'),
    part(3,1,'window'), part(3,1,'door'), part(1,1,'flower'), presets[3],
    part(1,1,'disc'), part(1,1,'coin'), part(2,2,'coin'), part(3,1,'port'), part(1,1,'cone'),
  ],
}

// Coordinates are local to the minimum x,z corner of the rotated bounding box.
export function dimensions(shape, turn = 0) {
  return turn % 2 ? [shape.d, shape.w] : [shape.w, shape.d]
}
export function quarter([x, z], depth) { return [depth - z - 1, x] }
const footprints = new WeakMap()
export function cells(shape, turn = 0) {
  let cache = footprints.get(shape)
  if (!cache) {
    const result = []
    for (let z = 0; z < shape.d; z++) {
      for (let x = 0; x < shape.w; x++) {
        if (!shape.rows || shape.rows[z][x] === '1') result.push([x, z])
      }
    }
    cache = [result]
    footprints.set(shape, cache)
  }
  while (!cache[turn]) {
    const i = cache.length - 1
    cache.push(cache[i].map(c => quarter(c, dimensions(shape, i)[1])))
  }
  return cache[turn]
}
export function nearestCell(shape, turn = 0, x, z) {
  const [w,d] = dimensions(shape, turn)
  x ??= (w - 1) / 2
  z ??= (d - 1) / 2
  const dist = c => (c[0] - x) ** 2 + (c[1] - z) ** 2
  return cells(shape, turn).reduce((a,b) => dist(a) <= dist(b) ? a : b)
}
export function shapeKey(s) {
  return [s.kind, s.w, s.d, s.rows?.join('/') || ''].join(':')
}
export const hex = c => typeof c === 'string' && /^#[a-fA-F0-9]{6}$/.test(c)

export function readShape(s) {
  if (!s || !Object.hasOwn(types, s.kind) || ![s.w, s.d].every(n => Number.isInteger(n) && n >= 1 && n <= 16))
    throw Error('积木尺寸或种类无效')
  if (s.rows) {
    if (!['brick','plate','tile','beam'].includes(s.kind)) throw Error('自定义形状种类无效')
    return pattern(s.rows, String(s.name || '自定义').slice(0, 16), s.kind)
  }
  if (['window','door','port'].includes(s.kind) && (s.w !== 3 || s.d !== 1)) throw Error('门窗尺寸无效')
  if (['round','coin','disc','cone','flower'].includes(s.kind) && (s.w !== s.d || s.w > 2)) throw Error('圆形零件尺寸无效')
  if (['cone','flower'].includes(s.kind) && s.w !== 1) throw Error('花朵与锥体应为单格')
  return part(s.w,s.d,s.kind)
}

import { part, boards, pattern } from './parts.js'
import { Board, empty } from './world.js'

// Starter projects use the exact same editable parts and collision model as the builder.
function builder(size, color, name) {
  const doc = empty(size, color, name)
  const board = new Board(doc)
  function put(shape, x, z, y, color, turn = 0) {
    const b = { id: doc.bricks.length + 1, shape, x, z, y, color, turn }
    const error = board.check(b)
    if (error) throw Error(name + ' ' + JSON.stringify(b) + ' ' + error)
    board.add(b)
    doc.bricks.push(b)
  }
  function box(x,z,y,w,d,c,k = 'brick') { put(part(w,d,k),x,z,y,c) }
  return { doc, put, box }
}
export function cottage() {
  const yellow = '#ffbf25', butter = '#ffce38', cream = '#fff3cf', white = '#fffdf4'
  const red = '#f13028', red2 = '#ff3b2d', blue = '#1674d9', sky = '#49c5f6'
  const grass = '#42af40', leaf = '#64c832', lime = '#93d82c', pine = '#219440'
  const wood = '#93522f', orange = '#ff8e19', pink = '#ff5393'
  const { doc, put, box } = builder(22, boards[0][1], '晴天小屋')
  // A staggered masonry bond on all four sides, with a hollow room inside.
  for (const x of [3,9]) {
    for (const z of [4,12]) box(x,z,0,x === 3 ? 6 : 5,1,white,'plate')
  }
  for (const x of [3,13]) box(x,5,0,1,7,white,'plate')
  put(part(3,1,'door'),9,12,1,blue)
  for (let n = 0; n < 4; n++) {
    const y = 1 + n * 3, even = n % 2 === 0
    if (n === 0) {
      box(3,12,y,4,1,yellow)
      box(7,12,y,2,1,yellow)
      box(13,7,y,1,3,yellow)
    } else {
      box(3,12,y,1,1,yellow)
      box(7,12,y,2,1,n === 2 ? butter : yellow)
    }
    box(12,12,y,2,1,yellow)
    box(3,4,y,even ? 6 : 4,1,yellow)
    box(even ? 9 : 7,4,y,even ? 5 : 7,1,yellow)
    box(13,5,y,1,2,yellow)
    box(13,10,y,1,2,n === 3 ? butter : yellow)
    box(3,5,y,1,even ? 4 : 3,yellow)
    box(3,even ? 9 : 8,y,1,even ? 3 : 4,yellow)
  }
  put(part(3,1,'window'),4,12,4,sky)
  put(part(3,1,'window'),13,7,4,sky,3)
  for (const z of [4,12]) {
    box(3,z,13,5,1,yellow,'beam')
    box(8,z,13,6,1,yellow,'beam')
    box(3,z,15,6,1,white,'plate')
    box(9,z,15,5,1,white,'plate')
  }
  for (const x of [3,13]) {
    box(x,5,13,1,7,yellow,'beam')
    box(x,5,15,1,7,white,'plate')
  }

  // Gable and interlocking stepped roof. Each strip is independently removable.
  for (let n = 0; n < 5; n++) {
    const y = 16 + n * 2, left = 2 + n, right = 13 - n
    for (const x of [left, right]) {
      if (n === 3 && x === right) {
        put(pattern(['11','11','10','10','11','11'], '烟囱边板', 'beam'),x,3,y,red)
        box(x,9,y,2,5,red,'beam')
      } else {
        const depth = n % 2 ? 6 : 5
        box(x,3,y,2,depth,red,'beam')
        box(x,3+depth,y,2,11-depth,n === 0 ? red : red2,'beam')
      }
    }
    box(left + 2,4,y,9-2*n,1,cream,'beam')
    if (n === 0 || n === 4) box(left + 2,12,y,9-2*n,1,butter,'beam')
    else if (n <= 2) {
      box(left+2,12,y,3-n,1,butter,'beam')
      box(10,12,y,3-n,1,butter,'beam')
    }
    if (n === 1) put(part(3,1,'port'),7,12,y,butter)
  }
  box(7,3,26,3,5,red,'beam')
  box(7,8,26,3,6,red2,'beam')
  // Chimney
  box(11,5,22,2,2,'#b6573d')
  box(11,5,25,2,2,'#cf6546')
  box(11,5,28,2,2,cream,'beam')
  box(11,5,30,2,2,'#b74c36','plate')

  // The path, garden fence and letter box
  box(9,13,0,3,1,cream,'tile')
  for (const [x,z,w,d] of [[9,14,2,2],[11,14,1,2],[9,16,1,2],[10,16,2,2],[9,18,2,2],[11,18,1,2],[9,20,1,1],[10,20,2,1]]) {
    box(x,z,0,w,d,w === 2 ? '#ffe1a6' : '#f9d28d','tile')
  }
  function fence(x, z, span) {
    for (let k = 0; k <= span; k += 2) box(x+k,z,0,1,1,white)
    box(x,z,3,span+1,1,white,'plate')
    for (let k = 0; k <= span; k += 2) box(x+k,z,4,1,1,white,'beam')
  }
  fence(2,17,4)
  fence(16,17,4)
  box(14,17,0,1,1,wood)
  box(14,17,3,1,1,wood,'beam')
  box(13,17,5,2,1,'#ed3333')
  box(13,17,8,2,1,'#c32123','tile')
  // One chunky fruit tree
  box(17,8,0,2,2,wood)
  box(17,8,3,2,2,wood)
  box(17,8,6,2,2,wood)
  box(16,8,9,4,2,pine)
  box(15,7,12,3,4,grass)
  box(18,7,12,3,4,pine)
  box(16,6,15,4,3,leaf)
  box(16,9,15,4,3,leaf)
  box(16,7,18,2,4,grass)
  box(18,7,18,2,4,leaf)
  box(17,8,21,2,2,lime)
  box(15,9,15,1,1,red,'round')
  box(18,11,18,1,1,red,'round')
  box(20,8,15,1,1,red,'round')

  // Shrubs and flower heads
  box(1,10,0,2,3,grass)
  box(1,11,3,2,2,leaf)
  box(2,13,0,2,2,lime)
  box(14,10,0,2,2,grass)
  box(15,11,3,1,1,lime,'round')
  box(18,12,0,2,2,grass)
  box(19,12,3,1,1,leaf,'round')
  function flower(x, z, col, h = 0) {
    box(x,z,h,1,1,pine,'disc')
    box(x,z,h+1,1,1,col,'flower')
  }
  flower(3,13,pink,3)
  flower(4,14,white)
  flower(5,14,red)
  flower(6,13,orange)
  flower(7,16,pink)
  flower(12,15,white)
  flower(15,12,orange)
  flower(16,14,red)
  flower(17,14,white)
  flower(18,13,pink,3)
  flower(3,18,orange)
  flower(5,19,white)
  flower(16,19,pink)
  flower(19,18,orange)
  return doc
}

// A sandwich of stepped round layers, scallions, chopped meat and peppers.
export function roujiamo() {
  const { doc, put, box } = builder(18, '#87cde9', '肉夹馍')
  const crust = '#eaa052', baked = '#ffca77', wheat = '#ffdf9c', dark = '#be6734'
  const outline = (rows,c,y,offset=0) => {
    const inv = rows.concat(rows.toReversed())
    const w = inv.length
    const shape = pattern(inv.map(n => '0'.repeat((w-n)/2)+'1'.repeat(n)+'0'.repeat((w-n)/2)), '馍饼', 'plate')
    put(shape,9-w/2+offset,9-w/2,y,c)
  }
  outline([4,6,6],crust,0)
  outline([4,6,8,8],baked,1)
  outline([4,6,8,8],wheat,2)
  for (let z = 5; z <= 12; ++z) {
    const n = [4,6,8,8,8,8,6,4][z-5]
    let x = 9 - n/2
    const end = x+n
    while (x < end) {
      const i = (x*7+z*3+x*z)%13
      const w = Math.min(end-x, 1 + (i%3 === 0 ? 0 : 1))
      const c = [dark,'#8e4423','#b55824','#de7335','#f09648'][i%5]
      box(x,z,3,w,1,c,'beam')
      box(x,z,5,w,1,['#70bb22','#e53c25','#449c30','#ffdc92',dark,'#92c328'][i%6],'plate')
      x += w
    }
  }
  outline([4,6,8,8], wheat, 6)
  outline([4,6,8,8], baked, 7)
  outline([4,6,8,8], crust, 8)
  outline([4,6,6], baked, 9)
  for (const [x,z] of [[7,8],[10,7],[8,10],[11,9],[9,8]]) box(x,z,10,1,1,wheat,'coin')
  return doc
}

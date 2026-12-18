import { drawIcons, icon } from './icons.js'
import { paints, library, describe, label, shapeKey, nearestCell, dimensions, quarter, height } from './parts.js'
import { History, Board, replaceBrick } from './world.js'
import { cottage } from './scenes.js'
import { Stage } from './stage.js'
import { makePreview } from './plastic.js'
import { store, newId, effect, exportDoc } from './storage.js'
import { dialogs, snapshot } from './panels.js'

const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const small = matchMedia('(max-width:760px), (max-height:540px)')
const canvas = $('#scene')
const modal = $('#modal')
const cube = $('#cube')
const shadow = $('#shadow div')
const tools = $$('.toolbar button')
const swatches = $('#paints')
const tip = $('#tooltip')
const notice = $('#toast')
const modes = {select:'选择',build:'拼搭',paint:'涂色',rotate:'旋转',copy:'复制',erase:'拆除'}
// A piece has a default colour in the tray. Painting it changes its own
// colour, never the other instances of its shape.
const paletteIndices = [0,1,2,4,7,9,6,10,5,0,4,12,7,2,3,9]
const custom = store.shapes()
const colors = new Map()
let stage, preview, history, projectId, nextId, panels, toastTimer, tipTimer
let tool='select', tab='basic', selected=null, hand, gesture, lastHover, pending, space=false, nextPaint=null
let color=paints[0][1], current={shape:library.basic[0],color,tab,index:0}
const pointers=new Map()
let pinch=null
const project=()=>history.doc
const chosen=()=>stage.board.bricks.get(selected)
const activeHand=()=>gesture?.moveHand || hand
const newHand=(shape,c,turn=0,anchor) => ({shape,color:c,turn,anchor:anchor||nearestCell(shape,turn)})
const isLight=c=>parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5,7),16)*.11>189

function toast(message,delay=1800) {
  clearTimeout(toastTimer)
  notice.textContent=message
  notice.hidden=false
  $('#context').style.visibility='hidden'
  toastTimer=setTimeout(()=>{ notice.hidden=true; $('#context').style.visibility='' },delay)
}
function concealTip() {
  clearTimeout(tipTimer)
  tip.hidden=true
}
function tooltip(e) {
  const el=e.target.closest('[data-tip]')
  if (!el || el.contains(e.relatedTarget) || gesture || e.pointerType==='touch' || modal.open) return
  concealTip()
  tipTimer=setTimeout(()=>{
    const bounds=el.getBoundingClientRect()
    tip.textContent=el.dataset.tip
    tip.hidden=false
    const width=tip.offsetWidth, height=tip.offsetHeight
    let left=bounds.left+(bounds.width-width)/2
    let top=bounds.top-height-9
    if (top<5) top=bounds.bottom+8
    if (el.closest('.controls')) {
      left=bounds.left-width-13
      top=bounds.top+(bounds.height-height)/2
    }
    tip.style.left=Math.max(8,Math.min(left,innerWidth-width-8))+'px'
    tip.style.top=top+'px'
  },500)
}
function syncCamera(yaw,pitch,zoom,corners,baseVisible) {
  cube.style.transform='rotateX('+(-pitch)+'rad) rotateY('+(-yaw)+'rad)'
  $('#shadow').hidden=!baseVisible || pitch<0
  $('#bottom').classList.toggle('looking-up',pitch<0)
  const eye=$('#visibility')
  if (eye.dataset.shown!==String(baseVisible)) {
    eye.dataset.shown=String(baseVisible)
    eye.innerHTML=icon(baseVisible?'eye':'hidden',17)
    eye.dataset.tip=(baseVisible?'隐藏底板':'显示底板')+'　G'
    eye.setAttribute('aria-label',baseVisible?'隐藏底板':'显示底板')
  }
  shadow.style.clipPath='polygon('+corners.map(p=>p.x+'px '+p.y+'px').join(',')+')'
  $('#zoom-level').textContent=Math.round(zoom*100)+'%'
  $('#zoom-in').disabled=zoom>=8
  $('#zoom-out').disabled=zoom<=.32
}
function save() {
  const done=store.save(projectId,project())
  $('#status').classList.toggle('fail',!done)
  $('#status span').textContent=done?'已自动保存':'仅本次会话'
  $('#status').dataset.tip=done?'保存在当前浏览器':'无法写入本地存储，请导出作品文件'
}
function updateScene(fit=false) {
  stage.setDocument(project(),fit)
  const doc=project()
  $('#title').textContent=doc.name
  document.title=doc.name+' · 积木工坊'
  $('#count').textContent=doc.bricks.length+' 块'
  $('#visibility').disabled=!doc.bricks.length
  $('#steps').disabled=!doc.bricks.length
  $('#board-size').textContent=doc.size+' × '+doc.size
  $('#undo').disabled=history.past.length===0
  $('#redo').disabled=history.future.length===0
  if (!chosen()) selected=null
  pending=null
  lastHover=null
  save()
  updateState()
}
function commit(doc,fit=false) {
  history.commit(doc)
  updateScene(fit)
}
function travel(redo) {
  if (gesture) cancelGesture()
  const before=project()
  if (redo) history.redo()
  else history.undo()
  if (project()===before) return
  selected=null
  updateScene(project().size!==before.size)
  effect('tick')
}
function openProject(doc,id=newId()) {
  projectId=id
  history=new History(doc)
  nextId=doc.bricks.reduce((n,b)=>Math.max(n,b.id+1),1)
  tool='select'
  selected=null
  nextPaint=null
  hand=null
  updateScene(true)
}
function chooseColor(c) {
  color=c
  const b=chosen()
  if (b && tool==='select') {
    if (b.color!==c) {
      commit({...project(),bricks:project().bricks.map(item=>item===b?{...item,color:c}:item)})
      effect('paint')
    }
  } else if (tool==='build') {
    current={...current,color:c}
    if (hand) hand.color=c
    colors.set(shapeKey(current.shape),c)
    if (current.tab===tab) {
      const img=$('[data-index="'+current.index+'"] img')
      if (img) img.src=preview(current.shape,c)
    }
  } else if (tool==='select') nextPaint=c
  updateState()
}
function makeColors() {
  paints.forEach(([name,c])=>{
    const btn=document.createElement('button')
    btn.className='swatch'+(isLight(c)?' bright':'')
    btn.style.setProperty('--paint',c)
    btn.dataset.color=c
    btn.dataset.tip=name
    btn.setAttribute('aria-label',name)
    btn.addEventListener('click',()=>{
      chooseColor(c)
      if (small.matches && (chosen() || tool==='paint')) setClosed(true)
    })
    swatches.append(btn)
  })
}
function itemsInTab() {
  if (tab==='mine') return custom
  return library[tab].map((shape,i)=>{
    let index = paletteIndices[i]
    if (tab==='special') index=[0,7,4,1,9,6,6,7,10,0,4,12,7,2,3][i]
    return {shape,color:paints[index][1]}
  })
}
function tray(tabName=tab) {
  tab=tabName==='mine' && !custom.length?'special':tabName
  for (const btn of $$('#tabs button')) {
    btn.hidden=btn.dataset.tab==='mine' && !custom.length
    btn.classList.toggle('active',btn.dataset.tab===tab)
    btn.setAttribute('aria-pressed',btn.dataset.tab===tab)
  }
  const tray=$('#parts')
  tray.replaceChildren()
  const items=itemsInTab()
  for (const [i,item] of items.entries()) {
    const key=shapeKey(item.shape)
    const c=colors.get(key) || item.color
    const el=document.createElement('div')
    el.className='part'
    const button=document.createElement('button')
    button.className='piece'
    button.dataset.index=i
    button.setAttribute('aria-label',describe(item.shape))
    button.dataset.tip=describe(item.shape)+' · 点击或拖到场景'
    const img=new Image()
    img.src=preview(item.shape,c)
    img.alt=''
    img.draggable=false
    const span=document.createElement('span')
    span.textContent=(['tile','beam','disc','round','coin'].includes(item.shape.kind)
      ? (item.shape.kind==='tile'?'光面 ':item.shape.kind==='beam'?'厚板 ':label(item.shape)+' ')+Math.min(item.shape.w,item.shape.d)+'×'+Math.max(item.shape.w,item.shape.d)
      : label(item.shape))
    button.append(img,span)
    button.addEventListener('pointerdown', e=>{
      if (e.button!==0 || e.pointerType==='touch' || gesture) return
      e.preventDefault()
      concealTip()
      button.setPointerCapture(e.pointerId)
      gesture={type:'tray',id:e.pointerId,x:e.clientX,y:e.clientY,index:i}
    })
    button.addEventListener('click',e=>{ if (!e.detail || e.pointerType==='touch') take(i) })
    el.append(button)
    if (tab==='mine') {
      const del=document.createElement('button')
      del.className='delete-shape'
      del.setAttribute('aria-label','删除自制积木 '+item.shape.name)
      del.innerHTML=icon('close',15)
      del.onclick=()=>panels.confirm('移除自制积木','移除后，已经拼好的积木会保留。','移除',()=>{
        custom.splice(i,1)
        store.saveShapes(custom)
        if (current.tab==='mine') {
          if (current.index===i) current={tab:'',index:-1,shape:current.shape,color:current.color}
          else if (current.index>i) current.index--
        }
        tray()
      })
      el.append(del)
    }
    tray.append(el)
  }
  $('#tray').scrollTop=0
  updateTray()
}
function updateTray() {
  for (const btn of $$('.piece')) {
    const active=tool==='build' && current.tab===tab && current.index===Number(btn.dataset.index)
    btn.classList.toggle('chosen',active)
    btn.setAttribute('aria-pressed',active)
  }
}
function take(index,dragging=false) {
  const item=itemsInTab()[index]
  color=colors.get(shapeKey(item.shape)) || item.color
  current={...item,color,index,tab}
  hand=newHand(item.shape,color)
  selected=null
  tool='build'
  pending=null
  if (nextPaint) {
    chooseColor(nextPaint)
    nextPaint=null
  }
  updateState()
  if (small.matches && !dragging) setClosed(true)
}
function updateState() {
  for (const btn of tools) {
    const active=btn.dataset.tool===tool
    btn.classList.toggle('active',active)
    btn.setAttribute('aria-pressed',active)
  }
  updateTray()
  let matched=false
  for (const el of swatches.children) {
    const on=color===el.dataset.color
    el.classList.toggle('active',on)
    el.setAttribute('aria-pressed',on)
    el.innerHTML=on?icon('check',19):''
    if (on) matched=true
  }
  $('#more-colors').classList.toggle('active',!matched)
  $('#more-colors i').style.background=matched?'':color
  $('#more-colors i').style.color=matched || isLight(color)?'':'white'
  if (stage) {
    stage.highlight(chosen(),'selected')
    canvas.dataset.cursor=tool
    const ctx=$('#context')
    let text='',detail='',dot=false
    if (chosen()) { text=describe(chosen().shape);detail='拖动移动 · 选颜色换色';dot=true }
    if (tool==='build') { text=describe(hand.shape);detail='R 旋转 · Esc 结束';dot=true }
    if (tool==='paint') { text='点击积木涂色'; detail='Alt + 点击取色';dot=true }
    if (tool==='copy') text='点击要复制的积木'
    if (tool==='erase') text='点击要拆除的积木'
    if (tool==='rotate') text='点击积木旋转 90°'
    ctx.replaceChildren()
    if (dot) {
      const sw=document.createElement('b')
      sw.style.setProperty('--paint',color)
      ctx.append(sw)
    }
    ctx.append(document.createTextNode(text))
    if (detail) {
      const small=document.createElement('small')
      small.textContent=detail
      ctx.append(small)
    }
    ctx.hidden=!text
  }
}
function focusBrick(b) {
  tool='select'
  nextPaint=null
  selected=b?.id || null
  if (b) color=b.color
  pending=null
  updateState()
}
function copyBrick(b) {
  if (!b) return
  color=b.color
  current={shape:b.shape,color,tab:'',index:-1}
  hand=newHand(b.shape,color,b.turn)
  selected=null
  tool='build'
  pending=null
  updateState()
  effect('tick')
}
function rotateBrick(b) {
  const {brick,error}=new Board(project(),b.id).turn(b)
  if (error) { toast(error);return }
  commit(replaceBrick(project(),b.id,brick))
  effect('tick')
}
function rotateHand() {
  const p=activeHand()
  const [,d]=dimensions(p.shape,p.turn)
  p.anchor=quarter(p.anchor,d)
  p.turn=(p.turn+1)%4
  if (lastHover) aim(lastHover)
  effect('tick')
}
function erase(b) {
  if (!b) return
  selected=null
  commit(replaceBrick(project(),b.id))
  effect('remove')
}
function useTool(mode) {
  if (mode==='rotate' && (tool==='build'||gesture?.moveHand)) {
    rotateHand()
    return
  }
  if (gesture) cancelGesture()
  const b=chosen()
  if (b && mode==='copy') {copyBrick(b); return}
  if (b && mode==='rotate') {rotateBrick(b); return}
  if (b && mode==='erase') {erase(b); return}
  if (mode==='build') {
    if (tool!=='build') {
      hand=newHand(current.shape,nextPaint || current.color)
      color=hand.color
    }
  } else hand=null
  selected=null
  pending=null
  tool=mode
  if (mode==='build' && nextPaint) chooseColor(nextPaint)
  nextPaint=null
  updateState()
}
function paintBrick(b) {
  if (b && b.color!==color) {
    commit({...project(),bricks:project().bricks.map(item=>item===b?{...item,color}:item)})
    effect('paint')
  }
}
function aim(point) {
  pending=null
  if (point && activeHand()) {
    const {shape,color,turn,anchor}=activeHand()
    const x=point.x-anchor[0],z=point.z-anchor[1]
    const y=point.underside?point.y-height(shape):point.y
    pending=stage.board.snap({id:gesture?.original?.id||nextId,shape,x,z,y,turn,color},point.underside)
    stage.highlight(pending.brick,pending.error?'blocked':'ghost')
  } else stage.highlight(null)
}
function releaseBrick(hit,moving) {
  aim(hit)
  if (!pending || pending.error) {
    if (pending?.error) toast(pending.error)
    if (moving) {
      stage.setDocument(project())
      focusBrick(moving)
    } else stage.highlight(null)
    return
  }
  const b=pending.brick
  if (moving) {
    selected=b.id
    color=b.color
    commit(replaceBrick(project(),b.id,b))
  } else {
    nextId++
    commit({...project(),bricks:[...project().bricks,b]})
  }
  stage.animateDrop(b.id)
  effect()
}
function act(hit,e) {
  const b=hit?.brick
  if (e.altKey && b) {
    selected=null
    chooseColor(b.color)
    toast('已取色 '+color.toUpperCase(),1100)
    return
  }
  if (tool==='select') focusBrick(b)
  else if (tool==='build') releaseBrick(hit)
  else if (tool==='paint') paintBrick(b)
  else if (tool==='erase') erase(b)
  else if (tool==='copy') copyBrick(b)
  else if (tool==='rotate' && b) rotateBrick(b)
}
function hover(e) {
  if (e.target!==canvas || modal.open || e.pointerType==='touch') return
  lastHover=stage.pick(e.clientX,e.clientY)
  if (tool==='build') { aim(lastHover);return }
  const b=lastHover?.brick
  canvas.dataset.cursor=b?tool==='select'?'piece':tool:''
  if (chosen()) stage.highlight(chosen(),'selected')
  else stage.highlight(b,tool==='erase'?'erase':'hover')
}
function setClosed(closed) {
  document.body.classList.toggle('closed',closed)
  if (stage) stage.resize()
}
function pointerDown(e) {
  if (modal.open || (e.button!==0 && e.button!==1 && e.button!==2)) return
  e.preventDefault()
  if (small.matches && !document.body.classList.contains('closed')) {setClosed(true);return}
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if (pointers.size===2) {
    if (gesture?.original) stage.setDocument(project())
    gesture=null
    pinch=pinchMetrics()
    stage.highlight(null)
    return
  }
  if (pointers.size>2) return
  const hit=stage.pick(e.clientX,e.clientY)
  gesture={id:e.pointerId,type:e.button||e.shiftKey?'pan':space?'orbit':'click',hit,
    x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY}
}
function pinchMetrics() {
  const [a,b]=pointers.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.max(2,Math.hypot(b.x-a.x,b.y-a.y))}
}
function pointerMove(e) {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if (pinch && pointers.size>=2) {
    const p=pinchMetrics()
    const r=canvas.getBoundingClientRect()
    stage.pan(p.x-pinch.x,p.y-pinch.y)
    stage.magnify(p.dist/pinch.dist,p.x-r.left,p.y-r.top)
    pinch=p
    return
  }
  const g=gesture
  if (!g) {hover(e);return}
  if (g.id!==e.pointerId) return
  const x=e.clientX,y=e.clientY
  const dx=x-g.px, dy=y-g.py
  if (!g.moved && Math.hypot(x-g.x,y-g.y)<(e.pointerType==='touch'?7:4)) return
  if (!g.moved) {
    g.moved=true
    document.body.classList.add('dragging')
    if (g.type==='tray') take(g.index,true)
    if (g.type==='click') {
      const b=g.hit?.brick
      if (b && tool==='select' && !e.altKey) {
        g.type='move'
        g.original=b
        g.moveHand=newHand(b.shape,b.color,b.turn,[g.hit.x-b.x,g.hit.z-b.z])
        stage.setDocument({...project(),bricks:project().bricks.filter(item=>item!==b)})
      } else if (tool==='build' && e.pointerType==='touch' && g.hit) g.type='tray'
      else g.type='orbit'
    }
    stage.highlight(null)
  }
  if (g.type==='orbit') stage.orbit(dx,dy)
  if (g.type==='pan') stage.pan(dx,dy)
  if (g.type==='move'||g.type==='tray') {
    lastHover=stage.pick(x,y)
    aim(lastHover)
  }
  g.px=x;g.py=y
}
function pointerUp(e) {
  pointers.delete(e.pointerId)
  if (pinch) { if (pointers.size<2) pinch=null; return }
  const g=gesture
  if (!g || e.pointerId!==g.id) return
  const hit=stage.pick(e.clientX,e.clientY)
  if (g.type==='tray' && !g.moved) take(g.index)
  else if (g.type==='move' || g.type==='tray') {
    const outside=!!document.elementFromPoint(e.clientX,e.clientY)?.closest('.card,header,#info,#expand')
    releaseBrick(outside?null:hit,g.original)
  } else if (!g.moved && g.type==='click') act(hit,e)
  else if (g.type==='orbit'||g.type==='pan') stage.highlight(chosen(),'selected')
  gesture=null
  document.body.classList.remove('dragging')
}
function cancelGesture() {
  if (gesture?.original) stage.setDocument(project())
  gesture=null
  pointers.clear()
  pinch=null
  document.body.classList.remove('dragging')
  stage.highlight(chosen(),'selected')
}

function soundState() {
  const btn=$('#sound')
  btn.innerHTML=icon(store.sound?'sound':'mute')
  btn.dataset.tip=store.sound?'关闭音效':'打开音效'
  btn.setAttribute('aria-label',btn.dataset.tip)
}
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen()
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>toast('当前浏览器暂不支持全屏'))
  else toast('当前浏览器暂不支持全屏')
}
function toggleBase() {
  if (!project().bricks.length) { toast('先拼一块积木，再隐藏底板');return }
  stage.highlight(chosen(),'selected')
  toast(stage.toggleBase()?'已显示底板':'已隐藏底板 · 按 G 恢复',1200)
}
function switchAngle(side) {
  stage.highlight(chosen(),'selected')
  lastHover=null
  stage.orient(side)
}
function keydown(e) {
  if (modal.open || e.target.matches('input,textarea,[contenteditable]')) return
  const key=e.key.toLowerCase()
  if (key==='escape') {
    if (gesture) cancelGesture()
    else if (tool!=='select' || selected) useTool('select')
    else if (small.matches) setClosed(true)
    return
  }
  if (e.metaKey || e.ctrlKey) {
    if (key==='z'||key==='y') { e.preventDefault(); travel(e.shiftKey || key==='y') }
    else if (key==='s') { e.preventDefault(); exportDoc(project());toast('已导出可编辑的作品文件') }
    else if (key==='c' && chosen()) { e.preventDefault();copyBrick(chosen()) }
    return
  }
  if (key===' ' && !e.target.closest('button')) { e.preventDefault();space=true }
  if (key==='r') {e.preventDefault();if(!e.repeat)useTool('rotate');return}
  if (gesture) return
  const action={b:'build',v:'select',p:'paint',e:'erase',c:'copy'}[key]
  if (action) useTool(action)
  if (key==='delete' || key==='backspace') {e.preventDefault();erase(chosen())}
  if (key==='h'||key==='0') stage.home()
  if (key==='t') switchAngle('top')
  if (key==='u') switchAngle('bottom')
  if (key==='g') toggleBase()
  if (key==='+' || key==='=') stage.magnify(1.18)
  if (key==='-') stage.magnify(1/1.18)
  if (key==='?') panels.help()
  if (key==='f') toggleFull()
  if (key==='[') setClosed(!document.body.classList.contains('closed'))
}
function bindEvents() {
  const click=(selector,action)=>$(selector).addEventListener('click',action)
  for (const btn of tools) btn.addEventListener('click',()=>useTool(btn.dataset.tool))
  for (const btn of $$('#tabs button')) btn.onclick=()=>tray(btn.dataset.tab)
  canvas.addEventListener('pointerdown',pointerDown)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerleave',()=>{
    if (gesture) return
    lastHover=null
    pending=null
    stage.highlight(chosen(),'selected')
  })
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const r=canvas.getBoundingClientRect()
    const pixels=e.deltaY*(e.deltaMode?16:1)
    stage.magnify(Math.exp(-Math.max(-180,Math.min(180,pixels))*.00165),e.clientX-r.left,e.clientY-r.top)
    if (tool==='build' || gesture?.moveHand) aim(lastHover=stage.pick(e.clientX,e.clientY))
  },{passive:false})
  document.addEventListener('pointerover',tooltip)
  document.addEventListener('pointerout',e=>{
    const el=e.target.closest('[data-tip]')
    if (el && !el.contains(e.relatedTarget)) concealTip()
  })
  document.addEventListener('pointerdown',concealTip,true)
  window.addEventListener('pointermove',pointerMove)
  window.addEventListener('pointerup',pointerUp)
  window.addEventListener('pointercancel',cancelGesture)
  window.addEventListener('blur',()=>{space=false; cancelGesture();concealTip()})
  window.addEventListener('keydown',keydown)
  window.addEventListener('keyup',e=>{ if (e.key===' ') space=false })
  small.addEventListener('change',()=>setClosed(small.matches))
  window.addEventListener('resize',()=>stage.resize())
  click('#collapse',()=>setClosed(true))
  click('#expand',()=>setClosed(false))
  click('#undo',()=>travel(false))
  click('#redo',()=>travel(true))
  click('#home',()=>stage.home())
  click('#bottom',()=>switchAngle('bottom'))
  click('#visibility',toggleBase)
  click('#zoom-in',()=>stage.magnify(1.18))
  click('#zoom-out',()=>stage.magnify(1/1.18))
  click('#zoom-level',()=>stage.magnify(1/stage.zoom))
  click('#full',toggleFull)
  document.addEventListener('fullscreenchange',()=>{
    $('#full').innerHTML=icon(document.fullscreenElement?'shrink':'full')
    $('#full').dataset.tip=document.fullscreenElement?'退出全屏　F':'全屏　F'
  })
  let turning
  cube.addEventListener('pointerdown',e=>{
    const side=e.target.closest('[data-side]')
    if (!side) return
    turning={x:e.clientX,y:e.clientY,side:side.dataset.side,moved:false}
    cube.setPointerCapture(e.pointerId)
  })
  cube.addEventListener('pointermove',e=>{
    if (!turning) return
    const dx=e.clientX-turning.x, dy=e.clientY-turning.y
    if (!turning.moved && Math.hypot(dx,dy)<4) return
    turning.moved=true
    stage.orbit(dx,dy)
    turning.x=e.clientX;turning.y=e.clientY
  })
  cube.addEventListener('pointerup',()=>{
    if (turning && !turning.moved) switchAngle(turning.side)
    turning=null
  })
  cube.addEventListener('pointercancel',()=>turning=null)
  cube.addEventListener('click',e=>{if (!e.detail && e.target.dataset.side) stage.orient(e.target.dataset.side)})
  click('#sound',()=>{store.sound=!store.sound;soundState();effect('snap')})
  click('#help',()=>panels.help())
  click('#design',()=>panels.design())
  click('#assistant',()=>panels.assistant())
  click('#steps',()=>panels.guide())
  click('#new',()=>panels.start())
  click('#projects',()=>panels.projects())
  click('#info',()=>panels.start(true))
  click('#more-colors',()=>panels.paint())
  click('#rename',()=>panels.rename())
  click('#camera',async()=>{
    try {
      await snapshot(stage,project().name)
      toast('已保存作品图片')
    } catch {toast('图片保存失败，请重试')}
  })
}
function setup() {
  drawIcons()
  setClosed(small.matches)
  stage=new Stage(canvas,$('#frame'),{onCamera:syncCamera})
  preview=makePreview()
  makeColors()
  tray()
  let doc, id=store.current
  if (id) {
    try {doc=store.read(id)}
    catch {id=undefined;toast('上次的作品无法读取，已打开示例')}
  }
  openProject(doc || cottage(),id || undefined)
  panels=dialogs({
    stage,toast,project,projectId:()=>projectId,commit,openProject,preview,
    color:()=>color,chooseColor,
    addShape(shape,c) {
      nextPaint=null
      custom.unshift({shape,color:c})
      if (!store.saveShapes(custom)) toast('自制积木仅保存在本次会话中')
      colors.set(shapeKey(shape),c)
      tray('mine')
      take(0)
    },
    clear(){
      useTool('select')
      commit({...project(),bricks:[]},true)
    },
  })
  soundState()
  bindEvents()
  stage.draw()
  $('#loading').hidden=true
}
try { setup() }
catch (error) {
  $('#loading span').textContent='积木工坊加载失败。请使用支持 WebGL 2 的浏览器，开启图形加速后刷新。'
  console.error(error)
}

export { stage,project,modes }

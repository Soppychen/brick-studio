import { pattern, presets, boards, hex } from './parts.js'
import { empty, decode, Board } from './world.js'
import { icon } from './icons.js'
import { store, download, exportDoc } from './storage.js'
import { cottage, roujiamo } from './scenes.js'
import { architect } from './architect.js'

const $=s=>document.querySelector(s)
const modal=$('#modal')
const body=$('#modal-body')
const input=$('#open-file')
const close=()=>modal.close()
const button=(name,text,style='primary')=>`<button type="button" class="btn ${style}" id="${name}">${text}</button>`
const footer=(text='确定')=>`<div class="modal-actions">${button('cancel','取消','neutral')}${button('apply',text)}</div>`
const safeName=(input,alt)=>input.value.trim().slice(0,24) || alt

function show(title,content,variant='') {
  modal.className=variant
  $('#modal h2').textContent=title
  body.innerHTML=content
  if (!modal.open) modal.showModal()
  body.scrollTop=0
  if ($('#cancel')) $('#cancel').onclick=close
  const field=body.querySelector('input[type=text]')
  if (field && !matchMedia('(pointer:coarse)').matches) {
    field.focus()
    field.select()
  }
}
function acceptInput(field) {
  field.addEventListener('keydown',e=>{
    if (e.key==='Enter' && !e.isComposing) {e.preventDefault();$('#apply').click()}
  })
}
function confirm(title,detail,label,action) {
  show(title,`<p class="explain">${detail}</p>${footer(label)}`,'narrow')
  $('#apply').className='btn danger'
  $('#apply').onclick=()=>{close();action()}
}

// Recompose the canvas without overlays and with the current viewing angle.
// Copy WebGL pixels in the same frame as draw(), including on file://.
let skyImage
async function sky() {
  if (skyImage) return skyImage
  const svg=$('#sky').cloneNode(true)
  svg.setAttribute('width','1600')
  svg.setAttribute('height','960')
  const img=new Image()
  img.src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
  await img.decode()
  skyImage=img
  return img
}
async function capture(stage,small=false) {
  const background=await sky()
  const view=stage.canvas
  const frame=stage.frame.getBoundingClientRect()
  const ratio=small?1.5:Math.max(.8,Math.min(1.85,frame.width/frame.height))
  const width=small?252:Math.round(Math.min(2400,Math.max(1250,frame.width*stage.dpr)))
  const h=Math.min(stage.h,frame.height*1.22,stage.w/ratio), w=h*ratio
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=Math.round(width/ratio)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(background,0,0,width,canvas.height)
  const scale=width/w
  const x=stage.cx-w/2,y=stage.cy-h/2
  ctx.save()
  ctx.scale(scale,scale)
  ctx.translate(-x,-y)
  ctx.filter='blur('+Math.max(3,15*scale)+'px)'
  ctx.fillStyle='rgba(44,93,135,.23)'
  ctx.beginPath()
  stage.projectFloor().forEach(p=>ctx.lineTo(p.x,p.y+8))
  ctx.closePath()
  if (stage.baseVisible && stage.pitch>0) ctx.fill()
  ctx.restore()
  stage.draw(true)
  ctx.drawImage(view,-x*scale,-y*scale,stage.w*scale,stage.h*scale)
  stage.invalidate()
  return canvas
}
export async function snapshot(stage,name) {
  const canvas=await capture(stage)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if (!blob) throw Error('无法导出图片')
  download(blob,name+'.png')
}

function help() {
  const rows=[
    ['帮我搭','输入物品或上传图片，预览后另存为新作品'],
    ['底板旁的叠层按钮','查看当前作品的搭建步骤和零件清单'],
    ['从积木库拖到凸点上','单击积木后也能连续拼搭'],
    ['单击已放好的积木','选择后可拖动或直接点颜色换色'],
    ['拖动空白处或按住空格拖动','旋转视角'],
    ['滚轮 / 右键拖动','缩放 / 平移'],
    ['R / Esc','旋转 90° / 退出当前操作'],
    ['V / B / P','选择 / 拼搭 / 涂色'],
    ['C / E / Delete','复制 / 拆除 / 删除选中积木'],
    ['Alt + 点击积木','吸取积木颜色'],
    ['T / U / H','俯视 / 仰视 / 视角复位'],
    ['左下角「底板」 / G','调整底板尺寸 / 显示或隐藏底板'],
    ['F / [','全屏 / 收放积木库'],
    ['⌘ 或 Ctrl + Z / ⇧ Z','撤销 / 重做'],
    ['⌘ 或 Ctrl + S','导出可编辑的作品文件'],
  ]
  show('操作帮助',`<div class="guide">${rows.map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
    <p class="note">每块标准砖与三层薄板等高。对准至少一个凸点就能拼搭，光面板上无法扣合。拆掉支撑时，完全脱开的部分会落下。仰视时底板会自动隐藏，可从下方给悬空部分补上积木。</p>
    <p class="note">触屏可点选积木后轻点放置，用双指缩放和平移。作品保存在当前浏览器，换设备前可以在「我的作品」里导出文件。</p>
    <div class="modal-actions">${button('apply','知道了')}</div>`,'wide')
  $('#apply').onclick=close
}

function paintPanel(color,chooseColor) {
  let h=0,s=0,v=0
  const toRgb=()=>{
    const c=v*s,x=c*(1-Math.abs(h/60%2-1)),m=v-c
    const rgb=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(h/60)%6]
    return '#'+rgb.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('')
  }
  const fromRgb=value=>{
    const [r,g,b]=value.slice(1).match(/../g).map(n=>parseInt(n,16)/255)
    v=Math.max(r,g,b)
    const d=v-Math.min(r,g,b)
    s=v ? d/v : 0
    if (d) h=(60*(r===v?(g-b)/d:g===v?2+(b-r)/d:4+(r-g)/d)+360)%360
  }
  fromRgb(color)
  show('调配颜色',`<div id="sv"><div></div></div>
    <input type="range" id="hue" aria-label="色相" min="0" max="359" step="1">
    <div class="hex"><span></span><label for="hex">HEX</label><input type="text" id="hex" maxlength="7" spellcheck="false"></div>
    ${footer('使用颜色')}`,'narrow')
  const box=$('#sv'), hue=$('#hue'), field=$('#hex')
  function sync(write=true) {
    const value=toRgb()
    box.style.backgroundColor='hsl('+h+' 100% 50%)'
    box.firstElementChild.style.left=s*100+'%'
    box.firstElementChild.style.top=(1-v)*100+'%'
    hue.value=h
    $('.hex span').style.backgroundColor=value
    if (write) field.value=value.toUpperCase()
    $('#apply').disabled=false
  }
  function sample(e) {
    const r=box.getBoundingClientRect()
    s=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))
    v=1-Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))
    sync()
  }
  box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);sample(e)}
  box.onpointermove=e=>{if (box.hasPointerCapture(e.pointerId)) sample(e)}
  hue.oninput=()=>{h=+hue.value;sync()}
  field.oninput=()=>{
    const value=field.value.startsWith('#')?field.value:'#'+field.value
    if (hex(value)) { fromRgb(value);sync(false) }
    else $('#apply').disabled=true
  }
  acceptInput(field)
  sync()
  $('#apply').onclick=()=>{close();chooseColor(toRgb())}
}

function designer(api) {
  const size=9
  const initial=new Set()
  const color=api.color()
  let kind='brick',shape,drawing,turn=0
  show('自定义积木',`
    <div class="maker">
      <div class="sketch">
        <div class="maker-head"><b>绘制轮廓</b><button id="clear-drawing">清空</button></div>
        <div class="draw-grid" aria-label="绘制积木轮廓"></div>
        <div class="preset-row">${presets.map((s,i)=>`<button data-preset="${i}">${s.name}</button>`).join('')}</div>
      </div>
      <div class="maker-details">
        <div class="maker-head"><b>3D 预览</b><button id="turn-preview" aria-label="旋转预览">${icon('rotate',18)}</button></div>
        <div id="mould"><img alt="自定义积木预览"><span></span></div>
        <div class="choice" id="thickness"><button data-kind="brick" class="active">标准砖</button><button data-kind="plate">薄板</button></div>
        <label class="field">积木名称<input id="shape-name" type="text" placeholder="新积木" maxlength="12"></label>
      </div>
    </div>
    <p class="note" id="design-note" role="status"></p>${footer('加入积木库')}`,'designer')
  const grid=$('.draw-grid')
  function refresh() {
    for (const btn of grid.children) {
      const on=initial.has(+btn.dataset.cell)
      btn.classList.toggle('on',on)
      btn.setAttribute('aria-pressed',on)
    }
    const warning=$('#design-note')
    try {
      const rows=Array.from({length:size},(_,z)=>Array.from({length:size},(_,x)=>initial.has(x+z*size)?'1':'0').join(''))
      shape=pattern(rows,'新积木',kind)
      const img=$('#mould img')
      img.src=api.preview(shape,color,true,turn)
      img.hidden=false
      $('#mould span').textContent=shape.w+' × '+shape.d+' · '+initial.size+' 个凸点'
      warning.textContent='点击或拖动格子绘制，再次划过可擦除。相邻格子会连成一块积木。'
      warning.classList.remove('issue')
      $('#apply').disabled=false
    } catch (error) {
      $('#mould img').hidden=true
      $('#mould span').textContent='等待完整轮廓'
      warning.textContent=error.message
      warning.classList.add('issue')
      $('#apply').disabled=true
    }
  }
  function preset(i) {
    const s=presets[i]
    initial.clear()
    const dx=Math.floor((size-s.w)/2), dz=Math.floor((size-s.d)/2)
    s.rows.forEach((row,z)=>[...row].forEach((v,x)=>{ if (v==='1') initial.add((z+dz)*size+x+dx) }))
    refresh()
  }
  for (let i=0; i<size*size; i++) {
    const cell=document.createElement('button')
    cell.dataset.cell=i
    cell.setAttribute('aria-label',(i%size+1)+' 列 '+(Math.floor(i/size)+1)+' 行')
    cell.onclick=e=>{if(!e.detail){if(initial.has(i))initial.delete(i);else initial.add(i);refresh()}}
    grid.append(cell)
  }
  function draw(e) {
    const button=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]')
    if (!button || !drawing) return
    const n=+button.dataset.cell
    if (initial.has(n)===drawing.add) return
    if (drawing.add) initial.add(n)
    else initial.delete(n)
    refresh()
  }
  grid.onpointerdown=e=>{
    if (!e.target.matches('[data-cell]')) return
    grid.setPointerCapture(e.pointerId)
    drawing={add:!initial.has(+e.target.dataset.cell)}
    draw(e)
  }
  grid.onpointermove=draw
  grid.onlostpointercapture=()=>drawing=null
  for (const el of body.querySelectorAll('[data-preset]')) el.onclick=()=>preset(+el.dataset.preset)
  for (const btn of body.querySelectorAll('[data-kind]')) {
    btn.onclick=()=>{
      kind=btn.dataset.kind
      for (const b of btn.parentElement.children) b.classList.toggle('active',btn===b)
      refresh()
    }
  }
  $('#turn-preview').onclick=()=>{turn=(turn+1)%4;refresh()}
  $('#clear-drawing').onclick=()=>{initial.clear();refresh()}
  const field=$('#shape-name')
  acceptInput(field)
  $('#apply').onclick=()=>{
    shape.name=safeName(field,'自制积木')
    close()
    api.addShape(shape,color)
  }
  preset(0)
}

export function dialogs(api) {
  $('#close').onclick=close
  modal.addEventListener('click',e=>{
    if (e.target===modal && !body.contains(e.target)) {
      const r=modal.getBoundingClientRect()
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) close()
    }
  })
  function rename() {
    show('重命名作品',`<label class="field">作品名称<input type="text" maxlength="24" id="name"></label>${footer('保存')}`,'narrow')
    const el=$('#name')
    el.value=api.project().name
    el.select()
    acceptInput(el)
    $('#apply').onclick=()=>{
      const doc=api.project()
      const name=safeName(el,doc.name)
      if (name!==doc.name) api.commit({...doc,name})
      close()
    }
  }
  async function remember() {
    const id=api.projectId()
    try {
      const canvas=await capture(api.stage,true)
      store.picture(id,canvas.toDataURL('image/jpeg',.81))
    } catch { /* Thumbnail generation should not prevent opening a model. */ }
  }
  function start(adjust=false) {
    const doc=api.project()
    let size=adjust?doc.size:22,c=adjust?doc.color:boards[0][1]
    if (!adjust) remember()
    const sizes=[16,22,32,48,64]
    show(adjust?'底板设置':'新建作品',`
      ${adjust?'':'<label class="field">作品名称<input type="text" maxlength="24" id="name" placeholder="我的作品"></label>'}
      <div class="field">底板尺寸<div id="sizes" class="choice">${sizes.map(s=>`<button data-size="${s}" class="${s===size?'active':''}">${s} × ${s}</button>`).join('')}</div></div>
      <div class="custom-size"><label for="board-edge">自定边长</label>
        <input id="edge-slider" type="range" min="8" max="128" step="1" aria-label="拖动调整边长" value="${size}">
        <input id="board-edge" type="number" min="8" max="128" step="1" value="${size}" aria-label="底板边长"> 格</div>
      <div class="field">底板颜色<div class="board-colors">${boards.map(([name,paint])=>`<button class="swatch ${paint===c?'active':''}" style="--paint:${paint}" aria-label="${name}" data-base="${paint}"></button>`).join('')}</div></div>
      <p class="note" id="start-note">${adjust?'更换底板时，已有的积木会保留在中央。':'当前作品会保留在「我的作品」中，随时可以继续拼搭。'}</p>
      <div class="modal-actions">${adjust?button('clear','清空底板','clear'):''}${button('cancel','取消','neutral')}${button('apply',adjust?'应用':'开始拼搭')}</div>`)
    const bind=(selector,fn)=>body.querySelectorAll(selector).forEach(b=>{
      b.onclick=()=>{
        body.querySelectorAll(selector).forEach(o=>o.classList.toggle('active',b===o))
        fn(b)
      }
    })
    const edge=$('#board-edge'), slider=$('#edge-slider')
    const note=$('#start-note'), hint=note.textContent
    function updateSize(v,typed=false) {
      size=Number(v)
      if (!typed) edge.value=size
      const valid=Number.isInteger(size) && size>=8 && size<=128
      $('#apply').disabled=!valid
      note.textContent=valid?hint:'边长可以在 8 到 128 格之间取整数。'
      note.classList.toggle('issue',!valid)
      if (valid) slider.value=size
      body.querySelectorAll('#sizes button').forEach(b=>b.classList.toggle('active',+b.dataset.size===size))
    }
    edge.oninput=()=>updateSize(edge.value,true)
    slider.oninput=()=>updateSize(slider.value)
    acceptInput(edge)
    bind('#sizes button',b=>updateSize(b.dataset.size))
    bind('[data-base]',b=>{c=b.dataset.base})
    if (adjust) {
      $('#clear').disabled=!doc.bricks.length
      $('#clear').onclick=()=>confirm('清空底板','所有积木都会移除。可以通过撤销恢复。','清空',api.clear)
    } else acceptInput($('#name'))
    $('#apply').onclick=()=>{
      if (adjust) {
        const diff=Math.floor((size-doc.size)/2)
        const board=new Board(empty(size))
        const bricks=doc.bricks.map(b=>({...b,x:b.x+diff,z:b.z+diff}))
        if (!bricks.every(b=>board.contains(b))) {
          $('#start-note').textContent='有积木超出了新底板的边缘，请先将它们移近中心。'
          $('#start-note').classList.add('issue')
          return
        }
        if (size!==doc.size || c!==doc.color) api.commit({...doc,size,color:c,bricks},size!==doc.size)
      } else api.openProject(empty(size,c,safeName($('#name'),'我的作品')))
      close()
    }
  }
  function projects() {
    show('我的作品',`
      <div class="file-actions">${button('import',icon('upload',17)+'导入作品','light')}${button('export',icon('download',17)+'导出当前作品','light')}</div>
      <div id="models"></div>
      <h3>从示例开始</h3>
      <div id="examples"><button id="cottage"><span></span>晴天小屋 ${icon('arrow',16)}</button>
      <button id="sandwich"><span></span>肉夹馍 ${icon('arrow',16)}</button></div>
      <p class="note">作品自动保存在此浏览器中。导出的 JSON 文件可以在其他设备上继续编辑。</p>
    `,'wide')
    function list() {
      const models=$('#models')
      if (!models) return
      models.replaceChildren()
      for (const item of store.list()) {
        const current=item.id===api.projectId()
        const row=document.createElement('div')
        row.className='project-row'
        const btn=document.createElement('button')
        btn.className='project-link'
        const data=store.thumbnail(item.id)
        if (data) {
          const img=new Image()
          img.alt=''
          img.src=data
          btn.append(img)
        } else {
          const blank=document.createElement('i')
          blank.innerHTML=icon('build',25)
          btn.append(blank)
        }
        const content=document.createElement('span')
        content.textContent=item.name
        const info=document.createElement('small')
        info.textContent=item.count+' 块 · '+item.size+' × '+item.size
        content.append(info)
        btn.append(content)
        row.append(btn)
        btn.onclick=()=>{
          try { if (!current) api.openProject(store.read(item.id),item.id);close() }
          catch (err) {close();api.toast(err.message)}
        }
        if (current) {
          const tag=document.createElement('span')
          tag.textContent='当前作品'
          row.append(tag)
        } else {
          const del=document.createElement('button')
          del.className='plain'
          del.setAttribute('aria-label','删除作品 '+item.name)
          del.innerHTML=icon('trash',18)
          del.onclick=()=>confirm('删除作品','删除本地保存的作品后无法撤销。','删除',()=>{
            store.remove(item.id)
            projects()
          })
          row.append(del)
        }
        models.append(row)
      }
    }
    list()
    remember().then(list)
    $('#cottage').onclick=()=>{close();api.openProject(cottage())}
    $('#sandwich').onclick=()=>{close();api.openProject(roujiamo())}
    $('#export').onclick=()=>exportDoc(api.project())
    $('#import').onclick=()=>input.click()
  }
  input.onchange=async()=>{
    const file=input.files?.[0]
    if (!file) return
    input.value=''
    try {
      if (file.size>14000000) throw Error('文件过大')
      const doc=decode(JSON.parse(await file.text()))
      api.openProject(doc)
      close()
      api.toast('已导入作品')
    } catch {
      close()
      api.toast('未能读取作品，请选择积木工坊导出的 JSON 文件',3000)
    }
  }
  const designApi={...api,show,close,remember}
  return { help,confirm,rename,start,projects,assistant:()=>architect(designApi),
    guide:()=>architect(designApi,api.project()),design:()=>designer(api),paint:()=>paintPanel(api.color(),api.chooseColor) }
}

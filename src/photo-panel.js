import {icon} from './icons.js'
import {loadPhoto,subjectMask,fromPhoto} from './generator/photo.js'

export const photoControls=()=>`
  <input type="file" id="pick-image" accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,image/gif" hidden>
  <button id="drop-image">${icon('photo',32)}<b>选择或拖入一张图片</b>
    <span>也可以直接粘贴 · 20 MB 以内</span></button>
  <div id="photo-options" hidden>
    <div class="source-head"><b>物品轮廓</b><button id="replace-image">换一张</button></div>
    <div class="mask-editor">
      <div class="mask-view"><canvas id="cutout" aria-label="在原图上涂抹以擦除或恢复背景"></canvas></div>
      <div id="brush"><button id="rub" aria-pressed="true">${icon('erase',15)}擦除</button>
        <button id="restore" aria-pressed="false">${icon('paint',15)}恢复</button>
        <button id="undo-stroke">${icon('undo',15)}撤销</button></div>
    </div>
    <div class="designer-row"><span>背景</span>
      <select id="background" aria-label="处理背景"><option value="auto">自动识别</option><option value="remove">去掉底色</option><option value="keep">保留原图</option></select>
      <button id="reset-mask">重置轮廓</button>
    </div>
    <label class="designer-row" id="tolerance-row" hidden>去底范围<input id="tolerance" type="range" min="5" max="125" value="38"></label>
    <div class="choice" id="photo-mode"><button data-mode="statue" class="active">立体模型</button>
      <button data-mode="relief">浮雕</button><button data-mode="mosaic">平面拼画</button></div>
    <label class="designer-row">精细度<input type="range" id="resolution" min="10" max="32" step="2" value="22"><output id="grid-label">22 格</output></label>
    <label class="designer-row" id="depth-row">厚度<input id="depth" type="range" min="10" max="100" step="5" value="55"><output id="depth-label">55%</output></label>
  </div>
  <p class="draft-tip" id="photo-tip">建议使用背景简单的正面照。图片只在本机处理，原图不会存入作品。</p>`

export function photoPanel(root,{active,select,schedule,error,clear}) {
  const $=id=>root.querySelector('#'+id)
  const canvas=$('cutout')
  const ctx=canvas.getContext('2d')
  let fileName,image,mask,brush='rub',stroke,mode='statue',loading=0
  const strokes=[]
  function displayMask() {
    const copy=new ImageData(new Uint8ClampedArray(image.data),image.width,image.height)
    for(let i=0;i<mask.length;i++) copy.data[4*i+3]=mask[i]
    ctx.putImageData(copy,0,0)
    $('undo-stroke').disabled=!strokes.length
  }
  function cut() {
    if (!image) return
    strokes.length=0
    mask=subjectMask(image,$('background').value,+$('tolerance').value)
    $('tolerance-row').hidden=$('background').value!=='remove'
    displayMask()
    schedule(0)
  }
  const setMode=next=>{
    mode=next
    const flat=mode==='mosaic'
    $('depth-row').hidden=flat
    $('photo-tip').textContent=mode==='statue' ? '根据轮廓估算厚度，背面沿用正面配色。可在原图涂掉多余背景。':
      flat?'用一层彩色薄板拼成画，适合图标和图案。':'按轮廓和明暗堆叠薄板，从上方看效果更好。'
    for(const btn of root.querySelectorAll('[data-mode]')) {
      btn.classList.toggle('active',btn.dataset.mode===mode)
      btn.setAttribute('aria-pressed',btn.dataset.mode===mode)
    }
  }
  async function read(file) {
    if (!file) return
    const ticket=++loading
    select('photo',false)
    clear('正在提取轮廓…')
    image=mask=null; stroke=null
    $('photo-options').hidden=true
    $('drop-image').hidden=false
    try {
      const next=await loadPhoto(file)
      if(!root.isConnected || ticket!==loading) return
      image=next
      fileName=(file.name.replace(/\.[^.]*$/,'').trim().slice(0,20)||'图片')+'积木'
      canvas.width=image.width;canvas.height=image.height
      $('photo-options').hidden=false
      $('drop-image').hidden=true
      $('background').value='auto'
      $('tolerance').value=38
      setMode(mode)
      cut()
    } catch(e) {
      if(ticket===loading && active()) error(e.message)
    }
  }
  $('drop-image').onclick=$('replace-image').onclick=()=>$('pick-image').click()
  $('pick-image').onchange=e=>{read(e.target.files[0]);e.target.value=''}
  root.addEventListener('dragover',e=>{e.preventDefault(); root.classList.add('dropping')})
  root.addEventListener('dragleave',e=>{if(!root.contains(e.relatedTarget)) root.classList.remove('dropping')})
  root.addEventListener('drop',e=>{
    e.preventDefault();root.classList.remove('dropping')
    read(e.dataTransfer.files[0])
  })
  $('background').onchange=cut
  $('reset-mask').onclick=cut
  $('tolerance').oninput=cut
  for(const btn of root.querySelectorAll('[data-mode]')) btn.onclick=()=>{setMode(btn.dataset.mode);schedule(0)}
  $('resolution').oninput=$('depth').oninput=()=>{
    $('grid-label').textContent=$('resolution').value+' 格'
    $('depth-label').textContent=$('depth').value+'%'
    schedule(120)
  }
  for (const key of ['rub','restore']) $(key).onclick=()=>{
    brush=key
    for(const id of ['rub','restore']) $(id).setAttribute('aria-pressed',key===id)
  }
  $('undo-stroke').onclick=()=>{
    if(!strokes.length) return
    mask=strokes.pop();displayMask();schedule(0)
  }
  function sample(e) {
    if (!stroke || e.pointerId!==stroke.id) return
    const r=canvas.getBoundingClientRect(), ratio=canvas.width/r.width
    const x=(e.clientX-r.left)*ratio,y=(e.clientY-r.top)*ratio
    const radius=Math.max(.8,ratio*(e.pointerType==='touch'?10:6))
    const gap=Math.hypot(x-stroke.x,y-stroke.y)
    const count=Math.max(1,Math.min(300,Math.ceil(gap/radius*2)))
    for (let n=1;n<=count;n++) {
      const u=stroke.x+(x-stroke.x)*n/count,v=stroke.y+(y-stroke.y)*n/count
      for (let j=Math.max(0,Math.floor(v-radius));j<=Math.min(image.height-1,v+radius);j++)
        for (let i=Math.max(0,Math.floor(u-radius));i<=Math.min(image.width-1,u+radius);i++) {
          if ((i+.5-u)**2+(j+.5-v)**2>radius**2) continue
          const k=i+j*image.width
          mask[k]=brush==='rub'?0:image.data[4*k+3]
        }
    }
    stroke.x=x;stroke.y=y
    displayMask()
  }
  canvas.onpointerdown=e=>{
    if (stroke || e.button!==0 || !image) return
    const r=canvas.getBoundingClientRect()
    canvas.setPointerCapture(e.pointerId)
    strokes.push(mask.slice())
    if (strokes.length>12) strokes.shift()
    stroke={id:e.pointerId,x:(e.clientX-r.left)*image.width/r.width,y:(e.clientY-r.top)*image.height/r.height}
    sample(e)
  }
  canvas.onpointermove=sample
  canvas.onlostpointercapture=e=>{
    if(e.pointerId===stroke?.id) {stroke=null;schedule(0)}
  }
  return {
    read,
    result() {
      if(!image) return null
      const doc=fromPhoto(image,{mask,mode,side:+$('resolution').value,depth:+$('depth').value,name:fileName})
      return {doc,view:mode==='statue'?'statue':mode==='relief'?'relief':'top',
        caption:mode==='statue'?'按轮廓估算的立体模型':mode==='relief'?'多层薄板浮雕':'单层彩色拼画'}
    },
    stop(){loading++},
  }
}

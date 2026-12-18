import { icon } from './icons.js'
import { fromText } from './generator/text.js'
import { buildSteps } from './generator/plan.js'
import { promptControls, promptPanel } from './prompt.js'
import { photoControls, photoPanel } from './photo-panel.js'
import { guideControls, guidePanel } from './guide.js'
import { studyView, viewTools } from './study.js'

export function architect(api,existing=null) {
  if(existing && !existing.bricks.length) return
  if(!existing) api.remember()
  api.show(existing?'搭建步骤':'帮我搭',`
    <div id="workspace">
      <div id="spec">
        <div class="switch-source">
          <button data-src="text">${icon('text',17)}文字描述</button>
          <button data-src="photo">${icon('photo',18)}上传图片</button>
        </div>
        <div id="by-text">${promptControls()}</div>
        <div id="by-photo" hidden>${photoControls()}</div>
      </div>
      <div id="manual" hidden>${guideControls()}</div>
      <div id="draft-preview">
        <div id="model-area">
          <div id="preview-empty" hidden>${icon('blocks',42)}<span></span>
            <button id="try-photo" class="btn primary" hidden>${icon('photo',17)}上传参考图</button>
          </div>
          <div id="draft-bar"><b id="preview-name"></b>${viewTools()}</div>
          <div id="preview-caption"></div>
        </div>
        <div class="design-stats" aria-live="polite">
          <span>${icon('build',18)}<b id="model-count"></b></span>
          <span>${icon('grid',17)}<b id="model-size"></b></span>
          <span>${icon('layers',17)}<b id="model-steps"></b></span>
        </div>
      </div>
      <div class="design-bottom">
        <span id="design-feedback" role="status"></span>
        <div><button id="show-steps" class="btn light"></button>
        <button id="accept-design" class="btn primary"></button></div>
      </div>
    </div>`,'architect')
  const root=document.querySelector('#workspace')
  const $=id=>root.querySelector('#'+id)
  const modal=root.closest('dialog')
  const view=studyView($('model-area'))
  const guide=guidePanel(root,view,api.preview)
  const action=$('accept-design'),toggle=$('show-steps')
  const feedback=$('design-feedback')
  const photoOn=()=>mode==='photo' && !reading && modal.open
  let mode='text',draft,steps,reading=false,debounce,caption='',orientation='normal'
  const prompt=promptPanel(root,{generate,schedule})
  const photo=photoPanel(root,{active:photoOn,select,schedule:delay=>{if(photoOn()) schedule(delay)},error,clear})
  const tabs=root.querySelectorAll('[data-src]')
  const onPaste=e=>{
    const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
    if (!file || existing || reading) return
    e.preventDefault()
    photo.read(file)
  }
  modal.addEventListener('paste',onPaste)
  modal.addEventListener('close',()=>{
    clearTimeout(debounce)
    prompt.stop()
    photo.stop()
    guide.pause()
    modal.removeEventListener('paste',onPaste)
    view.hide()
    root.remove()
  },{once:true})

  function updateButtons() {
    action.disabled=!draft && !existing
    toggle.disabled=!draft
    action.innerHTML=existing?'完成':icon('plus',17)+'另存为新作品'
    toggle.innerHTML=reading?icon('cube',17)+'完整模型':icon('layers',17)+'搭建步骤'
    $('back-editor').hidden=!!existing
  }
  function clear(msg) {
    draft=null
    root.classList.add('draft-empty')
    $('preview-empty').hidden=false
    $('try-photo').hidden=true
    $('preview-empty').querySelector('span').textContent=msg
    feedback.textContent=''
    feedback.classList.remove('issue')
    updateButtons()
  }
  function error(message) {
    clear(message)
    $('try-photo').hidden=mode!=='text'
    feedback.textContent=mode==='photo'?'可尝试更换图片或调整背景。':'试试「红色跑车」或「大熊猫」。'
    feedback.classList.add('issue')
  }
  function preview(doc,viewMode,detail) {
    steps=buildSteps(doc)
    draft=doc
    caption=detail
    orientation=viewMode
    root.classList.remove('draft-empty')
    $('preview-empty').hidden=true
    $('preview-name').textContent=doc.name
    $('model-count').textContent=doc.bricks.length+' 块'
    $('model-size').textContent=doc.size+' × '+doc.size
    $('model-steps').textContent=steps.length+' 步'
    $('preview-caption').textContent=caption
    feedback.classList.remove('issue')
    feedback.textContent=existing?'查看步骤不会改动作品。':'保留原作品，新作品可逐块编辑。'
    view.set(doc,viewMode)
    updateButtons()
  }
  function generate() {
    clearTimeout(debounce)
    if(reading || !modal.open || existing) return
    try {
      if (mode==='photo') {
        const data=photo.result()
        if (!data) {clear('添加图片后，立体预览会出现在这里。');return}
        preview(data.doc,data.view,data.caption)
      } else {
        if (!prompt.value()) {clear('输入一个物品名，或试试下方的例子。');return}
        const {doc,glyph,items}=fromText(prompt.value())
        const note=glyph?'含系统图符轮廓 · 背面为估算':'识别到 '+items.join('、')+' · 拖动旋转'
        preview(doc,glyph?'statue':'normal',note)
      }
    } catch (e) {error(e.message)}
  }
  function schedule(delay) {
    clearTimeout(debounce)
    action.disabled=toggle.disabled=true
    debounce=setTimeout(generate,delay)
  }
  function select(next,render=true) {
    if (existing || reading) return
    clearTimeout(debounce)
    prompt.stop()
    mode=next
    for(const btn of tabs) btn.setAttribute('aria-pressed',btn.dataset.src===mode)
    $('by-text').hidden=next!=='text'
    $('by-photo').hidden=next!=='photo'
    if(render) generate()
  }
  function readPlan(on) {
    if (!draft) return
    const doc=draft
    reading=on
    root.classList.toggle('reading',reading)
    root.classList.toggle('just-view',!!existing && !on)
    prompt.stop()
    guide.pause()
    $('spec').hidden=on || !!existing
    $('manual').hidden=!on
    if (on) guide.start(doc,steps)
    else {
      view.show(doc.bricks)
      $('preview-caption').textContent=caption
    }
    updateButtons()
  }
  for(const b of tabs) b.onclick=()=>select(b.dataset.src)
  $('try-photo').onclick=()=>{select('photo');$('pick-image').click()}
  for(const btn of root.querySelectorAll('[data-look]')) btn.onclick=()=>{
    view.reset(btn.dataset.look==='reset'?orientation:btn.dataset.look)
  }
  toggle.onclick=()=>readPlan(!reading)
  $('back-editor').onclick=()=>readPlan(false)
  action.onclick=()=>{
    if(existing) {api.close();return}
    if(!draft || action.disabled) return
    const doc=draft
    guide.pause()
    api.close()
    api.openProject(doc)
    if (orientation==='top'||orientation==='relief') api.stage.orient('top')
    if (orientation==='statue') api.stage.orient('front')
    api.toast('已新建作品 · 点底板旁的叠层按钮查看步骤',2600)
  }
  if(existing) {
    try {
      preview(existing,'normal','拖动旋转 · 滚轮缩放')
      readPlan(true)
    } catch(e) {
      api.close()
      api.toast(e.message,3000)
    }
  } else {
    select('text')
    if(!matchMedia('(pointer:coarse)').matches) {
      $('brief').focus({preventScroll:true})
      $('brief').select()
    }
  }
}

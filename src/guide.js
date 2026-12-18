import { icon } from './icons.js'
import { materials } from './generator/plan.js'
import { booklet } from './generator/booklet.js'
import { download } from './storage.js'

export const guideControls=()=>`
  <div class="source-head"><b id="manual-name"></b><button id="back-editor">${icon('back',14)}修改设计</button></div>
  <div class="step-head">
    <strong id="step-label" aria-live="polite"></strong>
    <button id="play-steps"></button>
  </div>
  <div class="step-slider">
    <button id="step-back" aria-label="上一步">${icon('back',18)}</button>
    <input id="step-range" type="range" min="1" value="1" aria-label="搭建进度">
    <button id="step-forward" aria-label="下一步">${icon('arrow',18)}</button>
  </div>
  <p id="step-action" class="draft-tip"></p>
  <div class="choice" id="supply"><button data-list="some" class="active">本步零件</button><button data-list="all">全部零件</button></div>
  <div id="part-list"></div>
  <button id="save-plan" class="btn light">${icon('download',17)}下载可打印图纸</button>`

export function guidePanel(root,view,preview) {
  const $=id=>root.querySelector('#'+id)
  let doc,steps,index=0,timer,all=false
  const slider=$('step-range')
  function paintParts() {
    const rows=materials(all?doc.bricks:steps[index].bricks)
    const list=$('part-list')
    list.replaceChildren()
    for(const {name,shape,color,n} of rows) {
      const row=document.createElement('div')
      const img=new Image()
      img.alt=''
      img.src=preview(shape,color)
      const label=document.createElement('span')
      const hex=document.createElement('small')
      const count=document.createElement('b')
      label.textContent=name
      hex.textContent=color.toUpperCase()
      count.textContent='× '+n
      label.append(hex)
      row.append(img,label,count)
      list.append(row)
    }
    list.scrollTop=0
  }
  function playButton() {
    $('play-steps').innerHTML=timer?icon('pause',15)+'暂停':icon('play',15)+(index===steps.length-1?'重播':'自动播放')
  }
  function pause() {
    clearInterval(timer);timer=null
    if(steps) playButton()
  }
  function render(i) {
    index=Math.min(steps.length-1,Math.max(0,i))
    const step=steps[index]
    const before=steps.slice(0,index).flatMap(s=>s.bricks)
    const action=step.resting?'平放在光面上':step.under?'从下方补扣':step.y===0?'从底板开始':'从上方拼搭'
    $('step-label').textContent='第 '+(index+1)+' / '+steps.length+' 步'
    $('step-action').textContent=action+' · 新增 '+step.bricks.length+' 块，累计 '+(before.length+step.bricks.length)+' 块'
    $('step-back').disabled=index===0
    $('step-forward').disabled=index===steps.length-1
    slider.value=index+1
    view.show([...before.map(b=>({...b,color:'#b8d1e3'})),...step.bricks])
    if (index===steps.length-1) pause()
    else playButton()
    if(!all || !index) paintParts()
    $('preview-caption').textContent=step.under?'浅蓝为已搭部分 · 可点仰视查看底面':'浅蓝为已搭部分 · 本步显示原色'
  }
  function go(i) { pause();render(i) }
  slider.oninput=()=>go(+slider.value-1)
  $('step-back').onclick=()=>go(index-1)
  $('step-forward').onclick=()=>go(index+1)
  $('play-steps').onclick=()=>{
    if(timer) {pause();return}
    if(index===steps.length-1) render(0)
    if(steps.length===1) return
    timer=setInterval(()=>render(index+1),950)
    playButton()
  }
  for (const btn of root.querySelectorAll('[data-list]')) btn.onclick=()=>{
    all=btn.dataset.list==='all'
    for(const other of root.querySelectorAll('[data-list]')) other.classList.toggle('active',btn===other)
    paintParts()
  }
  $('save-plan').onclick=()=>{
    pause()
    download(new Blob([booklet(doc,steps)],{type:'text/html;charset=utf-8'}),doc.name+'-搭建图纸.html')
  }
  return {
    pause,
    start(full,plan){
      doc=full;steps=plan
      $('manual-name').textContent=full.name
      slider.max=plan.length
      slider.disabled=plan.length===1
      $('play-steps').disabled=plan.length===1
      render(0)
    },
  }
}

import { icon } from './icons.js'
import { subjects } from './generator/lexicon.js'

const ideas=['戴红围巾的橘猫','红白火箭','蓝顶城堡','肉夹馍','小黄鸭','双层巴士',
  '一朵向日葵','红色跑车','白色机器人','粉色小猪','蓝色屋顶的小屋','绿色小恐龙',
  '宇航员和火箭','草莓蛋糕','一棵樱花树','红色灯塔','一张桌子和两把椅子','一只大熊猫']

export const promptControls=()=>`
  <label for="brief">想搭什么？</label>
  <div class="brief-box">
    <textarea id="brief" rows="3" maxlength="120" spellcheck="false" placeholder="试试“一辆蓝色跑车和两棵树”"></textarea>
    <div class="brief-actions">
      <button id="speak" aria-label="语音输入">${icon('voice',17)}语音</button>
      <button id="regenerate">生成预览 ${icon('arrow',14)}</button>
    </div>
  </div>
  <div id="speak-note" hidden>
    <span>使用设备上的中文语音识别。请说出物品名称和颜色。</span>
    <button id="speak-confirm">开始说话</button><button id="speak-cancel">取消</button>
  </div>
  <div class="idea-controls">
    <div class="source-head"><b>试试这些</b><button id="shuffle">${icon('shuffle',16)}换一组</button></div>
    <div class="idea-list" id="prompts"></div>
    <button id="open-catalog">${icon('blocks',18)}查看 ${subjects.length} 种立体造型 ${icon('arrow',15)}</button>
    <p class="draft-tip">可以指定颜色、数量，最多组合 5 件。输入常见物品名，或上传参考图自由塑形。</p>
  </div>
  <div id="catalog" hidden><div class="source-head"><b>立体造型库</b><button id="catalog-close">收起</button></div>
    <div class="catalog-scroll"></div></div>`

export function promptPanel(root,{generate,schedule}) {
  const $=id=>root.querySelector('#'+id)
  const field=$('brief')
  field.value=ideas[0]
  let group=0,rec
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  $('speak').hidden=!Speech || !('processLocally' in Speech.prototype)
  function stop() {
    if(rec) {
      const current=rec
      rec=null
      current.abort()
    }
    $('speak-note').hidden=true
    $('speak').innerHTML=icon('voice',17)+'语音'
  }
  function speechMessage(text,retry=false) {
    $('speak-note').hidden=false
    $('speak-confirm').hidden=!retry
    $('speak-note').querySelector('span').textContent=text
  }
  $('speak').onclick=()=>{
    if (rec || !$('speak-note').hidden) {stop();return}
    speechMessage('仅使用设备上的中文语音识别。点击开始后，请说出想搭的物品。',true)
  }
  $('speak-cancel').onclick=stop
  $('speak-confirm').onclick=()=>{
    try {
      const voice=new Speech()
      rec=voice
      voice.lang='zh-CN'
      voice.processLocally=true
      voice.interimResults=false
      voice.continuous=false
      let error=false
      voice.onresult=e=>{
        if(rec!==voice) return
        field.value=e.results[0][0].transcript.slice(0,120).replace(/[。，！？]+$/,'')
        generate()
      }
      voice.onerror=e=>{
        if(rec!==voice) return
        error=true
        speechMessage(e.error==='language-not-supported'?'设备没有离线中文语音包，请直接输入文字。':'未能识别语音，请检查麦克风权限，或直接输入文字。',true)
      }
      voice.onend=()=>{
        if(rec!==voice) return
        rec=null
        $('speak').innerHTML=icon('voice',17)+'语音'
        if(!error) $('speak-note').hidden=true
      }
      voice.start()
      speechMessage('请说出物品名称、颜色或数量…')
      $('speak').textContent='停止录音'
    } catch {
      rec=null
      speechMessage('这台设备暂时无法听写，请直接输入文字。')
    }
  }
  function choose(text) {
    field.value=text
    catalog(false)
    generate()
  }
  function chip(text) {
    const btn=document.createElement('button')
    btn.textContent=text
    btn.onclick=()=>choose(text)
    return btn
  }
  function catalog(on) {
    root.querySelector('.idea-controls').hidden=on
    $('catalog').hidden=!on
  }
  for(const section of new Set(subjects.map(s=>s.category))) {
    const grid=document.createElement('div')
    grid.className='idea-list'
    const title=document.createElement('b')
    title.textContent=section
    grid.append(title,...subjects.filter(s=>s.category===section).map(s=>chip(s.title)))
    root.querySelector('.catalog-scroll').append(grid)
  }
  $('catalog-close').onclick=()=>catalog(false)
  $('open-catalog').onclick=()=>catalog(true)
  const fill=()=>$('prompts').replaceChildren(...ideas.slice(group,group+6).map(chip))
  fill()
  $('shuffle').onclick=()=>{group=(group+6)%ideas.length;fill()}
  $('regenerate').onclick=generate
  field.onkeydown=e=>{
    if(e.key==='Enter' && !e.isComposing) {e.preventDefault();generate()}
  }
  field.oninput=e=>{if(!e.isComposing) schedule(360)}
  field.oncompositionend=()=>schedule(400)
  return {stop,value:()=>field.value.trim()}
}

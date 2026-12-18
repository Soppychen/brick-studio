import {Stage} from './stage.js'
import {icon} from './icons.js'

let viewport
// Use a separate, reusable WebGL scene so a draft never touches the main
// history, autosave, camera or selection. All steps keep the same framing.
export function studyView(host) {
  if (!viewport) viewport=makeStudy()
  host.prepend(viewport.el)
  return viewport
}
function makeStudy() {
  const el=document.createElement('div')
  el.className='study'
  el.innerHTML='<div class="study-shadow"><div></div></div><canvas aria-label="旋转查看搭建预览" tabindex="0"></canvas><div class="study-frame"></div>'
  const canvas=el.querySelector('canvas')
  const shadow=el.querySelector('.study-shadow div')
  const stage=new Stage(canvas,el.querySelector('.study-frame'),{
    onCamera(yaw,pitch,zoom,corners,visible) {
      shadow.hidden=!visible||pitch<0
      shadow.style.clipPath='polygon('+corners.map(p=>p.x+'px '+p.y+'px').join(',')+')'
    },
  })
  stage.sun.shadow.mapSize.set(1024,1024)
  const points=new Map()
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,[e.clientX,e.clientY])
  }
  const span=()=>{
    const [a,b]=points.values()
    return Math.max(4,Math.hypot(a[0]-b[0],a[1]-b[1]))
  }
  canvas.onpointermove=e=>{
    if(!points.has(e.pointerId)) return
    const [x,y]=points.get(e.pointerId)
    const prev=points.size===2 && span()
    points.set(e.pointerId,[e.clientX,e.clientY])
    if(!stage.doc) return
    if(prev) stage.magnify(span()/prev)
    else if (e.buttons===2||e.shiftKey) stage.pan(e.clientX-x,e.clientY-y)
    else stage.orbit(e.clientX-x,e.clientY-y)
  }
  canvas.onlostpointercapture=e=>points.delete(e.pointerId)
  canvas.onwheel=e=>{
    e.preventDefault()
    if(stage.doc) stage.magnify(Math.exp(-Math.sign(e.deltaY)*.13))
  }
  canvas.onkeydown=e=>{
    const dir={ArrowLeft:[-22,0],ArrowRight:[22,0],ArrowUp:[0,22],ArrowDown:[0,-22]}[e.key]
    if(dir && stage.doc) {e.preventDefault();stage.orbit(...dir)}
  }
  let model,angle
  function reset(side=angle) {
    if (!model) return
    const [yaw,pitch]=({front:[0,.055],top:[0,1.5707],bottom:[0,-1.5707],
      statue:[.24,.19],relief:[.12,1.25],normal:[.48,.36]})[side]
    // Compute bounds against the entire object even during a partial build.
    stage.bounds=stage.fit(yaw,pitch,model)
    stage.yaw=yaw;stage.pitch=pitch
    stage.target.copy(stage.bounds.target)
    stage.zoom=1
    stage.tween=null
    stage.resize()
  }
  return {el,reset,
    set(doc,view) {
      model=doc
      angle=view
      stage.setDocument(doc,true)
      reset()
    },
    show(bricks) { stage.setDocument({...model,bricks}) },
    hide() { points.clear();model=null;el.remove() },
  }
}

export function viewTools(){
  return '<div class="study-views" aria-label="预览视角"><button data-look="front">正面</button>'+
    '<button data-look="top">俯视</button><button data-look="bottom">仰视</button>'+
    '<button data-look="reset" aria-label="重置预览视角">'+icon('home',16)+'</button></div>'
}

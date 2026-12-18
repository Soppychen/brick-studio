import * as T from 'three'
import { UNIT, dimensions, top, nearestCell, shapeKey } from './parts.js'
import { Board } from './world.js'
import { plastic, lightStage, position, assemble, addBaseSockets, single, release } from './plastic.js'
import { trimGeometryCache } from './geometry.js'

const radians = Math.PI / 180
const defaultYaw = 31*radians, defaultPitch = 29*radians
const clamp = T.MathUtils.clamp
const up = new T.Vector3(0,1,0)
const easeOut = x => 1 - (1-x)**3
const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches

// The mask is rendered only when a piece is selected or in hand. Drawing a
// silhouette avoids putting any extra lines over the studs of a custom mould.
function silhouette() {
  const buffer = new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const white = new T.MeshBasicMaterial()
  const pass = new T.Scene()
  const camera = new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mat = new T.ShaderMaterial({
    uniforms:{ mask:{value:buffer.texture}, pixel:{value:new T.Vector2()}, tint:{value:new T.Color()} },
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`
      uniform sampler2D mask;
      uniform vec2 pixel;
      uniform vec3 tint;
      varying vec2 st;
      void main(){
        float m = texture2D(mask,st).a;
        float edge=0., inner=0.;
        for (int i=0; i<12; i++) {
          float a = float(i)*.52359878;
          vec2 offset = vec2(cos(a),sin(a))*pixel;
          edge=max(edge, texture2D(mask,st+offset*3.0).a);
          inner=max(inner, texture2D(mask,st+offset*1.1).a);
        }
        float outline = max(0.,edge-m);
        if(outline < .02) discard;
        gl_FragColor = vec4(mix(tint,vec3(1.),inner*.93),outline);
        #include <colorspace_fragment>
      }`,
  })
  pass.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  const mask = new T.Scene()
  mask.overrideMaterial = white
  return {
    mask,
    resize(w,h,dpr) {
      buffer.setSize(Math.round(w*dpr),Math.round(h*dpr))
      mat.uniforms.pixel.value.set(1/w,1/h)
    },
    draw(renderer,cam,color) {
      mat.uniforms.tint.value.set(color)
      renderer.setRenderTarget(buffer)
      renderer.render(mask,cam)
      renderer.setRenderTarget(null)
      renderer.autoClear = false
      renderer.render(pass,camera)
      renderer.autoClear = true
    },
  }
}
export class Stage {
  constructor(canvas, frame, ui) {
    this.canvas=canvas
    this.frame=frame
    this.ui=ui
    this.renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.scene = new T.Scene()
    this.camera = new T.OrthographicCamera(-20,20,20,-20,0.05,250)
    this.sun = lightStage(this.scene)
    this.world = new T.Group()
    this.hand = new T.Group()
    this.solid = plastic()
    this.ghost = plastic(true)
    this.outline = silhouette()
    this.mark = new T.Group()
    this.outline.mask.add(this.mark)
    this.scene.add(this.world, this.hand)
    this.ray = new T.Raycaster()
    this.target = new T.Vector3()
    this.right = new T.Vector3()
    this.vertical = new T.Vector3()
    this.yaw = defaultYaw
    this.pitch = defaultPitch
    this.zoom = 1
    this.showAbove=true
    this.showBelow=false
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas)
    this.resizeObserver.observe(frame)
    this.canvas.addEventListener('webglcontextrestored',()=>{
      this.sun.shadow.needsUpdate=true
      this.invalidate()
    })
  }
  setDocument(doc, fit = false) {
    this.cleanupHighlight()
    this.hoverId = null
    this.pop = null
    this.doc = doc
    this.board = new Board(doc)
    release(this.world)
    this.baseSockets=null
    const active = assemble(this.world,this.solid,doc,this.board)
    trimGeometryCache(active)
    this.solid.setVolume(this.board)
    this.ghost.grid.value.setScalar(doc.size)
    const h = this.board.maxY*UNIT
    const extent = Math.max(doc.size*0.80, h*0.65+doc.size*0.44)+2
    this.sun.target.position.set(0,h/2,0)
    this.sun.position.set(-17,34,22).normalize().multiplyScalar(extent*2.6).add(this.sun.target.position)
    Object.assign(this.sun.shadow.camera,{
      left:-extent,right:extent,top:extent,bottom:-extent,near:.1,far:extent*5,
    })
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.needsUpdate = true
    if (fit || !this.bounds) this.home(false)
    else this.sync()
    this.world.updateMatrixWorld(true)
    this.invalidate()
  }
  resize() {
    if (!this.doc) return
    const rect = this.canvas.getBoundingClientRect()
    const area = this.frame.getBoundingClientRect()
    this.w = Math.max(1,rect.width)
    this.h = Math.max(1,rect.height)
    this.dpr = Math.min(window.devicePixelRatio || 1,2, Math.sqrt(5500000/(this.w*this.h)))
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(this.w,this.h,false)
    this.outline.resize(this.w,this.h,this.dpr)
    this.cx = area.left - rect.left + area.width/2
    this.cy = area.top - rect.top + area.height/2
    this.fitScale = Math.min(Math.max(120,area.width)/this.bounds.w,Math.max(120,area.height)/this.bounds.h)
    this.sync()
  }
  get scale() { return this.fitScale*this.zoom }
  sync() {
    const {camera,scale,yaw,pitch,target} = this
    const vector = new T.Vector3(Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw))
    this.right.crossVectors(up,vector).normalize()
    this.vertical.crossVectors(vector,this.right).normalize()
    const dist = Math.max(100,this.board.maxY*UNIT+90)
    camera.position.copy(vector).multiplyScalar(dist).add(target)
    camera.near=0.05
    camera.far=dist*2.5
    camera.lookAt(target)
    camera.left = -this.cx / scale
    camera.right = (this.w-this.cx) / scale
    camera.top = this.cy / scale
    camera.bottom = (this.cy-this.h) / scale
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    this.syncBase()
    this.ui.onCamera?.(yaw,pitch,this.zoom,this.projectFloor(),this.baseVisible)
    this.invalidate()
  }
  project(world) {
    const p = world.clone().project(this.camera)
    return {x:(p.x+1)*this.w/2,y:(1-p.y)*this.h/2}
  }
  projectFloor() {
    const r = this.doc.size / 2
    return [[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,z])=>this.project(new T.Vector3(x,-1.02,z)))
  }
  syncBase() {
    const below=this.pitch<0
    this.baseVisible=this.doc.bricks.length===0 || (below?this.showBelow:this.showAbove)
    if (below && this.baseVisible && !this.baseSockets) {
      this.baseSockets=addBaseSockets(this.world,this.solid,this.doc)
    }
    for (const o of this.world.children) {
      const part=o.userData.base
      if (part) o.visible=this.baseVisible && (part!=='sockets' || below)
    }
    this.solid.showFloor.value=Number(this.baseVisible)
  }
  toggleBase() {
    if (this.pitch<0) this.showBelow=!this.showBelow
    else this.showAbove=!this.showAbove
    this.sync()
    return this.baseVisible
  }
  fit(yaw,pitch,doc=this.doc) {
    const r = doc.size/2
    const cos = Math.cos(yaw), sin = Math.sin(yaw)
    const cp = Math.cos(pitch), sp = Math.sin(pitch)
    const extent = (Math.abs(sin)+Math.abs(cos))*r
    let max = extent*Math.abs(sp)+.22*cp
    const min = -extent*Math.abs(sp)-.62*cp
    for (const b of doc.bricks) {
      const [w,d] = dimensions(b.shape,b.turn)
      const x = b.x-r+(sin*sp<0?w:0)
      const z = b.z-r+(cos*sp<0?d:0)
      max = Math.max(max,(top(b)*UNIT+.22)*cp - (sin*x+cos*z)*sp)
    }
    return {
      w:extent*2+0.65,h:max-min+.68,
      target:new T.Vector3(0,(min+max)*.5/Math.max(.06,cp),0),
    }
  }
  home(animate = true) {
    this.savedAngle=null
    this.showAbove=true
    this.showBelow=false
    this.bounds = this.fit(defaultYaw,defaultPitch)
    if (!animate) {
      this.target.copy(this.bounds.target)
      this.yaw = defaultYaw
      this.pitch = defaultPitch
      this.zoom = 1
      this.tween = null
      this.resize()
    } else {
      this.resize()
      this.turnTo(defaultYaw,defaultPitch,this.bounds.target,1)
    }
  }
  orient(side) {
    if (this.savedAngle?.side===side && (side==='bottom' || side==='top')) {
      const {yaw,pitch,target,zoom}=this.savedAngle
      this.savedAngle=null
      this.turnTo(yaw,pitch,target,zoom)
      return
    }
    this.savedAngle=(side==='top' || side==='bottom') ? {
      side,yaw:this.yaw,pitch:this.pitch,target:this.target.clone(),zoom:this.zoom,
    } : null
    const az = {front:0,back:Math.PI,left:-Math.PI/2,right:Math.PI/2}
    const yaw = az[side] ?? 0
    const pitch = (side==='top'?89.995:side==='bottom'?-89.995:5)*radians
    const bounds = this.fit(yaw,pitch)
    const area=this.frame.getBoundingClientRect()
    const scale=Math.min(area.width/bounds.w,area.height/bounds.h)
    this.turnTo(yaw,pitch,bounds.target,Math.min(2,scale/this.fitScale))
  }
  turnTo(yaw,pitch,position,zoom) {
    const turn = Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw))
    this.tween = { t:performance.now(), from:this.target.clone(), to:position, turn, yaw:this.yaw,
      pitch:this.pitch, rise:pitch-this.pitch, zoom:this.zoom, dz:zoom-this.zoom }
    this.invalidate()
  }
  orbit(dx,dy) {
    this.tween = null
    this.savedAngle = null
    this.yaw -= dx*.008
    this.pitch = clamp(this.pitch+dy*.007,-89.995*radians,89.995*radians)
    this.sync()
  }
  pan(dx,dy) {
    this.tween = null
    this.target.addScaledVector(this.right,-dx/this.scale).addScaledVector(this.vertical,dy/this.scale)
    this.sync()
  }
  magnify(factor,x=this.cx,y=this.cy) {
    this.tween = null
    const prev = this.scale
    this.zoom = clamp(this.zoom*factor,.32,8)
    const delta = 1/prev-1/this.scale
    this.target.addScaledVector(this.right,(x-this.cx)*delta).addScaledVector(this.vertical,(this.cy-y)*delta)
    this.sync()
  }
  pick(clientX,clientY) {
    const rect = this.canvas.getBoundingClientRect()
    const x = clientX-rect.left, y = clientY-rect.top
    if (x<0 || y<0 || x>rect.width || y>rect.height) return null
    this.ray.setFromCamera({x:x/rect.width*2-1,y:1-y/rect.height*2},this.camera)
    const hit = this.ray.intersectObjects(this.world.children.filter(o=>o.visible),false)[0]
    if (!hit) return null
    const rec = hit.object.userData.objects[hit.instanceId]
    const b = this.board.bricks.get(rec.id)
    const offset = (this.doc.size-1)/2
    // When the ray touches the side of a stud, stay locked to its centre.
    const px = hit.object.userData.stud ? rec.x : hit.point.x
    const pz = hit.object.userData.stud ? rec.z : hit.point.z
    if (b) {
      const [u,v] = nearestCell(b.shape,b.turn,px+offset-b.x,pz+offset-b.z)
      const underside=this.pitch<0 && hit.face.normal.y<-.48
      return {x:b.x+u,z:b.z+v,y:underside?b.y:top(b),id:b.id,brick:b,underside}
    }
    if(this.pitch<0) return null
    const last = this.doc.size-1
    return {x:clamp(Math.round(px+offset),0,last),z:clamp(Math.round(pz+offset),0,last),y:0,id:0}
  }
  cleanupHighlight() {
    release(this.hand)
    release(this.mark)
    this.highlightKey = null
    this.mark.visible = false
  }
  highlight(b,style) {
    if (!b) {
      if (this.highlightKey) { this.cleanupHighlight(); this.invalidate() }
      return
    }
    const key = shapeKey(b.shape)+b.color+style
    const ghost = style === 'ghost' || style === 'blocked'
    if (this.highlightKey !== key) {
      this.cleanupHighlight()
      this.highlightKey = key
      const bad = style === 'blocked' || style === 'erase'
      this.stroke = bad ? '#f03539' : style === 'hover' ? '#499bff' : '#1063ed'
      single(this.mark,this.ghost,b.shape,b.color)
      this.mark.visible = true
      if (ghost) single(this.hand,this.ghost,b.shape,bad?'#ff3429':b.color)
    }
    const p=position(b,this.doc.size)
    if (ghost) p.y+=this.pitch<0?-.1:.1
    for (const group of [this.hand,this.mark]) {
      group.position.copy(p)
      group.rotation.y = -Math.PI/2*b.turn
    }
    this.invalidate()
  }
  animateDrop(id) {
    if (!motion()) return
    const pieces = []
    const m = new T.Matrix4()
    for (const mesh of this.world.children) {
      mesh.userData.objects.forEach((o,i) => {
        if (o.id !== id) return
        mesh.getMatrixAt(i,m)
        pieces.push({mesh,i,mat:m.clone(),y:o.y})
      })
    }
    this.pop = { time: performance.now(), pieces }
    this.invalidate()
  }
  invalidate() {
    if (this.pending) return
    this.pending = requestAnimationFrame(() => {
      this.pending = null
      this.draw()
    })
  }
  draw(clean = false) {
    if (this.tween) {
      const a=this.tween
      const t=motion()?easeOut(clamp((performance.now()-a.t)/320,0,1)):1
      this.target.lerpVectors(a.from,a.to,t)
      this.yaw=a.yaw+a.turn*t
      this.pitch=a.pitch+a.rise*t
      this.zoom=a.zoom+a.dz*t
      if (t>=1) this.tween=null
      this.sync()
    }
    if (this.pop) {
      const t=clean?1:clamp((performance.now()-this.pop.time)/145,0,1)
      for (const {mesh,i,mat,y} of this.pop.pieces) {
        mat.elements[13]=y+.49*(1-t)**2
        mesh.setMatrixAt(i,mat)
        mesh.instanceMatrix.needsUpdate=true
      }
      if (t>=1) this.pop=null
      else this.invalidate()
    }
    this.hand.visible = !clean
    this.renderer.render(this.scene,this.camera)
    if (this.mark.visible && !clean) this.outline.draw(this.renderer,this.camera,this.stroke)
  }
}

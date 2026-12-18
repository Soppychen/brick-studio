import * as T from 'three'
import { UNIT, cells, dimensions, hasStuds, height, top, shapeKey } from './parts.js'
import { shapeGeometry, boardGeometry, studGeometry, baseTubeGeometry } from './geometry.js'

// A small volume with one texel per stud per plate provides stable contact
// shadows in corners. It changes only when a construction changes, not on orbit.
function occupancy(board) {
  const size = board ? board.size + 4 : 1
  const layers = board ? Math.min(board.maxY + 5, 512) : 1
  const data = new Uint8Array(size*size*layers)
  if (board) {
    for (let z = 0; z < board.size; z++) {
      for (let x = 0; x < board.size; x++) {
        const index = (z+2)*size*layers + x+2
        data[index] = 255
        for (const b of board.at(x,z)) {
          const cover = b.shape.kind === 'flower' ? 90 : 255
          for (let i = b.y + 1; i <= Math.min(top(b),layers-3); i++) data[index + i*size] = cover
        }
      }
    }
  }
  const texture = new T.Data3DTexture(data,size,layers,size)
  texture.format = T.RedFormat
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  return texture
}

const shaderParameters = `
  varying vec3 shellPoint;
  uniform highp sampler3D occupancy;
  uniform vec3 volume;
  uniform vec2 gridSize;
  uniform float hoverFade;
  uniform float showFloor;
  float density(vec3 q) {
    if (showFloor<.5 && q.y<1.) return 0.;
    return texture(occupancy, q / volume).r;
  }
  float occlusion(vec3 pos, vec3 n) {
    vec3 pt = vec3(pos.x+volume.x*0.5,pos.y*2.5+1.0,pos.z+volume.z*0.5);
    vec3 a = abs(n);
    vec3 t = a.y>0.75 ? vec3(1.,0.,0.) : normalize(vec3(n.z,0.,-n.x));
    vec3 u = cross(n,t);
    vec3 axis = vec3(1.,2.5,1.);
    vec3 s = pt + n * vec3(.57,.67,.57);
    vec3 q = pt + n * axis * 1.35;
    vec3 x = t*axis;
    vec3 y = u*axis;
    float nearAO = density(s+x*.4) + density(s-x*.4) + density(s+y*.4) + density(s-y*.4);
    float midAO = density(s+x*.95+y*.95) + density(s-x*.95+y*.95)
                + density(s-x*.95-y*.95) + density(s+x*.95-y*.95);
    float farAO = density(q+x*1.8) + density(q-x*1.8) + density(q+y*1.8) + density(q-y*1.8);
    return min(.59, nearAO*.165 + midAO*.068 + farAO*.041 + .08*density(q));
  }
`
const shade = `
  vec3 worldN = inverseTransformDirection(normal, viewMatrix);
  float occ = 0.;
  if (volume.y > 1. && shellPoint.y > -0.005) occ = occlusion(shellPoint,worldN);
  if (vColor.w < -0.5 && worldN.y>.94) {
    vec2 cell = fract(shellPoint.xz+gridSize*.5)-.5;
    float foot = 1.0-smoothstep(.275,.447,length(cell));
    occ += foot*.28;
  }
  outgoingLight *= 1.-min(occ,.68)*vec3(1.0,.96,.85);
  float rim = pow(1.0-clamp(dot(normal,vec3(0.,0.,1.)),0.,1.),3.0);
  // Broad studio reflectors catch the rounded lips of the studs.
  vec3 refl = reflect(-inverseTransformDirection(vec3(0.,0.,1.), viewMatrix),worldN);
  float keyBox = pow(max(dot(refl,normalize(vec3(-.78,.54,.48))),0.),19.);
  float skyBox = pow(max(dot(refl,normalize(vec3(.28,.83,-.59))),0.),24.);
  float strip = pow(max(dot(refl,normalize(vec3(-.8,-.49,-.33))),0.),44.);
  outgoingLight += (1.-occ) * (.069*rim + .26*keyBox + .17*skyBox + .09*strip + vec3(.005,.006,.009));
  outgoingLight = mix(outgoingLight, vec3(.65,.86,1.), hoverFade);
`

export function plastic(ghost = false) {
  const material = new T.MeshPhongMaterial({
    vertexColors: true, specular: '#333338', shininess: 38,
    transparent: ghost, opacity: ghost ? 0.69 : 1, depthWrite: !ghost,
  })
  const uniforms = {
    occupancy: {value:occupancy()}, volume:{value:new T.Vector3(1,1,1)},
    gridSize: {value:new T.Vector2()}, hoverFade: {value:0}, showFloor:{value:1},
  }
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader = 'varying vec3 shellPoint;\n' + shader.vertexShader
      .replace('#include <color_vertex>',`
        vColor = color;
        #ifdef USE_INSTANCING_COLOR
          if (color.w<0.5) vColor.xyz *= instanceColor;
        #endif
      `)
      .replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        vec4 shellCoord = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          shellCoord = instanceMatrix * shellCoord;
        #endif
        shellPoint = (modelMatrix * shellCoord).xyz;
      `)
    shader.fragmentShader = shaderParameters + shader.fragmentShader
      .replace('#include <color_fragment>','diffuseColor.rgb *= vColor.xyz;')
      .replace('#include <opaque_fragment>',shade+'\n#include <opaque_fragment>')
  }
  material.setVolume = board => {
    uniforms.occupancy.value.dispose()
    const tex = occupancy(board)
    uniforms.occupancy.value = tex
    uniforms.volume.value.set(tex.image.width,tex.image.height,tex.image.depth)
    uniforms.gridSize.value.setScalar(board.size)
  }
  material.grid = uniforms.gridSize
  material.showFloor = uniforms.showFloor
  material.fade = uniforms.hoverFade
  material.addEventListener('dispose',() => uniforms.occupancy.value.dispose())
  return material
}

export function lightStage(scene, shadows = true) {
  const sky = new T.HemisphereLight('#f6faff','#dfebff',1.60)
  const key = new T.DirectionalLight('#fff4df',2.15)
  key.position.set(-17,34,22)
  key.castShadow = shadows
  if (shadows) {
    key.shadow.mapSize.set(2048,2048)
    key.shadow.normalBias = 0.022
    key.shadow.bias = -0.00012
    key.shadow.radius = 2.5
    key.shadow.intensity = 0.88
    key.shadow.autoUpdate = false
    key.shadow.needsUpdate = true
  }
  const bounce = new T.DirectionalLight('#cde4ff',0.5)
  bounce.position.set(15,12,-8)
  scene.add(sky,key,key.target,bounce)
  return key
}

const stud = studGeometry()
const smallStud = studGeometry(true)
const plateSocket = baseTubeGeometry()
const smallSocket = baseTubeGeometry(true)
const rotationMatrix = new T.Matrix4()
const tint = new T.Color()
function instances(geometry, mat, objects, cast = true) {
  const mesh = new T.InstancedMesh(geometry, mat, objects.length)
  mesh.castShadow = cast
  mesh.receiveShadow = true
  mesh.userData.objects = objects
  for (let i = 0; i < objects.length; ++i) {
    const o = objects[i]
    rotationMatrix.makeRotationY(-o.turn*Math.PI/2).setPosition(o.x,o.y,o.z)
    mesh.setMatrixAt(i,rotationMatrix)
    mesh.setColorAt(i,tint.set(o.color))
  }
  return mesh
}
export function position(b,size) {
  const [w,d] = dimensions(b.shape,b.turn)
  return new T.Vector3(b.x+(w-size)/2,b.y*UNIT,b.z+(d-size)/2)
}

export function addBaseSockets(group,mat,doc) {
  const size=doc.size, sockets=[]
  for(let z=1;z<size;z++) for(let x=1;x<size;x++) {
    sockets.push({x:x-size/2,y:-.62,z:z-size/2,turn:0,color:doc.color,id:0})
  }
  const mesh=instances(size>40?smallSocket:plateSocket,mat,sockets,false)
  mesh.userData.base='sockets'
  group.add(mesh)
  return mesh
}
// Bodies share geometry per mould. The base and its studs are two separate
// batches so the entire base can be hidden without losing the model.
export function assemble(group, mat, doc, board) {
  const size = doc.size
  const base = boardGeometry(size)
  const baseplate = instances(base,mat,[{x:0,y:0,z:0,turn:0,color:doc.color,id:0}],false)
  baseplate.userData.owned = true
  baseplate.userData.base = 'base'
  group.add(baseplate)
  const batches = new Map()
  let studs = []
  function addStud(x,z,y,color,id) {
    studs.push({x:x+(1-size)/2,z:z+(1-size)/2,y:y*UNIT-0.012,turn:0,color,id})
  }
  for (let x=0; x<size; ++x) {
    for (let z=0; z<size; ++z) {
      if (!board.at(x,z).some(b=>b.y===0)) addStud(x,z,0,doc.color,0)
    }
  }
  if (studs.length) {
    const bed=instances(size>40?smallStud:stud,mat,studs,false)
    bed.userData.base='studs'
    bed.userData.stud=true
    group.add(bed)
    studs=[]
  }
  for (const b of doc.bricks) {
    const key = shapeKey(b.shape)
    if (!batches.has(key)) batches.set(key, {shape:b.shape,bodies:[]})
    const p = position(b,size)
    batches.get(key).bodies.push({x:p.x,y:p.y,z:p.z,turn:b.turn,color:b.color,id:b.id})
    if (hasStuds(b.shape)) {
      const y = top(b)
      for (const [u,v] of cells(b.shape,b.turn)) {
        const x=b.x+u, z=b.z+v
        if (!board.at(x,z).some(above=>above.y===y)) addStud(x,z,y,b.color,b.id)
      }
    }
  }
  for (const {shape,bodies} of batches.values()) group.add(instances(shapeGeometry(shape),mat,bodies))
  if (studs.length) {
    const heads=instances(stud,mat,studs)
    heads.userData.stud=true
    group.add(heads)
  }
  return new Set(batches.keys())
}
export function single(group,mat,s,color) {
  const obj = {x:0,y:0,z:0,id:0,turn:0,color}
  group.add(instances(shapeGeometry(s),mat,[obj],false))
  if (!hasStuds(s)) return
  const studs = cells(s).map(([x,z])=>({
    ...obj,x:x+(1-s.w)/2,z:z+(1-s.d)/2,y:height(s)*UNIT-0.012,
  }))
  group.add(instances(stud,mat,studs,false))
}
export function release(group) {
  for (const mesh of group.children) {
    if (mesh.userData.owned) mesh.geometry.dispose()
    mesh.dispose()
  }
  group.clear()
}

// One reusable offscreen studio supplies library images and a live preview
// of the custom mould. No downloads or per-part canvases.
export function makePreview() {
  const renderer = new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  const scene = new T.Scene(), group = new T.Group()
  const camera = new T.OrthographicCamera(-1,1,1,-1,0.1,120)
  const material = plastic()
  scene.add(group)
  lightStage(scene,false)
  const cache = new Map()
  return function preview(shape,color,large = false,turn = 0) {
    const key = shapeKey(shape)+color+large+turn
    if (cache.has(key)) return cache.get(key)
    const scale = large ? 2 : 1
    renderer.setSize(240*scale,168*scale,false)
    single(group,material,shape,color)
    group.rotation.y = -Math.PI/2*turn
    const [w,d] = dimensions(shape,turn)
    const h = height(shape)*UNIT+(hasStuds(shape) ? .2 : 0)
    const yaw = -.56, pitch = .52
    const radius = Math.max(large?0:1.42,(w*Math.cos(yaw)-d*Math.sin(yaw))*.39,
       (h*Math.cos(pitch)+(d*Math.cos(yaw)-w*Math.sin(yaw))*Math.sin(pitch))*.545)
    camera.left = -radius*10/7
    camera.right = radius*10/7
    camera.top = radius
    camera.bottom = -radius
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*30,Math.sin(pitch)*30+h*.5,Math.cos(yaw)*Math.cos(pitch)*30)
    camera.lookAt(0,h*.5,0)
    camera.updateProjectionMatrix()
    material.grid.value.set(w,d)
    renderer.render(scene,camera)
    const image = renderer.domElement.toDataURL()
    release(group)
    if (cache.size > 96) cache.delete(cache.keys().next().value)
    cache.set(key,image)
    return image
  }
}

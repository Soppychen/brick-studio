import { decode } from './world.js'
import { readShape } from './parts.js'

const prefix = 'brick-studio.v1.'
const temp = new Map()
function get(key, fallback) {
  if (temp.has(key)) return temp.get(key)
  try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback }
  catch { return fallback }
}
function set(key, value) {
  temp.set(key,value)
  try {
    if (value === null) localStorage.removeItem(prefix + key)
    else localStorage.setItem(prefix + key, JSON.stringify(value))
    return true
  } catch { return false }
}
export function newId() {
  return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)
}
export const store = {
  get current() { return get('current',null) },
  get sound() { return get('sound',true) },
  set sound(on) { set('sound',on) },
  read(id) { return decode(get('project.'+id,null)) },
  list() { return get('list',[]) },
  save(id,doc) {
    const ok=set('project.'+id,doc)
    const list=this.list().filter(item=>item.id !== id)
    list.unshift({id,name:doc.name,size:doc.size,color:doc.color,count:doc.bricks.length,time:Date.now()})
    const indexed=set('list',list)
    return ok && indexed && set('current',id)
  },
  remove(id) {
    set('project.'+id,null)
    set('thumb.'+id,null)
    return set('list',this.list().filter(item=>item.id !== id))
  },
  thumbnail(id) { return get('thumb.'+id,null) },
  picture(id,data) { set('thumb.'+id,data) },
  shapes() {
    try { return get('shapes',[]).map(r => ({color:r.color,shape:readShape(r.shape)})) }
    catch { return [] }
  },
  saveShapes(value) { return set('shapes',value) },
}

export function download(blob,name) {
  const a = document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name.replace(/[\\/:*?"<>|]/g, '_')
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

export function exportDoc(doc) {
  const data = JSON.stringify({format:'brick-studio',version:1,...doc})
  download(new Blob([data],{ type:'application/json' }),doc.name+'.json')
}

export function effect(type='snap') {
  if (!store.sound || !globalThis.AudioContext) return
  try {
    const ac = effect.ac ??= new AudioContext()
    if (ac.state === 'suspended') ac.resume()
    const t = ac.currentTime
    const notes = {
      snap:[[1340,0,.054],[780,.021,.055],[2450,.02,.022]],
      remove:[[1270,0,.025],[1820,.032,.045]],
      paint:[[750,0,.047],[1020,.028,.08]],
      tick:[[850,0,.042]],
    }[type]
    for (const [f,delay,duration] of notes) {
      const osc=ac.createOscillator(), gain=ac.createGain()
      osc.type='triangle'
      osc.frequency.setValueAtTime(f,t+delay)
      osc.frequency.exponentialRampToValueAtTime(f*.52,t+delay+duration)
      gain.gain.setValueAtTime(.0001,t+delay)
      gain.gain.exponentialRampToValueAtTime(.083,t+delay+.002)
      gain.gain.exponentialRampToValueAtTime(.0001,t+delay+duration)
      osc.connect(gain).connect(ac.destination)
      osc.start(t+delay)
      osc.stop(t+delay+duration)
    }
  } catch { /* Audio is optional on browsers that block it. */ }
}

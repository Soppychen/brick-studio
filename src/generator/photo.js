import { Sculpture, construct } from './masonry.js'

const clamp=(v,low,high)=>Math.max(low,Math.min(high,v))
const colorAt=(data,i)=>[data[4*i],data[4*i+1],data[4*i+2]]
const distance=(a,b)=>.3*(a[0]-b[0])**2 + .55*(a[1]-b[1])**2 + .15*(a[2]-b[2])**2
const toHex=rgb=>'#'+rgb.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('')

export async function loadPhoto(file) {
  if (!file || !/^image\/(png|jpe?g|webp|avif|bmp|gif)$/i.test(file.type))
    throw Error('请选择 PNG、JPG、WebP 等位图。')
  if (file.size>20*1024*1024) throw Error('请使用 20 MB 以内的图片。')
  let photo
  try {
    photo=await createImageBitmap(file)
    if (photo.width*photo.height>48000000) throw Error()
    const scale=Math.min(1,540/Math.max(photo.width,photo.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(photo.width*scale))
    canvas.height=Math.max(1,Math.round(photo.height*scale))
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(photo,0,0,canvas.width,canvas.height)
    return ctx.getImageData(0,0,canvas.width,canvas.height)
  } catch {
    throw Error('图片读取失败，请换一张清晰的 PNG 或 JPG 照片。')
  } finally { photo?.close() }
}

// Flood only from the image edges. A white highlight or eye surrounded
// by dark pixels must not be erased together with a white background.
export function subjectMask(image,mode='auto',tolerance=38) {
  const {data,width:w,height:h}=image
  const alpha=Uint8Array.from({length:w*h},(_,i)=>data[i*4+3])
  if (mode==='keep' || !w || !h) return alpha
  const border=[]
  for (let i=0;i<w;i++) border.push(i,(h-1)*w+i)
  for (let i=1;i<h-1;i++) border.push(i*w,i*w+w-1)
  if (mode==='auto' && border.filter(i=>alpha[i]<100).length>border.length*.08) return alpha
  const bins=new Map()
  for (const i of border) {
    if (alpha[i]<128) continue
    const rgb=colorAt(data,i)
    const key=rgb.map(c=>c>>5).join(',')
    const bin=bins.get(key)||[0,0,0,0]
    for (let c=0;c<3;c++) bin[c]+=rgb[c]
    bin[3]++
    bins.set(key,bin)
  }
  if (!bins.size) return alpha
  const main=[...bins.values()].sort((a,b)=>b[3]-a[3])[0]
  const background=main.slice(0,3).map(v=>v/main[3])
  const near=i=>distance(colorAt(data,i),background) < tolerance**2
  if (mode==='auto' && border.filter(near).length<.64*border.length) return alpha
  const result=alpha.slice(), stack=[]
  function visit(i) {
    if (result[i] && near(i)) { result[i]=0; stack.push(i) }
  }
  border.forEach(visit)
  while (stack.length) {
    const i=stack.pop()
    if(i%w) visit(i-1)
    if(i%w<w-1) visit(i+1)
    if(i>=w) visit(i-w)
    if(i<w*(h-1)) visit(i+w)
  }
  if (mode==='auto' && !result.some(a=>a>80)) return alpha
  return result
}

// Median cut followed by two centre refinements preserves an object's
// characteristic colours while limiting how many different parts are needed.
function recolor(samples,limit) {
  // Median splits reorder and slice their work arrays. Keep the original
  // raster intact, including its scan order for the distance transform.
  const blocks=[samples.slice()]
  while (blocks.length<limit) {
    let selected,channel,best=0
    for (const block of blocks) {
      for (let c=0;c<3;c++) {
        let lo=255,hi=0
        for (const s of block) {lo=Math.min(lo,s.rgb[c]);hi=Math.max(hi,s.rgb[c])}
        const score=(hi-lo)*Math.sqrt(block.length)
        if (hi-lo>22 && score>best) {best=score;channel=c;selected=block}
      }
    }
    if (!selected) break
    selected.sort((a,b)=>a.rgb[channel]-b.rgb[channel])
    blocks.push(selected.splice(Math.floor(selected.length/2)))
  }
  const mean=block=>[0,1,2].map(c=>block.reduce((sum,s)=>sum+s.rgb[c],0)/block.length)
  let colors=blocks.map(mean)
  for(let turn=0;turn<3;turn++) {
    const next=colors.map(()=>[])
    for(const s of samples) {
      let best=Infinity,index=0
      colors.forEach((c,i)=>{
        const d=distance(s.rgb,c)
        if (d<best) {best=d;index=i}
      })
      next[index].push(s)
      s.color=toHex(colors[index])
    }
    if (turn!==2) colors=next.filter(list=>list.length).map(mean)
  }
}

function sampleGrid(image,mask,side,standing) {
  const {width,height,data}=image
  let l=width,r=0,t=height,b=0
  for (let i=0;i<mask.length;i++) if (mask[i]>64) {
    const x=i%width,y=Math.floor(i/width)
    l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)
  }
  if (l>r || t>b) throw Error('没有找到物品轮廓，请保留背景或换一张照片。')
  const w=r-l+1,h=b-t+1,scale=side/Math.max(w,h)
  const cols=Math.max(1,Math.round(w*scale)),rows=Math.max(1,Math.round(h*scale/(standing?1.2:1)))
  const samples=[]
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    const x0=l+Math.floor(x*w/cols),y0=t+Math.floor(y*h/rows)
    const x1=Math.max(x0+1,l+Math.floor((x+1)*w/cols)),y1=Math.max(y0+1,t+Math.floor((y+1)*h/rows))
    const rgb=[0,0,0]
    let count=0
    for(let v=y0;v<y1;v++) for(let u=x0;u<x1;u++) {
      const i=v*width+u, a=mask[i]/255
      count+=a
      for(let c=0;c<3;c++) rgb[c]+=a*data[i*4+c]
    }
    if (count/(x1-x0)/(y1-y0)<.33) continue
    samples.push({x,y,rgb:rgb.map(v=>v/count)})
  }
  if (!samples.length) throw Error('轮廓太细，请提高精细度或保留背景。')
  return {samples,cols,rows}
}

// Two-pass chamfer distance to the silhouette's outside (including holes).
// Round the cross section around each local contour, not the whole picture.
function thickness(samples,w,h) {
  const stride=w+2
  const field=new Float32Array(stride*(h+2))
  const at=({x,y})=>x+1+(y+1)*stride
  for (const p of samples) field[at(p)]=Infinity
  for(const dir of [1,-1]) {
    const order=dir===1?samples:samples.slice().reverse()
    for (const p of order) {
      const i=at(p)
      field[i]=Math.min(field[i],1+field[i-dir],1+field[i-dir*stride],
        1.414+field[i-dir*stride-1],1.414+field[i-dir*stride+1])
    }
  }
  let max=1
  for(const p of samples) {
    p.distance=field[at(p)]
    max=Math.max(max,p.distance)
  }
  return max
}

export function fromPhoto(image,options={}) {
  const {mode='statue',mask=subjectMask(image),name='照片积木',depth=55}=options
  const side=clamp(Math.round(options.side||24),8,36)
  const standing=mode==='statue'
  const {samples,cols,rows}=sampleGrid(image,mask,side,standing)
  const max=thickness(samples,cols,rows)
  recolor(samples,Math.round(side*.8))
  const shape=new Sculpture()
  const bulge=clamp(depth,10,100)/100
  for(const p of samples) {
    const {x,y,rgb,color}=p
    const radial=(p.distance-.6)/max
    const round=Math.sqrt(1-(1-radial)**2)
    if (standing) {
      const extent=Math.max(0,Math.round(round*bulge*Math.min(10,cols*.46,max*1.35)))
      shape.box(x,rows-y-1,-extent,1,1,2*extent+1,color)
    } else {
      const light=(rgb[0]*.3+rgb[1]*.59+rgb[2]*.11)/255
      const high=mode==='mosaic'?1:1+Math.round(bulge*(round*4+light*5))
      if(high>1) shape.box(x,0,y,1,high-1,1,'#e5edf6')
      shape.put(x,high-1,y,color)
    }
  }
  return construct(shape,name,{kind:standing?'brick':'plate',floor:standing?'#a6d9e8':'#364664',margin:standing?2:1})
}

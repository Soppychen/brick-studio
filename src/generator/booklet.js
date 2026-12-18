import { cells, dimensions, top, hex } from '../parts.js'
import { materials } from './plan.js'

const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const color=c=>hex(c)?c:'#808080'

function rows(bricks) {
  return materials(bricks).map(m=>`<div class="part"><i style="background:${color(m.color)}"></i>
    <span>${escape(m.name)} <small>${color(m.color)}</small></span><b>× ${m.n}</b></div>`).join('')
}
function contours(b) {
  const points=cells(b.shape,b.turn)
  const [w,d]=dimensions(b.shape,b.turn)
  if(!b.shape.rows) return '<rect x="'+(b.x+.045)+'" y="'+(b.z+.045)+'" width="'+(w-.09)+'" height="'+(d-.09)+'" rx=".09"/>'
  const set=new Set(points.map(([x,z])=>x+z*100))
  let inside='',line=''
  for(const [x,z] of points) {
    const i=b.x+x,j=b.z+z,k=x+z*100
    inside+='M'+i+' '+j+'h1v1h-1Z'
    if (!set.has(k-1)) line+='M'+i+' '+j+'v1'
    if (!set.has(k+1)) line+='M'+(i+1)+' '+j+'v1'
    if (!set.has(k-100)) line+='M'+i+' '+j+'h1'
    if (!set.has(k+100)) line+='M'+i+' '+(j+1)+'h1'
  }
  return '<path stroke="none" d="'+inside+'"/><path fill="none" d="'+line+'"/>'
}

// One self-contained, printable booklet. Grids share the same origin and
// never mirror bottom attachments, so the front of the build stays fixed.
export function booklet(doc,steps) {
  const n=doc.size
  const prior=new Map()
  const each=steps.map((step,index)=>{
    const marks=[]
    const interval=n>54?5:n>32?2:1
    for (let i=0;i<n;i+=interval) {
      marks.push(`<text x="${i+.5}" y="-.33">${i+1}</text><text x="-.6" y="${i+.78}">${i+1}</text>`)
    }
    const context=[]
    const contact=step.under ? new Set(step.bricks.map(top)) : step.y
    for(const [k,stack] of prior) {
      const relevant=step.under?stack.some(b=>contact.has(b.y)):stack.some(b=>top(b)===contact)
      if(relevant) context.push('M'+(k%n)+' '+Math.floor(k/n)+'h1v1h-1Z')
    }
    const parts=step.bricks.map(b=>{
      for(const [u,v] of cells(b.shape,b.turn)){
        const k=b.x+u+(b.z+v)*n
        if (!prior.has(k)) prior.set(k,[])
        prior.get(k).push(b)
      }
      return '<g fill="'+color(b.color)+'">'+contours(b)+'</g>'
    }).join('')
    const face=step.under?'从下方补扣':step.resting?'平放在光面上':step.y===0?'从底板开始':'从上方拼搭'
    return `<section><h2>${index+1} / ${steps.length}　${face}</h2>
      <p>砖底高度 ${step.y} 层薄板 · 本步 ${step.bricks.length} 块</p>
      <svg viewBox="-1.48 -1.48 ${n+2} ${n+2}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${n}" height="${n}" fill="#f5f9fd"/>
        <path fill="#c4d5e7" d="${context.join('')}"/>
        <rect width="${n}" height="${n}" fill="url(#grid)"/>
        <g stroke="#213555" stroke-width=".075">${parts}</g>
        <rect width="${n}" height="${n}" fill="url(#stud)"/>
        <g font-size=".69" fill="#40577a" text-anchor="middle">${marks.join('')}</g>
      </svg><b class="front">↓ 正面</b>${rows(step.bricks)}</section>`
  })
  return `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escape(doc.name)} · 搭建图纸</title><style>
    body{max-width:1024px;margin:24px auto;padding:0 18px;color:#1e3350;font:15px/1.6 system-ui,sans-serif}
    h1{font-size:26px;margin-bottom:0}h2{font-size:17px;margin:6px 0}p{margin:6px 0 12px;color:#526783}
    article,main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:10px 28px}
    section{break-inside:avoid;padding:16px;border:1px solid #d1deea;border-radius:12px}
    small{color:#667d97}.front{display:block;text-align:center;color:#416896;margin-bottom:10px}
    .part{display:flex;align-items:center;gap:8px;border-bottom:1px solid #e8eef8;font-size:13px;padding-block:3px;break-inside:avoid}
    .part b{margin-left:auto}i{display:inline-block;width:16px;height:16px;border:1px solid #19305433;border-radius:4px}
    svg{width:100%;display:block} @page{size:A4;margin:12mm} @media print{*{print-color-adjust:exact;-webkit-print-color-adjust:exact}body{margin:0;padding:0}main{display:block}section{break-before:page;border:0;padding:0}svg{max-height:150mm}.part{font-size:11px;padding:1px 0}article{grid-template-columns:1fr 1fr}}
    </style><body><svg style="position:absolute;width:0;height:0"><defs>
      <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" stroke="#92abbf" fill="none" stroke-width=".034"/></pattern>
      <pattern id="stud" width="1" height="1" patternUnits="userSpaceOnUse"><circle cx=".5" cy=".5" r=".23" stroke="#395372" fill="none" opacity=".35" stroke-width=".055"/></pattern>
    </defs></svg><h1>${escape(doc.name)}</h1><p>积木工坊 · ${n} × ${n} 底板 · ${doc.bricks.length} 块 · ${steps.length} 步</p>
    <p>所有步骤均为俯视图，正面始终朝下。每格对应一个凸点的位置。彩色轮廓是本步要添加的零件，浅蓝色表示接触面的已有积木。标准砖高 3 层薄板。补扣时从下方装入对应位置。图纸按工坊的虚拟零件尺寸绘制。</p>
    <h2>零件清单</h2><article>${rows(doc.bricks)}</article><h2>分步图纸</h2><main>${each.join('')}</main></body></html>`
}

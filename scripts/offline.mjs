import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

const [bundle]=await build({
  configFile:false,
  logLevel:'error',
  build:{
    lib:{entry:'src/main.js',name:'BrickStudio',formats:['iife']},
    write:false,
  },
})
const [entry]=bundle.output
if (!entry.isEntry || bundle.output.length!==1) throw Error('离线脚本必须为单个文件')
const [html,css,architect,svg,license]=await Promise.all([
  readFile('index.html','utf8'),
  readFile('src/style.css','utf8'),
  readFile('src/architect.css','utf8'),
  readFile('brick.svg','base64'),
  readFile('node_modules/three/LICENSE','utf8'),
])
const safe=entry.code.replace(/<\/script/gi,'<\\/script')
const single=html.replaceAll('./brick.svg','data:image/svg+xml;base64,'+svg)
  .replace('<link rel="stylesheet" href="/src/style.css">',()=>'<style>'+css+'</style>')
  .replace('<link rel="stylesheet" href="/src/architect.css">',()=>'<style>'+architect+'</style>')
  .replace('<script type="module" src="/src/main.js"></script>',()=>'<!--\n'+license+'\n-->\n<script>'+safe+'</script>')
if (!single.includes(safe) || !single.includes(css) || /(?:href|src)="(?!#|data:)/.test(single.split('<script>')[0])) {
  throw Error('离线网页还包含外部依赖')
}
const name='积木工坊-离线版.html'
await writeFile(name,single)
console.log(name,Math.round(Buffer.byteLength(single)/1024),'KiB')

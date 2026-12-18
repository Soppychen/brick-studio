import { chromium } from 'playwright-core'
import { mkdir, copyFile, mkdtemp } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { checkDesign } from './design-check.mjs'

const offline = process.argv.includes('--offline')
const dist=process.argv.includes('--dist')
const design=process.argv.includes('--design')
const dir=path.resolve('.artifacts',offline?'offline':dist?'dist':'browser')
await mkdir(dir,{recursive:true})
let url='http://127.0.0.1:5176/'
if (offline) {
  const folder=await mkdtemp(path.join(tmpdir(),'bricks-test-'))
  const file=path.join(folder,'积木工坊 独立.html')
  await copyFile('积木工坊-离线版.html',file)
  url=pathToFileURL(file).href
}
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
let server
try {
  if (dist) {
    const {preview}=await import('vite')
    server=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
    url='http://127.0.0.1:'+server.httpServer.address().port+'/'
  }
  const viewport={width:1440,height:900}
  const context=await browser.newContext({offline,viewport})
  const page=await context.newPage()
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{
    if (['error','warning'].includes(m.type())) console.log(m.type(),m.text().slice(0,2500))
    if (m.type()==='error') errors.push(m.text())
  })
  if (offline) page.on('request',r=>{if (r.url()!==url && !/^(blob|data):/.test(r.url())) errors.push(r.url())})
  if (dist) await page.route('**/*',route=>{
    const req=route.request()
    if(req.url().startsWith(url) && req.method()==='GET' || /^(data|blob):/.test(req.url())) return route.continue()
    errors.push('Unexpected request: '+req.url())
    return route.abort()
  })
  page.setDefaultTimeout(9000)
  const photo=async(name,wait=280)=>{
    await page.waitForTimeout(wait)
    await page.screenshot({path:path.join(dir,name+'.png')})
  }
  const start=Date.now()
  await page.goto(url)
  await photo('start',600)
  await page.locator('#loading').waitFor({state:'hidden'})
  console.log('Loaded in',Date.now()-start,'ms',dir)
  if (design) {
    await checkDesign(page,photo,dir)
  } else {
    await page.evaluate(async(offline)=>{
      const app=offline?window.BrickStudio:await import('/src/main.js')
      window.studio=app
    },offline)
    const report=async()=>console.log(await page.evaluate(()=>{
      const canvas=document.querySelector('canvas')
      const renderer=window.studio.stage.renderer
      const gl=renderer.getContext()
      const debug=gl.getExtension('WEBGL_debug_renderer_info')
      const tray=document.querySelector('#tray')
      return [innerWidth,innerHeight,canvas.width,canvas.height,document.querySelector('#count').innerText,tray.clientHeight,tray.scrollHeight,debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'',renderer.info.render]
    }))
    await report()
    await page.locator('#bottom').click()
    await photo('house-bottom',560)
    assert(await page.evaluate(()=>studio.stage.pitch< -1.55 && !studio.stage.baseVisible))
    await page.locator('#visibility').click()
    await photo('base-bottom',380)
    assert(await page.evaluate(()=>studio.stage.baseVisible))
    await page.locator('#home').click()
    await page.waitForTimeout(500)
    await page.mouse.move(414,560)
    await page.mouse.down()
    await page.mouse.move(414,396,{steps:12})
    await page.mouse.up()
    assert(await page.evaluate(()=>studio.stage.pitch<-.5 && !studio.stage.baseVisible))
    await photo('low-view')
    await page.locator('#home').click()
    await page.waitForTimeout(500)
    await page.locator('#info').click()
    await photo('board-settings')
    await page.locator('#board-edge').fill('128')
    await page.locator('#apply').click()
    await photo('maximum',600)
    assert(await page.evaluate(()=>studio.project().size===128 && studio.project().bricks.length===172))
    await page.locator('#undo').click()
    assert(await page.evaluate(()=>studio.project().size===22 && studio.project().bricks.length===172))
    console.log('PASS downward orbit, underside, base visibility and 128-stud expansion with undo')
    for (const [width,height] of [[1280,720],[1024,768],[390,844]]) {
      await page.setViewportSize({width,height})
      await photo('screen-'+width)
      await report()
    }
    await page.setViewportSize(viewport)
    await page.locator('#design').click()
    await photo('design')
    await page.keyboard.press('Escape')
    await page.locator('#projects').click()
    await photo('projects')
    await page.locator('#sandwich').click()
    await photo('roujiamo')
    await page.locator('#new').click()
    await photo('new')
    await page.locator('#apply').click()
    await photo('empty')
    if (!process.argv.includes('--visual')) await play(page,photo,dir)
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  if (server) await server.close()
}

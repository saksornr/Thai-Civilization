// Package the static game as one HTML file for offline desktop play. Node 20+,
// no third-party bundler, runtime installation or network access required.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = process.argv[2] && resolve(process.argv[2])
if (!output || extname(output) !== '.html' || ['index.html','credits.html'].some(p=>join(root,p)===output))
  throw new Error('Usage: node tools/build-portable.mjs /path/to/ThaiCiv.html')
const read = file => readFileSync(join(root, file))
const source = file => read(file).toString('utf8')
const mime = {
  '.webp':'image/webp', '.png':'image/png', '.svg':'image/svg+xml', '.mp3':'audio/mpeg',
  '.woff':'font/woff', '.json':'application/json'
}
const assets = {}
const licenses = ['vendor/three-LICENSE.txt']
function collect(folder) {
  for (const item of readdirSync(join(root, folder), { withFileTypes:true })) {
    if (item.name.startsWith('.')) continue
    const file = posix.join(folder, item.name)
    if (item.isDirectory()) collect(file)
    if (!item.isFile()) continue
    const type = mime[extname(file)]
    if (type) assets['./'+file] = [type, read(file).toString('base64')]
    if (file.endsWith('-OFL.txt')) licenses.push(file)
  }
}
collect('assets')
collect('data')

// Our module graph is acyclic and uses quoted, relative .js specifiers only.
// Store the text between references so the browser can give each module a
// stable object URL, preserving singleton modules, dynamic imports and workers.
const modules = []
const added = new Set()
function visit(name, parents = []) {
  if (added.has(name)) return
  if (parents.includes(name)) throw new Error('Cyclic imports in '+[...parents,name].join(' → '))
  if (name.startsWith('../')) throw new Error('Unexpected external import '+name)
  const code = source(name)
  const parts = []
  let offset = 0
  for (const match of code.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)(["'])(\.\.?\/[^"']+\.js)\1/g)) {
    const dependency = posix.join(posix.dirname(name),match[2])
    visit(dependency, [...parents,name])
    const index = match.index + match[0].length - match[2].length - 1
    parts.push(code.slice(offset,index), dependency)
    offset = index + match[2].length
  }
  parts.push(code.slice(offset))
  modules.push([name, parts])
  added.add(name)
}
visit('app.js')
visit('terrain-tile-worker.js')

function install({ css, assets, modules, credits }) {
  const url = (content,type='text/javascript') => URL.createObjectURL(new Blob([content],{type}))
  const files = globalThis.__thaiCivFiles = Object.create(null)
  for (const [path,[type,data]] of Object.entries(assets)) {
    const binary = atob(data)
    const bytes = new Uint8Array(binary.length)
    for (let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i)
    files[path]=url(bytes,type)
  }
  const style = document.createElement('style')
  style.textContent = css.replace(/url\(["']?(\.\/assets\/[^"')]+)["']?\)/g, (_,path)=>'url("'+files[path]+'")')
  // A local file path is private and cannot serve as a shareable map link.
  style.textContent += '\n#share-btn{display:none!important}.local-credits{width:min(96vw,54rem);height:90dvh;padding:0;border:1px solid #d3b481;background:#f7f1df;border-radius:14px}.local-credits::backdrop{background:#051c1acc}.local-credits iframe{width:100%;height:100%;border:0;display:block}'
  document.head.append(style)
  for (const tag of document.querySelectorAll('[data-local-file]')) {
    const key = tag.dataset.localFile
    if (tag.tagName==='LINK') tag.href=files[key]
    else tag.src=files[key]
  }
  const sources = new Map(modules)
  function entry(name,wrap) {
    const cache = new Map()
    function compile(file) {
      if (!cache.has(file)) {
        const code = sources.get(file).map((part,i)=>i%2?compile(part):part).join('')
        cache.set(file,wrap(code))
      }
      return cache.get(file)
    }
    return compile(name)
  }
  // WebKit workers on file origins cannot dereference parent object URLs.
  // Inline the small worker graph. Terrain bitmaps arrive via postMessage.
  const inline = text=>'data:text/javascript;charset=utf-8,'+encodeURIComponent(text).replaceAll("'",'%27')
  files['./terrain-tile-worker.js'] = entry('terrain-tile-worker.js',inline)

  // Keep bilingual credits and attribution available inside the offline copy.
  // A jump to another document would also lose progress in private browsing.
  document.addEventListener('click',event=>{
    const link=event.target.closest('.journal-credits-link')
    if (!link) return
    event.preventDefault()
    const dialog=document.createElement('dialog')
    dialog.className='local-credits'
    const frame=document.createElement('iframe')
    const embedded=JSON.stringify(Object.fromEntries(['./data/provinces.json','./data/provincial-culture.json'].map(path=>[path,files[path]])))
    function show(lang) {
      frame.title=lang==='th'?'ผู้จัดทำและแหล่งข้อมูล':'Credits & sources'
      dialog.setAttribute('aria-label',frame.title)
      frame.onload=()=>{
        const page=frame.contentDocument
        page.getElementById('back').onclick=e=>{e.preventDefault();dialog.close()}
        page.getElementById('switch').onclick=e=>{e.preventDefault();show(lang==='th'?'en':'th')}
        page.addEventListener('keydown',e=>{if(e.key==='Escape')dialog.close()})
        page.getElementById('back').focus()
      }
      frame.srcdoc=credits.replace('<html lang="en">','<html lang="'+lang+'"><base target="_blank"><script>globalThis.__thaiCivFiles='+embedded+';<\/script>')
        .replace('url(assets/fonts/NotoSansThai-Regular.woff)','url("'+files['./assets/fonts/NotoSansThai-Regular.woff']+'")')
    }
    dialog.onclose=()=>{dialog.remove();link.focus()}
    show(new URL(link.href).searchParams.get('lang'))
    dialog.append(frame)
    document.body.append(dialog)
    dialog.showModal()
  })
  return import(entry('app.js',url))
}

let html = source('index.html')
const sheets = []
html = html.replace(/<link\s+rel="stylesheet" href="\.\/([^"]+)"\s*\/>/g,(_,name)=>{
  sheets.push(source(name))
  return ''
}).replace(/<link\s+rel="preload"[^>]*>/g,'')
  .replace(/(?:src|href)="(\.\/assets\/[^"]+)"/g,(_,file)=>{
    if (!assets[file]) throw new Error('Missing asset '+file)
    return 'data-local-file="'+file+'"'
  })
if (!sheets.length || !html.includes('<script type="module" src="./app.js"></script>'))
  throw new Error('Unexpected entry point in index.html')
const bundle = {css:sheets.join('\n'), assets, modules, credits:source('credits.html')}
// Escape HTML end tags even in comments and strings in the module sources.
const payload = JSON.stringify(bundle).replaceAll('<','\\u003c')
const notices = licenses.map(file=>file+'\n'+source(file)).join('\n\n')
const entry = '<script type="text/plain" id="licenses">'+notices+'</script>\n<script type="module">('+install.toString()+')('+payload+').catch(error=>{console.error(error);document.getElementById("map-loading").textContent="Please open ThaiCiv in a current desktop browser."})</script>'
html = html.replace('<script type="module" src="./app.js"></script>',()=>entry)
mkdirSync(dirname(output),{recursive:true})
writeFileSync(output,html)
console.log(output, (Buffer.byteLength(html)/1048576).toFixed(1)+' MiB', modules.length+' modules', Object.keys(assets).length+' resources')

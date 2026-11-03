// Vẽ sơ đồ: node render.js <spec.json> [<ra.png>]   hoặc   node render.js --all <thư mục hinh>
// Cần Chrome và puppeteer-core (đặt NODE_PATH tới thư mục node_modules có puppeteer-core).
const fs = require('fs')
const path = require('path')
const puppeteer = require('puppeteer-core')
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
;(async () => {
  const args = process.argv.slice(2)
  let jobs = []
  if (args[0] === '--all') {
    const dir = args[1] || path.join(__dirname, '..', 'hinh')
    fs.mkdirSync(path.join(dir, 'png'), { recursive: true })
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) jobs.push([path.join(dir, f), path.join(dir, 'png', f.replace(/\.json$/, '.png'))])
  } else jobs.push([args[0], args[1] || args[0].replace(/\.json$/, '.png')])
  const lib = fs.readFileSync(path.join(__dirname, 'lib.js'), 'utf8')
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new' })
  const p = await b.newPage()
  await p.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0"></body>')
  await p.addScriptTag({ content: lib })
  let bad = 0
  for (const [spec, out] of jobs) {
    try {
      const data = JSON.parse(fs.readFileSync(spec, 'utf8'))
      const r = await p.evaluate((d) => { const x = window.renderSpec(d); document.body.innerHTML = x.svg; return { w: x.w, h: x.h } }, data)
      await p.setViewport({ width: Math.ceil(r.w), height: Math.ceil(r.h), deviceScaleFactor: 2 })
      const el = await p.$('svg')
      await el.screenshot({ path: out })
      console.log('ok', path.basename(out), r.w + 'x' + r.h)
    } catch (e) { bad++; console.log('LỖI', path.basename(spec), e.message.split('\n')[0]) }
  }
  await b.close()
  process.exit(bad ? 1 : 0)
})()

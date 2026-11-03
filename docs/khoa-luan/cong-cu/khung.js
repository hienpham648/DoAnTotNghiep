// Vẽ khung viền trang bìa (giống đồ án mẫu): node khung.js <ra.png>
const puppeteer = require('puppeteer-core')
;(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' })
  const p = await b.newPage()
  await p.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 })
  const k = 595.2 / 794
  const pt = (v) => v / k // pt -> px
  const o = pt(24), band = pt(28), bw = pt(4.6), inner = pt(33)
  const W = 794, H = 1123
  const rect = (i, w, c) => `<rect x="${i}" y="${i}" width="${W - 2 * i}" height="${H - 2 * i}" fill="none" stroke="${c}" stroke-width="${w}"/>`
  const sq = (x, y, s, f) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="#111" stroke-width="1.4"/>`
  const corner = (cx, cy, dx, dy) => { let r = ''; for (const s of [26, 19, 12]) r += `<rect x="${dx > 0 ? cx : cx - s}" y="${dy > 0 ? cy : cy - s}" width="${s}" height="${s}" fill="#fff" stroke="#111" stroke-width="1.4"/>`; return r }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${rect(o, 1.4, '#111')}${rect(band + bw / 2, bw, '#00007F')}${rect(inner + bw / 2, 1, '#111')}${corner(o, o, 1, 1)}${corner(W - o, o, -1, 1)}${corner(o, H - o, 1, -1)}${corner(W - o, H - o, -1, -1)}</svg>`
  await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`)
  await p.screenshot({ path: process.argv[2], omitBackground: true })
  await b.close()
})()

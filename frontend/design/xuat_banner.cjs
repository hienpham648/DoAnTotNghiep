// Xuất 3 hình bìa trong banners.html ra frontend/src/assets/banner-2.webp ... banner-4.webp (1888 × 793).
// Chạy: node xuat_banner.cjs <đường dẫn chrome.exe>   (cần puppeteer-core: npm i -D puppeteer-core ở thư mục chạy)
const path = require('path')
const puppeteer = require('puppeteer-core')

;(async () => {
  const chrome = process.argv[2] || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new' })
  const page = await browser.newPage()
  await page.setViewport({ width: 1888, height: 800 })
  await page.goto('file:///' + path.join(__dirname, 'banners.html').replace(/\\/g, '/'), { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts.ready)
  const slides = await page.$$('.slide')
  for (let i = 0; i < slides.length; i++) {
    const out = path.join(__dirname, '..', 'src', 'assets', `banner-${i + 2}.webp`)
    await slides[i].screenshot({ path: out, type: 'webp', quality: 86 })
    console.log('Đã xuất', out)
  }
  await browser.close()
})()

// Dàn trang file HTML thành PDF bằng Chrome (để build.py ước lượng số trang): node trang.js <vào.html> <ra.pdf>
const puppeteer = require('puppeteer-core')
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
;(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--allow-file-access-from-files'] })
  const p = await b.newPage()
  await p.goto('file:///' + process.argv[2].replace(/\\/g, '/'), { waitUntil: 'networkidle0', timeout: 120000 })
  await p.pdf({ path: process.argv[3], preferCSSPageSize: true, printBackground: true })
  await b.close()
})()

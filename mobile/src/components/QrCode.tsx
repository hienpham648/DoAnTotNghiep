import qrcode from 'qrcode-generator'
import { useMemo } from 'react'
import { View } from 'react-native'
import { WebView } from './Web'

/** Mã QR vẽ bằng SVG trong một khung nhỏ: nền trắng, viền trắng đủ 4 ô để ứng dụng ngân hàng quét được. */
export default function QrCode({ value, size = 240 }: { value: string; size?: number }) {
  const html = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(value)
    q.make()
    const n = q.getModuleCount()
    const quiet = 4
    let path = ''
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (q.isDark(r, c)) path += `M${c + quiet},${r + quiet}h1v1h-1z`
      }
    }
    const total = n + quiet * 2
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#fff}svg{display:block;width:100vw;height:100vw}</style></head><body><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${path}" fill="#000"/></svg></body></html>`
  }, [value])

  return (
    <View style={{ width: size, height: size, alignSelf: 'center', backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden' }}>
      <WebView originWhitelist={['*']} source={{ html }} scrollEnabled={false} style={{ backgroundColor: '#fff' }} javaScriptEnabled={false} />
    </View>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react'
import { View } from 'react-native'
import { WebView as RNWebView, type WebViewMessageEvent } from 'react-native-webview'
import { formatDistance, formatSalary } from '../lib/format'
import type { LatLng } from '../lib/geo'
import { colors } from '../lib/theme'
import type { Job } from '../lib/types'

// Kiểu của react-native-webview với phiên bản React Native mới bị xung đột (thuộc tính thành never), nên khai báo lại gọn
interface WebHandle { injectJavaScript: (js: string) => void }
const WebView = RNWebView as unknown as ComponentType<{ ref?: Ref<WebHandle>; [key: string]: unknown }>

/** Màu ghim theo điểm phù hợp: từ 70 xanh lá, từ 50 vàng, thấp hơn xám (giống web). */
export function scoreColor(score: number | null) {
  return score == null ? '#dc2626' : score >= 70 ? '#16a34a' : score >= 50 ? '#d97706' : '#64748b'
}

// Bản đồ vẽ bằng Leaflet trong một WebView. Ảnh nền miễn phí, không cần khóa, cùng nguồn như bản web: OpenStreetMap Đức,
// dự phòng Esri khi máy chủ chính ngừng phản hồi.
const HTML = `<!doctype html><html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{height:100%;margin:0;padding:0}.leaflet-popup-content{font:13px/1.4 sans-serif;margin:10px 12px}.job{margin-bottom:8px}.job a{color:#5d10ad;font-weight:700;text-decoration:none}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
var map=L.map('map',{zoomControl:true}).setView([16.05,108.2],5);
var sources=[{url:'https://tile.openstreetmap.de/{z}/{x}/{y}.png',credit:'&copy; OpenStreetMap'},
 {url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',credit:'Tiles &copy; Esri'}],layers={},won=null;
// Hỏi nguồn i. Sau 1 giây chưa nguồn nào trả ảnh thì gọi thêm nguồn kế tiếp, nguồn nào trả ảnh trước thì dùng nguồn đó
function useTiles(i){if(won!==null||layers[i])return;var errors=0,got=0,watch=null,next=(i+1)%sources.length;
 var l=layers[i]=L.tileLayer(sources[i].url,{maxZoom:19,attribution:sources[i].credit});
 // Ảnh còn lưu trong máy hiện ra ngay dù máy chủ đã ngừng, nên nguồn đang dùng mà đòi ảnh mới quá 3 giây không được ô nào thì chọn lại
 l.on('loading',function(){var before=got;clearTimeout(watch);watch=setTimeout(function(){if(won===i&&got===before){won=null;useTiles(next);}},3000);});
 l.on('tileload',function(){got++;if(won!==null)return;won=i;for(var k in layers){if(Number(k)!==i){map.removeLayer(layers[k]);delete layers[k];}}});
 l.on('tileerror',function(){if(++errors===4&&won===null)useTiles(next);});
 l.addTo(map);setTimeout(function(){useTiles(next);},1000);}
useTiles(0);
var layer=L.layerGroup().addTo(map),pick=null,pickMode=false,lastFit='';
function post(o){window.ReactNativeWebView.postMessage(JSON.stringify(o));}
var me=L.divIcon({className:'',iconSize:[18,18],iconAnchor:[9,9],html:'<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid white;box-shadow:0 0 0 2px rgba(37,99,235,.35)"></div>'});
function pin(color,count,size){var t=count>1?'<text x="12" y="13.2" text-anchor="middle" font-size="'+(count>9?6.5:8)+'" font-weight="700" font-family="Arial" fill="white" stroke="none">'+(count>99?'99+':count)+'</text>':'<circle cx="12" cy="10" r="2.6" fill="white" stroke="none"/>';
return L.divIcon({className:'',iconSize:[size,size],iconAnchor:[size/2,size],popupAnchor:[0,-size],html:'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+color+'" stroke="white" stroke-width="1.2"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/>'+t+'</svg>'});}
window.setData=function(d){
 layer.clearLayers();pickMode=!!d.picking;
 if(pick){map.removeLayer(pick);pick=null;}
 if(d.center){L.circle([d.center.lat,d.center.lng],{radius:d.radiusKm*1000,color:'#1a66cc',weight:1,fillOpacity:.06}).addTo(layer);L.marker([d.center.lat,d.center.lng],{icon:me}).addTo(layer);}
 d.pins.forEach(function(p){L.marker([p.lat,p.lng],{icon:pin(p.color,p.count,p.size),zIndexOffset:p.selected?1000:0}).addTo(layer).bindPopup(p.html);});
 if(d.fitKey&&d.fitKey!==lastFit){lastFit=d.fitKey;var pts=d.pins.map(function(p){return[p.lat,p.lng];});if(d.center)pts.push([d.center.lat,d.center.lng]);
  if(pts.length>1)map.fitBounds(L.latLngBounds(pts),{padding:[32,32],maxZoom:15});else if(pts.length===1)map.setView(pts[0],14);}
 if(d.focus)map.setView([d.focus.lat,d.focus.lng],16);
};
map.on('click',function(e){if(!pickMode)return;if(pick)map.removeLayer(pick);pick=L.marker(e.latlng,{icon:me}).addTo(map);post({type:'pick',lat:e.latlng.lat,lng:e.latlng.lng});});
post({type:'ready'});
</script></body></html>`

function esc(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)
}

interface Pin { lat: number; lng: number; color: string; count: number; size: number; selected: boolean; html: string }

/**
 * Bản đồ việc làm quanh vị trí người dùng: chấm xanh dương là vị trí, vòng tròn là bán kính, ghim tô màu theo
 * điểm phù hợp (nhiều việc cùng một chỗ gom thành một ghim ghi số việc). picking=true: chạm lên bản đồ để chọn vị trí.
 */
export default function MapWebView({ center, radiusKm, jobs, scores, selectedId, picking, focus, height, onPick, onOpenJob }: {
  center: LatLng | null
  radiusKm: number
  jobs: Job[]
  scores?: Record<number, number>
  selectedId?: number | null
  picking?: boolean
  focus?: LatLng | null
  height: number
  onPick?: (p: LatLng) => void
  onOpenJob?: (id: number) => void
}) {
  const ref = useRef<WebHandle>(null)
  const [ready, setReady] = useState(false)

  const pins = useMemo<Pin[]>(() => {
    const groups = new Map<string, Job[]>()
    for (const j of jobs) {
      if (j.latitude == null || j.longitude == null) continue
      const key = `${j.latitude.toFixed(5)},${j.longitude.toFixed(5)}`
      groups.set(key, [...(groups.get(key) ?? []), j])
    }
    return [...groups.values()].map(list => {
      const best = scores ? Math.max(...list.map(j => scores[j.id] ?? 0)) : null
      const selected = selectedId != null && list.some(j => j.id === selectedId)
      const html = (list.length > 1 ? `<div style="font-weight:700;margin-bottom:6px">${list.length} việc làm tại đây</div>` : '')
        + list.map(j => `<div class="job"><a href="#" onclick="post({type:'open',id:${j.id}});return false">${esc(j.title)}</a><br/>${esc(j.companyName)}<br/>${esc(formatSalary(j))}`
          + (scores && scores[j.id] != null ? `<br/>Phù hợp ${scores[j.id]}%` : '')
          + (j.distanceKm != null ? `<br/>Cách bạn ${formatDistance(j.distanceKm)}` : '') + '</div>').join('')
      return { lat: list[0].latitude!, lng: list[0].longitude!, color: scoreColor(best), count: list.length, size: selected ? 42 : list.length > 1 ? 36 : 30, selected, html }
    })
  }, [jobs, scores, selectedId])

  // Thu phóng lại để thấy hết ghim mỗi khi đổi vị trí, bán kính hoặc danh sách việc
  const fitKey = `${center?.lat},${center?.lng},${radiusKm},${pins.length}`

  const push = useCallback(() => {
    const data = { center, radiusKm, pins, picking: !!picking, fitKey: picking ? '' : fitKey, focus: focus ?? null }
    ref.current?.injectJavaScript(`window.setData(${JSON.stringify(data)});true;`)
  }, [center, radiusKm, pins, picking, fitKey, focus])

  useEffect(() => {
    if (ready) push()
  }, [ready, push])

  function onMessage(e: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(e.nativeEvent.data) as { type: string; lat?: number; lng?: number; id?: number }
      if (msg.type === 'ready') setReady(true)
      else if (msg.type === 'pick' && msg.lat != null && msg.lng != null) onPick?.({ lat: msg.lat, lng: msg.lng })
      else if (msg.type === 'open' && msg.id != null) onOpenJob?.(msg.id)
    } catch {
      // Tin nhắn lạ từ trang bản đồ thì bỏ qua
    }
  }

  return (
    <View style={{ height, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html: HTML, baseUrl: 'https://viecsv.vercel.app' }}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(e: WebViewMessageEvent) => onMessage(e)}
        nestedScrollEnabled
        setSupportMultipleWindows={false}
        style={{ flex: 1 }}
      />
    </View>
  )
}

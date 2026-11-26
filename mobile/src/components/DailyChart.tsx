import { useState } from 'react'
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { colors } from '../lib/theme'

type Day = { date: string; applications: number }

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
const HEIGHT = 150
const LABEL_WIDTH = 40

/** "2026-11-26" thành các phần ngày, tháng, năm và thứ (không qua múi giờ). */
function dayParts(iso: string) {
  const [y, m, d] = iso.split('-')
  return { short: `${d}/${m}`, full: `${d}/${m}/${y}`, weekday: WEEKDAYS[new Date(Number(y), Number(m) - 1, Number(d)).getDay()] }
}

/** Các mốc trục dọc từ 0 lên: bước là số nguyên tròn, tối đa 4 khoảng, số liệu nhỏ vẫn đủ 0 đến 4 (giống web). */
function niceTicks(max: number) {
  if (max <= 4) return [0, 1, 2, 3, 4]
  const raw = max / 4
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = [1, 2, 2.5, 3, 4, 5, 6, 8, 10].map(s => s * pow).find(s => s >= raw && Number.isInteger(s))!
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}

/**
 * Biểu đồ cột hồ sơ nhận được theo ngày: có trục số, đường lưới và nhãn ngày.
 * Chạm hoặc rê ngón tay trên biểu đồ để xem số liệu từng ngày (cột trên điện thoại hẹp nên chạm ở đâu cũng được).
 */
export default function DailyChart({ days, daily }: { days: number; daily: Day[] }) {
  // Mặc định chọn ngày gần nhất có hồ sơ
  const latest = daily.reduce((at, d, i) => (d.applications > 0 ? i : at), daily.length - 1)
  const [picked, setPicked] = useState<number | null>(null)
  const [width, setWidth] = useState(0)

  const max = Math.max(0, ...daily.map(d => d.applications))
  if (max === 0) return <Text style={styles.muted}>Chưa nhận được hồ sơ nào trong {days} ngày gần nhất.</Text>

  const ticks = niceTicks(max)
  const top = ticks[ticks.length - 1]
  const active = Math.min(picked ?? latest, daily.length - 1)
  const day = daily[active]
  const parts = dayParts(day.date)
  const slot = width / daily.length

  function pick(e: GestureResponderEvent) {
    if (!width) return
    setPicked(Math.max(0, Math.min(daily.length - 1, Math.floor(e.nativeEvent.locationX / slot))))
  }

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.picked}>
        <Text style={styles.muted}>{parts.weekday}, {parts.full}</Text>
        <Text style={styles.pickedValue}>{day.applications} hồ sơ</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, paddingTop: 8 }}>
        {/* Trục dọc: mỗi số nằm ngang đường lưới của nó */}
        <View style={{ height: HEIGHT, minWidth: 12 }}>
          <Text style={[styles.axis, { opacity: 0 }]}>{top}</Text>
          {ticks.map(t => <Text key={t} style={[styles.axis, styles.tick, { top: (1 - t / top) * HEIGHT - 7 }]}>{t}</Text>)}
        </View>

        <View style={{ flex: 1 }}>
          <View style={{ height: HEIGHT }} onLayout={e => setWidth(e.nativeEvent.layout.width)}
            onStartShouldSetResponder={() => true} onResponderGrant={pick} onResponderMove={pick}
            accessible accessibilityLabel={`Biểu đồ hồ sơ theo ngày. ${parts.full}: ${day.applications} hồ sơ`}>
            {/* Các lớp con không nhận chạm, để vị trí ngón tay luôn tính theo cả vùng vẽ */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {ticks.map(t => (
                <View key={t} style={[styles.grid, { top: (1 - t / top) * HEIGHT, borderTopColor: t === 0 ? colors.textFaint : colors.border }]} />
              ))}
              <View style={styles.bars}>
                {daily.map((d, i) => (
                  <View key={d.date} style={[styles.col, i === active && { backgroundColor: colors.chip }]}>
                    {d.applications > 0 && <View style={[styles.bar, { height: (d.applications / top) * HEIGHT }]} />}
                  </View>
                ))}
              </View>
              {width > 0 && day.applications > 0 && (
                <Text style={[styles.value, { left: (active + 0.5) * slot - LABEL_WIDTH / 2, top: (1 - day.applications / top) * HEIGHT - 17 }]}>
                  {day.applications}
                </Text>
              )}
            </View>
          </View>

          {/* Nhãn ngày: cách nhau 7 ngày, đếm từ hôm nay ngược về */}
          <View style={{ height: 18, marginTop: 4 }}>
            {width > 0 && daily.map((d, i) => (daily.length - 1 - i) % 7 === 0 && (
              <Text key={d.date} style={[styles.axis, styles.dayLabel, { left: (i + 0.5) * slot - LABEL_WIDTH / 2 }]}>
                {dayParts(d.date).short}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  picked: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pickedValue: { fontSize: 14, fontWeight: '800', color: colors.text },
  axis: { fontSize: 11, lineHeight: 14, color: colors.textMuted },
  tick: { position: 'absolute', right: 0 },
  grid: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1 },
  bars: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row' },
  col: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 1 },
  bar: { backgroundColor: colors.brand500, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  value: { position: 'absolute', width: LABEL_WIDTH, textAlign: 'center', fontSize: 11, lineHeight: 14, fontWeight: '800', color: colors.text },
  dayLabel: { position: 'absolute', width: LABEL_WIDTH, textAlign: 'center' },
})

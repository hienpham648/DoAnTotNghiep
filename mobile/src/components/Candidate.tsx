import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { PROFILE_KIND_LABEL, SHIFT_LABEL, SHIFTS } from '../lib/labels'
import { colors } from '../lib/theme'
import type { ProfileKind, Shift } from '../lib/types'
import { Badge } from './ui'

/** Huy hiệu loại tài khoản của ứng viên: Sinh viên (email trường), Đã tốt nghiệp, Tự do. */
export function KindBadge({ kind }: { kind: ProfileKind | null | undefined }) {
  if (!kind) return null
  return <Badge tone={kind === 'student' ? 'green' : kind === 'graduate' ? 'blue' : 'slate'}>{PROFILE_KIND_LABEL[kind]}</Badge>
}

/** Bốn ca trong ngày, ca ứng viên muốn làm được tô màu. */
export function ShiftStrip({ shifts }: { shifts: Shift[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {SHIFTS.map(x => {
        const on = shifts.includes(x)
        return (
          <View key={x} style={[styles.shift, on && { backgroundColor: colors.brand100 }]}>
            <Text style={[styles.shiftText, on && { color: colors.brand700 }]}>{SHIFT_LABEL[x]}</Text>
          </View>
        )
      })}
    </View>
  )
}

/** Một dòng thông tin liên hệ có biểu tượng. */
export function InfoLine({ icon, children }: { icon: React.ComponentProps<typeof Ionicons>['name']; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name={icon} size={15} color={colors.textMuted} />
      <Text style={{ fontSize: 14, color: colors.text, flexShrink: 1 }} selectable>{children}</Text>
    </View>
  )
}

/** Thanh tiến độ đã nhận / cần tuyển. */
export function FilledBar({ accepted, slots }: { accepted: number; slots: number }) {
  const pct = Math.min(100, Math.round((accepted / Math.max(1, slots)) * 100))
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.muted}>Đã nhận</Text>
        <Text style={styles.muted}><Text style={{ fontWeight: '700', color: colors.text }}>{accepted}</Text>/{slots}</Text>
      </View>
      <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
    </View>
  )
}

const styles = StyleSheet.create({
  shift: { backgroundColor: colors.chip, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  shiftText: { fontSize: 11, fontWeight: '600', color: colors.textFaint },
  muted: { fontSize: 12, color: colors.textMuted },
  track: { height: 6, backgroundColor: colors.chip, borderRadius: 3, marginTop: 4, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.brand600 },
})

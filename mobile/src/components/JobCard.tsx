import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { deadlineText, formatDistance, formatSalary, formatWeekly } from '../lib/format'
import { SHIFT_LABEL, TIER_LABEL } from '../lib/labels'
import { useSaved } from '../lib/saved'
import { colors, radius } from '../lib/theme'
import type { Job } from '../lib/types'
import Avatar from './Avatar'
import { Badge } from './ui'

/** Thẻ việc làm trong danh sách: bấm vào mở trang chi tiết. Sinh viên có thêm nút lưu việc (trái tim). */
export default function JobCard({ job, footer, onOpen }: { job: Job; footer?: ReactNode; onOpen?: () => void }) {
  const { saved, toggle, enabled } = useSaved()
  const weekly = formatWeekly(job.weeklyMin, job.weeklyMax)
  const tier = TIER_LABEL[job.tier]
  const isSaved = saved.includes(job.id)
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        onPress={() => { onOpen?.(); router.push(`/jobs/${job.id}`) }}
        style={({ pressed }) => [styles.body, pressed && { opacity: 0.85 }]}
      >
        {tier && <Badge tone={job.tier === 'urgent' ? 'red' : 'amber'}>{tier}</Badge>}
        <Text style={[styles.title, enabled && { paddingRight: 32 }]} numberOfLines={2}>{job.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Avatar userId={job.companyId} size={26} role="employer" />
          <Text style={[styles.company, { flex: 1 }]} numberOfLines={1}>
            {job.companyName}{job.companyVerified ? '  ✓ Đã xác minh' : ''}
          </Text>
        </View>
        <Text style={styles.salary}>{formatSalary(job)}</Text>
        {weekly && <Text style={styles.muted}>≈ {weekly}</Text>}
        <View style={styles.meta}>
          <Text style={styles.metaText}>{job.city}</Text>
          {job.distanceKm != null && <Text style={styles.metaText}>Cách {formatDistance(job.distanceKm)}</Text>}
          {job.shifts.length > 0 && <Text style={styles.metaText}>{job.shifts.map(s => SHIFT_LABEL[s]).join(', ')}</Text>}
          <Text style={styles.metaText}>{deadlineText(job.deadline)}</Text>
        </View>
      </Pressable>
      {enabled && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Bỏ lưu việc' : 'Lưu việc'}
          hitSlop={10}
          onPress={() => void toggle(job)}
          style={styles.heart}
        >
          <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={24} color={isSaved ? colors.brand600 : colors.textMuted} />
        </Pressable>
      )}
      {footer && <View style={styles.footer}>{footer}</View>}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginHorizontal: 16, marginBottom: 12 },
  body: { padding: 14, gap: 4 },
  heart: { position: 'absolute', top: 12, right: 12 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 4 },
  company: { fontSize: 14, color: colors.textMuted },
  salary: { fontSize: 15, fontWeight: '700', color: colors.brand700, marginTop: 4 },
  muted: { fontSize: 13, color: colors.textMuted },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  metaText: { fontSize: 13, color: colors.textMuted },
  footer: { borderTopWidth: 1, borderTopColor: colors.divider, paddingHorizontal: 14, paddingVertical: 10 },
})

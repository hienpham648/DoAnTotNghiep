import { Ionicons } from '@expo/vector-icons'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { formatDate } from '../lib/format'
import { colors, radius } from '../lib/theme'
import type { Review } from '../lib/types'

const STAR = '#f59e0b'

/** Tên hai tiêu chí chấm riêng theo chiều đánh giá (giống web). */
export const CRITERIA: Record<Review['direction'], [string, string]> = {
  to_student: ['Đúng giờ', 'Thái độ'],
  to_employer: ['Trả lương đúng hẹn', 'Công việc đúng mô tả'],
}

/** Hàng 5 ngôi sao chỉ để xem; value có thể lẻ (4,3 tô 4 sao). */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityLabel={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map(n => <Ionicons key={n} name={n <= Math.round(value) ? 'star' : 'star-outline'} size={size} color={STAR} />)}
    </View>
  )
}

/** Hàng 5 ngôi sao bấm được để chọn số sao. */
export function StarInput({ value, onChange, size = 34 }: { value: number; onChange: (v: number) => void; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <Pressable key={n} onPress={() => onChange(n)} hitSlop={6} accessibilityLabel={`${n} sao`}>
          <Ionicons name={n <= value ? 'star' : 'star-outline'} size={size} color={STAR} />
        </Pressable>
      ))}
    </View>
  )
}

/** Một đánh giá: số sao, người viết, ngày, việc đã làm, nhận xét, điểm hai tiêu chí, phản hồi. children: nội dung thêm ở cuối. */
export function ReviewCard({ review, showSubject, children }: { review: Review; showSubject?: boolean; children?: ReactNode }) {
  const labels = CRITERIA[review.direction]
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Stars value={review.rating} />
        <Text style={styles.date}>{formatDate(review.createdAt)}</Text>
      </View>
      <Text style={styles.who}>
        {showSubject ? `Về ${review.subjectName}` : review.authorName ?? 'Sinh viên đã làm việc tại đây'}
      </Text>
      <Text style={styles.context}>{review.context}</Text>
      {review.hidden && <Text style={styles.hidden}>Đánh giá đã bị quản trị viên gỡ.</Text>}
      {!review.hidden && review.comment ? <Text style={styles.comment}>{review.comment}</Text> : null}
      {!review.hidden && review.criterion1 != null && review.criterion2 != null && (
        <Text style={styles.criteria}>{labels[0]}: {review.criterion1}/5 · {labels[1]}: {review.criterion2}/5</Text>
      )}
      {review.reply ? (
        <View style={styles.reply}>
          <Text style={styles.replyTitle}>Phản hồi</Text>
          <Text style={styles.comment}>{review.reply}</Text>
        </View>
      ) : null}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 4 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { fontSize: 12, color: colors.textMuted },
  who: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 4 },
  context: { fontSize: 13, color: colors.textMuted },
  comment: { fontSize: 14, color: colors.text, lineHeight: 21, marginTop: 4 },
  criteria: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  hidden: { fontSize: 13, color: colors.danger, marginTop: 4 },
  reply: { backgroundColor: colors.surfaceAlt, borderRadius: 10, padding: 10, marginTop: 8 },
  replyTitle: { fontSize: 12, fontWeight: '700', color: colors.brand700 },
})

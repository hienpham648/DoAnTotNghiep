import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ratingApi, type AccountRole } from '../lib/api'
import { colors } from '../lib/theme'
import type { ServiceKey } from '../lib/types'
import { useApi } from '../lib/useApi'
import { StarInput, Stars } from './Stars'
import { Button, Field } from './ui'

/** Chấm từ chừng này sao trở xuống thì phải nêu lý do (khớp với máy chủ). */
const LOW_RATING = 2
const MIN_COMMENT = 10

/** Ngày hôm nay dạng yyyy-MM-dd: dịch vụ dùng hằng ngày mỗi ngày đánh giá một lần. */
function today() {
  const d = new Date()
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** Hộp "Đánh giá dịch vụ": số sao và nhận xét về một dịch vụ của hệ thống. Đã đánh giá rồi thì hiện lời cảm ơn. */
export default function ServiceRating({ service, title = 'Bạn thấy dịch vụ này thế nào?', role = 'student', refKey }: { service: ServiceKey; title?: string; role?: AccountRole; refKey?: string }) {
  const mine = useApi(() => ratingApi.mine(role), [role])
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<number | null>(null)

  const already = mine.data?.find(m => m.service === service && m.refKey === (refKey ?? today()))
  const done = sent ?? already?.rating ?? null
  const low = rating > 0 && rating <= LOW_RATING

  if (mine.loading && !mine.data) return null
  if (done != null) {
    return (
      <View style={styles.thanks}>
        <Ionicons name="checkmark-circle" size={18} color={colors.success} />
        <Text style={styles.thanksText}>Cảm ơn bạn đã đánh giá</Text>
        <Stars value={done} />
      </View>
    )
  }
  if (!open) return <Text style={styles.link} onPress={() => setOpen(true)}>Đánh giá dịch vụ</Text>

  async function submit() {
    if (rating === 0) return setError('Vui lòng chọn số sao.')
    if (low && comment.trim().length < MIN_COMMENT) return setError(`Chấm ${rating} sao thì vui lòng nêu lý do (tối thiểu ${MIN_COMMENT} ký tự).`)
    setError('')
    setBusy(true)
    try {
      await ratingApi.submit({ service, refKey: refKey ?? null, rating, comment: comment.trim() || null }, role)
      setSent(rating)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      <StarInput value={rating} onChange={setRating} size={30} />
      {rating > 0 && (
        <>
          <Field label={low ? `Cho chúng tôi biết điều chưa tốt (bắt buộc, tối thiểu ${MIN_COMMENT} ký tự)` : 'Nhận xét thêm (không bắt buộc)'}
            value={comment} onChangeText={setComment} multiline maxLength={1000} />
          <Button label="Gửi đánh giá" busy={busy} onPress={() => void submit()} />
        </>
      )}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  link: { color: colors.brand700, fontWeight: '700', fontSize: 14, textAlign: 'center', paddingVertical: 8 },
  box: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 10 },
  title: { fontSize: 14, fontWeight: '700', color: colors.text },
  thanks: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  thanksText: { fontSize: 13, color: colors.textMuted },
})

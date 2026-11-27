import { useState } from 'react'
import { FlatList, KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usePicker, type Picked } from '../components/PickerSheet'
import { CRITERIA, ReviewCard, StarInput, Stars } from '../components/Stars'
import { Badge, Button, Center, Chip, ErrorBox, Field, Loading, LoginPrompt } from '../components/ui'
import { reviewApi, type AccountRole } from '../lib/api'
import { formatDate } from '../lib/format'
import { colors, radius } from '../lib/theme'
import type { Review, ReviewEngagement } from '../lib/types'
import { useApi } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

/** Chấm từ chừng này sao trở xuống thì phải nêu lý do và kèm ảnh (khớp với máy chủ). */
const LOW_RATING = 2
const LOW_MIN_COMMENT = 30

/**
 * Đánh giá: các việc đang làm chờ bạn bấm "Đã làm xong" và đánh giá nhà tuyển dụng, các đánh giá bạn đã viết,
 * và các đánh giá nhà tuyển dụng viết về bạn (có thể phản hồi).
 */
export default function ReviewsScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt />
  if (user.role === 'admin') return <Center><Text style={{ color: colors.textMuted }}>Quản trị viên dùng trang web.</Text></Center>
  return <Board role={user.role} />
}

function Board({ role }: { role: AccountRole }) {
  const employer = role === 'employer'
  const board = useApi(() => reviewApi.board(role), [role])
  const [tab, setTab] = useState<'pending' | 'given' | 'received' | null>(null)
  if (board.loading && !board.data) return <Loading />
  if (board.error && !board.data) return <ErrorBox message={board.error} onRetry={board.reload} />
  const { received, pending, given } = board.data!
  const current = tab ?? (pending.length ? 'pending' : received.items.length ? 'received' : given.length ? 'given' : 'pending')

  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: 64 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        <Chip label={`Chờ đánh giá (${pending.length})`} selected={current === 'pending'} onPress={() => setTab('pending')} />
        <Chip label={`Bạn đã đánh giá (${given.length})`} selected={current === 'given'} onPress={() => setTab('given')} />
        <Chip label={`Đánh giá về bạn (${received.items.length})`} selected={current === 'received'} onPress={() => setTab('received')} />
      </ScrollView>
      </View>

      {current === 'received' && received.count > 0 && received.average != null && (
        <View style={styles.summary}>
          <Text style={styles.avg}>{received.average.toFixed(1)}</Text>
          <View>
            <Stars value={received.average} size={18} />
            <Text style={styles.muted}>{received.count} đánh giá</Text>
          </View>
        </View>
      )}

      <FlatList<ReviewEngagement | Review>
        data={current === 'pending' ? pending : current === 'given' ? given : received.items}
        keyExtractor={(x, i) => ('kind' in x ? `${x.kind}-${x.id}` : `r${x.id}`) + i}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void board.reload()} colors={[colors.brand600]} />}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {current === 'pending' ? (employer ? 'Không có ứng viên nào đang chờ. Sau khi tuyển một ứng viên và họ làm việc, bạn xác nhận làm xong và đánh giá sinh viên ở đây.' : 'Chưa có việc nào chờ bạn đánh giá. Sau khi được nhận và làm xong một công việc, bạn đánh giá nhà tuyển dụng ở đây.')
              : current === 'given' ? 'Bạn chưa viết đánh giá nào.'
                : (employer ? 'Sinh viên đánh giá bạn sau khi làm việc, đánh giá sẽ hiện ở đây.' : 'Nhà tuyển dụng đánh giá bạn sau khi làm việc, đánh giá sẽ hiện ở đây.')}
          </Text>
        }
        renderItem={({ item }) => {
          if ('kind' in item) return <PendingCard item={item} role={role} onDone={() => void board.reload()} />
          if (current === 'given') {
            return (
              <ReviewCard review={item} showSubject>
                {!item.published && (
                  <Text style={styles.muted}>Chưa hiện cho bên kia: hiện khi bên kia đánh giá lại{item.publishAt ? `, hoặc ngày ${formatDate(item.publishAt)}` : ''}.</Text>
                )}
              </ReviewCard>
            )
          }
          return <ReviewCard review={item}><ReplyControl review={item} role={role} onDone={() => void board.reload()} /><ReportControl review={item} role={role} onDone={() => void board.reload()} /></ReviewCard>
        }}
      />
    </View>
  )
}

/** Một lần làm việc chờ đánh giá: bấm "Đã làm xong" (bên kia quá 7 ngày không bấm thì tự tính), rồi đánh giá trong 7 ngày. */
function PendingCard({ item, role, onDone }: { item: ReviewEngagement; role: AccountRole; onDone: () => void }) {
  const employer = role === 'employer'
  const partner = employer ? 'sinh viên' : 'nhà tuyển dụng'
  const [writing, setWriting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function confirmDone() {
    setError('')
    setBusy(true)
    try {
      await reviewApi.confirm(item.id, role)
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  let chip: { tone: 'green' | 'slate'; text: string }
  let hint = ''
  let action: 'done' | 'review' | null = null
  if (!item.ready && !item.confirmed) {
    chip = item.partnerConfirmed ? { tone: 'green', text: `${employer ? 'Sinh viên' : 'Nhà tuyển dụng'} đã xác nhận làm xong` } : { tone: 'slate', text: 'Đang làm việc' }
    hint = item.partnerConfirmed && item.doneAt ? `Bấm trước ${formatDate(item.doneAt)}, quá hạn tự xác nhận.` : ''
    action = 'done'
  } else if (!item.ready) {
    chip = { tone: 'slate', text: `Chờ ${partner} xác nhận` }
    hint = item.doneAt ? `Mở đánh giá chậm nhất ngày ${formatDate(item.doneAt)}.` : ''
  } else {
    chip = { tone: 'green', text: `Đánh giá trước ${item.deadline ? formatDate(item.deadline) : ''}` }
    if (item.partnerReviewed) hint = `${employer ? 'Sinh viên' : 'Nhà tuyển dụng'} đã đánh giá bạn, đánh giá sẽ hiện khi bạn đánh giá lại.`
    action = 'review'
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{item.partnerName}</Text>
      <Text style={styles.muted}>{item.context} · nhận ngày {formatDate(item.since)}</Text>
      <View style={{ marginTop: 6 }}><Badge tone={chip.tone}>{chip.text}</Badge></View>
      {hint ? <Text style={styles.muted}>{hint}</Text> : null}
      {error ? <Text style={{ color: colors.danger, marginTop: 6 }}>{error}</Text> : null}
      {action === 'done' && <Button label="Đã làm xong" icon="checkmark-done-outline" busy={busy} style={{ marginTop: 10 }} onPress={() => void confirmDone()} />}
      {action === 'review' && !writing && <Button label={`Đánh giá ${partner}`} icon="star-outline" style={{ marginTop: 10 }} onPress={() => setWriting(true)} />}
      {writing && <ReviewForm item={item} role={role} onDone={onDone} onCancel={() => setWriting(false)} />}
    </View>
  )
}

/** Đánh giá nhà tuyển dụng: số sao chung, hai tiêu chí, nhận xét. Chấm 1 đến 2 sao thì nhận xét tối thiểu 30 ký tự và phải kèm ảnh minh chứng. */
function ReviewForm({ item, role, onDone, onCancel }: { item: ReviewEngagement; role: AccountRole; onDone: () => void; onCancel: () => void }) {
  const employer = role === 'employer'
  const insets = useSafeAreaInsets()
  const { pick, sheet } = usePicker()
  const [rating, setRating] = useState(0)
  const [c1, setC1] = useState(0)
  const [c2, setC2] = useState(0)
  const [comment, setComment] = useState('')
  const [images, setImages] = useState<Picked[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const labels = CRITERIA[employer ? 'to_student' : 'to_employer']
  const low = rating > 0 && rating <= LOW_RATING

  async function addImage() {
    setError('')
    try {
      const f = await pick(false)
      if (f) setImages(list => [...list, f].slice(0, 3))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không chọn được ảnh.')
    }
  }

  async function submit() {
    if (rating === 0) return setError('Vui lòng chọn số sao.')
    if (c1 === 0 || c2 === 0) return setError('Vui lòng chấm đủ các tiêu chí.')
    if (low && comment.trim().length < LOW_MIN_COMMENT) return setError(`Chấm ${rating} sao thì vui lòng nêu rõ lý do (tối thiểu ${LOW_MIN_COMMENT} ký tự).`)
    if (low && images.length === 0) return setError(`Chấm ${rating} sao thì vui lòng gửi kèm ảnh minh chứng.`)
    setError('')
    setBusy(true)
    try {
      await reviewApi.submit({ applicationId: item.id, rating, criterion1: c1, criterion2: c2, comment: comment.trim() || null }, low ? images : [], role)
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={insets.top + 56}>
      <View style={styles.form}>
        <Text style={styles.label}>Đánh giá chung</Text>
        <StarInput value={rating} onChange={setRating} />
        <Text style={styles.label}>{labels[0]}</Text>
        <StarInput value={c1} onChange={setC1} size={28} />
        <Text style={styles.label}>{labels[1]}</Text>
        <StarInput value={c2} onChange={setC2} size={28} />
        <Field
          label={low ? `Nhận xét (bắt buộc, tối thiểu ${LOW_MIN_COMMENT} ký tự)` : 'Nhận xét (không bắt buộc)'}
          value={comment}
          onChangeText={setComment}
          multiline
          maxLength={1000}
          placeholder={employer ? 'Ví dụ: đi làm đúng giờ, nhanh nhẹn, lịch sự với khách.' : 'Ví dụ: trả lương đúng hẹn, công việc đúng như mô tả, quản lý thân thiện.'}
        />
        {low && (
          <View style={{ gap: 8 }}>
            <Text style={styles.label}>Ảnh minh chứng (bắt buộc khi chấm {rating} sao, tối đa 3 ảnh)</Text>
            <Text style={styles.muted}>Ví dụ ảnh chụp tin nhắn, bảng chấm công. {employer ? 'Ảnh hiện cùng đánh giá cho sinh viên này, các nhà tuyển dụng và quản trị viên.' : 'Ảnh hiện công khai cùng đánh giá.'}</Text>
            {images.map((f, i) => (
              <Text key={i} style={styles.fileName} onPress={() => setImages(list => list.filter((_, j) => j !== i))}>{f.name}  ✕</Text>
            ))}
            {images.length < 3 && <Button label="Thêm ảnh" icon="camera-outline" variant="outline" onPress={() => void addImage()} />}
          </View>
        )}
        <Text style={styles.muted}>Đánh giá ẩn tới khi cả hai cùng đánh giá xong, hoặc hết 7 ngày. Gửi rồi không sửa được.</Text>
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Gửi đánh giá" style={{ flex: 1 }} busy={busy} onPress={() => void submit()} />
          <Button label="Hủy" variant="outline" onPress={onCancel} />
        </View>
      </View>
      {sheet}
    </KeyboardAvoidingView>
  )
}

/** Báo cáo đánh giá sai sự thật (chỉ với đánh giá từ 3 sao trở xuống): kể lại sự việc, kèm tối đa 3 ảnh minh chứng. */
function ReportControl({ review, role, onDone }: { review: Review; role: AccountRole; onDone: () => void }) {
  const { pick, sheet } = usePicker()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [images, setImages] = useState<Picked[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (review.reportState === 'pending') return <Text style={[styles.muted, { color: colors.warningText, marginTop: 8 }]}>Bạn đã báo cáo đánh giá này. Quản trị viên đang xem xét.</Text>
  if (review.reportState === 'kept') return <Text style={[styles.muted, { marginTop: 8 }]}>Quản trị viên đã xem báo cáo của bạn và giữ lại đánh giá này{review.reportNote ? `. Ghi chú: ${review.reportNote}` : ''}</Text>
  if (review.hidden || review.rating > 3) return null

  async function addImage() {
    setError('')
    try {
      const f = await pick(false)
      if (f) setImages(list => [...list, f].slice(0, 3))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không chọn được ảnh.')
    }
  }

  async function submit() {
    if (reason.trim().length < 10) return setError('Vui lòng kể lại sự việc (tối thiểu 10 ký tự).')
    setError('')
    setBusy(true)
    try {
      await reviewApi.report(review.id, reason.trim(), images, role)
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  if (!open) return <Text style={[styles.link, { color: colors.textMuted }]} onPress={() => setOpen(true)}>Báo cáo sai sự thật</Text>
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      <Field label="Vì sao đánh giá này không đúng sự thật?" value={reason} onChangeText={setReason} multiline maxLength={1000}
        placeholder="Kể lại sự việc cụ thể: thời gian, công việc, điều gì trong đánh giá là sai. Đánh giá vẫn hiển thị cho tới khi quản trị viên quyết định." />
      {images.map((f, i) => <Text key={i} style={styles.fileName} onPress={() => setImages(list => list.filter((_, j) => j !== i))}>{f.name}  ✕</Text>)}
      {images.length < 3 && <Button label="Thêm ảnh minh chứng (không bắt buộc)" icon="camera-outline" variant="outline" onPress={() => void addImage()} />}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Gửi báo cáo" variant="danger" style={{ flex: 1 }} busy={busy} onPress={() => void submit()} />
        <Button label="Hủy" variant="outline" onPress={() => setOpen(false)} />
      </View>
      {sheet}
    </View>
  )
}

/** Phản hồi công khai dưới một đánh giá về mình, viết một lần, không sửa. */
function ReplyControl({ review, role, onDone }: { review: Review; role: AccountRole; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (review.reply || review.hidden) return null

  async function submit() {
    if (content.trim().length < 5) return setError('Phản hồi tối thiểu 5 ký tự.')
    setError('')
    setBusy(true)
    try {
      await reviewApi.reply(review.id, content.trim(), role)
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  if (!open) return <Text style={styles.link} onPress={() => setOpen(true)}>Phản hồi</Text>
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      <Field label="Phản hồi của bạn (hiện ngay dưới đánh giá)" value={content} onChangeText={setContent} multiline maxLength={500}
        placeholder="Trình bày lịch sự, đúng sự việc. Mỗi đánh giá chỉ phản hồi một lần và không sửa được." />
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Gửi phản hồi" style={{ flex: 1 }} busy={busy} onPress={() => void submit()} />
        <Button label="Hủy" variant="outline" onPress={() => setOpen(false)} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  tabs: { gap: 8, padding: 16, paddingBottom: 4, alignItems: 'center' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8 },
  avg: { fontSize: 36, fontWeight: '800', color: colors.text },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 24, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 2 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  form: { gap: 10, borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 12, paddingTop: 12 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  fileName: { fontSize: 13, color: colors.brand700 },
  link: { fontSize: 13, fontWeight: '700', color: colors.brand700, marginTop: 10 },
})

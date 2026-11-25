import { useState } from 'react'
import { FlatList, KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native'
import { EmployerOnly } from '../../employer/Guard'
import { Badge, Button, Chip, ErrorBox, Field, Loading, Notice } from '../../components/ui'
import { employerApi, publicApi } from '../../lib/api'
import { formatDate } from '../../lib/format'
import { FEEDBACK_KIND_LABEL, FEEDBACK_STATUS } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import type { Feedback, FeedbackKind } from '../../lib/types'
import { useApi } from '../../lib/useApi'

const KINDS: FeedbackKind[] = ['category', 'city', 'other']

const SUGGEST = {
  category: { noun: 'ngành nghề', example: 'Ví dụ: Chăm sóc thú cưng', why: 'Ví dụ: cửa hàng tôi cần tuyển người trông và tắm cho thú cưng, không ngành nghề nào hiện có phù hợp.' },
  city: { noun: 'địa điểm', example: 'Ví dụ: Cần Thơ', why: 'Ví dụ: công ty tôi có chi nhánh ở Cần Thơ và cần tuyển sinh viên làm tại đó.' },
}

function titleOf(f: Feedback) {
  return f.kind === 'other' ? FEEDBACK_KIND_LABEL.other : `Đề xuất ${SUGGEST[f.kind].noun}: ${f.suggestedName}`
}

/** Góp ý gửi quản trị viên: đề xuất thêm ngành nghề, địa điểm hoặc góp ý khác, kèm các góp ý đã gửi và phản hồi. */
export default function FeedbackScreen() {
  return <EmployerOnly><FeedbackForm /></EmployerOnly>
}

function FeedbackForm() {
  const list = useApi(() => employerApi.feedback(), [])
  const categories = useApi(() => publicApi.categories(), [])
  const cities = useApi(() => publicApi.cities(), [])
  const [kind, setKind] = useState<FeedbackKind>('category')
  const [name, setName] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [saving, setSaving] = useState(false)

  async function submit() {
    setError('')
    setSent(false)
    if (kind !== 'other' && name.trim().length < 2) return setError(`Hãy nhập tên ${SUGGEST[kind].noun} đề xuất.`)
    if (content.trim().length < 10) return setError('Nội dung góp ý tối thiểu 10 ký tự.')
    setSaving(true)
    try {
      const created = await employerApi.sendFeedback({ kind, suggestedName: kind === 'other' ? null : name.trim(), content: content.trim() })
      list.setData(old => [created, ...(old ?? [])])
      setName('')
      setContent('')
      setSent(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <FlatList
        data={list.data ?? []}
        keyExtractor={f => String(f.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
        ListHeaderComponent={(
          <View style={{ gap: 14, marginBottom: 8 }}>
            <Text style={styles.muted}>Đề xuất thêm ngành nghề, địa điểm mới hoặc góp ý về hệ thống. Quản trị viên xem xét và phản hồi qua thông báo.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {KINDS.map(k => <Chip key={k} label={FEEDBACK_KIND_LABEL[k]} selected={kind === k} onPress={() => setKind(k)} />)}
            </View>
            {kind !== 'other' && (
              <View style={{ gap: 6 }}>
                <Field label={`Tên ${SUGGEST[kind].noun} đề xuất`} value={name} onChangeText={setName} maxLength={100} placeholder={SUGGEST[kind].example} />
                {kind === 'category' && categories.data ? <Text style={styles.muted}>Danh mục hiện có: {categories.data.map(c => c.name).join(', ')}.</Text> : null}
                {kind === 'city' && cities.data?.length ? <Text style={styles.muted}>Danh mục hiện có: {cities.data.join(', ')}.</Text> : null}
              </View>
            )}
            <Field label={kind === 'other' ? 'Nội dung góp ý' : `Vì sao nên thêm ${SUGGEST[kind].noun} này`} value={content} onChangeText={setContent} multiline maxLength={1000}
              placeholder={kind === 'other' ? 'Điều bạn thấy chưa tiện, hoặc chức năng bạn mong có thêm.' : SUGGEST[kind].why} />
            {error ? <ErrorBox message={error} /> : null}
            {sent ? <Notice tone="green">Đã gửi góp ý. Bạn sẽ nhận thông báo khi quản trị viên phản hồi.</Notice> : null}
            <Button label="Gửi góp ý" busy={saving} onPress={() => void submit()} />
            <Text style={styles.heading}>Góp ý đã gửi</Text>
            {list.loading && !list.data ? <Loading /> : null}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.muted}>{list.loading ? '' : 'Bạn chưa gửi góp ý nào.'}</Text>}
        renderItem={({ item: f }) => (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{titleOf(f)}</Text>
                <Text style={styles.muted}>Gửi ngày {formatDate(f.createdAt)}</Text>
              </View>
              <Badge tone={FEEDBACK_STATUS[f.status].tone}>{FEEDBACK_STATUS[f.status].label}</Badge>
            </View>
            <Text style={styles.body}>{f.content}</Text>
            {f.adminNote ? <Text style={styles.note}><Text style={{ color: colors.textMuted }}>Phản hồi của quản trị viên: </Text>{f.adminNote}</Text> : null}
          </View>
        )}
      />
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  heading: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 10 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  body: { fontSize: 14, color: colors.text, lineHeight: 20 },
  note: { fontSize: 14, color: colors.text, backgroundColor: colors.surfaceAlt, borderRadius: 8, padding: 10, lineHeight: 20 },
})

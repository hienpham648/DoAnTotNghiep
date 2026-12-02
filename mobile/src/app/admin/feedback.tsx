import { useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { AdminOnly } from '../../admin/Guard'
import ReasonModal from '../../admin/ReasonModal'
import { Badge, Button, Chip, ErrorBox, Loading } from '../../components/ui'
import { adminApi } from '../../lib/api'
import { ago } from '../../lib/format'
import { FEEDBACK_KIND_LABEL, FEEDBACK_STATUS } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import type { AdminFeedback, FeedbackStatus } from '../../lib/types'
import { useApi } from '../../lib/useApi'

const TABS: { key: FeedbackStatus; label: string }[] = [
  { key: 'pending', label: 'Chờ xem xét' }, { key: 'accepted', label: 'Đã tiếp nhận' }, { key: 'declined', label: 'Không tiếp nhận' },
]

/** Góp ý của nhà tuyển dụng: tiếp nhận (đề xuất ngành nghề, địa điểm được thêm vào danh mục) hoặc từ chối kèm ghi chú. */
export default function FeedbackScreen() {
  return <AdminOnly><Feedback /></AdminOnly>
}

function Feedback() {
  const [status, setStatus] = useState<FeedbackStatus>('pending')
  const [ask, setAsk] = useState<{ f: AdminFeedback; kind: 'accept' | 'decline' } | null>(null)
  const list = useApi(() => adminApi.feedback(status), [status])
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs}>{TABS.map(t => <Chip key={t.key} label={t.label} selected={status === t.key} onPress={() => setStatus(t.key)} />)}</View>
      {list.loading && !list.data ? <Loading /> : list.error || !list.data ? <ErrorBox message={list.error} onRetry={list.reload} /> : (
        <FlatList
          data={list.data}
          keyExtractor={f => String(f.id)}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
          ListEmptyComponent={<Text style={styles.empty}>Không có góp ý nào.</Text>}
          renderItem={({ item: f }) => (
            <View style={styles.card}>
              <View style={styles.badges}>
                <Badge tone="blue">{FEEDBACK_KIND_LABEL[f.kind]}</Badge>
                <Badge tone={FEEDBACK_STATUS[f.status].tone}>{FEEDBACK_STATUS[f.status].label}</Badge>
              </View>
              <Text style={styles.name}>{f.companyName}</Text>
              {f.suggestedName ? <Text style={styles.body}>Đề xuất: <Text style={styles.bold}>{f.suggestedName}</Text></Text> : null}
              <Text style={styles.body}>{f.content}</Text>
              <Text style={styles.muted}>{ago(f.createdAt)}</Text>
              {f.adminNote ? <Text style={styles.note}>Phản hồi: {f.adminNote}</Text> : null}
              {f.status === 'pending' && (
                <View style={styles.actions}>
                  <Button label="Từ chối" variant="outline" onPress={() => setAsk({ f, kind: 'decline' })} style={{ flex: 1 }} />
                  <Button label="Tiếp nhận" onPress={() => setAsk({ f, kind: 'accept' })} style={{ flex: 1 }} />
                </View>
              )}
            </View>
          )}
        />
      )}
      <ReasonModal
        visible={ask != null}
        title={ask?.kind === 'accept' ? 'Tiếp nhận góp ý' : 'Từ chối góp ý'}
        hint={ask?.kind === 'accept' && ask.f.kind !== 'other'
          ? `Ghi chú gửi cho nhà tuyển dụng. "${ask.f.suggestedName}" sẽ được thêm vào danh mục.` : 'Ghi chú được gửi cho nhà tuyển dụng.'}
        confirmLabel={ask?.kind === 'accept' ? 'Tiếp nhận' : 'Từ chối'}
        danger={ask?.kind === 'decline'}
        onClose={() => setAsk(null)}
        onConfirm={async note => {
          const a = ask as NonNullable<typeof ask>
          if (a.kind === 'accept') await adminApi.acceptFeedback(a.f.id, { name: a.f.suggestedName ?? undefined, note: note || undefined })
          else await adminApi.declineFeedback(a.f.id, note || undefined)
          await list.reload()
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 12, paddingBottom: 0, flexWrap: 'wrap' },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  name: { fontSize: 15, fontWeight: '800', color: colors.text },
  body: { color: colors.textSoft, fontSize: 14, lineHeight: 20 },
  bold: { color: colors.text, fontWeight: '700' },
  muted: { color: colors.textMuted, fontSize: 12 },
  note: { color: colors.amberText, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
})

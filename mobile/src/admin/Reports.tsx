import { useCallback, useEffect, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Badge, Button, Chip, ErrorBox, Loading } from '../components/ui'
import { adminApi, errorMessage } from '../lib/api'
import { ago } from '../lib/format'
import { JOB_STATUS } from '../lib/labels'
import { colors, radius } from '../lib/theme'
import type { AdminJobReport, AdminReview } from '../lib/types'
import EvidenceImages from './EvidenceImages'
import ReasonModal from './ReasonModal'

type Mode = 'jobs' | 'reviews'
type Ask = { kind: 'remove-job' | 'dismiss'; report: AdminJobReport } | { kind: 'hide' | 'keep'; review: AdminReview }

/** Báo cáo cần xử lý: báo xấu tin tuyển dụng của sinh viên và khiếu nại đánh giá của người bị đánh giá. */
export default function AdminReports() {
  const [mode, setMode] = useState<Mode>('jobs')
  const [reports, setReports] = useState<AdminJobReport[]>([])
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [ask, setAsk] = useState<Ask | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [r, v] = await Promise.all([adminApi.reports('pending'), adminApi.reviews('pending')])
      setReports(Array.isArray(r) ? r.filter(x => x && x.job) : [])
      setReviews(Array.isArray(v) ? v.filter(Boolean) : [])
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const titles: Record<Ask['kind'], { title: string; label: string; min: number; danger: boolean; hint: string }> = {
    'remove-job': { title: 'Gỡ tin bị báo xấu', label: 'Gỡ tin', min: 5, danger: true, hint: 'Lý do được gửi cho nhà tuyển dụng.' },
    dismiss: { title: 'Bỏ qua báo xấu', label: 'Bỏ qua', min: 0, danger: false, hint: 'Ghi chú được gửi cho sinh viên đã báo.' },
    hide: { title: 'Gỡ đánh giá', label: 'Gỡ đánh giá', min: 5, danger: true, hint: 'Đánh giá sẽ không còn hiển thị công khai.' },
    keep: { title: 'Giữ lại đánh giá', label: 'Giữ lại', min: 0, danger: false, hint: 'Ghi chú được gửi cho người đã báo cáo.' },
  }

  if (loading && !reports.length && !reviews.length) return <Loading />
  if (error && !reports.length && !reviews.length) return <ErrorBox message={error} onRetry={() => void load()} />
  const t = ask ? titles[ask.kind] : null

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs}>
        <Chip label={`Báo xấu tin (${reports.length})`} selected={mode === 'jobs'} onPress={() => setMode('jobs')} />
        <Chip label={`Khiếu nại đánh giá (${reviews.length})`} selected={mode === 'reviews'} onPress={() => setMode('reviews')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void load()} colors={[colors.brand600]} />}>
        {error ? <ErrorBox message={error} /> : null}
        {mode === 'jobs' ? (
          !reports.length ? <Text style={styles.empty}>Không có báo xấu nào đang chờ.</Text> : reports.map(r => (
            <View key={r.id} style={styles.card}>
              <Text style={styles.title}>{r.job.title}</Text>
              <Text style={styles.muted}>{r.job.companyName}</Text>
              <View style={styles.badges}>
                {JOB_STATUS[r.job.status] ? <Badge tone={JOB_STATUS[r.job.status].tone}>{JOB_STATUS[r.job.status].label}</Badge> : null}
                <Badge tone="red">{r.reportsOnJob} lượt báo</Badge>
                {r.images > 0 ? <Badge tone="slate">{r.images} ảnh minh chứng</Badge> : null}
              </View>
              <Text style={styles.reasonLabel}>Lý do sinh viên nêu</Text>
              <Text style={styles.body}>{r.reason}</Text>
              <Text style={styles.muted}>Người báo: {r.reporterName}{r.createdAt ? ` · ${ago(r.createdAt)}` : ''}</Text>
              <EvidenceImages title="Ảnh minh chứng của sinh viên" paths={Array.from({ length: r.images ?? 0 }, (_, i) => `/admin/reports/${r.id}/images/${i}`)} />
              <View style={styles.actions}>
                <Button label="Bỏ qua" variant="outline" onPress={() => setAsk({ kind: 'dismiss', report: r })} style={{ flex: 1 }} />
                <Button label="Gỡ tin" variant="danger" onPress={() => setAsk({ kind: 'remove-job', report: r })} style={{ flex: 1 }} />
              </View>
            </View>
          ))
        ) : (
          !reviews.length ? <Text style={styles.empty}>Không có khiếu nại đánh giá nào đang chờ.</Text> : reviews.map(v => (
            <View key={v.id} style={styles.card}>
              <View style={styles.badges}>
                <Badge tone={v.direction === 'to_student' ? 'blue' : 'amber'}>{v.direction === 'to_student' ? 'Đánh giá về sinh viên' : 'Đánh giá về nhà tuyển dụng'}</Badge>
                <Badge tone="slate">{v.rating} sao</Badge>
              </View>
              <Text style={styles.muted}>Người viết: {v.authorName ?? 'ẩn'} · về {v.subjectName}</Text>
              {v.comment ? <Text style={styles.body}>"{v.comment}"</Text> : <Text style={styles.muted}>Không có nhận xét.</Text>}
              <Text style={styles.reasonLabel}>Lý do khiếu nại</Text>
              <Text style={styles.body}>{v.reportReason}</Text>
              <EvidenceImages title="Ảnh minh chứng khi chấm thấp" paths={Array.from({ length: v.evidenceImages ?? 0 }, (_, i) => `/reviews/${v.id}/evidence-images/${i}`)} />
              <EvidenceImages title="Ảnh minh chứng của khiếu nại" paths={Array.from({ length: v.reportImages ?? 0 }, (_, i) => `/reviews/${v.id}/report-images/${i}`)} />
              <View style={styles.actions}>
                <Button label="Giữ lại" variant="outline" onPress={() => setAsk({ kind: 'keep', review: v })} style={{ flex: 1 }} />
                <Button label="Gỡ đánh giá" variant="danger" onPress={() => setAsk({ kind: 'hide', review: v })} style={{ flex: 1 }} />
              </View>
            </View>
          ))
        )}
      </ScrollView>
      <ReasonModal
        visible={ask != null}
        title={t?.title ?? ''}
        hint={t?.hint}
        minLength={t?.min ?? 0}
        confirmLabel={t?.label ?? ''}
        danger={t?.danger}
        onClose={() => setAsk(null)}
        onConfirm={async note => {
          const a = ask as Ask
          if ('report' in a) {
            if (a.kind === 'remove-job') await adminApi.removeReportedJob(a.report.id, note)
            else await adminApi.dismissReport(a.report.id, note || undefined)
            setReports(prev => prev.filter(x => x.id !== a.report.id))
          } else {
            if (a.kind === 'hide') await adminApi.hideReview(a.review.id, note)
            else await adminApi.keepReview(a.review.id, note || undefined)
            setReviews(prev => prev.filter(x => x.id !== a.review.id))
          }
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 12, paddingBottom: 0, flexWrap: 'wrap' },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 6 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  muted: { color: colors.textMuted, fontSize: 13 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reasonLabel: { color: colors.redText, fontWeight: '700', fontSize: 13, marginTop: 4 },
  body: { color: colors.textSoft, fontSize: 14, lineHeight: 20 },
  note: { color: colors.textFaint, fontSize: 12 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
})

import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import Avatar from '../../../components/Avatar'
import { InfoLine, KindBadge } from '../../../components/Candidate'
import { Badge, Button, ErrorBox, Loading, Notice, SelectField, Section } from '../../../components/ui'
import { ApiError, employerApi } from '../../../lib/api'
import { downloadAndShare } from '../../../lib/files'
import { formatDate, isDeletedEmail } from '../../../lib/format'
import { educationLine, SHIFT_LABEL } from '../../../lib/labels'
import { colors } from '../../../lib/theme'
import type { CandidateDetail } from '../../../lib/types'
import { useApi } from '../../../lib/useApi'
import { EmployerOnly } from '../../../employer/Guard'
import { openJobs, ViewQuota } from '../../../employer/Candidates'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')

/** Hồ sơ chi tiết của một ứng viên (mở là tính vào giới hạn xem mỗi ngày, trừ khi đang có gói mở khóa 24 giờ). */
export default function CandidateScreen() {
  return <EmployerOnly><Candidate /></EmployerOnly>
}

function Candidate() {
  const { id, jobId } = useLocalSearchParams<{ id: string; jobId?: string }>()
  const [limited, setLimited] = useState(false)
  const data = useApi(() => employerApi.candidate(id)
    .then(d => { setLimited(false); return d })
    .catch((e: unknown) => { setLimited(e instanceof ApiError && e.code === 'CANDIDATE_VIEW_LIMIT'); throw e }), [id])
  const [cvError, setCvError] = useState('')

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) {
    return limited ? (
      <View style={{ padding: 16, gap: 12 }}>
        <Text style={styles.title}>Hôm nay bạn đã xem đủ 10 hồ sơ</Text>
        <Text style={styles.muted}>Mở khóa để xem không giới hạn hồ sơ ứng viên trong 24 giờ.</Text>
        <ViewQuota viewsLeft={0} passUntil={null} onUnlocked={data.reload} />
      </View>
    ) : <ErrorBox message={data.error || 'Không mở được hồ sơ.'} onRetry={data.reload} />
  }
  const c = data.data

  async function openCv() {
    setCvError('')
    try {
      await downloadAndShare(employerApi.candidateCvPath(c.studentId), `CV-${c.fullName.replace(/\s+/g, '')}.pdf`)
    } catch (e) {
      setCvError(msg(e))
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Avatar userId={c.studentId} size={64} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.title}>{c.fullName}</Text>
            <KindBadge kind={c.profileKind} />
            <Text style={styles.muted}>{educationLine(c)}</Text>
            {c.reviewCount > 0 && c.rating != null ? <Text style={styles.muted}>★ {c.rating.toFixed(1)} ({c.reviewCount} đánh giá)</Text> : null}
          </View>
        </View>
        <View style={{ gap: 5, marginTop: 14 }}>
          {c.phone ? <InfoLine icon="call-outline">{c.phone}</InfoLine> : null}
          {c.email ? <InfoLine icon="mail-outline">{isDeletedEmail(c.email) ? 'Email đã bị ẩn' : c.email}</InfoLine> : null}
          {c.city ? <InfoLine icon="location-outline">{c.city}</InfoLine> : null}
          {c.dateOfBirth ? <InfoLine icon="gift-outline">{formatDate(c.dateOfBirth)}</InfoLine> : null}
        </View>
        {c.shifts.length > 0 && <Text style={styles.body}>Muốn làm ca: {c.shifts.map(s => SHIFT_LABEL[s].toLowerCase()).join(', ')}</Text>}
        {c.bio ? <Text style={styles.body}>{c.bio}</Text> : null}
        {c.skills.length > 0 && <View style={styles.tags}>{c.skills.map(k => <Badge key={k} tone="slate">{k}</Badge>)}</View>}
        <View style={styles.cvRow}>
          {c.cvFileName ? <Button label="Xem CV" icon="document-text-outline" variant="outline" onPress={() => void openCv()} /> : <Badge tone="slate">Chưa có CV</Badge>}
        </View>
        {cvError ? <Text style={styles.error}>{cvError}</Text> : null}
        <View style={{ marginTop: 12 }}><ViewQuota viewsLeft={c.viewsLeft} passUntil={c.passUntil} onUnlocked={data.reload} /></View>
      </View>

      <InviteBox c={c} preset={jobId ?? ''} onInvited={updated => data.setData(updated)} />
    </ScrollView>
  )
}

/** Mời ứng viên ứng tuyển một tin đang tuyển: sinh viên nhận thông báo và email có liên kết tới tin. */
function InviteBox({ c, preset, onInvited }: { c: CandidateDetail; preset: string; onInvited: (c: CandidateDetail) => void }) {
  const jobs = useApi(() => employerApi.jobs(), [])
  const invited = new Set(c.invites.map(i => i.jobId))
  const choices = openJobs(jobs.data).filter(j => !invited.has(j.id) && !c.appliedJobIds.includes(j.id))
  const [picked, setPicked] = useState(preset)
  const jobId = choices.some(j => String(j.id) === picked) ? picked : ''
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  async function invite() {
    setError('')
    setDone('')
    setBusy(true)
    try {
      const title = choices.find(j => String(j.id) === jobId)?.title
      onInvited(await employerApi.inviteCandidate(c.studentId, Number(jobId)))
      setDone(`Đã mời ứng tuyển "${title}".`)
      setPicked('')
    } catch (e) {
      setError(msg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section title="Mời ứng tuyển">
      {jobs.loading && !jobs.data ? <Loading /> : choices.length ? (
        <>
          <SelectField label="Tin tuyển dụng" value={jobId || null} onChange={v => setPicked(v ?? '')} placeholder="Chọn tin tuyển dụng"
            options={choices.map(j => ({ value: String(j.id), label: j.title }))} />
          <Button label="Gửi lời mời" icon="paper-plane-outline" disabled={!jobId} busy={busy} onPress={() => void invite()} />
        </>
      ) : (
        <Text style={styles.muted}>
          {openJobs(jobs.data).length ? 'Đã mời vào mọi tin đang tuyển.' : 'Bạn chưa có tin nào đang tuyển. Hãy đăng tin trước khi mời ứng viên.'}
        </Text>
      )}
      {!openJobs(jobs.data).length && !jobs.loading && <Button label="Đăng tin" variant="outline" onPress={() => router.push('/employer/job-form')} />}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {done ? <Notice tone="green">{done}</Notice> : null}
      {c.invites.length > 0 && (
        <View style={{ gap: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.divider }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>Đã mời</Text>
          {c.invites.map(i => (
            <Text key={i.jobId} style={styles.muted} onPress={() => router.push(`/employer/applicants/${i.jobId}`)}>
              {i.jobTitle} · {formatDate(i.invitedAt)}{c.appliedJobIds.includes(i.jobId) ? ' · đã ứng tuyển' : ''}
            </Text>
          ))}
        </View>
      )}
    </Section>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '700', color: colors.brand600 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  body: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  cvRow: { flexDirection: 'row', gap: 10, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.divider },
  error: { color: colors.danger, fontSize: 13 },
})

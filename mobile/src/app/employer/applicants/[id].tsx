import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { FlatList, KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import Avatar from '../../../components/Avatar'
import { InfoLine, KindBadge } from '../../../components/Candidate'
import { Badge, Button, Chip, ErrorBox, Field, Loading, Notice } from '../../../components/ui'
import { chatApi, employerApi } from '../../../lib/api'
import { downloadAndShare } from '../../../lib/files'
import { formatDate, isDeletedEmail } from '../../../lib/format'
import { educationLine, employerApplicationLabel } from '../../../lib/labels'
import { colors, radius } from '../../../lib/theme'
import type { Applicant, ApplicationStage, Job } from '../../../lib/types'
import { useApi } from '../../../lib/useApi'
import { EmployerOnly } from '../../../employer/Guard'

type StatusTab = 'all' | 'new' | ApplicationStage | 'accepted' | 'rejected'

const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: 'new', label: 'Chưa xem xét' },
  { value: 'reviewed', label: 'Đã xem xét' },
  { value: 'interviewed', label: 'Đã phỏng vấn' },
  { value: 'accepted', label: 'Đã tuyển dụng' },
  { value: 'rejected', label: 'Đã từ chối' },
  { value: 'all', label: 'Tất cả' },
]

function matches(a: Applicant, tab: StatusTab) {
  if (tab === 'all') return true
  if (tab === 'accepted' || tab === 'rejected') return a.status === tab
  if (a.status !== 'pending') return false
  return tab === 'new' ? a.stage === null : a.stage === tab
}

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')

/** Hồ sơ ứng tuyển của một tin: xem hồ sơ, CV, gắn trạng thái, mời phỏng vấn qua email, tuyển hoặc từ chối. */
export default function ApplicantsScreen() {
  return <EmployerOnly><Applicants /></EmployerOnly>
}

function Applicants() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const data = useApi(() => employerApi.applicants(id), [id])
  const [tab, setTab] = useState<StatusTab>('all')

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) return <ErrorBox message={data.error || 'Không tìm thấy tin tuyển dụng.'} onRetry={data.reload} />
  const { job, accepted, applicants } = data.data
  const all = applicants
  const shown = all.filter(a => matches(a, tab))
  const full = accepted >= job.slots

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Ứng viên' }} />
      <FlatList
        data={shown}
        keyExtractor={a => String(a.id)}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void data.reload()} colors={[colors.brand600]} />}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={(
          <View style={{ gap: 10 }}>
            <Text style={styles.jobTitle}>{job.title}</Text>
            <Text style={styles.muted}>{applicants.length} ứng viên · đã nhận {accepted}/{job.slots}</Text>
            {full && <Notice>Tin đã nhận đủ người. Bạn có thể đóng tin để không nhận thêm hồ sơ.</Notice>}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {STATUS_TABS.map(t => (
                <Chip key={t.value} label={`${t.label} (${all.filter(a => matches(a, t.value)).length})`} selected={tab === t.value} onPress={() => setTab(t.value)} />
              ))}
            </ScrollView>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>{applicants.length ? 'Không có hồ sơ ở trạng thái này.' : 'Chưa có ứng viên. Hồ sơ ứng tuyển sẽ hiển thị tại đây.'}</Text>}
        renderItem={({ item }) => <Row app={item} job={job} full={full} onChanged={data.reload} />}
      />
    </View>
  )
}

function Row({ app, job, full, onChanged }: { app: Applicant; job: Job; full: boolean; onChanged: () => void }) {
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [inviting, setInviting] = useState(false)
  const s = employerApplicationLabel(app)

  async function setStage(stage: ApplicationStage) {
    setError('')
    try {
      await employerApi.setStage(app.id, stage)
      onChanged()
    } catch (e) {
      setError(msg(e))
    }
  }

  async function review(decision: 'accepted' | 'rejected') {
    setError('')
    setBusy(true)
    try {
      await employerApi.review(app.id, decision, feedback.trim() || undefined)
      onChanged()
    } catch (e) {
      setError(msg(e))
      setBusy(false)
    }
  }

  async function chat() {
    setError('')
    try {
      const c = await chatApi.open(app.id)
      router.push(`/chat/${c.id}`)
    } catch (e) {
      setError(msg(e))
    }
  }

  async function openCv() {
    setError('')
    try {
      await downloadAndShare(employerApi.applicantCvPath(app.id), `CV-${app.studentName.replace(/\s+/g, '')}.pdf`)
    } catch (e) {
      setError(msg(e))
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Avatar userId={app.studentId} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={styles.name}>{app.studentName}</Text>
            <KindBadge kind={app.profileKind} />
          </View>
          {app.reviewCount > 0 && app.rating != null ? <Text style={styles.muted}>★ {app.rating.toFixed(1)} ({app.reviewCount} đánh giá)</Text> : null}
          <Text style={styles.muted}>{educationLine(app) || 'Chưa cập nhật trường, ngành'}</Text>
        </View>
        <Badge tone={s.tone}>{s.label}</Badge>
      </View>

      <View style={{ gap: 4, marginTop: 10 }}>
        {app.phone ? <InfoLine icon="call-outline">{app.phone}</InfoLine> : null}
        {app.email ? <InfoLine icon="mail-outline">{isDeletedEmail(app.email) ? 'Email đã bị ẩn' : app.email}</InfoLine> : null}
        {app.city ? <InfoLine icon="location-outline">{app.city}</InfoLine> : null}
        {app.dateOfBirth ? <InfoLine icon="gift-outline">{formatDate(app.dateOfBirth)}</InfoLine> : null}
      </View>
      {app.bio ? <Text style={styles.body}>{app.bio}</Text> : null}
      {app.skills.length > 0 && (
        <View style={styles.tags}>{app.skills.map(k => <Badge key={k} tone="slate">{k}</Badge>)}</View>
      )}

      <View style={styles.cvRow}>
        {app.cvFileName && !isDeletedEmail(app.email) ? <Button label="Xem CV" icon="document-text-outline" variant="outline" onPress={() => void openCv()} /> : <Badge tone="slate">Không có CV</Badge>}
        <Text style={styles.muted}>Ứng tuyển {formatDate(app.appliedAt)}</Text>
      </View>
      {app.message ? <Text style={styles.quote}>"{app.message}"</Text> : null}
      {app.feedback && app.status !== 'pending' ? <Text style={styles.body}><Text style={{ fontWeight: '700' }}>Đã phản hồi: </Text>{app.feedback}</Text> : null}

      {/* Tài khoản đã xóa thì không còn ai để nhắn tin, đánh giá */}
      {app.status === 'accepted' && !isDeletedEmail(app.email) && (
        <View style={styles.actions}>
          <Button label="Nhắn tin" icon="chatbubble-ellipses-outline" style={{ flex: 1 }} onPress={() => void chat()} />
          <Button label="Xác nhận làm xong, đánh giá" variant="outline" style={{ flex: 1 }} onPress={() => router.push('/reviews')} />
        </View>
      )}

      {app.status === 'pending' && (
        <>
          <Text style={[styles.muted, { marginTop: 12 }]}>Cập nhật trạng thái</Text>
          {/* Theo đúng thứ tự tuyển dụng: xem xét hồ sơ, mời phỏng vấn, rồi mới tới đã phỏng vấn */}
          <Button label="Đã xem xét" variant={app.stage === 'reviewed' || app.stage === 'interviewed' ? 'primary' : 'outline'} disabled={app.stage === 'reviewed' || app.stage === 'interviewed'} style={{ marginTop: 8 }} onPress={() => void setStage('reviewed')} />
          <Button label="Gửi email mời phỏng vấn" icon="mail-outline" variant={app.interviewInvitedAt ? 'primary' : 'outline'} disabled={!!app.interviewInvitedAt} style={{ marginTop: 8 }} onPress={() => setInviting(v => !v)} />
          {app.interviewInvitedAt ? (
            <Text style={[styles.muted, { marginTop: 6 }]}>Đã gửi email mời phỏng vấn lúc {new Date(app.interviewInvitedAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })}</Text>
          ) : null}
          {inviting && <InviteForm app={app} job={job} onClose={() => setInviting(false)} onSent={() => { setInviting(false); onChanged() }} />}
          <Button label="Đã phỏng vấn" variant={app.stage === 'interviewed' ? 'primary' : 'outline'} disabled={app.stage === 'interviewed'} style={{ marginTop: 8 }} onPress={() => void setStage('interviewed')} />

          <View style={styles.decide}>
            <Field label="Phản hồi cho ứng viên (không bắt buộc)" value={feedback} onChangeText={setFeedback} maxLength={1000}
              placeholder="Ví dụ: cảm ơn bạn, hẹn gặp bạn ngày đầu đi làm" />
            <View style={styles.actions}>
              <Button label="Tuyển dụng" style={{ flex: 1 }} disabled={full} busy={busy} onPress={() => void review('accepted')} />
              <Button label="Từ chối" variant="danger" style={{ flex: 1 }} disabled={busy} onPress={() => void review('rejected')} />
            </View>
            {full && <Text style={{ fontSize: 12, color: colors.warningText }}>Đã nhận đủ số lượng cần tuyển.</Text>}
          </View>
        </>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  )
}

/** Soạn email mời phỏng vấn: điền sẵn một mẫu để sửa thời gian, địa điểm, người liên hệ. */
function InviteForm({ app, job, onSent, onClose }: { app: Applicant; job: Job; onSent: () => void; onClose: () => void }) {
  const place = [job.address, job.city].filter(Boolean).join(', ')
  const [subject, setSubject] = useState(`Mời phỏng vấn vị trí ${job.title} - ${job.companyName}`)
  const [content, setContent] = useState(
    `Chào ${app.studentName},\n\n${job.companyName} cảm ơn bạn đã ứng tuyển vị trí "${job.title}". `
    + 'Chúng tôi mời bạn tham gia buổi phỏng vấn:\n\n'
    + '- Thời gian: \n'
    + `- Địa điểm: ${place}\n`
    + '- Mang theo: CCCD\n\n'
    + 'Bạn vui lòng phản hồi qua email, điện thoại hoặc nhắn tin trên ViệcSV để xác nhận.\n\nTrân trọng.',
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function send() {
    setError('')
    setBusy(true)
    try {
      await employerApi.inviteInterview(app.id, subject.trim(), content.trim())
      onSent()
    } catch (e) {
      setError(msg(e))
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding">
      <View style={styles.invite}>
        <Text style={styles.name}>Gửi email mời phỏng vấn tới {app.email}</Text>
        <Field label="Tiêu đề" value={subject} onChangeText={setSubject} maxLength={150} />
        <Field label="Nội dung (ghi rõ thời gian, địa điểm hoặc cách phỏng vấn)" value={content} onChangeText={setContent} maxLength={3000} multiline style={{ height: 240 }} />
        <Text style={styles.muted}>Thư gửi kèm thông tin liên hệ trong hồ sơ doanh nghiệp của bạn, để ứng viên trả lời trực tiếp.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <Button label="Gửi email" style={{ flex: 1 }} busy={busy} onPress={() => void send()} />
          <Button label="Thôi" variant="outline" disabled={busy} onPress={onClose} />
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  jobTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 32, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  head: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: colors.brand600 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  body: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  cvRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  quote: { fontSize: 14, color: colors.text, backgroundColor: colors.surfaceAlt, borderRadius: 8, padding: 10, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  decide: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.divider, gap: 6 },
  invite: { gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, marginTop: 10 },
  error: { color: colors.danger, fontSize: 13, marginTop: 8 },
})

import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native'
import { chatApi, dossierShareApi } from '../lib/api'
import { downloadAndShare } from '../lib/files'
import { formatDate } from '../lib/format'
import { colors, radius } from '../lib/theme'
import type { DossierSharePart, SharedDoc, SharedDossier, ShareView } from '../lib/types'
import { useApi, useReloadOnFocus } from '../lib/useApi'
import AuthImage from './AuthImage'
import { Button, Chip, ErrorBox, Loading, ModalScreen } from './ui'

const PART_LABEL: Record<DossierSharePart, string> = {
  resume: 'Sơ yếu lý lịch',
  degrees: 'Văn bằng, chứng chỉ',
  id: 'CCCD',
  health: 'Giấy khám sức khỏe',
}
const PARTS = Object.keys(PART_LABEL) as DossierSharePart[]

const names = (parts: DossierSharePart[]) => parts.map(p => PART_LABEL[p]).join(', ')
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')

function dateTime(iso: string) {
  return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
}

/** Nút chọn các phần giấy tờ; phần trong disabled thì không chọn được và ghi "chưa có". */
function Choices({ parts, value, onChange, disabled = [] }: {
  parts: DossierSharePart[]
  value: DossierSharePart[]
  onChange: (v: DossierSharePart[]) => void
  disabled?: DossierSharePart[]
}) {
  return (
    <View style={styles.wrap}>
      {parts.map(p => {
        const off = disabled.includes(p)
        return <Chip key={p} label={off ? `${PART_LABEL[p]} (chưa có)` : PART_LABEL[p]} disabled={off} selected={!off && value.includes(p)}
          onPress={() => onChange(value.includes(p) ? value.filter(x => x !== p) : [...value, p])} />
      })}
    </View>
  )
}

function SharedFile({ studentId, doc }: { studentId: number; doc: SharedDoc }) {
  const [error, setError] = useState('')
  const pdf = doc.contentType === 'application/pdf'
  const ext = pdf ? 'pdf' : doc.contentType === 'image/png' ? 'png' : 'jpg'
  const title = doc.title ?? (doc.kind === 'id_front' ? 'CCCD, mặt trước' : doc.kind === 'id_back' ? 'CCCD, mặt sau' : doc.kind === 'health' ? 'Giấy khám sức khỏe' : 'Văn bằng')
  const path = dossierShareApi.filePath(studentId, doc.id)
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.strong}>{title}{doc.issuer || doc.issuedYear ? ` · ${[doc.issuer, doc.issuedYear].filter(Boolean).join(', ')}` : ''}</Text>
      {pdf ? (
        <Button label="Mở file PDF" icon="document-text-outline" variant="outline" onPress={() => {
          setError('')
          downloadAndShare(path, `giay-to-${doc.id}.${ext}`).catch(e => setError(msg(e)))
        }} />
      ) : <AuthImage path={path} style={styles.photo} resizeMode="contain" />}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  )
}

/** Màn xem giấy tờ sinh viên đã cho phép. Mỗi lần mở là tải lại, quyền đã thu hồi hoặc hết hạn thì báo lỗi. */
function Viewer({ studentId, onClose }: { studentId: number; onClose: () => void }) {
  const data = useApi<SharedDossier>(() => dossierShareApi.content(studentId), [studentId])
  const d = data.data
  const rows: [string, string | null | undefined][] = d ? [
    ['Ngày sinh', d.info.dateOfBirth && formatDate(d.info.dateOfBirth)],
    ['Giới tính', d.info.gender === 'male' ? 'Nam' : d.info.gender === 'female' ? 'Nữ' : null],
    ['Số điện thoại', d.info.phone],
    ['Email', d.info.email],
    ['Dân tộc', d.info.ethnicity],
    ['Quê quán', d.info.hometown],
    ['Nơi thường trú', d.info.permanentAddress],
    ['Nơi ở hiện tại', d.info.currentAddress],
    ['Người liên hệ khi cần', [d.info.emergencyName, d.info.emergencyPhone].filter(Boolean).join(', ')],
    ['Số CCCD', d.info.idNumber],
    ['Ngày khám sức khỏe', d.info.healthExamDate && formatDate(d.info.healthExamDate)],
  ] : []
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ModalScreen>
        <View style={styles.header}>
          <Text style={styles.heading} numberOfLines={2}>Hồ sơ giấy tờ{d ? ` của ${d.studentName}` : ''}</Text>
          <Ionicons name="close" size={26} color={colors.text} onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
          {data.loading && !d ? <Loading /> : !d || data.error ? <ErrorBox message={data.error || 'Không xem được giấy tờ.'} /> : (
            <>
              <Text style={styles.muted}>Được xem tới {dateTime(d.expiresAt)}. Chỉ dùng cho việc tuyển dụng, không sao chép hay chuyển cho người khác.</Text>
              <View>
                {rows.filter(r => r[1]).map(([label, value]) => (
                  <View key={label} style={styles.row}>
                    <Text style={styles.muted}>{label}</Text>
                    <Text style={styles.value} selectable={false}>{value}</Text>
                  </View>
                ))}
              </View>
              {d.documents.map(doc => <SharedFile key={doc.id} studentId={studentId} doc={doc} />)}
            </>
          )}
          <Button label="Đóng" variant="outline" onPress={onClose} />
        </ScrollView>
      </ModalScreen>
    </Modal>
  )
}

/**
 * Khung "Hồ sơ giấy tờ" trong cuộc trò chuyện (giống bản web). Nhà tuyển dụng: yêu cầu xem, xem phần được cho phép,
 * yêu cầu thêm phần chưa xin. Sinh viên: đồng ý (chọn phần), cho xem thêm, từ chối, thu hồi.
 * Mỗi thao tác gửi kèm một tin nhắn để bên kia biết.
 * version đổi (có tin nhắn mới) thì tải lại trạng thái.
 */
export default function DossierSharePanel({ employer, partnerId, conversationId, version, onSent }: {
  employer: boolean
  partnerId: number
  conversationId: string
  version: number
  onSent: () => void
}) {
  const state = useApi<ShareView>(
    () => (employer ? dossierShareApi.forStudent(partnerId) : dossierShareApi.forCompany(partnerId)),
    [employer, partnerId, version],
  )
  const [open, setOpen] = useState(false)
  const [viewing, setViewing] = useState(false)
  const [chosen, setChosen] = useState<DossierSharePart[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Khung thu gọn được để không che hết tin nhắn; có yêu cầu đang chờ thì mở sẵn
  const [folded, setFolded] = useState(false)
  const s = state.data
  const asked = s ? s.requested.length : 0
  // Có yêu cầu mới (hoặc xin thêm) thì mở khung ra
  useEffect(() => { if (s?.status === 'requested' || asked > 0) setFolded(false) }, [s?.status, asked])
  // Sang màn Hồ sơ giấy tờ thêm file rồi quay lại thì tải lại để chọn được ngay
  const reloadNow = useRef(state.reload)
  reloadNow.current = state.reload
  useReloadOnFocus(useCallback(() => { void reloadNow.current() }, []))
  if (!s) return null
  // Đang cho xem mà còn phần đã xin chưa được cho
  const waiting = s.requested.filter(p => !s.granted.includes(p))

  async function act(action: () => Promise<ShareView>, message: string) {
    setError('')
    setBusy(true)
    try {
      await action()
      setOpen(false)
      setChosen(null)
      await state.reload()
      // Tin nhắn chỉ để báo cho bên kia: không gửi được thì thao tác vẫn đã xong
      await chatApi.send(conversationId, message).then(onSent).catch(() => undefined)
    } catch (e) {
      setError(msg(e))
      void state.reload()
    } finally {
      setBusy(false)
    }
  }

  let summary = ''
  let body = null

  if (employer) {
    const note = s.status === 'declined' ? 'Sinh viên chưa đồng ý chia sẻ.'
      : s.status === 'revoked' ? 'Sinh viên đã thu hồi quyền xem.'
        : s.status === 'expired' ? 'Quyền xem đã hết hạn.' : ''
    if (s.status === 'granted') {
      const extra = PARTS.filter(p => !s.requested.includes(p))
      const picked = (chosen ?? extra).filter(p => extra.includes(p))
      summary = s.expiresAt ? `Được xem tới ${dateTime(s.expiresAt)}` : ''
      body = (
        <View style={{ gap: 8 }}>
          <Text style={styles.muted}>Đang xem được: {names(s.granted)}.</Text>
          {waiting.length > 0 && <Text style={styles.muted}>Đang chờ sinh viên cho xem thêm: {names(waiting)}.</Text>}
          <Button label="Xem giấy tờ" icon="eye-outline" onPress={() => setViewing(true)} />
          {s.canRequest && (open ? (
            <View style={{ gap: 8 }}>
              <Choices parts={extra} value={picked} onChange={setChosen} />
              <View style={styles.buttons}>
                <Button label="Gửi yêu cầu" style={{ flex: 1 }} busy={busy} disabled={picked.length === 0}
                  onPress={() => void act(() => dossierShareApi.request(partnerId, picked),
                    `Mình muốn xem thêm: ${names(picked)}. Bạn trả lời ở mục Hồ sơ giấy tờ nhé.`)} />
                <Button label="Hủy" variant="outline" onPress={() => setOpen(false)} />
              </View>
            </View>
          ) : <Button label="Yêu cầu thêm" icon="document-attach-outline" variant="outline" onPress={() => setOpen(true)} />)}
        </View>
      )
    } else if (s.status === 'requested') {
      summary = 'Đang chờ sinh viên trả lời'
      body = <Text style={styles.muted}>Đã gửi yêu cầu, đang chờ sinh viên trả lời.</Text>
    } else if (s.canRequest) {
      const picked = chosen ?? ['resume']
      summary = note
      body = open ? (
        <View style={{ gap: 8 }}>
          <Choices parts={PARTS} value={picked} onChange={setChosen} />
          <View style={styles.buttons}>
            <Button label="Gửi yêu cầu" style={{ flex: 1 }} busy={busy} disabled={picked.length === 0}
              onPress={() => void act(() => dossierShareApi.request(partnerId, picked),
                `Mình gửi yêu cầu xem hồ sơ giấy tờ: ${names(picked)}. Bạn trả lời ở mục Hồ sơ giấy tờ trong cuộc trò chuyện này nhé.`)} />
            <Button label="Hủy" variant="outline" onPress={() => setOpen(false)} />
          </View>
        </View>
      ) : <Button label="Yêu cầu giấy tờ" icon="document-attach-outline" variant="outline" onPress={() => setOpen(true)} />
    } else if (note) {
      summary = note
    }
    if (!body && !summary) return null
  } else if (s.status === 'requested') {
    const unavailable = s.requested.filter(p => !s.available.includes(p))
    const picked = (chosen ?? s.requested).filter(p => s.available.includes(p))
    summary = 'Có yêu cầu đang chờ bạn'
    body = (
      <View style={{ gap: 8 }}>
        <Text style={styles.muted}>Nhà tuyển dụng muốn xem giấy tờ của bạn. Chỉ đồng ý khi bạn thật sự đã được nhận làm.</Text>
        <Choices parts={s.requested} value={picked} onChange={setChosen} disabled={unavailable} />
        {unavailable.length > 0 && <Text style={styles.link} onPress={() => router.push('/dossier')}>Thêm giấy tờ còn thiếu ở Hồ sơ giấy tờ</Text>}
        <View style={styles.buttons}>
          <Button label="Cho xem 7 ngày" style={{ flex: 1 }} busy={busy} disabled={picked.length === 0}
            onPress={() => void act(() => dossierShareApi.grant(partnerId, picked), `Mình đồng ý cho xem trong 7 ngày: ${names(picked)}.`)} />
          <Button label="Từ chối" variant="outline" disabled={busy}
            onPress={() => void act(() => dossierShareApi.decline(partnerId), 'Mình chưa chia sẻ giấy tờ được.')} />
        </View>
      </View>
    )
  } else if (s.status === 'granted') {
    const unavailable = waiting.filter(p => !s.available.includes(p))
    const picked = (chosen ?? waiting).filter(p => waiting.includes(p) && s.available.includes(p))
    summary = waiting.length > 0 ? 'Được xin xem thêm' : 'Đang cho xem'
    body = (
      <View style={{ gap: 8 }}>
        <Text style={styles.muted}>
          Đang cho xem {names(s.granted)} tới {s.expiresAt ? dateTime(s.expiresAt) : ''}. {s.viewedAt ? `Đã xem lúc ${dateTime(s.viewedAt)}.` : 'Chưa xem.'}
        </Text>
        {waiting.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={styles.muted}>Nhà tuyển dụng còn muốn xem thêm. Đồng ý thêm thì thời hạn 7 ngày tính lại từ bây giờ.</Text>
            <Choices parts={waiting} value={picked} onChange={setChosen} disabled={unavailable} />
            {unavailable.length > 0 && <Text style={styles.link} onPress={() => router.push('/dossier')}>Thêm giấy tờ còn thiếu ở Hồ sơ giấy tờ</Text>}
            <View style={styles.buttons}>
              <Button label="Cho xem thêm" style={{ flex: 1 }} busy={busy} disabled={picked.length === 0}
                onPress={() => void act(() => dossierShareApi.grant(partnerId, picked), `Mình cho xem thêm: ${names(picked)}.`)} />
              <Button label="Không thêm" variant="outline" disabled={busy}
                onPress={() => void act(() => dossierShareApi.decline(partnerId), 'Mình chỉ chia sẻ được các phần đang cho xem.')} />
            </View>
          </View>
        )}
        <Button label="Thu hồi quyền xem" variant="danger" busy={busy}
          onPress={() => void act(() => dossierShareApi.revoke(partnerId), 'Mình đã thu hồi quyền xem giấy tờ.')} />
      </View>
    )
  } else {
    return null
  }

  return (
    <View style={styles.panel}>
      <View style={styles.titleRow}>
        <Ionicons name="folder-open-outline" size={18} color={colors.brand600} />
        <Text style={styles.strong}>Hồ sơ giấy tờ</Text>
        <Text style={[styles.muted, { flex: 1 }]} numberOfLines={1}>{summary}</Text>
        {body ? <Ionicons name={folded ? 'chevron-down' : 'chevron-up'} size={20} color={colors.textMuted} onPress={() => setFolded(v => !v)} /> : null}
      </View>
      {!folded && body}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {viewing && <Viewer studentId={partnerId} onClose={() => { setViewing(false); void state.reload() }} />}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { gap: 8, padding: 12, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  strong: { fontSize: 14, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  link: { fontSize: 13, fontWeight: '700', color: colors.brand700 },
  error: { fontSize: 13, color: colors.danger },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  buttons: { flexDirection: 'row', gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  heading: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.divider },
  value: { flex: 1, textAlign: 'right', fontSize: 14, fontWeight: '600', color: colors.text },
  photo: { width: '100%', height: 220, borderRadius: radius.md },
})

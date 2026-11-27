import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AuthImage from '../components/AuthImage'
import { usePicker, type Picked } from '../components/PickerSheet'
import { Button, Center, Chip, ErrorBox, Field, Loading, LoginPrompt, Notice, Section } from '../components/ui'
import { studentApi } from '../lib/api'
import { downloadAndShare } from '../lib/files'
import { formatBytes, isoToVn, vnToIso } from '../lib/format'
import { colors } from '../lib/theme'
import type { Dossier, DossierDoc, DossierFormat, DossierInfo, DossierKind, DossierPart } from '../lib/types'
import { useApi } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

const MAX_DEGREES = 10

const KIND_LABEL: Record<DossierKind, string> = {
  degree: 'Văn bằng, chứng chỉ',
  id_front: 'CCCD, mặt trước',
  id_back: 'CCCD, mặt sau',
  health: 'Giấy khám sức khỏe',
}

/**
 * Hồ sơ giấy tờ: lý lịch bổ sung, văn bằng, CCCD, giấy khám sức khỏe và xuất hồ sơ ra PDF, Word hoặc file nén.
 * Tất cả không bắt buộc. Nhà tuyển dụng chỉ xem được phần sinh viên đồng ý cho xem trong cuộc trò chuyện.
 */
export default function DossierScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt />
  if (user.role !== 'student') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho tài khoản sinh viên.</Text></Center>
  return <Content />
}

function Content() {
  const insets = useSafeAreaInsets()
  const data = useApi(() => studentApi.dossier(), [])
  const { pick, sheet } = usePicker()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // File giấy tờ tùy thân, giấy khám đã chọn nhưng chưa bấm Lưu
  const [picked, setPicked] = useState<Partial<Record<DossierKind, Picked>>>({})
  const [savedDocs, setSavedDocs] = useState(false)
  const waiting = (Object.keys(picked) as DossierKind[]).filter(k => picked[k])

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) return <ErrorBox message={data.error || 'Không tải được hồ sơ giấy tờ.'} onRetry={data.reload} />
  const d = data.data
  const degrees = d.documents.filter(x => x.kind === 'degree')
  const single = (kind: DossierKind) => d.documents.find(x => x.kind === kind)

  async function guard(action: () => Promise<void>) {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  const remove = (id: number) => guard(async () => {
    await studentApi.deleteDossierDoc(id)
    await data.reload()
  })

  /** CCCD, giấy khám sức khỏe: mỗi loại một file. Chọn xong phải bấm Lưu thì mới tải lên (thay file cũ). */
  const choose = (kind: DossierKind, allowPdf: boolean) => guard(async () => {
    const f = await pick(allowPdf)
    if (!f) return
    setSavedDocs(false)
    setPicked(p => ({ ...p, [kind]: f }))
  })

  const saveDocs = () => guard(async () => {
    try {
      // Lưu lần lượt, file nào xong thì bỏ khỏi danh sách chờ: lỗi giữa chừng thì bấm Lưu lại chỉ gửi phần còn thiếu
      for (const kind of waiting) {
        await studentApi.uploadDossierDoc(kind, picked[kind]!)
        setPicked(p => ({ ...p, [kind]: undefined }))
      }
      setSavedDocs(true)
    } finally {
      await data.reload()
    }
  })

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={insets.top + 56}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 + insets.bottom }} keyboardShouldPersistTaps="handled">
        <Notice>Không bắt buộc. Mặc định chỉ mình bạn xem được. Nhà tuyển dụng đang nhận bạn chỉ xem được khi bạn đồng ý trong tin nhắn, tối đa 7 ngày.</Notice>

        <Section title="Lý lịch bổ sung">
          <InfoForm initial={d.info} onSaved={updated => data.setData(() => updated)} />
        </Section>

        <Section title="Văn bằng, chứng chỉ">
          {degrees.map(x => <DocRow key={x.id} doc={x} onDelete={() => void remove(x.id)} busy={busy} />)}
          {degrees.length < MAX_DEGREES
            ? <DegreeForm pick={pick} onAdded={() => void data.reload()} />
            : <Text style={styles.muted}>Đã đủ {MAX_DEGREES} văn bằng, chứng chỉ. Hãy xóa bớt trước khi thêm.</Text>}
        </Section>

        <Section title="Giấy tờ tùy thân và sức khỏe">
          {(['id_front', 'id_back', 'health'] as const).map(kind => {
            const doc = single(kind)
            return (
              <View key={kind} style={{ gap: 8 }}>
                <Text style={styles.label}>{KIND_LABEL[kind]}</Text>
                {doc && <DocRow doc={doc} onDelete={() => void remove(doc.id)} busy={busy} />}
                <Button label={picked[kind] ? 'Chọn file khác' : doc ? 'Thay file khác' : 'Chọn file'} icon={doc ? 'swap-horizontal-outline' : 'attach-outline'} variant="outline" disabled={busy}
                  onPress={() => void choose(kind, kind === 'health')} />
                {picked[kind] && (
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Text style={{ flex: 1, fontSize: 13, color: colors.warning }} numberOfLines={1}>Chưa lưu: {picked[kind].name}</Text>
                    <Text style={[styles.link, { color: colors.textMuted }]} onPress={() => setPicked(p => ({ ...p, [kind]: undefined }))}>Bỏ chọn</Text>
                  </View>
                )}
              </View>
            )
          })}
          <Text style={styles.muted}>CCCD nhận JPG, PNG. Giấy khám sức khỏe nhận thêm PDF. Tối đa 5 MB mỗi file.</Text>
          {savedDocs && <Text style={{ color: colors.success }}>Đã lưu.</Text>}
          <Button label="Lưu giấy tờ tùy thân và sức khỏe" icon="save-outline" busy={busy && waiting.length > 0} disabled={busy || waiting.length === 0}
            onPress={() => void saveDocs()} />
        </Section>

        {error ? <ErrorBox message={error} /> : null}

        <Section title="Xuất hồ sơ">
          <ExportBox dossier={d} />
        </Section>
      </ScrollView>
      {sheet}
    </KeyboardAvoidingView>
  )
}

function DocRow({ doc, onDelete, busy }: { doc: DossierDoc; onDelete: () => void; busy: boolean }) {
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const pdf = doc.contentType === 'application/pdf'
  const ext = pdf ? 'pdf' : doc.contentType === 'image/png' ? 'png' : 'jpg'

  async function view() {
    setError('')
    try {
      await downloadAndShare(studentApi.dossierFilePath(doc.id), `giay-to-${doc.id}.${ext}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không mở được file.')
    }
  }

  return (
    <View style={styles.docRow}>
      {pdf
        ? <Ionicons name="document-text" size={44} color="#ef4444" />
        : <AuthImage path={studentApi.dossierFilePath(doc.id)} style={styles.thumb} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.docTitle} numberOfLines={1}>{doc.title ?? KIND_LABEL[doc.kind]}</Text>
        <Text style={styles.muted} numberOfLines={2}>
          {[doc.issuer, doc.issuedYear ? `năm ${doc.issuedYear}` : null, formatBytes(doc.sizeBytes)].filter(Boolean).join(' · ')}
        </Text>
        {error ? <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 4 }}>
          <Text style={styles.link} onPress={() => void view()}>Xem</Text>
          {confirm ? (
            <>
              <Text style={[styles.link, { color: colors.danger }]} onPress={() => !busy && onDelete()}>Xác nhận xóa</Text>
              <Text style={[styles.link, { color: colors.textMuted }]} onPress={() => setConfirm(false)}>Hủy</Text>
            </>
          ) : (
            <Text style={[styles.link, { color: colors.danger }]} onPress={() => setConfirm(true)}>Xóa</Text>
          )}
        </View>
      </View>
    </View>
  )
}

/** Thêm một văn bằng hoặc chứng chỉ: tên, nơi cấp, năm cấp và ảnh (hoặc PDF). */
function DegreeForm({ pick, onAdded }: { pick: (allowPdf: boolean) => Promise<Picked | null>; onAdded: () => void }) {
  const [title, setTitle] = useState('')
  const [issuer, setIssuer] = useState('')
  const [year, setYear] = useState('')
  const [file, setFile] = useState<Picked | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function choose() {
    setError('')
    try {
      const f = await pick(true)
      if (f) setFile(f)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không chọn được file.')
    }
  }

  async function submit() {
    if (!title.trim()) return setError('Vui lòng nhập tên văn bằng hoặc chứng chỉ.')
    if (!file) return setError('Hãy chọn ảnh hoặc file PDF của văn bằng.')
    setError('')
    setBusy(true)
    try {
      await studentApi.uploadDossierDoc('degree', file, { title: title.trim(), issuer: issuer.trim(), issuedYear: year ? Number(year) : undefined })
      setTitle('')
      setIssuer('')
      setYear('')
      setFile(null)
      onAdded()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={styles.degreeForm}>
      <Field label="Tên văn bằng, chứng chỉ" required value={title} onChangeText={setTitle} maxLength={150} placeholder="Bằng Cử nhân CNTT, IELTS 6.5…" />
      <Field label="Nơi cấp" value={issuer} onChangeText={setIssuer} maxLength={150} />
      <Field label="Năm cấp" value={year} onChangeText={v => setYear(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} />
      <Button label={file ? `Đã chọn: ${file.name}` : 'Chọn ảnh hoặc PDF'} icon="attach-outline" variant="outline" onPress={() => void choose()} />
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button label="Lưu văn bằng" icon="save-outline" busy={busy} onPress={() => void submit()} />
    </View>
  )
}

/** Lý lịch bổ sung: lưu bằng nút riêng. */
function InfoForm({ initial, onSaved }: { initial: DossierInfo; onSaved: (d: Dossier) => void }) {
  const [info, setInfo] = useState<DossierInfo>(initial)
  const [health, setHealth] = useState(isoToVn(initial.healthExamDate))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const set = <K extends keyof DossierInfo>(key: K, value: DossierInfo[K]) => { setSaved(false); setInfo(i => ({ ...i, [key]: value })) }
  const text = (key: Exclude<keyof DossierInfo, 'gender' | 'healthExamDate'>) => info[key] ?? ''

  async function save() {
    setError('')
    const exam = health.trim() ? vnToIso(health) : null
    if (health.trim() && !exam) return setError('Ngày khám sức khỏe không đúng. Nhập dạng ngày/tháng/năm, ví dụ 01/10/2026.')
    setBusy(true)
    try {
      onSaved(await studentApi.saveDossier({ ...info, healthExamDate: exam }))
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 6 }}>
        <Text style={styles.label}>Giới tính</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Nam" selected={info.gender === 'male'} onPress={() => set('gender', info.gender === 'male' ? null : 'male')} />
          <Chip label="Nữ" selected={info.gender === 'female'} onPress={() => set('gender', info.gender === 'female' ? null : 'female')} />
        </View>
      </View>
      <Field label="Dân tộc" value={text('ethnicity')} onChangeText={v => set('ethnicity', v)} maxLength={50} />
      <Field label="Số CCCD" value={text('idNumber')} onChangeText={v => set('idNumber', v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={12} placeholder="12 chữ số" />
      <Field label="Ngày khám sức khỏe (ngày/tháng/năm)" value={health} onChangeText={v => { setSaved(false); setHealth(v) }} keyboardType="numbers-and-punctuation" maxLength={10} placeholder="01/10/2026" />
      <Field label="Quê quán" value={text('hometown')} onChangeText={v => set('hometown', v)} maxLength={200} />
      <Field label="Nơi thường trú" value={text('permanentAddress')} onChangeText={v => set('permanentAddress', v)} maxLength={250} />
      <Field label="Nơi ở hiện tại" value={text('currentAddress')} onChangeText={v => set('currentAddress', v)} maxLength={250} placeholder="Số nhà, đường, phường" />
      <Field label="Người liên hệ khi cần" value={text('emergencyName')} onChangeText={v => set('emergencyName', v)} maxLength={100} placeholder="Họ tên" />
      <Field label="Số điện thoại người liên hệ" value={text('emergencyPhone')} onChangeText={v => set('emergencyPhone', v)} keyboardType="phone-pad" maxLength={20} />
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      {saved && <Text style={{ color: colors.success }}>Đã lưu.</Text>}
      <Button label="Lưu lý lịch" busy={busy} onPress={() => void save()} />
    </View>
  )
}

const FORMATS: { value: DossierFormat; label: string }[] = [
  { value: 'pdf', label: 'PDF gộp' },
  { value: 'zip', label: 'File riêng (ZIP)' },
  { value: 'docx', label: 'Word' },
]

/** Xuất hồ sơ: chọn phần đưa vào và cách xuất, rồi mở bảng chia sẻ để lưu hoặc gửi file. */
function ExportBox({ dossier }: { dossier: Dossier }) {
  const docs = dossier.documents
  const has = {
    cv: dossier.hasCv,
    degrees: docs.some(d => d.kind === 'degree'),
    id: docs.some(d => d.kind === 'id_front' || d.kind === 'id_back') || !!dossier.info.idNumber,
    health: docs.some(d => d.kind === 'health') || !!dossier.info.healthExamDate,
  }
  const [parts, setParts] = useState<DossierPart[]>(['resume'])
  const [format, setFormat] = useState<DossierFormat>('pdf')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Chỉ hiện những phần đã có nội dung
  const options: { part: DossierPart; label: string }[] = [
    { part: 'resume', label: 'Sơ yếu lý lịch' },
    ...(has.cv ? [{ part: 'cv' as DossierPart, label: 'CV' }] : []),
    ...(has.degrees ? [{ part: 'degrees' as DossierPart, label: 'Văn bằng' }] : []),
    ...(has.id ? [{ part: 'id' as DossierPart, label: 'CCCD' }] : []),
    ...(has.health ? [{ part: 'health' as DossierPart, label: 'Giấy khám sức khỏe' }] : []),
  ]
  const chosen = parts.filter(p => options.some(o => o.part === p))
  const noResume = format === 'docx' && !chosen.includes('resume')

  const toggle = (p: DossierPart) => setParts(list => (list.includes(p) ? list.filter(x => x !== p) : [...list, p]))

  async function run() {
    setError('')
    setBusy(true)
    try {
      const name = format === 'docx' ? 'so-yeu-ly-lich.docx' : format === 'zip' ? 'ho-so.zip' : 'ho-so.pdf'
      await downloadAndShare(studentApi.dossierExportPath(chosen, format), name)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không xuất được hồ sơ, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.label}>Đưa vào hồ sơ</Text>
      <View style={styles.wrap}>
        {options.map(o => <Chip key={o.part} label={o.label} selected={parts.includes(o.part)} onPress={() => toggle(o.part)} />)}
      </View>
      <Text style={styles.label}>Cách xuất</Text>
      <View style={styles.wrap}>
        {FORMATS.map(f => <Chip key={f.value} label={f.label} selected={format === f.value} onPress={() => setFormat(f.value)} />)}
      </View>
      {noResume && <Text style={{ color: colors.warning }}>Word chỉ có sơ yếu lý lịch, hãy chọn &quot;Sơ yếu lý lịch&quot;.</Text>}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      <Button label="Xuất hồ sơ" icon="download-outline" busy={busy} disabled={chosen.length === 0 || noResume} onPress={() => void run()} />
    </View>
  )
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  muted: { fontSize: 12, color: colors.textMuted },
  link: { fontSize: 13, fontWeight: '700', color: colors.brand700 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surfaceAlt, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 10 },
  thumb: { width: 72, height: 54, borderRadius: 6 },
  docTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  degreeForm: { gap: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, borderRadius: 10, padding: 12 },
})

import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Button, Center, Chip, ErrorBox, Field, Loading, LoginPrompt, Notice, Section } from '../components/ui'
import { WebView } from '../components/Web'
import { studentApi } from '../lib/api'
import { postAndShare } from '../lib/files'
import { formatDate } from '../lib/format'
import { colors, radius } from '../lib/theme'
import type { CvContent, CvItem, CvTemplate } from '../lib/types'
import { useApi } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

const TEMPLATES: { value: CvTemplate; label: string; note: string }[] = [
  { value: 'classic', label: 'Cổ điển', note: 'Một cột, trắng đen' },
  { value: 'modern', label: 'Hiện đại', note: 'Cột màu bên trái' },
  { value: 'photo', label: 'Có ảnh', note: 'Kèm ảnh đại diện' },
]

type ListKey = 'education' | 'experience' | 'activities' | 'certificates'
const LISTS: { key: ListKey; label: string; title: string; subtitle: string; time: string; description?: string; add: string }[] = [
  { key: 'education', label: 'Học vấn', title: 'Trường', subtitle: 'Ngành học', time: 'Thời gian', description: 'Thành tích (không bắt buộc)', add: 'Thêm học vấn' },
  { key: 'experience', label: 'Kinh nghiệm làm việc', title: 'Vị trí', subtitle: 'Nơi làm việc', time: 'Thời gian', description: 'Công việc đã làm', add: 'Thêm kinh nghiệm' },
  { key: 'activities', label: 'Hoạt động', title: 'Tên hoạt động', subtitle: 'Đơn vị tổ chức', time: 'Thời gian', description: 'Vai trò, việc đã làm', add: 'Thêm hoạt động' },
  { key: 'certificates', label: 'Chứng chỉ', title: 'Tên chứng chỉ', subtitle: 'Nơi cấp, điểm', time: 'Năm', add: 'Thêm chứng chỉ' },
]
const EMPTY_ITEM: CvItem = { title: null, subtitle: null, time: null, description: null }
/** Khổ A4 ở 96 dpi: rộng 210 mm là 794 điểm ảnh. */
const A4_WIDTH = 794
const A4_RATIO = 1123 / 794

/** Tạo CV trực tuyến: điền nội dung (điền sẵn từ hồ sơ), chọn mẫu, xem trước, tải PDF hoặc dùng làm CV để ứng tuyển. */
export default function CvBuilderScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt />
  if (user.role !== 'student') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho tài khoản sinh viên.</Text></Center>
  return <Builder />
}

function Builder() {
  const draft = useApi(() => studentApi.cvDraft(), [])
  const profile = useApi(() => studentApi.profile(), [])
  const { width } = useWindowDimensions()
  const [cv, setCv] = useState<CvContent | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [html, setHtml] = useState('')
  const [skillsText, setSkillsText] = useState('')
  const [busy, setBusy] = useState<'' | 'save' | 'pdf' | 'use'>('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [confirmReplace, setConfirmReplace] = useState(false)

  // Nhận bản nháp lần đầu
  useEffect(() => {
    if (draft.data && !cv) {
      setCv(draft.data.content)
      setSavedAt(draft.data.savedAt)
      setSkillsText(draft.data.content.skills.join(', '))
    }
  }, [draft.data, cv])

  // Xem trước: gửi nội dung lên máy chủ dựng HTML (giống hệt file PDF), chờ ngừng gõ nửa giây
  useEffect(() => {
    if (!cv) return
    const t = setTimeout(() => { studentApi.cvPreview(cv).then(setHtml).catch(() => undefined) }, 500)
    return () => clearTimeout(t)
  }, [cv])

  if (draft.loading && !draft.data) return <Loading />
  if (draft.error && !draft.data) return <ErrorBox message={draft.error} onRetry={draft.reload} />
  if (!cv) return <Loading />

  const set = (patch: Partial<CvContent>) => setCv(c => (c ? { ...c, ...patch } : c))
  const text = (v: string | null) => v ?? ''
  const previewWidth = width - 32

  async function run(kind: 'save' | 'pdf' | 'use', replaceConfirmed = false) {
    if (!cv) return
    // Đang có CV: hỏi lại trước khi thay
    if (kind === 'use' && profile.data?.cvFileName && !replaceConfirmed) {
      setConfirmReplace(true)
      return
    }
    setConfirmReplace(false)
    setError('')
    setInfo('')
    setBusy(kind)
    try {
      if (kind === 'save') {
        const d = await studentApi.saveCvDraft(cv)
        setSavedAt(d.savedAt)
        setInfo('Đã lưu bản nháp.')
      } else if (kind === 'pdf') {
        await postAndShare('/student/cv-builder/pdf', cv, 'cv.pdf')
        setSavedAt(new Date().toISOString())
      } else {
        const p = await studentApi.useBuiltCv(cv)
        setSavedAt(new Date().toISOString())
        profile.setData(() => p)
        setInfo('Đã đặt làm CV của bạn. Từ giờ ứng tuyển sẽ gửi kèm CV này.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy('')
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>Điền nội dung, chọn mẫu, xem trước bên dưới rồi tải PDF hoặc dùng làm CV để ứng tuyển. Mục để trống sẽ không hiện trên CV.</Text>

        <Section title="Mẫu CV">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TEMPLATES.map(t => <Chip key={t.value} label={`${t.label} (${t.note})`} selected={cv.template === t.value} onPress={() => set({ template: t.value })} />)}
          </View>
          {cv.template === 'photo' && <Text style={styles.muted}>Mẫu này dùng ảnh đại diện trong hồ sơ (ảnh JPG hoặc PNG).</Text>}
        </Section>

        <Section title="Thông tin cá nhân">
          <Field label="Họ và tên" value={text(cv.fullName)} onChangeText={v => set({ fullName: v })} />
          <Field label="Vị trí mong muốn" value={text(cv.position)} onChangeText={v => set({ position: v })} placeholder="Ví dụ: Nhân viên bán hàng bán thời gian" />
          <Field label="Số điện thoại" value={text(cv.phone)} onChangeText={v => set({ phone: v })} keyboardType="phone-pad" />
          <Field label="Email" value={text(cv.email)} onChangeText={v => set({ email: v })} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Địa chỉ" value={text(cv.address)} onChangeText={v => set({ address: v })} />
          <Field label="Ngày sinh" value={text(cv.dateOfBirth)} onChangeText={v => set({ dateOfBirth: v })} placeholder="dd/mm/yyyy" keyboardType="numbers-and-punctuation" />
        </Section>

        <Section title="Mục tiêu nghề nghiệp">
          <Field label="Mục tiêu" value={text(cv.objective)} onChangeText={v => set({ objective: v })} multiline
            placeholder="Ví dụ: Tìm việc bán thời gian buổi tối để rèn kỹ năng giao tiếp, sẵn sàng học hỏi và làm việc lâu dài." />
        </Section>

        {LISTS.map(spec => (
          <ListEditor key={spec.key} spec={spec} items={cv[spec.key]} onChange={items => set({ [spec.key]: items } as Partial<CvContent>)} />
        ))}

        <Section title="Kỹ năng">
          <Field label="Các kỹ năng, cách nhau bằng dấu phẩy" value={skillsText} placeholder="Ví dụ: Giao tiếp, Tin học văn phòng, Tiếng Anh"
            onChangeText={v => { setSkillsText(v); set({ skills: v.split(',').map(s => s.trim()).filter(Boolean) }) }} />
        </Section>

        <Section title="Xem trước">
          {html ? (
            <View style={{ height: previewWidth * A4_RATIO, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
              <WebView
                originWhitelist={['*']}
                source={{ html: html.includes('<head>') ? html.replace('<head>', `<head><meta name="viewport" content="width=${A4_WIDTH}"/>`) : `<meta name="viewport" content="width=${A4_WIDTH}"/>${html}` }}
                scrollEnabled={false}
                style={{ flex: 1 }}
              />
            </View>
          ) : <Loading />}
        </Section>

        {confirmReplace && (
          <Notice>CV hiện tại ({profile.data?.cvFileName ?? ''}) sẽ được thay bằng CV này. Tiếp tục?</Notice>
        )}
        <Text style={styles.muted}>
          {savedAt ? `Đã lưu ngày ${formatDate(savedAt)}.` : 'Chưa lưu: nội dung đang điền sẵn từ hồ sơ của bạn.'}
          {profile.data?.cvFileName ? ` CV hiện tại: ${profile.data.cvFileName}.` : ''}
        </Text>
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        {info ? <Notice tone="green">{info}</Notice> : null}
        {confirmReplace ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Giữ CV cũ" variant="outline" style={{ flex: 1 }} onPress={() => setConfirmReplace(false)} />
            <Button label="Thay CV" style={{ flex: 1 }} busy={busy === 'use'} onPress={() => void run('use', true)} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Button label="Dùng làm CV của tôi" icon="cloud-upload-outline" busy={busy === 'use'} disabled={!!busy} onPress={() => void run('use')} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Xem, tải PDF" icon="download-outline" variant="outline" style={{ flex: 1 }} busy={busy === 'pdf'} disabled={!!busy} onPress={() => void run('pdf')} />
              <Button label="Lưu nháp" icon="save-outline" variant="outline" style={{ flex: 1 }} busy={busy === 'save'} disabled={!!busy} onPress={() => void run('save')} />
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** Sửa một mục nhiều dòng: thêm, xóa, đổi thứ tự từng dòng. */
function ListEditor({ spec, items, onChange }: { spec: (typeof LISTS)[number]; items: CvItem[]; onChange: (items: CvItem[]) => void }) {
  const set = (i: number, patch: Partial<CvItem>) => onChange(items.map((it, k) => (k === i ? { ...it, ...patch } : it)))
  const move = (i: number, d: number) => {
    const next = [...items]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  return (
    <Section title={spec.label}>
      {items.map((it, i) => (
        <View key={i} style={styles.item}>
          <Field label={spec.title} value={it.title ?? ''} onChangeText={v => set(i, { title: v })} />
          <Field label={spec.subtitle} value={it.subtitle ?? ''} onChangeText={v => set(i, { subtitle: v })} />
          <Field label={spec.time} value={it.time ?? ''} onChangeText={v => set(i, { time: v })} placeholder="Ví dụ: 09/2023 - nay" />
          {spec.description ? <Field label={spec.description} value={it.description ?? ''} onChangeText={v => set(i, { description: v })} multiline /> : null}
          <View style={styles.itemBtns}>
            <IconBtn name="arrow-up" disabled={i === 0} onPress={() => move(i, -1)} />
            <IconBtn name="arrow-down" disabled={i === items.length - 1} onPress={() => move(i, 1)} />
            <Pressable style={styles.del} onPress={() => onChange(items.filter((_, k) => k !== i))}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
              <Text style={{ color: colors.danger, fontWeight: '700' }}>Xóa</Text>
            </Pressable>
          </View>
        </View>
      ))}
      {items.length < 12 && <Button label={spec.add} icon="add" variant="outline" onPress={() => onChange([...items, { ...EMPTY_ITEM }])} />}
    </Section>
  )
}

function IconBtn({ name, disabled, onPress }: { name: 'arrow-up' | 'arrow-down'; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.iconBtn, disabled && { opacity: 0.35 }]} disabled={disabled} onPress={onPress}>
      <Ionicons name={name} size={18} color={colors.text} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  item: { gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 12 },
  itemBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  del: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto', paddingHorizontal: 10, height: 40 },
})

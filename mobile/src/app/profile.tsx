import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { pickPdf } from '../components/PickerSheet'
import { Button, Center, Chip, ErrorBox, Field, Loading, LoginPrompt, Notice, SelectField, Section } from '../components/ui'
import { publicApi, studentApi } from '../lib/api'
import { downloadAndShare } from '../lib/files'
import { formatDate, isoToVn, vnToIso } from '../lib/format'
import { missingProfileFields } from '../lib/profile'
import { session } from '../lib/session'
import { colors } from '../lib/theme'
import type { ProfileKind, StudentProfile } from '../lib/types'
import { useApi } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

interface Form {
  fullName: string
  phone: string
  dob: string
  school: string
  major: string
  studyYear: string
  city: string | null
  bio: string
  skills: string[]
  profileKind: ProfileKind | null
  graduationYear: string
}

function toForm(p: StudentProfile): Form {
  return {
    fullName: p.fullName, phone: p.phone ?? '', dob: isoToVn(p.dateOfBirth), school: p.school ?? '', major: p.major ?? '',
    studyYear: p.studyYear != null ? String(p.studyYear) : '', city: p.city, bio: p.bio ?? '', skills: p.skills,
    profileKind: p.profileKind, graduationYear: p.graduationYear != null ? String(p.graduationYear) : '',
  }
}

/** Hồ sơ sinh viên: thông tin cá nhân, kỹ năng, CV, cho phép nhà tuyển dụng tìm thấy hồ sơ. */
export default function ProfileScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt />
  if (user.role !== 'student') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho tài khoản sinh viên.</Text></Center>
  return <Editor />
}

function Editor() {
  const insets = useSafeAreaInsets()
  const loaded = useApi(() => studentApi.profile(), [])
  const cities = useApi(() => publicApi.cities(), [])
  const [form, setForm] = useState<Form | null>(null)
  const [skillInput, setSkillInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  // Nạp form một lần khi tải xong; về sau (ví dụ tải CV) không ghi đè phần đang sửa dở
  useEffect(() => {
    if (loaded.data && !form) setForm(toForm(loaded.data))
  }, [loaded.data, form])

  if (loaded.loading && !loaded.data) return <Loading />
  if (loaded.error || !loaded.data || !form) return <ErrorBox message={loaded.error || 'Không tải được hồ sơ.'} onRetry={loaded.reload} />

  const p = loaded.data
  const schoolStudent = p.schoolVerified
  const kind = form.profileKind
  const set = <K extends keyof Form>(key: K, value: Form[K]) => { setSaved(false); setForm(f => (f ? { ...f, [key]: value } : f)) }

  // Còn thiếu gì để ứng tuyển, tính theo nội dung đang nhập
  const missing = missingProfileFields({
    ...p, phone: form.phone, school: form.school, major: form.major, studyYear: form.studyYear ? Number(form.studyYear) : null,
    city: form.city, bio: form.bio, skills: form.skills, profileKind: form.profileKind,
    graduationYear: form.graduationYear ? Number(form.graduationYear) : null, dateOfBirth: vnToIso(form.dob),
  })

  function addSkill() {
    const s = skillInput.trim()
    if (s && !form!.skills.some(x => x.toLowerCase() === s.toLowerCase())) set('skills', [...form!.skills, s])
    setSkillInput('')
  }

  async function save() {
    setError('')
    const dob = form!.dob.trim() ? vnToIso(form!.dob) : null
    if (form!.dob.trim() && !dob) return setError('Ngày sinh không đúng. Nhập dạng ngày/tháng/năm, ví dụ 20/05/2003.')
    if (!form!.fullName.trim()) return setError('Vui lòng nhập họ tên.')
    setSaving(true)
    const grad = kind === 'graduate' && !schoolStudent
    try {
      const updated = await studentApi.updateProfile({
        fullName: form!.fullName.trim(),
        phone: form!.phone.trim() || null,
        dateOfBirth: dob,
        school: schoolStudent || grad ? form!.school.trim() || null : null,
        major: schoolStudent || grad ? form!.major.trim() || null : null,
        studyYear: schoolStudent && form!.studyYear ? Number(form!.studyYear) : null,
        city: form!.city,
        bio: form!.bio.trim() || null,
        skills: form!.skills,
        availability: p.availability,
        profileKind: schoolStudent ? null : kind,
        graduationYear: grad && form!.graduationYear ? Number(form!.graduationYear) : null,
      })
      loaded.setData(() => updated)
      const s = session.get()
      if (s) session.set({ ...s, user: { ...s.user, name: updated.fullName } })
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={insets.top + 56}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 + insets.bottom }} keyboardShouldPersistTaps="handled">
        {missing.length > 0 && <Notice>Hoàn thành hồ sơ để ứng tuyển. Còn thiếu: {missing.join(', ')}.</Notice>}
        {saved && <Notice tone="green">Đã lưu hồ sơ.</Notice>}

        <Section title="Thông tin cá nhân">
          <Field label="Họ và tên" required value={form.fullName} onChangeText={v => set('fullName', v)} maxLength={100} />
          <Field label="Email" value={p.email} editable={false} />
          <Field label="Số điện thoại" required value={form.phone} onChangeText={v => set('phone', v)} keyboardType="phone-pad" placeholder="0905 123 456" />
          <Field label="Ngày sinh (ngày/tháng/năm)" required value={form.dob} onChangeText={v => set('dob', v)} placeholder="20/05/2003" keyboardType="numbers-and-punctuation" maxLength={10} />
          {!schoolStudent && (
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Bạn là *</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip label="Đã tốt nghiệp" selected={kind === 'graduate'} onPress={() => set('profileKind', 'graduate')} />
                <Chip label="Tự do" selected={kind === 'free'} onPress={() => set('profileKind', 'free')} />
              </View>
            </View>
          )}
          {(schoolStudent || kind === 'graduate') && <Field label="Trường" required value={form.school} onChangeText={v => set('school', v)} />}
          {(schoolStudent || kind === 'graduate') && <Field label={schoolStudent ? 'Ngành học' : 'Ngành đã học'} required value={form.major} onChangeText={v => set('major', v)} />}
          {schoolStudent && (
            <SelectField label="Năm học" required value={form.studyYear || null} onChange={v => set('studyYear', v ?? '')}
              options={[1, 2, 3, 4, 5, 6, 7].map(y => ({ value: String(y), label: `Năm ${y}` }))} />
          )}
          {kind === 'graduate' && !schoolStudent && (
            <Field label="Năm tốt nghiệp" required value={form.graduationYear} onChangeText={v => set('graduationYear', v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} placeholder="2024" />
          )}
          <SelectField label="Thành phố đang ở" required value={form.city} onChange={v => set('city', v)}
            options={(cities.data ?? []).map(c => ({ value: c, label: c }))} />
          <Field label="Giới thiệu bản thân" required value={form.bio} onChangeText={v => set('bio', v)} multiline maxLength={1000} />
        </Section>

        <Section title="Kỹ năng *">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {form.skills.map(s => <Chip key={s} label={`${s}  ✕`} selected onPress={() => set('skills', form.skills.filter(x => x !== s))} />)}
            {form.skills.length === 0 && <Text style={{ color: colors.textMuted }}>Chưa có kỹ năng nào.</Text>}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={skillInput} onChangeText={setSkillInput} onSubmitEditing={addSkill} placeholder="Nhập kỹ năng" placeholderTextColor={colors.textMuted} style={[styles.input, { flex: 1 }]} maxLength={100} returnKeyType="done" />
            <Button label="Thêm" variant="outline" onPress={addSkill} />
          </View>
        </Section>

        {error ? <ErrorBox message={error} /> : null}
        <Button label="Lưu hồ sơ" busy={saving} onPress={() => void save()} />

        <CvSection profile={p} onChange={updated => loaded.setData(prev => (prev ? { ...prev, cvFileName: updated.cvFileName, cvUploadedAt: updated.cvUploadedAt } : updated))} />

        <Section title="Cho phép nhà tuyển dụng tìm thấy hồ sơ">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ flex: 1, color: colors.textMuted, fontSize: 13, lineHeight: 18 }}>
              Nhà tuyển dụng đã xác minh xem được hồ sơ, CV, số điện thoại, email và mời bạn ứng tuyển.
            </Text>
            <Switch
              value={p.searchable}
              trackColor={{ true: colors.brand600 }}
              onValueChange={v => {
                loaded.setData(prev => (prev ? { ...prev, searchable: v } : prev))
                void studentApi.setSearchable(v).catch(() => loaded.setData(prev => (prev ? { ...prev, searchable: !v } : prev)))
              }}
            />
          </View>
        </Section>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** CV (PDF): tải lên, xem, thay, xóa. Lưu ngay khi chọn file, không cần bấm Lưu hồ sơ. */
function CvSection({ profile, onChange }: { profile: StudentProfile; onChange: (p: StudentProfile) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)

  async function run(action: () => Promise<void>) {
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

  const upload = () => run(async () => {
    const f = await pickPdf()
    if (f) onChange(await studentApi.uploadCv(f))
  })

  return (
    <Section title="CV">
      {profile.cvFileName ? (
        <View style={{ gap: 10 }}>
          <Text style={{ fontWeight: '600', color: colors.text }}>{profile.cvFileName}</Text>
          {profile.cvUploadedAt && <Text style={{ color: colors.textMuted, fontSize: 12 }}>Tải lên ngày {formatDate(profile.cvUploadedAt)}</Text>}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label="Xem" icon="eye-outline" variant="outline" disabled={busy} onPress={() => void run(() => downloadAndShare('/student/cv', 'cv.pdf'))} />
            <Button label="Thay file" icon="swap-horizontal-outline" variant="outline" disabled={busy} onPress={() => void upload()} />
            {confirm
              ? <Button label="Xác nhận xóa" variant="danger" disabled={busy} onPress={() => void run(async () => { onChange(await studentApi.deleteCv()); setConfirm(false) })} />
              : <Button label="Xóa" icon="trash-outline" variant="danger" disabled={busy} onPress={() => setConfirm(true)} />}
          </View>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>Chưa có CV. Tin yêu cầu CV chỉ ứng tuyển được khi có CV (file PDF, tối đa 5 MB).</Text>
          <Button label="Tải CV lên (PDF)" icon="cloud-upload-outline" busy={busy} onPress={() => void upload()} />
        </View>
      )}
      {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    </Section>
  )
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 14, height: 48, fontSize: 16, color: colors.text },
})

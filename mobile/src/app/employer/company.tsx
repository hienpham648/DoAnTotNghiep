import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { EmployerOnly } from '../../employer/Guard'
import { Button, ErrorBox, Field, Loading, Notice, SelectField, Section } from '../../components/ui'
import { employerApi, publicApi } from '../../lib/api'
import { COMPANY_SIZES } from '../../lib/labels'
import { session } from '../../lib/session'
import { colors } from '../../lib/theme'
import type { CompanyProfile, CompanySize } from '../../lib/types'
import { useApi } from '../../lib/useApi'

type Form = Omit<CompanyProfile, 'accountEmail' | 'verificationStatus' | 'rejectReason'>

/** Hồ sơ doanh nghiệp: thông tin hiển thị cho sinh viên, địa chỉ, liên hệ tuyển dụng. Điền đủ thì được quản trị viên xác minh. */
export default function CompanyScreen() {
  return <EmployerOnly><Company /></EmployerOnly>
}

function Banner({ profile }: { profile: CompanyProfile }) {
  if (profile.verificationStatus === 'verified') {
    return (
      <View style={[styles.banner, { backgroundColor: colors.greenBg, borderColor: colors.greenBorder }]}>
        <Ionicons name="checkmark-circle" size={22} color={colors.greenText} />
        <Text style={[styles.bannerText, { color: colors.greenText }]}>Đã xác minh. Nếu đổi tên doanh nghiệp hoặc mã số thuế, hồ sơ sẽ cần quản trị viên xác minh lại.</Text>
      </View>
    )
  }
  if (profile.verificationStatus === 'rejected') {
    return (
      <View style={[styles.banner, { backgroundColor: colors.redBg, borderColor: colors.redBorder }]}>
        <Ionicons name="close-circle" size={22} color={colors.redText} />
        <Text style={[styles.bannerText, { color: colors.redText }]}>Chưa được xác minh. Lý do: {profile.rejectReason ?? 'không rõ'}. Hãy bổ sung thông tin rồi bấm Lưu để gửi lại cho quản trị viên.</Text>
      </View>
    )
  }
  return (
    <View style={styles.banner}>
      <Ionicons name="time" size={22} color={colors.amberText} />
      <Text style={styles.bannerText}>Đang chờ xác minh. Điền đủ các ô có dấu * (mã số thuế hoặc CCCD, địa chỉ, thành phố, người phụ trách, số điện thoại) rồi bấm Lưu, hồ sơ sẽ được gửi cho quản trị viên xét duyệt.</Text>
    </View>
  )
}

function Company() {
  const loaded = useApi(() => employerApi.profile(), [])
  const categories = useApi(() => publicApi.categories(), [])
  const cities = useApi(() => publicApi.cities(), [])
  const [form, setForm] = useState<Form | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loaded.data) return
    const { accountEmail: _a, verificationStatus: _v, rejectReason: _r, ...rest } = loaded.data
    setForm(rest)
  }, [loaded.data])

  if (loaded.loading || (!form && !loaded.error)) return <Loading />
  if (loaded.error || !form || !loaded.data) return <ErrorBox message={loaded.error} onRetry={loaded.reload} />
  const profile = loaded.data

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setSaved(false)
    setForm(f => (f ? { ...f, [key]: value } : f))
  }
  const text = (key: keyof Form) => ({
    value: (form[key] as string | null) ?? '',
    onChangeText: (v: string) => set(key, v as never),
  })

  async function save() {
    setError('')
    if (!form!.companyName.trim()) return setError('Vui lòng nhập tên cửa hàng / doanh nghiệp.')
    setSaving(true)
    try {
      const updated = await employerApi.updateProfile(form!)
      loaded.setData(updated)
      const s = session.get()
      if (s) session.set({ ...s, user: { ...s.user, name: updated.companyName } })
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  const industries = [...(categories.data ?? []).map(c => c.name)]
  if (form.industry && categories.data && !industries.includes(form.industry)) industries.push(form.industry)

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Banner profile={profile} />

        <Section title="Thông tin doanh nghiệp">
          <Field label="Tên cửa hàng / doanh nghiệp" required maxLength={200} {...text('companyName')} />
          <Field label="Mã số thuế (hoặc CCCD)" required maxLength={14} keyboardType="number-pad" placeholder="Nhập MST công ty hoặc CCCD" {...text('taxCode')} />
          <SelectField label="Lĩnh vực" value={form.industry} onChange={v => set('industry', v)} placeholder="Chưa chọn"
            options={industries.map(n => ({ value: n, label: n }))} />
          <SelectField label="Quy mô" value={form.companySize} onChange={v => set('companySize', v as CompanySize | null)} placeholder="Chưa chọn"
            options={COMPANY_SIZES.map(s => ({ value: s.value, label: s.label }))} />
          <Field label="Website / Fanpage" maxLength={255} autoCapitalize="none" {...text('website')} />
          <Field label="Giới thiệu" multiline maxLength={2000} placeholder="Giới thiệu ngắn về cửa hàng, môi trường làm việc, chế độ cho sinh viên…" {...text('description')} />
        </Section>

        <Section title="Địa chỉ">
          <Field label="Địa chỉ" required maxLength={255} placeholder="Số nhà, đường, quận" {...text('address')} />
          <SelectField label="Thành phố" required value={form.city} onChange={v => set('city', v)} placeholder="Chưa chọn"
            options={(cities.data ?? []).map(c => ({ value: c, label: c }))} />
        </Section>

        <Section title="Liên hệ tuyển dụng">
          <Field label="Người phụ trách" required maxLength={100} {...text('contactName')} />
          <Field label="Số điện thoại" required keyboardType="phone-pad" maxLength={20} placeholder="0905 123 456" {...text('phone')} />
          <Field label="Email liên hệ" keyboardType="email-address" autoCapitalize="none" maxLength={255} placeholder="tuyendung@cuahang.vn" {...text('contactEmail')} />
          <Field label="Email đăng nhập" value={profile.accountEmail} editable={false} />
          <Text style={styles.muted}>Dùng để đăng nhập, không hiển thị công khai.</Text>
        </Section>

        {error ? <ErrorBox message={error} /> : null}
        {saved ? <Notice tone="green">Đã lưu hồ sơ doanh nghiệp.</Notice> : null}
        <Button label="Lưu hồ sơ" busy={saving} onPress={() => void save()} />
        <Button label="Xem trang công khai" variant="outline" onPress={() => router.push(`/companies/${session.get()?.user.id}`)} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: colors.amberBg, borderWidth: 1, borderColor: colors.amberBorder, borderRadius: 12, padding: 12 },
  bannerText: { flex: 1, fontSize: 13, color: colors.amberText, lineHeight: 19 },
  muted: { fontSize: 12, color: colors.textMuted },
})

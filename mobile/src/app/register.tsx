import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { Button, Chip, Field, Notice } from '../components/ui'
import { accountApi } from '../lib/api'
import { colors } from '../lib/theme'

/** Đăng ký tài khoản sinh viên: điền thông tin, rồi nhập mã xác nhận 6 số gửi về email. */
export default function RegisterScreen() {
  const [role, setRole] = useState<'student' | 'employer'>('student')
  const [step, setStep] = useState<'form' | 'code'>('form')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [agreed, setAgreed] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [wait, setWait] = useState(0)
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  // Đếm ngược số giây phải chờ trước khi gửi lại mã
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(w => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  async function submit() {
    setError('')
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) return setError('Vui lòng điền đủ họ tên, email và số điện thoại.')
    if (form.password.length < 8) return setError('Mật khẩu cần ít nhất 8 ký tự.')
    if (form.password !== form.confirm) return setError('Mật khẩu nhập lại không khớp.')
    if (!agreed) return setError('Bạn cần đồng ý Điều khoản sử dụng và Chính sách bảo mật.')
    setBusy(true)
    try {
      const r = await accountApi.register({ role, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password, acceptTerms: agreed })
      setWait(r.resendAfterSeconds)
      setStep('code')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  async function verify() {
    setError('')
    if (code.trim().length < 6) return setError('Hãy nhập đủ mã 6 số.')
    setBusy(true)
    try {
      await accountApi.verifyEmail(form.email.trim(), code.trim())
      router.dismissTo({ pathname: '/login', params: { notice: role === 'employer' ? 'Đăng ký thành công. Hãy đăng nhập, điền hồ sơ doanh nghiệp để được quản trị viên xác minh trước khi đăng tin.' : 'Đăng ký thành công. Hãy đăng nhập.' } })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  async function resend() {
    setError('')
    setInfo('')
    try {
      const r = await accountApi.resendOtp(form.email.trim())
      setWait(r.resendAfterSeconds)
      setInfo('Đã gửi lại mã vào email của bạn.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {step === 'form' ? (
          <>
            <Text style={styles.title}>Tạo tài khoản</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label="Sinh viên" selected={role === 'student'} onPress={() => setRole('student')} />
              <Chip label="Nhà tuyển dụng" selected={role === 'employer'} onPress={() => setRole('employer')} />
            </View>
            <Text style={styles.sub}>
              {role === 'student'
                ? 'Đăng ký bằng email trường (đuôi .edu.vn) để có huy hiệu Sinh viên.'
                : 'Đăng tin, tìm ứng viên. Tài khoản nhà tuyển dụng được quản trị viên xác minh trước khi đăng tin.'}
            </Text>
            <Field label={role === 'student' ? 'Họ và tên' : 'Tên cửa hàng / doanh nghiệp'} required value={form.name} onChangeText={v => set('name', v)} maxLength={100} />
            <Field label="Email" required value={form.email} onChangeText={v => set('email', v)} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <Field label="Số điện thoại" required value={form.phone} onChangeText={v => set('phone', v)} keyboardType="phone-pad" placeholder="0905 123 456" />
            <Field label="Mật khẩu (ít nhất 8 ký tự)" required value={form.password} onChangeText={v => set('password', v)} secureTextEntry autoCapitalize="none" />
            <Field label="Nhập lại mật khẩu" required value={form.confirm} onChangeText={v => set('confirm', v)} secureTextEntry autoCapitalize="none" />
            <View style={styles.agree}>
              <Switch value={agreed} onValueChange={setAgreed} trackColor={{ true: colors.brand600 }} />
              <Text style={styles.agreeText}>
                Tôi đồng ý{' '}
                <Text style={styles.link} onPress={() => router.push('/legal?doc=terms')}>Điều khoản sử dụng</Text>
                {' '}và{' '}
                <Text style={styles.link} onPress={() => router.push('/legal?doc=privacy')}>Chính sách bảo mật</Text>.
              </Text>
            </View>
            {error ? <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View> : null}
            <Button label="Đăng ký" busy={busy} onPress={() => void submit()} style={{ marginTop: 8 }} />
          </>
        ) : (
          <>
            <Text style={styles.title}>Kiểm tra email của bạn</Text>
            <Text style={styles.sub}>Mã xác nhận 6 số đã gửi tới {form.email}. Nếu không thấy, hãy xem cả mục Spam.</Text>
            <Field label="Mã xác nhận" value={code} onChangeText={v => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={6} placeholder="123456" />
            {info ? <Notice tone="green">{info}</Notice> : null}
            {error ? <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View> : null}
            <Button label="Xác nhận" busy={busy} onPress={() => void verify()} style={{ marginTop: 8 }} />
            <Button label={wait > 0 ? `Gửi lại mã sau ${wait} giây` : 'Gửi lại mã'} variant="outline" disabled={wait > 0} onPress={() => void resend()} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 24, gap: 14 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, color: colors.textMuted, lineHeight: 20, marginBottom: 4 },
  agree: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  agreeText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  link: { color: colors.brand700, fontWeight: '700' },
  error: { backgroundColor: colors.redBg, borderRadius: 8, padding: 12 },
  errorText: { color: colors.danger, fontSize: 14 },
})

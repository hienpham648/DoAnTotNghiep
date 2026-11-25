import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Button, Field, Notice } from '../components/ui'
import { accountApi } from '../lib/api'
import { colors } from '../lib/theme'

/** Quên mật khẩu: nhập email, nhập mã 6 số gửi về email, rồi đặt mật khẩu mới. */
export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(w => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  async function run(action: () => Promise<void>) {
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await action()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  const sendEmail = () => run(async () => {
    if (!email.trim()) throw new Error('Vui lòng nhập email.')
    const r = await accountApi.forgotPassword(email.trim())
    setWait(r.resendAfterSeconds)
    setStep('code')
  })

  const verify = () => run(async () => {
    if (code.trim().length < 6) throw new Error('Hãy nhập đủ mã 6 số.')
    const r = await accountApi.verifyResetCode(email.trim(), code.trim())
    setToken(r.resetToken)
    setStep('password')
  })

  const reset = () => run(async () => {
    if (password.length < 8) throw new Error('Mật khẩu cần ít nhất 8 ký tự.')
    if (password !== confirm) throw new Error('Mật khẩu nhập lại không khớp.')
    await accountApi.resetPassword(token, password)
    router.dismissTo({ pathname: '/login', params: { notice: 'Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.' } })
  })

  const resend = () => run(async () => {
    const r = await accountApi.forgotPassword(email.trim())
    setWait(r.resendAfterSeconds)
    setInfo('Đã gửi lại mã vào email của bạn.')
  })

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Quên mật khẩu</Text>
        {step === 'email' && (
          <>
            <Text style={styles.sub}>Nhập email đã đăng ký, mình sẽ gửi mã xác nhận 6 số.</Text>
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <Button label="Gửi mã" busy={busy} onPress={() => void sendEmail()} />
          </>
        )}
        {step === 'code' && (
          <>
            <Text style={styles.sub}>Mã xác nhận đã gửi tới {email}. Nếu không thấy, hãy xem cả mục Spam.</Text>
            <Field label="Mã xác nhận" value={code} onChangeText={v => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={6} placeholder="123456" />
            <Button label="Tiếp tục" busy={busy} onPress={() => void verify()} />
            <Button label={wait > 0 ? `Gửi lại mã sau ${wait} giây` : 'Gửi lại mã'} variant="outline" disabled={wait > 0 || busy} onPress={() => void resend()} />
          </>
        )}
        {step === 'password' && (
          <>
            <Text style={styles.sub}>Đặt mật khẩu mới (ít nhất 8 ký tự).</Text>
            <Field label="Mật khẩu mới" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
            <Field label="Nhập lại mật khẩu mới" value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" />
            <Button label="Đổi mật khẩu" busy={busy} onPress={() => void reset()} />
          </>
        )}
        {info ? <Notice tone="green">{info}</Notice> : null}
        {error ? <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 24, gap: 14 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  error: { backgroundColor: colors.redBg, borderRadius: 8, padding: 12 },
  errorText: { color: colors.danger, fontSize: 14 },
})

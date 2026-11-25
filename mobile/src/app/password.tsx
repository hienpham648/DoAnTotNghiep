import { useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Button, Center, Field, LoginPrompt, Notice } from '../components/ui'
import { accountApi } from '../lib/api'
import { colors } from '../lib/theme'
import { useAuth } from '../lib/useAuth'

/** Đổi mật khẩu khi đang đăng nhập. Máy này giữ đăng nhập, các máy khác bị đăng xuất. */
export default function PasswordScreen() {
  const { user } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  if (!user) return <LoginPrompt />
  if (user.role === 'admin') return <Center><Text style={{ color: colors.textMuted }}>Quản trị viên dùng trang web.</Text></Center>

  async function submit() {
    setError('')
    setDone(false)
    if (!current) return setError('Vui lòng nhập mật khẩu hiện tại.')
    if (next.length < 8) return setError('Mật khẩu mới cần ít nhất 8 ký tự.')
    if (next !== confirm) return setError('Mật khẩu nhập lại không khớp.')
    setBusy(true)
    try {
      await accountApi.changePassword(current, next)
      setCurrent('')
      setNext('')
      setConfirm('')
      setDone(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Field label="Mật khẩu hiện tại" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Field label="Mật khẩu mới (ít nhất 8 ký tự)" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" />
        <Field label="Nhập lại mật khẩu mới" value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" />
        {done && <Notice tone="green">Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.</Notice>}
        {error ? <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View> : null}
        <Button label="Đổi mật khẩu" busy={busy} onPress={() => void submit()} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 14 },
  error: { backgroundColor: colors.redBg, borderRadius: 8, padding: 12 },
  errorText: { color: colors.danger, fontSize: 14 },
})

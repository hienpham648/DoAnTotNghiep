import { router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Button, Center, ErrorBox, Field, Loading, LoginPrompt } from '../components/ui'
import { authApi, deletionApi } from '../lib/api'
import { colors, radius } from '../lib/theme'
import { useApi } from '../lib/useApi'
import { useAuth } from '../lib/useAuth'

/**
 * Xóa tài khoản: nhập lý do (gửi cho quản trị viên biết), nhận mã xác nhận qua email, nhập mã là xóa.
 * Còn việc dang dở (đang làm việc, chưa bấm Đã làm xong) thì chưa xóa được.
 */
export default function DeleteAccountScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt />
  if (user.role === 'admin') return <Center><Text style={{ color: colors.textMuted }}>Quản trị viên dùng trang web.</Text></Center>
  return <Form />
}

function Form() {
  const status = useApi(() => deletionApi.status(), [])
  const [reason, setReason] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (status.loading && !status.data) return <Loading />
  if (status.error || !status.data) return <ErrorBox message={status.error || 'Không tải được thông tin.'} onRetry={status.reload} />
  const { blockers } = status.data
  const reasonOk = reason.trim().length >= 10

  async function sendCode() {
    setError('')
    setBusy(true)
    try {
      await deletionApi.sendOtp(reason.trim())
      setSent(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      await deletionApi.confirm(code.trim(), reason.trim())
      await authApi.logout()
      router.replace('/')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>Khi tài khoản bị xóa</Text>
          <Text style={styles.line}>• Bạn không đăng nhập được nữa. Hồ sơ, CV, giấy tờ, ảnh đại diện, số điện thoại bị xóa.</Text>
          <Text style={styles.line}>• Đánh giá bạn đã viết, tin nhắn và giao dịch đã thanh toán vẫn được giữ nhưng không còn ghi tên bạn.</Text>
          <Text style={styles.line}>• Email và số điện thoại này không đăng ký lại được trong 90 ngày.</Text>
          <Text style={styles.line}>• Việc xóa không khôi phục được.</Text>
        </View>

        {blockers.length > 0 ? (
          <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: colors.danger }]}>
            <Text style={styles.title}>Chưa xóa được tài khoản</Text>
            {blockers.map(b => <Text key={b} style={styles.line}>• {b}</Text>)}
            {blockers.some(b => b.includes('Đã làm xong')) && (
              <Button label="Tới mục Đánh giá" variant="outline" style={{ marginTop: 8 }} onPress={() => router.push('/reviews')} />
            )}
          </View>
        ) : (
          <View style={styles.card}>
            <Field label="Lý do bạn muốn xóa tài khoản" value={reason} onChangeText={setReason} multiline maxLength={500} editable={!sent}
              placeholder="Ví dụ: tôi đã tìm được việc lâu dài, không dùng ViệcSV nữa." />
            <Button label={sent ? 'Gửi lại mã' : 'Gửi mã xác nhận'} variant="outline" disabled={busy || !reasonOk} onPress={() => void sendCode()} />
            {!reasonOk && <Text style={styles.muted}>Lý do tối thiểu 10 ký tự.</Text>}
            {sent && (
              <>
                <Text style={styles.muted}>Đã gửi mã về email của bạn, hãy kiểm tra cả mục Thư rác.</Text>
                <Field label="Mã xác nhận" value={code} onChangeText={v => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={6} placeholder="123456" />
                <Button label="Xóa tài khoản vĩnh viễn" variant="danger" busy={busy} disabled={code.length !== 6} onPress={() => void confirm()} />
              </>
            )}
          </View>
        )}
        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  line: { fontSize: 14, color: colors.text, lineHeight: 21 },
  muted: { fontSize: 13, color: colors.textMuted },
})

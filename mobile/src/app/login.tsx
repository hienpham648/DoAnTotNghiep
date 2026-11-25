import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState, type ComponentRef } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Button, Notice } from '../components/ui'
import { colors, radius } from '../lib/theme'
import { useAuth } from '../lib/useAuth'

/** Đăng nhập. Ứng dụng dành cho sinh viên và nhà tuyển dụng, quản trị viên dùng trang web. */
export default function LoginScreen() {
  const { login, logout } = useAuth()
  const { notice } = useLocalSearchParams<{ notice?: string }>()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null)

  async function submit() {
    if (busy) return
    if (!email.trim() || !password) return setError('Vui lòng nhập email và mật khẩu.')
    setError('')
    setBusy(true)
    try {
      const user = await login(email.trim(), password)
      if (user.role === 'admin') {
        await logout()
        setError('Ứng dụng này dành cho sinh viên và nhà tuyển dụng. Quản trị viên vui lòng dùng trang web.')
        return
      }
      router.back()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Chào mừng trở lại</Text>
        <Text style={styles.sub}>Đăng nhập để ứng tuyển, đăng tin tuyển dụng và xem việc làm phù hợp với bạn.</Text>

        {notice ? <View style={{ marginBottom: 8 }}><Notice tone="green">{notice}</Notice></View> : null}

        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="next"
          onSubmitEditing={() => passwordInput.current?.focus()}
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <View>
          <TextInput
            ref={passwordInput}
            value={password}
            onChangeText={setPassword}
            style={[styles.input, { paddingRight: 48 }]}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="password"
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
          />
          <Pressable onPress={() => setShowPassword(v => !v)} hitSlop={8} style={styles.eye} accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textMuted} />
          </Pressable>
        </View>

        {error !== '' && <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View>}
        <Button label="Đăng nhập" onPress={() => void submit()} busy={busy} style={{ marginTop: 20 }} />
        <Text style={styles.forgot} onPress={() => router.push('/forgot-password')}>Quên mật khẩu?</Text>
        <Button label="Tạo tài khoản mới" variant="outline" onPress={() => router.push('/register')} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 28 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, color: colors.textMuted, marginTop: 6, marginBottom: 22 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 14, height: 48, fontSize: 16, color: colors.text },
  eye: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'center' },
  error: { backgroundColor: colors.redBg, borderRadius: radius.sm, padding: 12, marginTop: 16 },
  errorText: { color: colors.danger, fontSize: 14 },
  forgot: { textAlign: 'center', color: colors.brand700, fontWeight: '700', fontSize: 14, marginTop: 18 },
  note: { textAlign: 'center', color: colors.textMuted, fontSize: 13, marginTop: 20 },
})

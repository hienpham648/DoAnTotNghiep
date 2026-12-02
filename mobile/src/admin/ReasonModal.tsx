import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Button, ErrorBox } from '../components/ui'
import { errorMessage } from '../lib/api'
import { colors, radius } from '../lib/theme'

/** Hộp nhập lý do (hoặc ghi chú) trước khi quản trị viên từ chối, gỡ hay khóa. minLength: số ký tự tối thiểu. */
export default function ReasonModal({ visible, title, hint, minLength = 0, confirmLabel, danger, onConfirm, onClose }: {
  visible: boolean
  title: string
  hint?: string
  minLength?: number
  confirmLabel: string
  danger?: boolean
  onConfirm: (reason: string) => Promise<void>
  onClose: () => void
}) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (visible) { setText(''); setError(''); setBusy(false) }
  }, [visible])

  const ok = text.trim().length >= minLength

  async function submit() {
    if (!ok || busy) return
    setBusy(true)
    setError('')
    try {
      await onConfirm(text.trim())
      onClose()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            placeholder={minLength > 0 ? `Nhập lý do (ít nhất ${minLength} ký tự)` : 'Ghi chú (không bắt buộc)'}
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            textAlignVertical="top"
            maxLength={500}
          />
          {error ? <ErrorBox message={error} /> : null}
          <View style={styles.row}>
            <Button label="Hủy" variant="outline" onPress={onClose} style={{ flex: 1 }} />
            <Button label={confirmLabel} variant={danger ? 'danger' : 'primary'} onPress={() => void submit()} busy={busy} disabled={!ok} style={{ flex: 1 }} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 10 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  hint: { color: colors.textMuted, fontSize: 13 },
  input: { minHeight: 90, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 10, color: colors.text, backgroundColor: colors.surfaceAlt },
  row: { flexDirection: 'row', gap: 10, marginTop: 4 },
})

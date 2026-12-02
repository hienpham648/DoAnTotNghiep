import { Stack, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AdminOnly } from '../../../admin/Guard'
import { ErrorBox, Loading } from '../../../components/ui'
import { adminApi, errorMessage } from '../../../lib/api'
import { formatTime } from '../../../lib/format'
import { colors, radius } from '../../../lib/theme'
import type { AdminSupportMessage, AdminSupportThread } from '../../../lib/types'

/** Nhắn tin hỗ trợ với một người dùng. Hỏi lại máy chủ mỗi 4 giây để thấy tin mới. */
export default function SupportChat() {
  return <AdminOnly><Chat /></AdminOnly>
}

function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const insets = useSafeAreaInsets()
  const [thread, setThread] = useState<AdminSupportThread | null>(null)
  const [messages, setMessages] = useState<AdminSupportMessage[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const lastId = useRef(0)
  const listRef = useRef<FlatList<AdminSupportMessage>>(null)

  const pull = useCallback(async () => {
    try {
      const fresh = await adminApi.supportMessages(id, lastId.current)
      if (Array.isArray(fresh) && fresh.length) {
        lastId.current = Math.max(lastId.current, ...fresh.map(m => m.id))
        setMessages(prev => [...prev, ...fresh.filter(m => !prev.some(p => p.id === m.id))])
      }
    } catch { /* lần sau thử lại */ }
  }, [id])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const t = await adminApi.supportThread(id)
        if (alive) setThread(t)
        await pull()
      } catch (e) {
        if (alive) setError(errorMessage(e))
      } finally {
        if (alive) setLoading(false)
      }
    })()
    const timer = setInterval(() => void pull(), 4000)
    return () => { alive = false; clearInterval(timer) }
  }, [id, pull])

  async function send() {
    const v = text.trim()
    if (!v || sending) return
    setSending(true)
    try {
      const m = await adminApi.supportSend(id, v)
      lastId.current = Math.max(lastId.current, m.id)
      setMessages(prev => [...prev, m])
      setText('')
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSending(false)
    }
  }

  if (loading) return <Loading />
  if (error && !thread) return <ErrorBox message={error} />
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: thread?.userName ?? 'Hỗ trợ' }} />
      {thread && (thread.locked || thread.chatLocked) ? (
        <Text style={styles.banner}>{thread.locked ? `Tài khoản bị khóa: ${thread.lockReason ?? ''}` : `Bị khóa nhắn tin: ${thread.chatLockReason ?? ''}`}</Text>
      ) : null}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => String(m.id)}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={<Text style={styles.empty}>Chưa có tin nhắn nào.</Text>}
        renderItem={({ item: m }) => (
          <View style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}>
            <Text style={{ color: m.mine ? '#fff' : colors.text }}>{m.content}</Text>
            <Text style={{ color: m.mine ? '#e9d5ff' : colors.textFaint, fontSize: 11, marginTop: 2 }}>{formatTime(m.sentAt)}</Text>
          </View>
        )}
      />
      {error ? <Text style={styles.err}>{error}</Text> : null}
      <View style={[styles.bar, { paddingBottom: 8 + Math.min(insets.bottom, 8) }]}>
        <TextInput value={text} onChangeText={setText} placeholder="Nhập tin nhắn" placeholderTextColor={colors.textFaint} style={styles.input} multiline maxLength={1000} />
        <Pressable onPress={() => void send()} disabled={!text.trim() || sending} style={[styles.send, (!text.trim() || sending) && { opacity: 0.5 }]}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Gửi</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  banner: { backgroundColor: colors.redBg, color: colors.redText, padding: 10, fontSize: 13 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  bubble: { maxWidth: '80%', borderRadius: radius.md, padding: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.brand600 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  err: { color: colors.danger, paddingHorizontal: 12, fontSize: 13 },
  bar: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', padding: 8, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
  input: { flex: 1, maxHeight: 110, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8, color: colors.text, backgroundColor: colors.surfaceAlt },
  send: { backgroundColor: colors.brand600, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 11 },
})

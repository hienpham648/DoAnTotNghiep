import { Ionicons } from '@expo/vector-icons'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import DossierSharePanel from '../../components/DossierShare'
import { ErrorBox, Loading } from '../../components/ui'
import { chatApi } from '../../lib/api'
import { formatTime } from '../../lib/format'
import { colors } from '../../lib/theme'
import { refreshUnread } from '../../lib/unread'
import { useAuth } from '../../lib/useAuth'
import type { ChatMessage, Conversation } from '../../lib/types'

/** Cuộc trò chuyện với một nhà tuyển dụng. Hỏi lại máy chủ mỗi 4 giây để thấy tin mới. */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  // Mở cuộc trò chuyện là đã đọc: rời đi thì cập nhật dấu đỏ tin nhắn ở thanh tab
  useEffect(() => () => { void refreshUnread() }, [])
  const insets = useSafeAreaInsets()
  const { user } = useAuth()
  const [conv, setConv] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const lastId = useRef(0)

  const append = useCallback((incoming: ChatMessage[]) => {
    if (incoming.length === 0) return
    setMessages(prev => {
      const known = new Set(prev.map(m => m.id))
      const fresh = incoming.filter(m => !known.has(m.id))
      return fresh.length ? [...prev, ...fresh] : prev
    })
    lastId.current = Math.max(lastId.current, ...incoming.map(m => m.id))
  }, [])

  useEffect(() => {
    let alive = true
    lastId.current = 0
    setMessages([])
    setLoading(true)
    Promise.all([chatApi.conversation(id), chatApi.messages(id, 0)])
      .then(([c, list]) => {
        if (!alive) return
        setConv(c)
        append(list)
      })
      .catch(e => { if (alive) setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.') })
      .finally(() => { if (alive) setLoading(false) })
    const t = setInterval(() => {
      chatApi.messages(id, lastId.current).then(list => { if (alive) append(list) }).catch(() => undefined)
    }, 4_000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [id, append])

  async function send() {
    const content = text.trim()
    if (!content || sending) return
    setSending(true)
    setError('')
    try {
      append([await chatApi.send(id, content)])
      setText('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setSending(false)
    }
  }

  if (loading) return <Loading />
  if (!conv) return <ErrorBox message={error || 'Không tìm thấy cuộc trò chuyện.'} />

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={insets.top + 56}>
      <Stack.Screen options={{ title: conv.partnerName }} />
      {/* Có tin mới thì khung giấy tờ tải lại trạng thái */}
      <DossierSharePanel employer={user?.role === 'employer'} partnerId={conv.partnerId} conversationId={id}
        version={messages.length} onSent={() => { chatApi.messages(id, lastId.current).then(append).catch(() => undefined) }} />
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => String(m.id)}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={<Text style={styles.topic}>{conv.topic}</Text>}
        ListEmptyComponent={<Text style={styles.empty}>Chưa có tin nhắn. Hãy gửi lời chào đầu tiên.</Text>}
        contentContainerStyle={{ padding: 12, gap: 6 }}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.mine ? styles.mine : styles.theirs]}>
            <Text style={[styles.text, item.mine && { color: '#fff' }]}>{item.content}</Text>
            <Text style={[styles.time, item.mine && { color: '#e9d5ff' }]}>{formatTime(item.sentAt)}</Text>
          </View>
        )}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={[styles.inputBar, { paddingBottom: 10 + insets.bottom }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Nhập tin nhắn…"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
          maxLength={2000}
        />
        <Pressable onPress={() => void send()} disabled={!text.trim() || sending} style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]} accessibilityLabel="Gửi">
          <Ionicons name="send" size={20} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  topic: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginBottom: 8 },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 24 },
  bubble: { maxWidth: '80%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.brand600, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  text: { fontSize: 15, color: colors.text, lineHeight: 21 },
  time: { fontSize: 11, color: colors.textMuted, marginTop: 2, alignSelf: 'flex-end' },
  error: { color: colors.danger, fontSize: 13, paddingHorizontal: 16, paddingBottom: 4 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, maxHeight: 120, minHeight: 44, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, color: colors.text },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand600, alignItems: 'center', justifyContent: 'center' },
})

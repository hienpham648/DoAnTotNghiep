import { Ionicons } from '@expo/vector-icons'
import { Stack } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AssistantText from '../components/AssistantText'
import ServiceRating from '../components/ServiceRating'
import { Center, LoginPrompt } from '../components/ui'
import { assistantApi, errorMessage } from '../lib/api'
import { colors } from '../lib/theme'
import { useAuth } from '../lib/useAuth'

interface Msg {
  id: number
  from: 'user' | 'assistant'
  text: string
  failed?: boolean
}

const SUGGESTIONS = ['Tìm giúp mình việc phục vụ quán cà phê', 'Việc nào không cần CV?', 'Làm sao để ứng tuyển?']
const EMPLOYER_SUGGESTIONS = ['Viết giúp tôi tin tuyển nhân viên phục vụ ca tối', 'Phí đăng tin được tính thế nào?', 'Làm sao để tìm ứng viên phù hợp?']

/** Trợ lý AI: hỏi đáp về việc làm trên ViệcSV. Câu trả lời do máy chủ gọi AI, app chỉ gửi câu hỏi và hiện kết quả. */
export default function AssistantScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt title="Hãy đăng nhập để hỏi trợ lý AI" />
  if (user.role === 'admin') return <Center><Text style={{ color: colors.textMuted }}>Quản trị viên dùng trang web.</Text></Center>
  return <Chat employer={user.role === 'employer'} />
}

function Chat({ employer }: { employer: boolean }) {
  const insets = useSafeAreaInsets()
  const [messages, setMessages] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [available, setAvailable] = useState(true)
  const [remaining, setRemaining] = useState<number | null>(null)
  const listRef = useRef<FlatList<Msg>>(null)
  const nextId = useRef(1)

  useEffect(() => {
    assistantApi.status().then(s => { setAvailable(s.available); setRemaining(s.remaining) }).catch(() => undefined)
  }, [])

  async function ask(question: string) {
    const q = question.trim()
    if (!q || busy) return
    setText('')
    setBusy(true)
    setMessages(m => [...m, { id: nextId.current++, from: 'user', text: q }])
    try {
      const r = await assistantApi.chat(q)
      setRemaining(r.remaining)
      setMessages(m => [...m, { id: nextId.current++, from: 'assistant', text: r.reply }])
    } catch (e) {
      setMessages(m => [...m, { id: nextId.current++, from: 'assistant', text: errorMessage(e), failed: true }])
    } finally {
      setBusy(false)
    }
  }

  async function reset() {
    setMessages([])
    await assistantApi.reset().catch(() => undefined)
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={insets.top + 56}>
      <Stack.Screen
        options={{
          headerRight: () => messages.length > 0 ? (
            <Pressable onPress={() => void reset()} hitSlop={10} accessibilityLabel="Cuộc trò chuyện mới">
              <Ionicons name="create-outline" size={24} color="#fff" />
            </Pressable>
          ) : null,
        }}
      />
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => String(m.id)}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: 12, gap: 8, flexGrow: 1 }}
        ListEmptyComponent={
          <View style={styles.welcome}>
            <Ionicons name="sparkles" size={36} color={colors.brand600} />
            <Text style={styles.welcomeTitle}>Trợ lý ViệcSV</Text>
            <Text style={styles.welcomeText}>Hỏi mình về việc làm bán thời gian, cách ứng tuyển, hồ sơ của bạn.</Text>
            {available && (employer ? EMPLOYER_SUGGESTIONS : SUGGESTIONS).map(s => (
              <Pressable key={s} style={styles.suggestion} onPress={() => void ask(s)}><Text style={styles.suggestionText}>{s}</Text></Pressable>
            ))}
            {!available && <Text style={styles.warn}>Trợ lý đang tạm nghỉ hoặc đã hết lượt hôm nay. Vui lòng thử lại sau.</Text>}
          </View>
        }
        ListFooterComponent={busy ? <View style={[styles.bubble, styles.theirs, { flexDirection: 'row', gap: 8 }]}><ActivityIndicator color={colors.brand600} /><Text style={styles.text}>Đang trả lời…</Text></View> : undefined}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.from === 'user' ? styles.mine : styles.theirs]}>
            {item.from === 'assistant' && !item.failed
              ? <AssistantText text={item.text} style={styles.text} />
              : <Text style={[styles.text, item.from === 'user' && { color: '#fff' }, item.failed && { color: colors.danger }]}>{item.text}</Text>}
          </View>
        )}
      />
      {messages.some(m => m.from === 'assistant' && !m.failed) && <View style={{ paddingHorizontal: 12 }}><ServiceRating role={employer ? 'employer' : 'student'} service="assistant" title="Câu trả lời của trợ lý có hữu ích không?" /></View>}
      {remaining != null && <Text style={styles.remaining}>Còn {remaining} lượt hỏi hôm nay</Text>}
      <View style={[styles.inputBar, { paddingBottom: 10 + insets.bottom }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Nhập câu hỏi…"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
          maxLength={500}
          editable={available}
        />
        <Pressable onPress={() => void ask(text)} disabled={!text.trim() || busy || !available} style={[styles.sendBtn, (!text.trim() || busy || !available) && { opacity: 0.5 }]} accessibilityLabel="Gửi">
          <Ionicons name="send" size={20} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  welcome: { alignItems: 'center', gap: 10, paddingTop: 32, paddingHorizontal: 12 },
  welcomeTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  welcomeText: { color: colors.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: 8 },
  suggestion: { alignSelf: 'stretch', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14 },
  suggestionText: { color: colors.brand700, fontWeight: '600', fontSize: 14 },
  warn: { color: colors.warning, textAlign: 'center' },
  bubble: { maxWidth: '85%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.brand600, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  text: { fontSize: 15, color: colors.text, lineHeight: 22 },
  remaining: { textAlign: 'center', fontSize: 12, color: colors.textMuted, paddingBottom: 4 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, maxHeight: 120, minHeight: 44, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, color: colors.text },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand600, alignItems: 'center', justifyContent: 'center' },
})

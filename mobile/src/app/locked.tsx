import { Ionicons } from '@expo/vector-icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '../components/ui'
import { authApi, supportApi } from '../lib/api'
import { session } from '../lib/session'
import { formatTime } from '../lib/format'
import { colors } from '../lib/theme'
import type { SupportMessage } from '../lib/types'
import { useAuth } from '../lib/useAuth'

/**
 * Tài khoản bị khóa: chỉ nhắn tin giải trình với quản trị viên. Quản trị viên mở khóa thì app tự đưa về trang chính.
 * Hỏi lại máy chủ mỗi 4 giây để thấy tin mới và biết đã được mở khóa chưa.
 */
export default function LockedScreen() {
  const { user } = useAuth()
  const insets = useSafeAreaInsets()
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef<FlatList<SupportMessage>>(null)
  const lastId = useRef(0)

  const append = useCallback((incoming: SupportMessage[]) => {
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
    const tick = () => {
      supportApi.messages(lastId.current).then(list => { if (alive) append(list) }).catch(() => undefined)
      // Được mở khóa thì bỏ cờ khóa, app tự quay về trang chính
      authApi.me().then(u => {
        const s = session.get()
        if (alive && s && s.user.locked && !u.locked) session.set({ ...s, user: { ...s.user, locked: false, lockReason: null } })
      }).catch(() => undefined)
    }
    tick()
    const t = setInterval(tick, 4_000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [append])

  async function send() {
    const content = text.trim()
    if (!content || sending) return
    setSending(true)
    setError('')
    try {
      append([await supportApi.send(content)])
      setText('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setSending(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, paddingTop: insets.top }} behavior="padding">
      <View style={styles.banner}>
        <Ionicons name="lock-closed" size={22} color={colors.amberText} />
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>Tài khoản của bạn đang bị khóa</Text>
          {user?.lockReason ? <Text style={styles.bannerText}>Lý do: {user.lockReason}</Text> : null}
          <Text style={styles.bannerText}>Bạn chỉ nhắn tin được với quản trị viên để giải trình. Khi được mở khóa, app tự quay về trang chính.</Text>
        </View>
      </View>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => String(m.id)}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={{ padding: 12, gap: 6 }}
        ListEmptyComponent={<Text style={styles.empty}>Hãy nhắn tin giải trình cho quản trị viên.</Text>}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.mine ? styles.mine : styles.theirs]}>
            <Text style={[styles.text, item.mine && { color: '#fff' }]}>{item.content}</Text>
            <Text style={[styles.time, item.mine && { color: '#e9d5ff' }]}>{formatTime(item.sentAt)}</Text>
          </View>
        )}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={[styles.inputBar, { paddingBottom: 10 + insets.bottom }]}>
        <TextInput value={text} onChangeText={setText} placeholder="Nhập tin nhắn…" placeholderTextColor={colors.textMuted} style={styles.input} multiline maxLength={2000} />
        <Pressable onPress={() => void send()} disabled={!text.trim() || sending} style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]}>
          <Ionicons name="send" size={20} color="#fff" />
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 8 }}>
        <Button label="Đăng xuất" variant="outline" onPress={() => void authApi.logout()} />
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', gap: 10, backgroundColor: colors.amberBg, borderBottomWidth: 1, borderBottomColor: colors.amberBorder, padding: 14 },
  bannerTitle: { fontSize: 15, fontWeight: '800', color: colors.amberText },
  bannerText: { fontSize: 13, color: colors.amberText, lineHeight: 18, marginTop: 2 },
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

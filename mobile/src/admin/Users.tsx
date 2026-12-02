import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native'
import { Badge, Button, Chip, ErrorBox, Loading } from '../components/ui'
import { adminApi, errorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import { colors, radius } from '../lib/theme'
import type { AdminUserRow, Role } from '../lib/types'
import { router } from 'expo-router'
import ReasonModal from './ReasonModal'

const PAGE = 15
const list = (rows: AdminUserRow[] | null | undefined) => (Array.isArray(rows) ? rows.filter(Boolean) : [])
const ROLES: { key: Role | ''; label: string }[] = [
  { key: '', label: 'Tất cả' }, { key: 'student', label: 'Sinh viên' }, { key: 'employer', label: 'Nhà tuyển dụng' },
]
const STATUSES = [{ key: '', label: 'Mọi trạng thái' }, { key: 'active', label: 'Đang hoạt động' }, { key: 'locked', label: 'Đã khóa' }]
const ROLE_LABEL: Record<Role, string> = { student: 'Sinh viên', employer: 'Nhà tuyển dụng', admin: 'Quản trị viên' }

/** Quản lý người dùng: tìm theo tên hoặc email, khóa và mở khóa tài khoản, khóa tin nhắn. */
export default function AdminUsers() {
  const [role, setRole] = useState<Role | ''>('')
  const [status, setStatus] = useState('')
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  const [items, setItems] = useState<AdminUserRow[]>([])
  const [page, setPage] = useState(0)
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<number | null>(null)
  const [ask, setAsk] = useState<{ user: AdminUserRow; kind: 'lock' | 'chat' } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const rows = list(await adminApi.users(role || undefined, q, status, 1, PAGE))
      setItems(rows)
      setPage(1)
      setMore(rows.length === PAGE)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [role, q, status])

  useEffect(() => { void load() }, [load])

  async function loadMore() {
    if (!more || loadingMore || loading) return
    setLoadingMore(true)
    try {
      const rows = list(await adminApi.users(role || undefined, q, status, page + 1, PAGE))
      setItems(prev => [...prev, ...rows])
      setPage(page + 1)
      setMore(rows.length === PAGE)
    } catch {
      setMore(false)
    } finally {
      setLoadingMore(false)
    }
  }

  async function openSupport(u: AdminUserRow) {
    setBusy(u.id)
    try {
      const t = await adminApi.supportOpen(u.id)
      router.push(`/admin/support/${t.id}`)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  async function toggle(u: AdminUserRow, action: 'unlock' | 'chat-unlock') {
    setBusy(u.id)
    try {
      if (action === 'unlock') await adminApi.unlockUser(u.id)
      else await adminApi.unlockChat(u.id)
      await load()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.head}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => setQ(text.trim())}
          returnKeyType="search"
          placeholder="Tìm theo tên hoặc email"
          placeholderTextColor={colors.textFaint}
          style={styles.search}
        />
        <View style={styles.chips}>{ROLES.map(r => <Chip key={r.key} label={r.label} selected={role === r.key} onPress={() => setRole(r.key)} />)}</View>
        <View style={styles.chips}>{STATUSES.map(s => <Chip key={s.key} label={s.label} selected={status === s.key} onPress={() => setStatus(s.key)} />)}</View>
      </View>
      {loading ? <Loading /> : error && !items.length ? <ErrorBox message={error} onRetry={() => void load()} /> : (
        <FlatList
          data={items}
          keyExtractor={u => String(u.id)}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void load()} colors={[colors.brand600]} />}
          onEndReached={() => void loadMore()}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Text style={styles.empty}>Không tìm thấy người dùng nào.</Text>}
          ListHeaderComponent={error ? <ErrorBox message={error} /> : undefined}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.brand600} /> : undefined}
          renderItem={({ item: u }) => (
            <View style={styles.card}>
              <View style={styles.between}>
                <Text style={styles.name} numberOfLines={1}>{u.name}</Text>
                <Badge tone={u.status === 'locked' ? 'red' : u.status === 'unverified' ? 'amber' : 'green'}>
                  {u.status === 'locked' ? 'Đã khóa' : u.status === 'unverified' ? 'Chưa xác nhận email' : 'Hoạt động'}
                </Badge>
              </View>
              <Text style={styles.muted} numberOfLines={1}>{u.deleted ? 'Đã tự xóa tài khoản' : u.email}</Text>
              <Text style={styles.muted}>{ROLE_LABEL[u.role]} · tham gia {u.createdAt ? formatDate(u.createdAt) : ''}{u.chatLocked ? ' · bị khóa nhắn tin' : ''}</Text>
              {u.status === 'locked' && u.lockReason ? <Text style={styles.reason}>Lý do khóa: {u.lockReason}</Text> : null}
              {u.role !== 'admin' && !u.deleted && (
                <View style={styles.actions}>
                  {u.status === 'locked'
                    ? <Button label="Mở khóa" onPress={() => void toggle(u, 'unlock')} busy={busy === u.id} style={{ flex: 1 }} />
                    : <Button label="Khóa tài khoản" variant="danger" onPress={() => setAsk({ user: u, kind: 'lock' })} disabled={busy === u.id} style={{ flex: 1 }} />}
                  {u.chatLocked
                    ? <Button label="Mở nhắn tin" variant="outline" onPress={() => void toggle(u, 'chat-unlock')} disabled={busy === u.id} style={{ flex: 1 }} />
                    : <Button label="Khóa nhắn tin" variant="outline" onPress={() => setAsk({ user: u, kind: 'chat' })} disabled={busy === u.id} style={{ flex: 1 }} />}
                </View>
              )}
              {u.role !== 'admin' && !u.deleted && (
                <Button label="Nhắn tin hỗ trợ" variant="outline" icon="chatbubbles-outline" disabled={busy === u.id}
                  onPress={() => void openSupport(u)} />
              )}
            </View>
          )}
        />
      )}
      <ReasonModal
        visible={ask != null}
        title={ask?.kind === 'lock' ? 'Khóa tài khoản' : 'Khóa nhắn tin'}
        hint={ask ? `${ask.user.name}. Lý do được hiển thị cho người dùng.` : undefined}
        minLength={5}
        confirmLabel="Khóa"
        danger
        onClose={() => setAsk(null)}
        onConfirm={async reason => {
          const a = ask as NonNullable<typeof ask>
          if (a.kind === 'lock') await adminApi.lockUser(a.user.id, reason)
          else await adminApi.lockChat(a.user.id, reason)
          await load()
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  head: { padding: 12, gap: 8 },
  search: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9, color: colors.text, backgroundColor: colors.card },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 4 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontSize: 15, fontWeight: '800', color: colors.text, flexShrink: 1 },
  muted: { color: colors.textMuted, fontSize: 13 },
  reason: { color: colors.redText, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
})

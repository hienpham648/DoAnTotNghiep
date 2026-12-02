import { useState } from 'react'
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native'
import { AdminOnly } from '../../admin/Guard'
import ReasonModal from '../../admin/ReasonModal'
import { Badge, Button, Chip, ErrorBox, Loading } from '../../components/ui'
import { adminApi, errorMessage } from '../../lib/api'
import { colors, radius } from '../../lib/theme'
import { useApi } from '../../lib/useApi'

type Kind = 'category' | 'city'
interface Row { id: number; name: string; jobs: number; profiles?: number }

/** Danh mục ngành nghề và thành phố: thêm, đổi tên, xóa (chỉ xóa được mục chưa có tin hay hồ sơ nào dùng). */
export default function CategoriesScreen() {
  return <AdminOnly><Categories /></AdminOnly>
}

function Categories() {
  const [kind, setKind] = useState<Kind>('category')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [renaming, setRenaming] = useState<Row | null>(null)
  const list = useApi<Row[]>(() => (kind === 'category' ? adminApi.categories() : adminApi.cities()), [kind])

  async function add() {
    const v = name.trim()
    if (!v || busy) return
    setBusy(true)
    try {
      if (kind === 'category') await adminApi.createCategory(v)
      else await adminApi.createCity(v)
      setName('')
      await list.reload()
    } catch (e) {
      Alert.alert('Không thêm được', errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  function remove(r: Row) {
    Alert.alert('Xóa mục này?', `${r.name} sẽ bị xóa khỏi danh sách.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa', style: 'destructive', onPress: () => {
          const run = kind === 'category' ? adminApi.deleteCategory(r.id) : adminApi.deleteCity(r.id)
          run.then(() => list.reload()).catch(e => Alert.alert('Không xóa được', errorMessage(e)))
        },
      },
    ])
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.head}>
        <View style={styles.chips}>
          <Chip label="Ngành nghề" selected={kind === 'category'} onPress={() => setKind('category')} />
          <Chip label="Thành phố" selected={kind === 'city'} onPress={() => setKind('city')} />
        </View>
        <View style={styles.addRow}>
          <TextInput value={name} onChangeText={setName} placeholder={kind === 'category' ? 'Tên ngành nghề mới' : 'Tên thành phố mới'}
            placeholderTextColor={colors.textFaint} style={styles.input} maxLength={80} />
          <Button label="Thêm" onPress={() => void add()} busy={busy} disabled={!name.trim()} />
        </View>
      </View>
      {list.loading && !list.data ? <Loading /> : list.error || !list.data ? <ErrorBox message={list.error} onRetry={list.reload} /> : (
        <FlatList
          data={list.data}
          keyExtractor={r => String(r.id)}
          contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => void list.reload()} colors={[colors.brand600]} />}
          ListEmptyComponent={<Text style={styles.empty}>Chưa có mục nào.</Text>}
          renderItem={({ item: r }) => (
            <View style={styles.card}>
              <View style={styles.between}>
                <Text style={styles.name}>{r.name}</Text>
                <Badge tone="slate">{r.jobs} tin{r.profiles != null ? ` · ${r.profiles} hồ sơ` : ''}</Badge>
              </View>
              <View style={styles.actions}>
                <Button label="Đổi tên" variant="outline" onPress={() => setRenaming(r)} style={{ flex: 1 }} />
                <Button label="Xóa" variant="danger" onPress={() => remove(r)} style={{ flex: 1 }}
                  disabled={r.jobs > 0 || (r.profiles ?? 0) > 0} />
              </View>
            </View>
          )}
        />
      )}
      <ReasonModal
        visible={renaming != null}
        title="Đổi tên"
        hint={renaming ? `Tên hiện tại: ${renaming.name}` : undefined}
        minLength={2}
        confirmLabel="Lưu"
        onClose={() => setRenaming(null)}
        onConfirm={async v => {
          const r = renaming as Row
          if (kind === 'category') await adminApi.renameCategory(r.id, v)
          else await adminApi.renameCity(r.id, v)
          await list.reload()
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  head: { padding: 12, gap: 10 },
  chips: { flexDirection: 'row', gap: 8 },
  addRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9, color: colors.text, backgroundColor: colors.card },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },
  actions: { flexDirection: 'row', gap: 10 },
})

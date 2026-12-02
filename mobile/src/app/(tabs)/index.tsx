import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator, FlatList, Image, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native'
import JobCard from '../../components/JobCard'
import { Button, Chip, ErrorBox, ModalScreen, SelectField } from '../../components/ui'
import { publicApi, type JobQuery, errorMessage } from '../../lib/api'
import { formatSalary } from '../../lib/format'
import { EMPLOYMENT_TYPE_LABEL, SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import type { Job, Shift } from '../../lib/types'
import { useApi } from '../../lib/useApi'
import { useAuth } from '../../lib/useAuth'
import EmployerHome from '../../employer/Home'
import AdminHome from '../../admin/Home'

const PAGE_SIZE = 10

interface Filters {
  city: string | null
  category: string | null
  employmentType: string | null
  tier: string | null
  cv: 'any' | 'none' | 'required'
  shifts: Shift[]
  sort: 'new' | 'deadline'
}

const NO_FILTERS: Filters = { city: null, category: null, employmentType: null, tier: null, cv: 'any', shifts: [], sort: 'new' }

function countActive(f: Filters) {
  return [f.city, f.category, f.employmentType, f.tier, f.cv !== 'any', f.shifts.length > 0, f.sort !== 'new'].filter(Boolean).length
}

/** Trang chính: banner, danh mục, việc tuyển gấp, rồi danh sách việc làm có tìm kiếm và bộ lọc. */
/** Nhà tuyển dụng thấy Tổng quan, sinh viên và khách thấy danh sách việc làm. */
export default function IndexTab() {
  const { user } = useAuth()
  if (user?.role === 'admin') return <AdminHome />
  return user?.role === 'employer' ? <EmployerHome /> : <JobsScreen />
}

function JobsScreen() {
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const [items, setItems] = useState<Job[]>([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  // Mỗi lần tải có một số thứ tự: kết quả của lần tìm cũ (đã bị thay bằng bộ lọc mới) thì bỏ đi
  const seq = useRef(0)

  const categories = useApi(() => publicApi.categories(), [])
  const urgent = useApi(() => publicApi.jobsPage({ tier: 'urgent', sort: 'deadline', page: 1, size: 6 }), [])
  const featured = useApi(() => publicApi.jobsPage({ tier: 'featured', sort: 'new', page: 1, size: 6 }), [])
  const browsing = q === '' && countActive(filters) === 0

  // Chờ người dùng ngừng gõ rồi mới tìm, tránh gọi máy chủ mỗi lần bấm phím
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 400)
    return () => clearTimeout(t)
  }, [text])

  const load = useCallback(async (nextPage: number, reset: boolean) => {
    const id = ++seq.current
    setLoading(true)
    setError('')
    const query: JobQuery = {
      q, page: nextPage, size: PAGE_SIZE, city: filters.city ?? undefined, category: filters.category ?? undefined,
      employmentType: filters.employmentType ?? undefined, tier: filters.tier ?? undefined,
      cvRequired: filters.cv === 'none' ? false : filters.cv === 'required' ? true : undefined,
      shifts: filters.shifts, sort: filters.sort,
    }
    try {
      const res = await publicApi.jobsPage(query)
      if (id !== seq.current) return
      setItems(prev => (reset ? res.items : [...prev, ...res.items]))
      setPage(res.page)
      setTotalPages(res.totalPages)
      setTotal(res.total)
    } catch (e) {
      if (id === seq.current) setError(errorMessage(e))
    } finally {
      if (id === seq.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [q, filters])

  useEffect(() => {
    void load(1, true)
  }, [load])

  const active = countActive(filters)

  const header = (
    <View>
      {browsing && (
        <View style={styles.hero}>
          <Image source={require('../../../assets/icon.png')} style={styles.heroLogo} />
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Việc làm bán thời gian cho sinh viên</Text>
            <Text style={styles.heroSub}>Tìm việc phù hợp ngành học, lịch rảnh và gần chỗ bạn.</Text>
          </View>
        </View>
      )}

      <View style={styles.searchRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Tìm việc: phục vụ, gia sư, giao hàng…"
          placeholderTextColor={colors.textMuted}
          style={styles.search}
          returnKeyType="search"
          autoCorrect={false}
        />
        <Pressable style={[styles.filterBtn, active > 0 && { backgroundColor: colors.brand600 }]} onPress={() => setShowFilters(true)} accessibilityLabel="Bộ lọc">
          <Ionicons name="options-outline" size={22} color={active > 0 ? '#fff' : colors.brand700} />
          {active > 0 && <View style={styles.filterCount}><Text style={styles.filterCountText}>{active}</Text></View>}
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="Tuyển gấp" selected={filters.tier === 'urgent'} onPress={() => setFilters(f => ({ ...f, tier: f.tier === 'urgent' ? null : 'urgent' }))} />
        {(categories.data ?? []).filter(c => c.openJobs > 0).map(c => (
          <Chip key={c.id} label={c.name} selected={filters.category === c.name} onPress={() => setFilters(f => ({ ...f, category: f.category === c.name ? null : c.name }))} />
        ))}
        <Chip label="Tất cả" selected={!filters.category && !filters.tier} onPress={() => setFilters(f => ({ ...f, category: null, tier: null }))} />
      </ScrollView>

      {browsing && <TierRow tier="urgent" title="Việc tuyển gấp" jobs={urgent.data?.items ?? []} />}
      {browsing && <TierRow tier="featured" title="Việc nổi bật" jobs={featured.data?.items ?? []} />}

      <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
        {browsing ? 'Tất cả việc làm' : 'Kết quả'}{!error && items.length > 0 ? `  (${total})` : ''}
      </Text>
    </View>
  )

  return (
    <>
      <FlatList
        data={items}
        keyExtractor={j => String(j.id)}
        renderItem={({ item }) => <JobCard job={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          error ? <ErrorBox message={error} onRetry={() => void load(1, true)} />
            : loading ? undefined : <Text style={styles.empty}>Không có việc làm phù hợp. Thử đổi từ khóa hoặc bỏ bớt bộ lọc.</Text>
        }
        ListFooterComponent={loading && !refreshing ? <ActivityIndicator style={{ margin: 20 }} color={colors.brand600} /> : undefined}
        refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.brand600]} onRefresh={() => { setRefreshing(true); void load(1, true); void urgent.reload(); void featured.reload() }} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => { if (!loading && !error && page < totalPages) void load(page + 1, false) }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
      />
      {showFilters && <FilterSheet value={filters} onClose={() => setShowFilters(false)} onApply={f => { setFilters(f); setShowFilters(false) }} />}
    </>
  )
}

/** Bộ lọc nâng cao: khu vực, ngành nghề, hình thức, ca làm, yêu cầu CV, loại tin, cách sắp xếp. */
function FilterSheet({ value, onClose, onApply }: { value: Filters; onClose: () => void; onApply: (f: Filters) => void }) {
  const [f, setF] = useState<Filters>(value)
  const cities = useApi(() => publicApi.cities(), [])
  const categories = useApi(() => publicApi.categories(), [])
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF(cur => ({ ...cur, [k]: v }))

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ModalScreen>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Bộ lọc</Text>
          <Pressable onPress={onClose} hitSlop={12}><Ionicons name="close" size={26} color={colors.text} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 18 }}>
          <SelectField label="Khu vực" value={f.city} onChange={v => set('city', v)} placeholder="Tất cả" options={(cities.data ?? []).map(c => ({ value: c, label: c }))} />
          <SelectField label="Ngành nghề" value={f.category} onChange={v => set('category', v)} placeholder="Tất cả" options={(categories.data ?? []).map(c => ({ value: c.name, label: c.name }))} />

          <Group title="Hình thức làm việc">
            {Object.entries(EMPLOYMENT_TYPE_LABEL).map(([k, label]) => <Chip key={k} label={label} selected={f.employmentType === k} onPress={() => set('employmentType', k)} />)}
            <Chip label="Tất cả" selected={!f.employmentType} onPress={() => set('employmentType', null)} />
          </Group>

          <Group title="Ca làm việc">
            {SHIFTS.map(s => (
              <Chip key={s} label={SHIFT_LABEL[s]} selected={f.shifts.includes(s)}
                onPress={() => set('shifts', f.shifts.includes(s) ? f.shifts.filter(x => x !== s) : [...f.shifts, s])} />
            ))}
          </Group>

          <Group title="Yêu cầu CV">
            <Chip label="Không cần CV" selected={f.cv === 'none'} onPress={() => set('cv', 'none')} />
            <Chip label="Yêu cầu CV" selected={f.cv === 'required'} onPress={() => set('cv', 'required')} />
            <Chip label="Tất cả" selected={f.cv === 'any'} onPress={() => set('cv', 'any')} />
          </Group>

          <Group title="Loại tin">
            <Chip label="Tuyển gấp" selected={f.tier === 'urgent'} onPress={() => set('tier', 'urgent')} />
            <Chip label="Nổi bật" selected={f.tier === 'featured'} onPress={() => set('tier', 'featured')} />
            <Chip label="Tất cả" selected={!f.tier} onPress={() => set('tier', null)} />
          </Group>

          <Group title="Sắp xếp">
            <Chip label="Mới đăng nhất" selected={f.sort === 'new'} onPress={() => set('sort', 'new')} />
            <Chip label="Sắp hết hạn" selected={f.sort === 'deadline'} onPress={() => set('sort', 'deadline')} />
          </Group>
        </ScrollView>
        <View style={styles.modalFooter}>
          <Button label="Xóa bộ lọc" variant="outline" style={{ flex: 1 }} onPress={() => setF(NO_FILTERS)} />
          <Button label="Áp dụng" style={{ flex: 1 }} onPress={() => onApply(f)} />
        </View>
      </ModalScreen>
    </Modal>
  )
}

/** Một dải thẻ nhỏ cuộn ngang cho tin trả phí: tuyển gấp nền đỏ nhạt, nổi bật nền vàng nhạt (giống web). */
function TierRow({ tier, title, jobs }: { tier: 'urgent' | 'featured'; title: string; jobs: Job[] }) {
  if (jobs.length === 0) return null
  const urgent = tier === 'urgent'
  const tone = urgent
    ? { bg: colors.redBg, border: colors.redBorder, badgeBg: colors.redChip, badgeFg: colors.redText, label: 'Tuyển gấp' }
    : { bg: colors.amberBg, border: colors.amberBorder, badgeBg: colors.amberChip, badgeFg: colors.amberText, label: 'Nổi bật' }
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
        {jobs.map(j => (
          <Pressable key={j.id} style={[styles.mini, { backgroundColor: tone.bg, borderColor: tone.border }]} onPress={() => router.push(`/jobs/${j.id}`)}>
            <Text style={[styles.miniBadge, { backgroundColor: tone.badgeBg, color: tone.badgeFg }]}>{tone.label}</Text>
            <Text style={styles.miniTitle} numberOfLines={2}>{j.title}</Text>
            <Text style={styles.miniCompany} numberOfLines={1}>{j.companyName}</Text>
            <Text style={styles.miniSalary}>{formatSalary(j)}</Text>
            <Text style={styles.miniCity}>{j.city}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.brand600, margin: 16, marginBottom: 4, padding: 16, borderRadius: 16 },
  heroLogo: { width: 56, height: 56, borderRadius: 14 },
  heroTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  heroSub: { color: '#e9d5ff', fontSize: 13, marginTop: 2, lineHeight: 18 },
  searchRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  search: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 14, height: 46, fontSize: 15, color: colors.text },
  filterBtn: { width: 46, height: 46, borderRadius: radius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  filterCount: { position: 'absolute', top: -6, right: -6, backgroundColor: colors.danger, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  filterCountText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  chips: { gap: 8, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.text, paddingHorizontal: 16, marginBottom: 10 },
  mini: { width: 240, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 3 },
  miniBadge: { alignSelf: 'flex-start', backgroundColor: colors.amberChip, color: colors.amberText, fontSize: 11, fontWeight: '700', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  miniTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 4, minHeight: 40 },
  miniCompany: { fontSize: 13, color: colors.textMuted },
  miniSalary: { fontSize: 14, fontWeight: '700', color: colors.brand700, marginTop: 2 },
  miniCity: { fontSize: 12, color: colors.textMuted },
  empty: { textAlign: 'center', color: colors.textMuted, padding: 32, lineHeight: 20 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  modalFooter: { flexDirection: 'row', gap: 10, padding: 16, borderTopWidth: 1, borderTopColor: colors.border },
  groupTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
})

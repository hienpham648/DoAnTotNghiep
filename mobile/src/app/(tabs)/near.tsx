import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native'
import JobCard from '../../components/JobCard'
import ServiceRating from '../../components/ServiceRating'
import MapWebView from '../../components/MapWebView'
import { Badge, Button, Center, Chip, ErrorBox, Loading, LoginPrompt, Notice } from '../../components/ui'
import { studentApi, errorMessage } from '../../lib/api'
import { formatDistance } from '../../lib/format'
import { getCurrentPosition, hasLocationPermission, roundCoord, type LatLng } from '../../lib/geo'
import { SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { colors } from '../../lib/theme'
import type { Recommendation, Shift } from '../../lib/types'
import { useApi } from '../../lib/useApi'
import { useAuth } from '../../lib/useAuth'
import EmployerJobs from '../../employer/Jobs'
import AdminJobs from '../../admin/Jobs'

const RADII = [0.5, 1, 2, 5, 10, 20]

function radiusLabel(r: number) {
  return r < 1 ? `${r * 1000} m` : `${r} km`
}

/**
 * Việc làm phù hợp quanh bạn: gộp gợi ý việc làm thông minh với tìm việc theo vị trí.
 * Điểm phù hợp = ngành (50) + khoảng cách (30) + ca làm (20). Chưa chọn vị trí thì gợi ý theo thành phố trong hồ sơ.
 */
/** Nhà tuyển dụng thấy Tin tuyển dụng của mình, sinh viên và khách thấy việc làm quanh bạn. */
export default function NearTab() {
  const { user } = useAuth()
  if (user?.role === 'admin') return <AdminJobs />
  return user?.role === 'employer' ? <EmployerJobs /> : <NearScreen />
}

function NearScreen() {
  const { user } = useAuth()
  if (!user) return <LoginPrompt title="Hãy đăng nhập để xem việc làm phù hợp quanh bạn" />
  if (user.role !== 'student') return <Center><Text style={{ color: colors.textMuted }}>Chức năng này dành cho tài khoản sinh viên.</Text></Center>
  return <Near />
}

type Row = { type: 'title'; text: string } | { type: 'rec'; rec: Recommendation }

function Near() {
  const [pos, setPos] = useState<LatLng | null>(null)
  const [radius, setRadius] = useState(5)
  const [sort, setSort] = useState<'fit' | 'near'>('fit')
  const [picking, setPicking] = useState(false)
  const [pickValue, setPickValue] = useState<LatLng | null>(null)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [hidden, setHidden] = useState<number[]>([])
  const [undo, setUndo] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [focus, setFocus] = useState<LatLng | null>(null)
  const [scrollOn, setScrollOn] = useState(true)
  const [showPrefs, setShowPrefs] = useState(false)
  const [prefShifts, setPrefShifts] = useState<Shift[]>([])
  const [prefBusy, setPrefBusy] = useState(false)
  const listRef = useRef<FlatList<Row>>(null)

  const data = useApi(
    () => studentApi.recommendations(pos ? 100 : 30, pos ? { lat: pos.lat, lng: pos.lng, radiusKm: radius } : undefined),
    [pos?.lat, pos?.lng, radius],
  )

  async function locateMe() {
    setLocError('')
    setLocating(true)
    try {
      const p = await getCurrentPosition()
      setPos({ lat: roundCoord(p.lat), lng: roundCoord(p.lng) })
      setPicking(false)
      setFocus(null)
    } catch (e) {
      setLocError(errorMessage(e, 'Không lấy được vị trí.'))
    } finally {
      setLocating(false)
    }
  }

  // Đã cấp quyền vị trí từ trước thì tự lấy luôn, chưa cấp thì chờ người dùng bấm nút
  useEffect(() => {
    void hasLocationPermission().then(ok => { if (ok) void locateMe() }).catch(() => undefined)
  }, [])

  const all = useMemo(() => (data.data?.items ?? []).filter(r => !hidden.includes(r.job.id)), [data.data, hidden])
  const { located, unlocated } = useMemo(() => {
    const withPin = all.filter(r => r.job.distanceKm != null)
    const sorted = [...withPin].sort(sort === 'near'
      ? (a, b) => a.job.distanceKm! - b.job.distanceKm! || b.score - a.score
      : (a, b) => b.score - a.score || a.job.distanceKm! - b.job.distanceKm!)
    return { located: sorted, unlocated: all.filter(r => r.job.distanceKm == null) }
  }, [all, sort])
  const scores = useMemo(() => Object.fromEntries(located.map(r => [r.job.id, r.score])), [located])
  const mapJobs = useMemo(() => located.map(r => r.job), [located])

  const rows: Row[] = useMemo(() => {
    if (!pos) return all.map(rec => ({ type: 'rec', rec }) as Row)
    const out: Row[] = located.map(rec => ({ type: 'rec', rec }))
    if (unlocated.length) {
      out.push({ type: 'title', text: 'Tin chưa ghim vị trí, cùng thành phố với bạn' })
      unlocated.forEach(rec => out.push({ type: 'rec', rec }))
    }
    return out
  }, [pos, all, located, unlocated])

  async function dismiss(jobId: number) {
    setHidden(h => [...h, jobId])
    setUndo(jobId)
    await studentApi.dismiss(jobId).catch(() => setHidden(h => h.filter(x => x !== jobId)))
  }

  async function undoDismiss() {
    if (undo == null) return
    const id = undo
    setUndo(null)
    await studentApi.undoDismiss(id).catch(() => undefined)
    setHidden(h => h.filter(x => x !== id))
  }

  async function savePrefs() {
    setPrefBusy(true)
    try {
      await studentApi.saveJobPrefs({ shifts: prefShifts })
      setShowPrefs(false)
      void data.reload()
    } catch {
      // Lỗi mạng thì giữ hộp mở để thử lại
    } finally {
      setPrefBusy(false)
    }
  }

  function showOnMap(r: Recommendation) {
    setSelectedId(r.job.id)
    if (r.job.latitude != null && r.job.longitude != null) setFocus({ lat: r.job.latitude, lng: r.job.longitude })
    listRef.current?.scrollToOffset({ offset: 0, animated: true })
  }

  const missing = data.data?.missing ?? []
  const profileMissing = (!pos && missing.includes('city')) || missing.includes('major')

  const header = (
    <View style={styles.header}>
      <Text style={styles.intro}>
        {pos
          ? `Đang tìm trong bán kính ${radiusLabel(radius)} quanh vị trí đã chọn${data.loading ? '' : `, có ${all.length} việc làm`}.`
          : 'Chọn vị trí để xem việc phù hợp với bạn trong bán kính gần đó.'}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {RADII.map(r => <Chip key={r} label={radiusLabel(r)} selected={radius === r} onPress={() => setRadius(r)} />)}
      </ScrollView>

      <View style={styles.buttons}>
        <Button label={locating ? 'Đang lấy vị trí…' : 'Vị trí hiện tại'} icon="locate-outline" busy={locating} style={{ flex: 1 }} onPress={() => void locateMe()} />
        <Button label={picking ? 'Đóng bản đồ' : 'Chọn trên bản đồ'} icon="map-outline" variant="outline" style={{ flex: 1 }}
          onPress={() => { setPicking(p => !p); setPickValue(null) }} />
      </View>
      {pos && !picking && <Button label="Bỏ vị trí" icon="close" variant="outline" onPress={() => { setPos(null); setFocus(null); setSelectedId(null) }} />}
      {locError ? <Text style={styles.error}>{locError}</Text> : null}

      {(pos || picking) && (
        <View
          onTouchStart={() => setScrollOn(false)}
          onTouchEnd={() => setScrollOn(true)}
          onTouchCancel={() => setScrollOn(true)}
        >
          <MapWebView
            center={pos}
            radiusKm={radius}
            jobs={mapJobs}
            scores={scores}
            selectedId={selectedId}
            picking={picking}
            focus={focus}
            height={340}
            onPick={setPickValue}
            onOpenJob={id => router.push(`/jobs/${id}`)}
          />
        </View>
      )}
      {picking && (
        <Button label="Tìm việc quanh điểm này" icon="search-outline" disabled={!pickValue}
          onPress={() => { if (pickValue) { setPos({ lat: roundCoord(pickValue.lat), lng: roundCoord(pickValue.lng) }); setPicking(false) } }} />
      )}
      {pos && !picking && (
        <View style={styles.legend}>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: colors.success }]} /><Text style={styles.legendText}>Từ 70%</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: colors.warning }]} /><Text style={styles.legendText}>Từ 50%</Text></View>
          <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#64748b' }]} /><Text style={styles.legendText}>Dưới 50%</Text></View>
        </View>
      )}

      <View style={styles.toolbar}>
        <Chip label="Tùy chỉnh ca làm" selected={showPrefs} onPress={() => { setPrefShifts(data.data?.prefs.shifts ?? []); setShowPrefs(s => !s) }} />
        {pos && all.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="Phù hợp nhất" selected={sort === 'fit'} onPress={() => setSort('fit')} />
            <Chip label="Gần nhất" selected={sort === 'near'} onPress={() => setSort('near')} />
          </View>
        )}
      </View>
      {showPrefs && (
        <View style={styles.prefs}>
          <Text style={styles.prefsTitle}>Ca muốn làm</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SHIFTS.map(s => (
              <Chip key={s} label={`Ca ${SHIFT_LABEL[s].toLowerCase()}`} selected={prefShifts.includes(s)}
                onPress={() => setPrefShifts(list => (list.includes(s) ? list.filter(x => x !== s) : [...list, s]))} />
            ))}
          </View>
          <Button label="Lưu và gợi ý lại" busy={prefBusy} onPress={() => void savePrefs()} />
        </View>
      )}

      {data.data && (data.data.cold || profileMissing) && (
        <Notice>
          {data.data.cold ? 'Chưa đủ thông tin về bạn nên đang gợi ý các việc được nhiều sinh viên xem. ' : 'Gợi ý sẽ chính xác hơn nếu bạn '}
          điền {pos ? 'ngành học, kỹ năng' : 'thành phố, ngành học, kỹ năng'} trong Hồ sơ (mục Tài khoản).
        </Notice>
      )}
      {undo != null && (
        <View style={styles.undo}>
          <Text style={{ flex: 1, color: colors.text, fontSize: 13 }}>Đã ẩn tin này, việc cùng ngành sẽ được gợi ý ít hơn.</Text>
          <Text style={styles.undoLink} onPress={() => void undoDismiss()}>Hoàn tác</Text>
        </View>
      )}
    </View>
  )

  return (
    <FlatList
      ref={listRef}
      data={rows}
      scrollEnabled={scrollOn}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(r, i) => (r.type === 'rec' ? `r${r.rec.job.id}` : `t${i}`)}
      ListHeaderComponent={header}
      ListEmptyComponent={
        data.loading && !data.data ? <Loading />
          : data.error ? <ErrorBox message={data.error} onRetry={data.reload} />
            : (
              <View style={{ padding: 24, alignItems: 'center', gap: 10 }}>
                <Ionicons name="search-outline" size={36} color={colors.textMuted} />
                <Text style={{ fontWeight: '700', color: colors.text, fontSize: 16, textAlign: 'center' }}>
                  {pos ? `Chưa có việc phù hợp trong ${radiusLabel(radius)}` : 'Chưa có việc làm phù hợp'}
                </Text>
                <Text style={{ color: colors.textMuted, textAlign: 'center' }}>Thử mở rộng bán kính, đổi vị trí hoặc xem tất cả việc làm.</Text>
                {pos && radius < 10 && <Button label="Thử mở rộng ra 10 km" variant="outline" onPress={() => setRadius(10)} />}
              </View>
            )
      }
      renderItem={({ item }) => {
        if (item.type === 'title') return <Text style={styles.sectionTitle}>{item.text}</Text>
        const r = item.rec
        const d = r.job.distanceKm
        return (
          <JobCard
            job={r.job}
            onOpen={() => void studentApi.recommendationClick(r.job.id).catch(() => undefined)}
            footer={
              <View style={{ gap: 8 }}>
                <View style={styles.footerTop}>
                  <Badge tone={r.score >= 75 ? 'green' : r.score >= 50 ? 'brand' : 'slate'}>Phù hợp {r.score}%</Badge>
                  {d != null && <Text style={styles.distance}>Cách {formatDistance(d)}</Text>}
                </View>
                {r.reasons.length > 0 && <Text style={styles.reasons}>{r.reasons.join(' · ')}</Text>}
                <View style={styles.footerBtns}>
                  {pos && d != null && <Text style={styles.link} onPress={() => showOnMap(r)}>Xem trên bản đồ</Text>}
                  <Text style={[styles.link, { color: colors.textMuted }]} onPress={() => void dismiss(r.job.id)}>Không quan tâm</Text>
                </View>
              </View>
            }
          />
        )
      }}
      ListFooterComponent={rows.length > 0 ? <View style={{ paddingHorizontal: 16, paddingTop: 8 }}><ServiceRating service="recommendation" title="Gợi ý việc làm có phù hợp với bạn không?" /></View> : undefined}
      contentContainerStyle={{ paddingBottom: 24 }}
    />
  )
}

const styles = StyleSheet.create({
  header: { padding: 16, gap: 12 },
  intro: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  buttons: { flexDirection: 'row', gap: 10 },
  error: { color: colors.danger, fontSize: 13 },
  legend: { flexDirection: 'row', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: colors.textMuted },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  prefs: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 12 },
  prefsTitle: { fontWeight: '700', color: colors.text, fontSize: 15 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.chip, borderRadius: 10, padding: 10 },
  undoLink: { color: colors.brand700, fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginHorizontal: 16, marginTop: 8, marginBottom: 10 },
  footerTop: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  distance: { fontSize: 13, fontWeight: '700', color: colors.text },
  reasons: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  footerBtns: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { fontSize: 13, fontWeight: '700', color: colors.brand700 },
})

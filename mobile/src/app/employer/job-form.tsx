import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import AuthImage from '../../components/AuthImage'
import MapWebView from '../../components/MapWebView'
import { usePicker, type Picked } from '../../components/PickerSheet'
import { Button, Chip, ErrorBox, Field, Loading, Notice, SelectField, Section } from '../../components/ui'
import { EmployerOnly } from '../../employer/Guard'
import { employerApi, publicApi } from '../../lib/api'
import { daysLeft, estimateWeekly, formatBytes, formatMoney, formatWeekly, isoToVn, vnToIso } from '../../lib/format'
import { findAddress, getCurrentPosition, roundCoord, type LatLng, type Place } from '../../lib/geo'
import { JOB_STATUS, JOB_TIER, SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { colors, radius } from '../../lib/theme'
import type { EmploymentType, FeeRules, JobEdit, JobTier, Pricing, SalaryUnit, Shift } from '../../lib/types'
import { useApi } from '../../lib/useApi'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')

/** Ngày mai theo giờ máy (hạn nộp phải sau hôm nay). */
function tomorrow() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Số ngày tin hiển thị nếu thanh toán hôm nay: hôm nay tới hết hạn nộp (tính cả hai ngày), từ 1 tới maxDays. */
function displayDays(deadline: string, maxDays: number) {
  if (!deadline) return 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Math.round((new Date(`${deadline}T00:00:00`).getTime() - today.getTime()) / 86_400_000) + 1
  return Math.max(1, Math.min(maxDays, days))
}

/** Phí ảnh: cộng từng ảnh, mỗi ảnh số đơn vị 100 KB làm tròn lên (ít nhất 1). Không có ảnh thì 0. */
function imageFee(sizes: number[], rules: FeeRules) {
  return sizes.reduce((sum, b) => sum + Math.max(1, Math.ceil(b / rules.imageUnitBytes)), 0) * rules.imagePrice
}

/** Đăng tin mới (không có id) hoặc sửa tin (id trên đường dẫn). Doanh nghiệp được xác minh mới đăng tin được. */
export default function JobFormScreen() {
  return <EmployerOnly><Gate /></EmployerOnly>
}

function Gate() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const profile = useApi(() => employerApi.profile(), [])
  if (profile.loading) return <Loading />
  if (profile.error || !profile.data) return <ErrorBox message={profile.error} onRetry={profile.reload} />
  if (profile.data.verificationStatus !== 'verified') {
    const rejected = profile.data.verificationStatus === 'rejected'
    return (
      <View style={{ padding: 16, gap: 12 }}>
        <Notice>
          {rejected ? `Hồ sơ doanh nghiệp chưa được xác minh (lý do: ${profile.data.rejectReason ?? 'không rõ'}). ` : 'Doanh nghiệp đang chờ quản trị viên xác minh. '}
          Doanh nghiệp cần được xác minh trước khi đăng tin tuyển dụng.
        </Notice>
        <Text style={styles.muted}>
          Hãy điền đầy đủ thông tin trong Hồ sơ doanh nghiệp (mã số thuế, địa chỉ, người phụ trách, số điện thoại){rejected ? ' rồi lưu lại để gửi xét lại.' : ' để được xác minh nhanh hơn.'} Cần hỏi thêm thì gửi ở mục Góp ý.
        </Text>
        <Button label="Cập nhật hồ sơ doanh nghiệp" onPress={() => router.replace('/employer/company')} />
        <Button label="Gửi góp ý" variant="outline" onPress={() => router.replace('/employer/feedback')} />
      </View>
    )
  }
  return id ? <EditJob id={id} /> : <JobForm />
}

function EditJob({ id }: { id: string }) {
  const job = useApi(() => employerApi.job(id), [id])
  if (job.loading) return <Loading />
  if (job.error || !job.data) return <ErrorBox message={job.error} onRetry={job.reload} />
  // Chỉ sửa được tin chưa đăng: tin đã đóng, đang hiển thị hoặc đã tính phí thì máy chủ không cho lưu
  const { status } = job.data.job
  if (status === 'closed' || status === 'approved' || job.data.feeLocked) {
    return (
      <View style={{ padding: 16 }}>
        <Notice>{status === 'closed' ? 'Tin đã đóng không sửa được. Bạn có thể đăng tin mới.'
          : 'Tin đã đăng nên không sửa được nữa. Muốn đổi nội dung, hãy đóng tin và đăng tin mới.'}</Notice>
      </View>
    )
  }
  return <JobForm key={id} initial={job.data} />
}

const DAYS = [1, 2, 3, 4, 5, 6, 7]

function JobForm({ initial }: { initial?: JobEdit }) {
  const old = initial?.job
  const feeLocked = initial?.feeLocked ?? false
  const categories = useApi(() => publicApi.categories(), [])
  const cities = useApi(() => publicApi.cities(), [])
  const pricing = useApi(() => employerApi.pricing(), [])
  const { pick, sheet } = usePicker()

  const [title, setTitle] = useState(old?.title ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(old?.categoryId != null ? String(old.categoryId) : null)
  const [employmentType, setEmploymentType] = useState<EmploymentType>(old?.employmentType ?? 'part_time')
  const [cvRequired, setCvRequired] = useState(old?.cvRequired ?? false)
  const [slots, setSlots] = useState(String(old?.slots ?? 1))
  const [city, setCity] = useState<string | null>(old?.city ?? null)
  const [address, setAddress] = useState(old?.address ?? '')
  const [position, setPosition] = useState<LatLng | null>(old?.latitude != null && old.longitude != null ? { lat: old.latitude, lng: old.longitude } : null)
  const [focus, setFocus] = useState<LatLng | null>(null)
  const [scrollOn, setScrollOn] = useState(true)
  const [places, setPlaces] = useState<Place[]>([])
  const [placeMsg, setPlaceMsg] = useState('')
  const [searching, setSearching] = useState(false)
  const [salaryMin, setSalaryMin] = useState(old ? String(old.salaryMin) : '')
  const [salaryMax, setSalaryMax] = useState(old ? String(old.salaryMax) : '')
  const [unit, setUnit] = useState<SalaryUnit>(old?.salaryUnit ?? 'hour')
  const [shifts, setShifts] = useState<Shift[]>(old?.shifts ?? [])
  const [hours, setHours] = useState(old?.hoursPerShift != null ? String(old.hoursPerShift) : '')
  const [daysMin, setDaysMin] = useState(old?.daysMin ?? 3)
  const [daysMax, setDaysMax] = useState(old?.daysMax ?? 5)
  const [deadline, setDeadline] = useState(old?.deadline ? isoToVn(old.deadline) : '')
  const [majors, setMajors] = useState(initial?.targetMajors ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [requirements, setRequirements] = useState(initial?.requirements ?? '')
  const [benefits, setBenefits] = useState(initial?.benefits ?? '')
  const [tier, setTier] = useState<JobTier>(old?.tier ?? 'standard')
  const [removed, setRemoved] = useState<number[]>([])
  const [newImages, setNewImages] = useState<Picked[]>([])
  const [imageError, setImageError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const deadlineIso = vnToIso(deadline) ?? ''
  const weekly = estimateWeekly(Number(salaryMin), Number(salaryMax), unit, hours ? Number(hours) : null, daysMin, daysMax)
  const existingSizes = initial?.imageSizes ?? []
  const keptIdx = existingSizes.map((_, i) => i).filter(i => !removed.includes(i))
  const imageSizes = [...keptIdx.map(i => existingSizes[i]), ...newImages.map(f => f.size ?? 0)]
  const imageCount = keptIdx.length + newImages.length
  const imageBytes = imageSizes.reduce((a, b) => a + b, 0)

  // manual: người dùng đã tự chọn vị trí thì không tự ghim đè. autoPinned: ghim hiện tại do tự tìm
  const manual = useRef(false)
  const autoPinned = useRef(false)
  const seq = useRef(0)
  // Đang sửa tin đã có ghim mà chưa đổi địa chỉ thì giữ nguyên ghim cũ
  const initialAddress = useRef(position ? `${address.trim()}|${city}` : '')

  async function locate() {
    const n = ++seq.current
    setSearching(true)
    setPlaceMsg('')
    try {
      const found = await findAddress(address, city ?? '')
      if (n !== seq.current || manual.current) return
      if (found.best) {
        setPosition({ lat: roundCoord(found.best.position.lat), lng: roundCoord(found.best.position.lng) })
        setFocus(found.best.position)
        autoPinned.current = true
        setPlaceMsg(found.exact ? 'Đã ghim theo địa chỉ.' : 'Đã ghim gần địa chỉ, chạm lên bản đồ nếu chưa đúng chỗ.')
      } else {
        if (autoPinned.current) { setPosition(null); setFocus(null) }
        autoPinned.current = false
        // Không ghim được thì vẫn đưa bản đồ về đúng khu vực để người dùng chạm chọn
        if (found.around) setFocus(found.around)
        setPlaceMsg('Chưa tìm thấy địa chỉ này. Chọn một gợi ý bên dưới hoặc chạm lên bản đồ.')
      }
      setPlaces(found.others)
    } catch (e) {
      if (n === seq.current) setPlaceMsg(msg(e))
    } finally {
      if (n === seq.current) setSearching(false)
    }
  }

  // Ngừng gõ địa chỉ khoảng một giây thì tự tìm và ghim
  useEffect(() => {
    const key = `${address.trim()}|${city}`
    if (key === initialAddress.current) return
    // Địa chỉ vừa đổi: gợi ý của địa chỉ cũ không còn đúng
    seq.current++
    setSearching(false)
    setPlaces([])
    setPlaceMsg('')
    if (address.trim().length < 4 || !city) {
      if (autoPinned.current) { autoPinned.current = false; setPosition(null); setFocus(null) }
      return
    }
    if (manual.current) return
    const t = setTimeout(() => { initialAddress.current = ''; void locate() }, 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, city])

  function search() {
    if (!address.trim() || !city) return setPlaceMsg('Hãy chọn thành phố và nhập địa chỉ làm việc ở trên.')
    manual.current = false
    void locate()
  }

  /** Người dùng tự chọn vị trí (chạm bản đồ, chọn gợi ý, vị trí của tôi, bỏ ghim). */
  function chooseManually() {
    manual.current = true
    autoPinned.current = false
    seq.current++
    setSearching(false)
    setPlaceMsg('')
  }

  async function useMyLocation() {
    chooseManually()
    try {
      const p = await getCurrentPosition()
      setPosition({ lat: roundCoord(p.lat), lng: roundCoord(p.lng) })
      setFocus({ lat: p.lat, lng: p.lng })
    } catch (e) {
      setPlaceMsg(msg(e))
    }
  }

  async function addImage() {
    if (!pricing.data) return
    setImageError('')
    try {
      const f = await pick(false)
      if (!f) return
      if (imageCount >= pricing.data.rules.maxImages) return setImageError(`Mỗi tin có tối đa ${pricing.data.rules.maxImages} ảnh.`)
      if (f.size != null && f.size > pricing.data.rules.maxImageBytes) return setImageError(`Ảnh lớn hơn ${pricing.data.rules.maxImageBytes / 1024 / 1024} MB.`)
      setNewImages(list => [...list, f])
    } catch (e) {
      setImageError(msg(e))
    }
  }

  async function submit() {
    const sMin = Number(salaryMin)
    const sMax = Number(salaryMax)
    if (!title.trim()) return setError('Vui lòng nhập vị trí tuyển dụng.')
    if (!categoryId) return setError('Vui lòng chọn ngành nghề.')
    if (!city) return setError('Vui lòng chọn thành phố.')
    if (!address.trim()) return setError('Vui lòng nhập địa chỉ làm việc.')
    if (!(sMin >= 1000) || !(sMax >= 1000)) return setError('Vui lòng nhập mức lương (từ 1.000 đồng).')
    if (sMax < sMin) return setError('Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu.')
    if (shifts.length === 0) return setError('Chọn ít nhất một ca làm việc.')
    if (unit === 'hour' && !hours) return setError('Vui lòng nhập số giờ mỗi ca.')
    if (daysMin > daysMax) return setError('Số buổi mỗi tuần: số đầu không được lớn hơn số sau.')
    if (!deadlineIso) return setError('Hạn nộp hồ sơ nhập dạng ngày/tháng/năm, ví dụ 30/12/2026.')
    if (!feeLocked && deadlineIso < tomorrow()) return setError('Hạn nộp hồ sơ phải sau hôm nay.')
    if (!description.trim()) return setError('Vui lòng nhập mô tả công việc.')
    const n = Number(slots)
    if (!(n >= 1 && n <= 500)) return setError('Số lượng cần tuyển từ 1 đến 500.')
    setError('')
    setSaving(true)
    try {
      const body = {
        title: title.trim(), categoryId: Number(categoryId), city, address: address.trim(),
        latitude: position?.lat ?? null, longitude: position?.lng ?? null,
        salaryMin: sMin, salaryMax: sMax, salaryUnit: unit,
        hoursPerShift: unit === 'hour' && hours ? Number(hours) : null,
        daysMin, daysMax, employmentType, tier, cvRequired, shifts, slots: n, deadline: deadlineIso,
        description: description.trim(), requirements, benefits, targetMajors: majors.trim() || null,
      }
      const saved = old ? await employerApi.updateJob(old.id, body) : await employerApi.createJob(body)
      // Ảnh đổi sau khi lưu tin (lúc này tin đang chờ duyệt): bỏ ảnh đánh dấu xóa từ sau ra trước, rồi tải ảnh mới
      if (!feeLocked) {
        for (const i of [...removed].sort((a, b) => b - a)) await employerApi.removeJobImage(saved.id, i)
        if (newImages.length > 0) await employerApi.addJobImages(saved.id, newImages)
      }
      Alert.alert(old ? 'Đã lưu thay đổi' : 'Đã gửi tin tuyển dụng',
        old ? 'Tin đang chờ quản trị viên duyệt lại.'
          : 'Khi quản trị viên duyệt xong, bạn sẽ nhận thông báo để thanh toán phí đăng tin (tin miễn phí thì hiển thị ngay).')
      router.back()
    } catch (e) {
      setError(msg(e))
      setSaving(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled" scrollEnabled={scrollOn}>
        <Text style={styles.muted}>
          {old ? `Tin đang ở trạng thái "${JOB_STATUS[old.status ?? 'pending'].label.toLowerCase()}". Sửa xong tin được quản trị viên duyệt lại. Sau khi thanh toán, tin không sửa được nữa.`
            : 'Tin được quản trị viên kiểm duyệt, sau đó bạn thanh toán phí đăng tin để tin hiển thị.'}
        </Text>
        {old?.status === 'rejected' && old.rejectReason ? <Notice>Tin bị từ chối với lý do: {old.rejectReason}. Sửa lại rồi gửi để được xét lại.</Notice> : null}
        {old?.status === 'awaiting_payment' && <Notice>Tin đang chờ thanh toán. Nếu bạn sửa, tin phải duyệt lại rồi mới thanh toán được, và mã thanh toán cũ không còn dùng được.</Notice>}

        <Section>
          <Field label="Vị trí tuyển dụng" required value={title} onChangeText={setTitle} maxLength={200} placeholder="Ví dụ: Nhân viên phục vụ ca tối" />
          <SelectField label="Ngành nghề" required value={categoryId} onChange={setCategoryId} placeholder="Chọn ngành nghề"
            options={(categories.data ?? []).map(c => ({ value: String(c.id), label: c.name }))} />
          <Group title="Hình thức làm việc">
            <Chip label="Bán thời gian" selected={employmentType === 'part_time'} onPress={() => setEmploymentType('part_time')} />
            <Chip label="Thời vụ" selected={employmentType === 'seasonal'} onPress={() => setEmploymentType('seasonal')} />
          </Group>
          <Group title="Hồ sơ ứng tuyển">
            <Chip label="Không cần CV" selected={!cvRequired} onPress={() => setCvRequired(false)} />
            <Chip label="Yêu cầu CV" selected={cvRequired} onPress={() => setCvRequired(true)} />
          </Group>
          <Field label="Số lượng cần tuyển" required value={slots} onChangeText={v => setSlots(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={3} />
          {!!initial?.accepted && <Text style={styles.muted}>Đã nhận {initial.accepted} người, không giảm xuống thấp hơn được.</Text>}
          <SelectField label="Thành phố" required value={city} onChange={setCity} placeholder="Chọn thành phố" options={(cities.data ?? []).map(c => ({ value: c, label: c }))} />
          <Field label="Địa chỉ làm việc" required value={address} onChangeText={setAddress} maxLength={255} placeholder="Số nhà, đường, quận" />
        </Section>

        <Section title="Vị trí trên bản đồ (khuyến khích)">
          <Text style={styles.muted}>Bản đồ tự ghim theo thành phố và địa chỉ đã nhập ở trên, để sinh viên ở gần tìm thấy tin qua mục "Quanh bạn". Chưa đúng chỗ thì chạm lên bản đồ.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="Tìm theo địa chỉ" icon="search" variant="outline" busy={searching} style={{ flex: 1 }} onPress={search} />
            <Button label="Vị trí của tôi" icon="locate-outline" variant="outline" style={{ flex: 1 }} onPress={() => void useMyLocation()} />
          </View>
          {placeMsg ? <Text style={styles.muted}>{placeMsg}</Text> : null}
          {places.map(p => (
            <Pressable key={`${p.position.lat},${p.position.lng}`} style={styles.place} onPress={() => { chooseManually(); setPosition({ lat: roundCoord(p.position.lat), lng: roundCoord(p.position.lng) }); setFocus(p.position); setPlaces([]) }}>
              <Text style={{ fontSize: 14, color: colors.text }}>{p.name}</Text>
            </Pressable>
          ))}
          <View onTouchStart={() => setScrollOn(false)} onTouchEnd={() => setScrollOn(true)} onTouchCancel={() => setScrollOn(true)}>
            <MapWebView center={position} radiusKm={0.05} jobs={[]} picking focus={focus} height={280} onPick={p => { chooseManually(); setPosition({ lat: roundCoord(p.lat), lng: roundCoord(p.lng) }) }} />
          </View>
          <Text style={styles.muted}>{position ? `Đã ghim: ${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}` : 'Chưa ghim vị trí.'}</Text>
          {position && <Button label="Bỏ ghim" variant="outline" onPress={() => { chooseManually(); setPosition(null); setFocus(null) }} />}
        </Section>

        <Section title="Mức lương">
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="Tối thiểu" value={salaryMin} onChangeText={v => setSalaryMin(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={9} placeholder="25000" /></View>
            <View style={{ flex: 1 }}><Field label="Tối đa" value={salaryMax} onChangeText={v => setSalaryMax(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={9} placeholder="35000" /></View>
          </View>
          <Group title="Đơn vị">
            <Chip label="đ / giờ" selected={unit === 'hour'} onPress={() => setUnit('hour')} />
            <Chip label="đ / ca" selected={unit === 'shift'} onPress={() => setUnit('shift')} />
            <Chip label="đ / tháng" selected={unit === 'month'} onPress={() => setUnit('month')} />
          </Group>
        </Section>

        <Section title="Thời gian làm">
          <Group title="Ca làm việc">
            {SHIFTS.map(s => <Chip key={s} label={SHIFT_LABEL[s]} selected={shifts.includes(s)} onPress={() => setShifts(list => (list.includes(s) ? list.filter(x => x !== s) : [...list, s]))} />)}
          </Group>
          {unit === 'hour' && <Field label="Số giờ mỗi ca" required value={hours} onChangeText={v => setHours(v.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" maxLength={4} placeholder="4" />}
          <Group title="Số buổi ít nhất mỗi tuần">
            {DAYS.map(d => <Chip key={d} label={String(d)} selected={daysMin === d} onPress={() => { setDaysMin(d); if (daysMax < d) setDaysMax(d) }} />)}
          </Group>
          <Group title="Số buổi nhiều nhất mỗi tuần">
            {/* Nhiều nhất không được nhỏ hơn ít nhất */}
            {DAYS.map(d => <Chip key={d} label={String(d)} selected={daysMax === d} disabled={d < daysMin} onPress={() => setDaysMax(d)} />)}
          </Group>
          {weekly && <Text style={styles.muted}>Ước tính thu nhập: <Text style={{ fontWeight: '700', color: colors.brand700 }}>{formatWeekly(weekly.min, weekly.max)}</Text></Text>}
          <Field label="Hạn nộp hồ sơ" required value={deadline} onChangeText={setDeadline} editable={!feeLocked} keyboardType="numbers-and-punctuation" maxLength={10} placeholder="30/12/2026" />
          {feeLocked && <Text style={styles.muted}>Tin đã tính phí theo hạn nộp nên không đổi được hạn nộp.</Text>}
        </Section>

        <Section title="Nội dung tin">
          <Field label="Ngành học phù hợp (không bắt buộc)" value={majors} onChangeText={setMajors} maxLength={300} placeholder="Ví dụ: Marketing, Quản trị kinh doanh" />
          <Text style={styles.muted}>Cách nhau bằng dấu phẩy. Sinh viên đang học đúng ngành này được gợi ý tin của bạn trước, và bạn thấy họ ở đầu mục Tìm ứng viên.</Text>
          <Field label="Mô tả công việc" required value={description} onChangeText={setDescription} multiline maxLength={5000} style={{ height: 140 }} />
          <Field label="Yêu cầu (mỗi dòng một ý)" value={requirements} onChangeText={setRequirements} multiline maxLength={3000} placeholder={'Rảnh ít nhất 3 buổi tối mỗi tuần\nGiao tiếp tốt, đúng giờ'} />
          <Field label="Quyền lợi (mỗi dòng một ý)" value={benefits} onChangeText={setBenefits} multiline maxLength={3000} />
        </Section>

        <Section title="Ảnh đính kèm (không bắt buộc)">
          {feeLocked ? (
            existingSizes.length > 0 ? <Thumbs jobId={initial!.job.id} count={existingSizes.length} hidden={[]} /> : <Text style={styles.muted}>Tin chưa có ảnh. Tin đã tính phí nên không đổi được ảnh.</Text>
          ) : (
            <>
              <Thumbs jobId={initial?.job.id} count={existingSizes.length} hidden={removed} onRemove={i => setRemoved(r => [...r, i])} />
              {newImages.length > 0 && (
                <View style={styles.thumbs}>
                  {newImages.map((f, i) => (
                    <View key={f.uri} style={styles.thumb}>
                      <Image source={{ uri: f.uri }} style={{ width: '100%', height: '100%' }} />
                      <Text style={styles.x} onPress={() => setNewImages(list => list.filter((_, k) => k !== i))}>×</Text>
                    </View>
                  ))}
                </View>
              )}
              <Button label="Thêm ảnh" icon="image-outline" variant="outline" disabled={!pricing.data || imageCount >= (pricing.data?.rules.maxImages ?? 5)} onPress={() => void addImage()} />
              {pricing.data && (
                <Text style={styles.muted}>
                  Tối đa {pricing.data.rules.maxImages} ảnh. Mỗi ảnh {formatMoney(pricing.data.rules.imagePrice)} đ cho mỗi {Math.round(pricing.data.rules.imageUnitBytes / 1024)} KB, làm tròn lên. Đang chọn {imageCount} ảnh{imageBytes > 0 ? `, ${formatBytes(imageBytes)}` : ''}{imageCount > 0 ? `, phí ảnh ${formatMoney(imageFee(imageSizes, pricing.data.rules))} đ` : ''}.
                </Text>
              )}
              {imageError ? <Text style={styles.error}>{imageError}</Text> : null}
            </>
          )}
        </Section>

        <Section title="Loại tin">
          {feeLocked ? (
            <Text style={styles.muted}><Text style={{ fontWeight: '700', color: colors.text }}>{JOB_TIER[tier].label}</Text>. Tin đã tính phí theo loại tin nên không đổi được loại tin.</Text>
          ) : pricing.error ? <ErrorBox message={pricing.error} onRetry={pricing.reload} /> : !pricing.data ? <Loading /> : (
            <Tiers pricing={pricing.data} tier={tier} setTier={setTier} deadline={deadlineIso} imageSizes={imageSizes} imageCount={imageCount} />
          )}
        </Section>

        {error ? <ErrorBox message={error} /> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label={old ? 'Lưu và gửi duyệt lại' : 'Gửi duyệt'} style={{ flex: 1 }} busy={saving} onPress={() => void submit()} />
          <Button label="Hủy" variant="outline" disabled={saving} onPress={() => router.back()} />
        </View>
      </ScrollView>
      {sheet}
    </KeyboardAvoidingView>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  )
}

/** Ảnh đang có trên tin (xem được cả khi tin chưa hiển thị công khai, vì là chủ tin). onRemove: bỏ ảnh lúc lưu. */
function Thumbs({ jobId, count, hidden, onRemove }: { jobId?: number; count: number; hidden: number[]; onRemove?: (i: number) => void }) {
  if (!jobId || count === 0) return null
  return (
    <View style={styles.thumbs}>
      {Array.from({ length: count }, (_, i) => i).filter(i => !hidden.includes(i)).map(i => (
        <View key={i} style={styles.thumb}>
          <AuthImage path={publicApi.jobImagePath(jobId, i)} style={{ width: '100%', height: '100%' }} />
          {onRemove && <Text style={styles.x} onPress={() => onRemove(i)}>×</Text>}
        </View>
      ))}
    </View>
  )
}

/** Chọn loại tin kèm phí dự kiến theo số ngày hiển thị và ảnh. */
function Tiers({ pricing, tier, setTier, deadline, imageSizes, imageCount }: {
  pricing: Pricing
  tier: JobTier
  setTier: (t: JobTier) => void
  deadline: string
  imageSizes: number[]
  imageCount: number
}) {
  const rules = pricing.rules
  const days = displayDays(deadline, rules.maxDays)
  const fee = (perDay: number) => Math.max(rules.minFee, perDay * days + imageFee(imageSizes, rules))
  const freeOk = (t: JobTier) => t === 'standard' && pricing.freePostAvailable && days > 0 && days <= rules.freePostMaxDays && imageCount === 0
  const chosen = pricing.tiers.find(t => t.tier === tier)
  return (
    <View style={{ gap: 10 }}>
      {pricing.tiers.map(t => {
        const on = tier === t.tier
        return (
          <Pressable key={t.tier} onPress={() => setTier(t.tier)} style={[styles.tier, on && { borderColor: colors.brand500, backgroundColor: colors.brand50 }]}>
            <Text style={styles.tierName}>{on ? '● ' : '○ '}{JOB_TIER[t.tier].label}</Text>
            <Text style={styles.tierPrice}>{formatMoney(t.perDay)} đ<Text style={styles.muted}> / ngày</Text></Text>
            <Text style={styles.muted}>{JOB_TIER[t.tier].description}</Text>
            {days > 0 && <Text style={{ fontSize: 13, color: colors.text }}>Khoảng <Text style={{ fontWeight: '700' }}>{freeOk(t.tier) ? 'Miễn phí' : `${formatMoney(fee(t.perDay))} đ`}</Text> cho {days} ngày</Text>}
          </Pressable>
        )
      })}
      <View style={styles.feeBox}>
        {days === 0 || !chosen ? (
          <Text style={styles.muted}>Chọn hạn nộp hồ sơ để xem phí dự kiến.</Text>
        ) : freeOk(tier) ? (
          <Text style={{ fontSize: 13, color: colors.text }}><Text style={{ fontWeight: '700', color: colors.success }}>Miễn phí</Text>: đây là tin thường đầu tiên của tài khoản, hiển thị {days} ngày và không đăng ảnh.</Text>
        ) : (
          <Text style={{ fontSize: 13, color: colors.text, lineHeight: 19 }}>
            Phí dự kiến <Text style={{ fontWeight: '700' }}>{formatMoney(fee(chosen.perDay))} đ</Text> = {days} ngày × {formatMoney(chosen.perDay)} đ
            {imageCount > 0 ? ` + ${imageCount} ảnh ${formatMoney(imageFee(imageSizes, rules))} đ` : ''}.
            {pricing.freePostAvailable && tier === 'standard' && (days > rules.freePostMaxDays || imageCount > 0) ? ` Tin thường đầu tiên chỉ miễn phí khi hiển thị tối đa ${rules.freePostMaxDays} ngày và không đăng ảnh.` : ''}
          </Text>
        )}
      </View>
      <Text style={styles.muted}>
        Phí tính theo số ngày tin hiển thị (từ lúc thanh toán tới hết hạn nộp, tối đa {rules.maxDays} ngày) và dung lượng ảnh, thu sau khi quản trị viên duyệt tin, thanh toán bằng chuyển khoản qua mã QR. Tin bị từ chối không mất phí.
        {pricing.freePostAvailable ? ` Mỗi tài khoản được đăng miễn phí một tin thường hiển thị tối đa ${rules.freePostMaxDays} ngày.` : ''}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  error: { color: colors.danger, fontSize: 13 },
  place: { backgroundColor: colors.surfaceAlt, borderRadius: 8, padding: 10 },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 84, height: 84, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  x: { position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(15,23,42,0.75)', color: '#fff', paddingHorizontal: 7, fontSize: 16, borderRadius: 4, overflow: 'hidden' },
  tier: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, gap: 3, backgroundColor: colors.card },
  tierName: { fontSize: 15, fontWeight: '700', color: colors.text },
  tierPrice: { fontSize: 17, fontWeight: '800', color: colors.brand700 },
  feeBox: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12 },
})

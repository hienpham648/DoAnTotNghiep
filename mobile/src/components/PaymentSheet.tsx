import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { AppState, Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native'
import { employerApi } from '../lib/api'
import { formatMoney } from '../lib/format'
import { JOB_TIER } from '../lib/labels'
import { colors } from '../lib/theme'
import type { PaymentInfo } from '../lib/types'
import QrCode from './QrCode'
import ServiceRating from './ServiceRating'
import { Button, ErrorBox, Loading, ModalScreen } from './ui'

// Hỏi máy chủ mỗi 2,5 giây xem tiền đã về chưa
const POLL_MS = 2500
// Tiền về rồi, chờ máy chủ mở khóa: hỏi mỗi giây, tối đa chừng này lần
const UNLOCK_TRIES = 10

/**
 * Nội dung chuyển khoản thật nằm trong chuỗi VietQR (mục 62, trường con 08). payOS thêm mã riêng phía trước mô tả,
 * nên chuyển tay phải ghi đúng chuỗi này mới được ghi nhận tự động.
 */
function transferContent(qr: string | null): string | null {
  const field = (data: string, id: string) => {
    for (let i = 0; i + 4 <= data.length;) {
      const len = Number(data.slice(i + 2, i + 4))
      if (Number.isNaN(len)) return null
      if (data.slice(i, i + 2) === id) return data.slice(i + 4, i + 4 + len)
      i += 4 + len
    }
    return null
  }
  const extra = qr ? field(qr, '62') : null
  return extra ? field(extra, '08') : null
}

function remaining(expiresAt: string, now: number) {
  const s = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} selectable>{children}</Text>
    </View>
  )
}

/**
 * Hộp thanh toán: hiện mã QR chuyển khoản và tự cập nhật khi tiền về. Dùng cho phí đăng tin và mở khóa xem hồ sơ
 * ứng viên 24 giờ. Mở theo tin (jobId), theo gói mở khóa (candidatePass) hoặc theo giao dịch có sẵn (paymentId).
 */
export default function PaymentSheet({ jobId, candidatePass, paymentId, onClose, onPaid }: {
  jobId?: number
  candidatePass?: boolean
  paymentId?: number
  onClose: () => void
  onPaid: () => void
}) {
  const [payment, setPayment] = useState<PaymentInfo | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(() => Date.now())

  async function load(action: () => Promise<PaymentInfo>) {
    setError('')
    setLoading(true)
    try {
      setPayment(await action())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(() => (paymentId ? employerApi.payment(paymentId) : candidatePass ? employerApi.startCandidatePass() : employerApi.startPayment(jobId!)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, paymentId, candidatePass])

  const pendingId = payment?.status === 'pending' ? payment.id : null
  useEffect(() => {
    if (pendingId == null) return
    // Câu trả lời cũ về chậm thì không được ghi đè lên kết quả "đã trả"
    const check = () => {
      employerApi.payment(pendingId).then(next => setPayment(p => (p?.status === 'paid' ? p : next))).catch(() => undefined)
    }
    const poll = setInterval(check, POLL_MS)
    const tick = setInterval(() => setNow(Date.now()), 1000)
    // Sang app ngân hàng chuyển khoản rồi quay lại: hỏi ngay, không chờ tới lượt sau
    const resume = AppState.addEventListener('change', state => { if (state === 'active') check() })
    return () => {
      clearInterval(poll)
      clearInterval(tick)
      resume.remove()
    }
  }, [pendingId])

  const paid = payment?.status === 'paid'
  const isPass = payment ? payment.kind === 'candidate_pass' : Boolean(candidatePass)
  // Gói xem hồ sơ được mở sau khi tiền về một chút (hai dịch vụ báo nhau qua Kafka): mở xong mới báo thành công,
  // để lúc quay lại trang là xem được ngay
  const [unlocked, setUnlocked] = useState(false)
  useEffect(() => {
    if (!paid) return
    if (!isPass) {
      onPaid()
      return
    }
    let alive = true
    void (async () => {
      for (let i = 0; i < UNLOCK_TRIES && alive; i++) {
        const r = await employerApi.candidates({ page: 1, size: 1 }).catch(() => null)
        if (r?.passUntil) break
        await new Promise(done => setTimeout(done, 1000))
      }
      if (!alive) return
      setUnlocked(true)
      onPaid()
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paid])

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ModalScreen>
        <View style={styles.header}>
          <Text style={styles.title}>{isPass ? 'Mở khóa xem hồ sơ ứng viên' : 'Thanh toán phí đăng tin'}</Text>
          <Ionicons name="close" size={26} color={colors.text} onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          {loading ? (
            <Loading />
          ) : error ? (
            <ErrorBox message={error} />
          ) : payment && paid && isPass && !unlocked ? (
            <View style={{ alignItems: 'center', gap: 8 }}>
              <Loading />
              <Text style={styles.note}>Đã nhận tiền, đang mở khóa.</Text>
            </View>
          ) : payment && paid ? (
            <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
              <Ionicons name="checkmark-circle" size={56} color={colors.success} />
              <Text style={styles.okTitle}>Thanh toán thành công</Text>
              <Text style={styles.note}>
                Đã nhận {formatMoney(payment.amount)} đ. {isPass ? 'Bạn được xem không giới hạn hồ sơ ứng viên trong 24 giờ.' : `Tin "${payment.jobTitle}" đang hiển thị công khai.`}
              </Text>
              <View style={{ alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 12 }}>
                <ServiceRating role="employer" service={isPass ? 'candidate_pass' : 'job_fee'} refKey={`p${payment.id}`} title="Bạn thấy dịch vụ này thế nào?" />
              </View>
            </View>
          ) : payment && payment.status !== 'pending' ? (
            <View style={{ gap: 12 }}>
              <Text style={styles.note}>{payment.status === 'expired' ? 'Mã thanh toán đã hết hạn.' : 'Giao dịch đã bị hủy.'} Chưa có khoản tiền nào được ghi nhận.</Text>
              <Button label="Tạo mã mới" onPress={() => void load(() => (isPass ? employerApi.startCandidatePass() : employerApi.startPayment(payment.jobId!)))} />
            </View>
          ) : payment && (
            <>
              <Text style={styles.note}>Mở ứng dụng ngân hàng, quét mã QR bên dưới để chuyển khoản. Màn hình tự cập nhật khi tiền về, thường sau vài giây.</Text>
              {payment.qrCode && <QrCode value={payment.qrCode} />}
              <View style={styles.rows}>
                {isPass ? (
                  <Row label="Gói">Xem không giới hạn hồ sơ trong 24 giờ</Row>
                ) : (
                  <>
                    <Row label="Tin tuyển dụng">{payment.jobTitle}</Row>
                    {payment.tier && <Row label="Loại tin">{JOB_TIER[payment.tier].label}</Row>}
                  </>
                )}
                <Row label="Số tiền">{`${formatMoney(payment.amount)} đ`}</Row>
                {payment.accountNumber && <Row label="Số tài khoản">{payment.accountNumber}</Row>}
                {payment.accountName && <Row label="Chủ tài khoản">{payment.accountName}</Row>}
                <Row label="Nội dung">{transferContent(payment.qrCode) ?? payment.description}</Row>
                <Row label="Mã còn hiệu lực">{remaining(payment.expiresAt, now)}</Row>
              </View>
              <Text style={styles.small}>Nếu tự nhập tay, hãy nhập đúng số tiền và nội dung chuyển khoản để hệ thống nhận ra giao dịch.</Text>
              <Text style={styles.small}>Thanh toán là bạn đồng ý phí không được hoàn lại, kể cả khi tin bị đóng do vi phạm hoặc bạn tự đóng tin sớm.</Text>
              {payment.checkoutUrl && <Button label="Mở trang thanh toán của payOS" icon="open-outline" variant="outline" onPress={() => void Linking.openURL(payment.checkoutUrl!)} />}
            </>
          )}
          <Button label={paid ? 'Xong' : 'Đóng'} variant="outline" onPress={onClose} />
        </ScrollView>
      </ModalScreen>
    </Modal>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, flex: 1 },
  note: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  small: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  okTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  rows: { borderTopWidth: 1, borderTopColor: colors.divider },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowLabel: { fontSize: 14, color: colors.textMuted },
  rowValue: { flex: 1, textAlign: 'right', fontSize: 14, fontWeight: '600', color: colors.text },
})

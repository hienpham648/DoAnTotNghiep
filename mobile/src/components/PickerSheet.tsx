import { Ionicons } from '@expo/vector-icons'
import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'
import { useCallback, useState, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors } from '../lib/theme'
import { ModalSafe, NavBarSpacer, type IconName } from './ui'

/** Một file đã chọn trên điện thoại, sẵn sàng gửi lên máy chủ. */
export interface Picked {
  uri: string
  name: string
  type: string
  size?: number
}

const MAX_BYTES = 5 * 1024 * 1024

function tooBig(size?: number) {
  if (size != null && size > MAX_BYTES) throw new Error('File quá lớn, tối đa 5 MB. Hãy chụp lại với chất lượng thấp hơn.')
}

function fromAsset(a: ImagePicker.ImagePickerAsset): Picked {
  tooBig(a.fileSize)
  const png = (a.mimeType ?? '').includes('png')
  return { uri: a.uri, name: a.fileName ?? `anh-${Date.now()}.${png ? 'png' : 'jpg'}`, type: png ? 'image/png' : 'image/jpeg', size: a.fileSize }
}

async function camera(): Promise<Picked | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync()
  if (!perm.granted) throw new Error('Bạn chưa cho phép dùng camera. Hãy cấp quyền trong cài đặt điện thoại.')
  const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
  return r.canceled ? null : fromAsset(r.assets[0])
}

async function gallery(): Promise<Picked | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
  return r.canceled ? null : fromAsset(r.assets[0])
}

/** Chọn file PDF (CV, văn bằng, giấy khám sức khỏe). */
export async function pickPdf(): Promise<Picked | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true })
  if (r.canceled) return null
  const a = r.assets[0]
  tooBig(a.size)
  return { uri: a.uri, name: a.name, type: 'application/pdf', size: a.size }
}

/**
 * Hộp chọn nguồn giấy tờ: chụp ảnh, chọn từ thư viện, hoặc chọn file PDF (nếu loại giấy tờ nhận PDF).
 * Dùng: const { pick, sheet } = usePicker(); đặt {sheet} vào màn hình; await pick(true) trả file đã chọn hoặc null nếu hủy.
 * Lỗi (không cấp quyền camera, file quá lớn) được ném ra để màn hình hiển thị.
 */
export function usePicker(): { pick: (allowPdf: boolean) => Promise<Picked | null>; sheet: ReactNode } {
  const [req, setReq] = useState<{ allowPdf: boolean; resolve: (v: Picked | null) => void; reject: (e: unknown) => void } | null>(null)

  const pick = useCallback(
    (allowPdf: boolean) => new Promise<Picked | null>((resolve, reject) => setReq({ allowPdf, resolve, reject })),
    [],
  )

  function choose(fn: () => Promise<Picked | null>) {
    const r = req!
    setReq(null)
    // Chờ hộp chọn đóng hẳn rồi mới mở camera hoặc thư viện, tránh hai cửa sổ chồng nhau
    setTimeout(() => fn().then(r.resolve, r.reject), 250)
  }

  const Option = ({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) => (
    <Pressable style={styles.option} onPress={onPress}>
      <Ionicons name={icon} size={22} color={colors.brand600} />
      <Text style={styles.optionText}>{label}</Text>
    </Pressable>
  )

  const sheet = req ? (
    <Modal transparent animationType="fade" onRequestClose={() => { req.resolve(null); setReq(null) }}>
      <ModalSafe style={{ flex: 1 }}>
      <Pressable style={styles.backdrop} onPress={() => { req.resolve(null); setReq(null) }}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Thêm giấy tờ</Text>
          <Option icon="camera-outline" label="Chụp ảnh" onPress={() => choose(camera)} />
          <Option icon="images-outline" label="Chọn từ thư viện ảnh" onPress={() => choose(gallery)} />
          {req.allowPdf && <Option icon="document-outline" label="Chọn file PDF" onPress={() => choose(pickPdf)} />}
          <Option icon="close-outline" label="Hủy" onPress={() => { req.resolve(null); setReq(null) }} />
        </View>
        <NavBarSpacer />
      </Pressable>
      </ModalSafe>
    </Modal>
  ) : null

  return { pick, sheet }
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingVertical: 12, paddingBottom: 12 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text, paddingHorizontal: 20, paddingVertical: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 16 },
  optionText: { fontSize: 16, color: colors.text },
})

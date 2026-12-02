import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import AuthImage from '../components/AuthImage'
import { colors } from '../lib/theme'

/** Dãy ảnh minh chứng (cần đăng nhập quản trị mới xem được). Bấm vào ảnh để xem lớn. */
export default function EvidenceImages({ title, paths }: { title: string; paths: string[] }) {
  const [open, setOpen] = useState<string | null>(null)
  if (!paths.length) return null
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.title}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {paths.map(p => (
          <Pressable key={p} onPress={() => setOpen(p)}>
            <AuthImage path={p} style={styles.thumb} />
          </Pressable>
        ))}
      </ScrollView>
      <Modal visible={open != null} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(null)}>
          {open ? <AuthImage path={open} style={styles.full} resizeMode="contain" /> : null}
          <Text style={styles.close}>Chạm để đóng</Text>
        </Pressable>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  thumb: { width: 96, height: 96, borderRadius: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center', padding: 12 },
  full: { width: '100%', height: '80%' },
  close: { color: '#fff', marginTop: 12 },
})

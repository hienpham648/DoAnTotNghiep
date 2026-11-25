import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '../lib/theme'

/** Chiều cao phần nội dung của thanh tiêu đề (dp). Mọi màn hình dùng chung một số này nên độ dày luôn bằng nhau. */
export const HEADER_HEIGHT = 52

interface HeaderProps {
  options: { title?: string; headerRight?: unknown }
  route: { name: string }
  back?: unknown
}

/**
 * Thanh tiêu đề tím dùng chung cho cả thanh tab và các màn hình con: cùng một chiều cao, tự chừa chỗ thanh trạng thái,
 * không có nút quay lại (dùng nút quay lại của điện thoại), và các nút bên phải do từng màn hình đặt.
 */
export default function AppHeader({ options, route, back }: HeaderProps) {
  const insets = useSafeAreaInsets()
  const right = typeof options.headerRight === 'function' ? (options.headerRight as (p: object) => ReactNode)({ tintColor: '#fff', canGoBack: !!back }) : null
  return (
    <View style={[styles.bar, { paddingTop: insets.top, height: insets.top + HEADER_HEIGHT }]}>
      <View style={{ width: 16 }} />
      <Text style={styles.title} numberOfLines={1}>{options.title ?? route.name}</Text>
      <View style={styles.right}>{right}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.brand600, flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, color: '#fff', fontSize: 19, fontWeight: '700' },
  right: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
})

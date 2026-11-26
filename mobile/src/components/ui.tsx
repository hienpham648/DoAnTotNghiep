import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native'
import { colors, radius } from '../lib/theme'

export type IconName = ComponentProps<typeof Ionicons>['name']

/** Dải đen dưới cùng của hộp thoại, nằm sau các nút điều hướng của điện thoại. Phải đặt trong ModalSafe. */
export function NavBarSpacer() {
  const insets = useSafeAreaInsets()
  return <View style={{ height: insets.bottom, backgroundColor: '#000' }} />
}

function FullFrame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View style={{ flex: 1, backgroundColor: colors.card }}>{children}</View>
    </View>
  )
}

/** Hộp thoại toàn màn hình: tránh thanh trạng thái và nút điều hướng của điện thoại, hai dải này nền đen. */
export function ModalScreen({ children }: { children: ReactNode }) {
  return <SafeAreaProvider><FullFrame>{children}</FullFrame></SafeAreaProvider>
}

/** Bao quanh hộp thoại dạng tờ giấy trượt từ dưới lên, để dùng NavBarSpacer bên trong. */
export function ModalSafe({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <SafeAreaProvider style={style}>{children}</SafeAreaProvider>
}

export function Button({ label, onPress, busy, disabled, variant = 'primary', style, icon }: {
  label: string
  onPress: () => void
  busy?: boolean
  disabled?: boolean
  variant?: 'primary' | 'outline' | 'danger'
  style?: StyleProp<ViewStyle>
  icon?: IconName
}) {
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : colors.brand700
  const off = disabled || busy
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? styles.buttonPrimary : variant === 'danger' ? styles.buttonDanger : styles.buttonOutline,
        (pressed || off) && { opacity: off ? 0.6 : 0.85 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : (
        <View style={styles.buttonInner}>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  )
}

export function Badge({ children, tone = 'brand' }: { children: ReactNode; tone?: 'brand' | 'amber' | 'slate' | 'green' | 'red' | 'blue' }) {
  const palette = {
    brand: { bg: colors.brand50, fg: colors.brand700 },
    amber: { bg: colors.amberChip, fg: colors.amberText },
    slate: { bg: colors.chip, fg: colors.textSoft },
    green: { bg: colors.greenChip, fg: colors.greenText },
    red: { bg: colors.redChip, fg: colors.redText },
    blue: { bg: colors.blueChip, fg: colors.blueText },
  }[tone]
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]}>{children}</Text>
    </View>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.error}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry && <Button label="Thử lại" variant="outline" onPress={onRetry} style={{ marginTop: 10 }} />}
    </View>
  )
}

export function Notice({ tone = 'amber', children }: { tone?: 'amber' | 'green'; children: ReactNode }) {
  const green = tone === 'green'
  return (
    <View style={[styles.notice, { backgroundColor: green ? colors.greenBg : colors.amberBg, borderColor: green ? colors.greenBorder : colors.amberBorder }]}>
      <Text style={{ color: green ? colors.greenText : colors.amberText, fontSize: 14, lineHeight: 20 }}>{children}</Text>
    </View>
  )
}

export function Center({ children }: { children: ReactNode }) {
  return <View style={styles.center}>{children}</View>
}

export function Loading() {
  return <ActivityIndicator style={{ marginTop: 48 }} color={colors.brand600} size="large" />
}

/** Khối có tiêu đề (thẻ trắng bo góc). */
export function Section({ title, children, style }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.section, style]}>
      {title && <Text style={styles.sectionTitle}>{title}</Text>}
      {children}
    </View>
  )
}

/** Ô nhập có nhãn. */
export function Field({ label, required, error, ...props }: TextInputProps & { label: string; required?: boolean; error?: string }) {
  // Ô mật khẩu có nút con mắt để xem hoặc ẩn chữ đang nhập
  const [show, setShow] = useState(false)
  const isPassword = !!props.secureTextEntry
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}{required && <Text style={{ color: colors.danger }}> *</Text>}</Text>
      <View>
        <TextInput
          placeholderTextColor={colors.textMuted}
          {...props}
          secureTextEntry={isPassword && !show}
          style={[styles.input, props.multiline && { height: 96, paddingTop: 12, textAlignVertical: 'top' }, props.editable === false && { backgroundColor: colors.chip, color: colors.textMuted }, isPassword && { paddingRight: 48 }, props.style]}
        />
        {isPassword && (
          <Pressable onPress={() => setShow(v => !v)} hitSlop={8} style={styles.eye} accessibilityLabel={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {error ? <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text> : null}
    </View>
  )
}

/** Nút chọn dạng viên thuốc (chọn một hoặc nhiều). */
export function Chip({ label, selected, onPress, disabled }: { label: string; selected?: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected && { backgroundColor: colors.brand600, borderColor: colors.brand600 }, disabled && { opacity: 0.35 }]}
    >
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  )
}

/** Ô chọn một giá trị trong danh sách (mở hộp chọn toàn màn hình). */
export function SelectField({ label, value, options, onChange, placeholder = 'Chưa chọn', required }: {
  label: string
  value: string | null
  options: { value: string; label: string }[]
  onChange: (value: string | null) => void
  placeholder?: string
  required?: boolean
}) {
  const [open, setOpen] = useState(false)
  const current = options.find(o => o.value === value)
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}{required && <Text style={{ color: colors.danger }}> *</Text>}</Text>
      <Pressable style={[styles.input, styles.select]} onPress={() => setOpen(true)}>
        <Text style={{ color: current ? colors.text : colors.textMuted, fontSize: 16 }}>{current?.label ?? placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <ModalScreen>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{label}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12}><Ionicons name="close" size={26} color={colors.text} /></Pressable>
          </View>
          <FlatList
            data={[{ value: '', label: placeholder }, ...options]}
            keyExtractor={o => o.value}
            renderItem={({ item }) => (
              <Pressable
                style={styles.option}
                onPress={() => { onChange(item.value || null); setOpen(false) }}
              >
                <Text style={[styles.optionText, item.value === (value ?? '') && { color: colors.brand700, fontWeight: '700' }]}>{item.label}</Text>
                {item.value === (value ?? '') && <Ionicons name="checkmark" size={20} color={colors.brand700} />}
              </Pressable>
            )}
          />
        </ModalScreen>
      </Modal>
    </View>
  )
}

/** Dòng có công tắc bật tắt (trang Tài khoản), ví dụ Chế độ tối. */
export function SwitchRow({ icon, label, value, onChange }: { icon: IconName; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.menuRow}>
      <Ionicons name={icon} size={22} color={colors.brand600} />
      <Text style={styles.menuLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: colors.brand600 }} thumbColor="#fff" />
    </View>
  )
}

/** Dòng trong danh sách (trang Tài khoản): biểu tượng, chữ, mũi tên. */
export function MenuRow({ icon, label, onPress, badge, danger }: { icon: IconName; label: string; onPress: () => void; badge?: number; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: colors.surfaceAlt }]}>
      <Ionicons name={icon} size={22} color={danger ? colors.danger : colors.brand600} />
      <Text style={[styles.menuLabel, danger && { color: colors.danger }]}>{label}</Text>
      {badge ? <View style={styles.dot}><Text style={styles.dotText}>{badge > 99 ? '99+' : badge}</Text></View> : null}
      {!danger && <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
    </Pressable>
  )
}

/** Mời đăng nhập khi khách bấm vào chức năng cần tài khoản. */
export function LoginPrompt({ title = 'Hãy đăng nhập để sử dụng chức năng này' }: { title?: string }) {
  return (
    <Center>
      <Ionicons name="lock-closed-outline" size={44} color={colors.brand600} />
      <Text style={styles.promptTitle}>{title}</Text>
      <Button label="Đăng nhập" onPress={() => router.push('/login')} style={{ marginTop: 16, alignSelf: 'stretch' }} />
      <Text style={styles.promptNote}>Chưa có tài khoản? Bấm Đăng nhập rồi chọn Tạo tài khoản mới.</Text>
    </Center>
  )
}

const styles = StyleSheet.create({
  button: { minHeight: 46, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  buttonPrimary: { backgroundColor: colors.brand600 },
  buttonOutline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  buttonDanger: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.redBorder },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  badge: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  error: { backgroundColor: colors.redBg, borderRadius: radius.md, padding: 14, margin: 16 },
  errorText: { color: colors.danger, fontSize: 14 },
  notice: { borderWidth: 1, borderRadius: radius.md, padding: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 6 },
  section: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 14, height: 48, fontSize: 16, color: colors.text },
  eye: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'center' },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontSize: 14, color: colors.text, fontWeight: '600' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.divider },
  optionText: { fontSize: 16, color: colors.text },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.divider },
  menuLabel: { flex: 1, fontSize: 16, color: colors.text },
  dot: { backgroundColor: colors.danger, borderRadius: 10, minWidth: 20, height: 20, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  dotText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  promptTitle: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center', marginTop: 12 },
  promptNote: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 14 },
})

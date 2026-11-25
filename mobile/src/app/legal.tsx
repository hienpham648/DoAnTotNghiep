import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import RichText from '../components/RichText'
import { Chip } from '../components/ui'
import { PRIVACY, TERMS } from '../lib/content'
import { colors } from '../lib/theme'

/** Điều khoản sử dụng và Chính sách bảo mật (nội dung chuyển nguyên văn từ web). doc: terms hoặc privacy. */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc?: string }>()
  const [current, setCurrent] = useState<'terms' | 'privacy'>(doc === 'privacy' ? 'privacy' : 'terms')
  const sections = current === 'terms' ? TERMS : PRIVACY
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: current === 'terms' ? 'Điều khoản sử dụng' : 'Chính sách bảo mật' }} />
      <View style={styles.tabs}>
        <Chip label="Điều khoản sử dụng" selected={current === 'terms'} onPress={() => setCurrent('terms')} />
        <Chip label="Chính sách bảo mật" selected={current === 'privacy'} onPress={() => setCurrent('privacy')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 32 }}>
        {sections.map((s, i) => (
          <View key={s.id} style={{ gap: 6 }}>
            <Text style={styles.heading}>{i + 1}. {s.title}</Text>
            {s.body.map((p, k) => <RichText key={k} text={p} />)}
          </View>
        ))}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 4 },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text },
})

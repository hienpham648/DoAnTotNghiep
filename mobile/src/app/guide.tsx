import { useLocalSearchParams } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import RichText from '../components/RichText'
import { EMPLOYER_GUIDE_STEPS, GUIDE_STEPS } from '../lib/content'
import { colors, radius } from '../lib/theme'

/** Hướng dẫn sử dụng cho sinh viên hoặc nhà tuyển dụng (?audience=employer), nội dung chuyển từ web. */
export default function GuideScreen() {
  const { audience } = useLocalSearchParams<{ audience?: string }>()
  const employer = audience === 'employer'
  const steps = employer ? EMPLOYER_GUIDE_STEPS : GUIDE_STEPS
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Text style={styles.intro}>{employer ? 'Từ lúc tạo tài khoản, xác minh doanh nghiệp tới khi đăng tin, nhận người và đánh giá sau khi làm việc.' : 'Từ lúc tạo tài khoản tới khi nhận việc và xem đánh giá về mình, theo đúng thứ tự bạn sẽ dùng trên ViệcSV.'}</Text>
      {steps.map((s, i) => (
        <View key={s.id} style={styles.card}>
          <Text style={styles.step}>BƯỚC {i + 1}</Text>
          <Text style={styles.title}>{s.title}</Text>
          <View style={{ gap: 8, marginTop: 6 }}>
            {s.body.map((p, k) => (
              <View key={k} style={styles.row}>
                <Text style={styles.bullet}>•</Text>
                <View style={{ flex: 1 }}><RichText text={p} /></View>
              </View>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  card: { backgroundColor: colors.brand50, borderRadius: radius.md, borderWidth: 1, borderColor: colors.brand100, padding: 16 },
  step: { fontSize: 11, fontWeight: '800', color: colors.brand700, letterSpacing: 0.5 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 2 },
  row: { flexDirection: 'row', gap: 8 },
  bullet: { color: colors.brand600, fontSize: 14, lineHeight: 22 },
})

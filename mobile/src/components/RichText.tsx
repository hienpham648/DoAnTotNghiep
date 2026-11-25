import { Text, type StyleProp, type TextStyle } from 'react-native'
import { colors } from '../lib/theme'

/** Chữ có đoạn **đậm** (cách đánh dấu dùng trong nội dung Hướng dẫn, Điều khoản chuyển từ web). */
export default function RichText({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
  return (
    <Text style={[{ fontSize: 14, lineHeight: 22, color: colors.text }, style]}>
      {parts.map((p, i) => p.startsWith('**')
        ? <Text key={i} style={{ fontWeight: '700' }}>{p.slice(2, -2)}</Text>
        : <Text key={i}>{p}</Text>)}
    </Text>
  )
}

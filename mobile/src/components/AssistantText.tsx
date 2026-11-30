import { Fragment, type ReactNode } from 'react'
import { Linking, Text, View, type StyleProp, type TextStyle } from 'react-native'
import { appPathFor, openLink } from '../lib/links'
import { colors } from '../lib/theme'

/**
 * Hiện câu trả lời của trợ lý AI giống bản web: gạch đầu dòng, chữ **đậm** và liên kết [chữ](đường dẫn).
 * Người dùng chỉ thấy chữ của liên kết, bấm vào thì mở màn hình tương ứng, không bao giờ thấy đường dẫn.
 */
export default function AssistantText({ text, style }: { text: string; style: StyleProp<TextStyle> }) {
  return (
    <View style={{ gap: 4 }}>
      {text.split('\n').filter(line => line.trim()).map((line, i) => {
        const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line)
        if (!bullet) return <Text key={i} style={style}>{inline(line.replace(/^#+\s*/, ''))}</Text>
        return (
          <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={style}>•</Text>
            <Text style={[style, { flex: 1 }]}>{inline(bullet[1])}</Text>
          </View>
        )
      })}
    </View>
  )
}

function inline(text: string): ReactNode {
  return text.replace(/`/g, '').split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g).map((part, i) => {
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
    if (link) {
      const [, label, href] = link
      const web = /^https?:\/\//.test(href)
      if (!web && !appPathFor(href)) return <Fragment key={i}>{inline(label)}</Fragment>
      return (
        <Text key={i} style={{ color: colors.brand700, fontWeight: '700', textDecorationLine: 'underline' }}
          onPress={() => (web ? void Linking.openURL(href) : openLink(href))}>
          {label.replace(/\*\*/g, '')}
        </Text>
      )
    }
    const bold = /^\*\*([^*]+)\*\*$/.exec(part)
    if (bold) return <Text key={i} style={{ fontWeight: '700' }}>{bold[1]}</Text>
    return <Fragment key={i}>{part}</Fragment>
  })
}

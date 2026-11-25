import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Image, View } from 'react-native'
import { useAvatarUrl } from '../lib/avatar'
import { colors } from '../lib/theme'

/** Ảnh đại diện của một người dùng (ảnh họ tải lên, chưa tải thì máy chủ trả hình mặc định theo vai trò). */
export default function Avatar({ userId, size = 44, role = 'student' }: { userId: number; size?: number; role?: 'student' | 'employer' }) {
  const url = useAvatarUrl(userId)
  const [failed, setFailed] = useState('')
  const box = { width: size, height: size, borderRadius: size / 4, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }
  if (failed === url) {
    return (
      <View style={[box, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand50 }]}>
        <Ionicons name={role === 'employer' ? 'storefront' : 'person'} size={size * 0.5} color={colors.brand600} />
      </View>
    )
  }
  return <Image source={{ uri: url }} style={box} resizeMode="cover" onError={() => setFailed(url)} />
}

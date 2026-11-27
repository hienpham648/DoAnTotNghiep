import { useEffect, useState } from 'react'
import { Image, View, type StyleProp, type ImageStyle } from 'react-native'
import { API_BASE, freshAccessToken } from '../lib/api'
import { colors } from '../lib/theme'

/** Ảnh cần đăng nhập mới xem được (giấy tờ của sinh viên): gửi kèm token trong lúc tải. */
export default function AuthImage({ path, style, resizeMode = 'cover' }: {
  path: string
  style?: StyleProp<ImageStyle>
  resizeMode?: 'cover' | 'contain'
}) {
  const [token, setToken] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    void freshAccessToken().then(t => { if (alive) setToken(t) })
    return () => {
      alive = false
    }
  }, [path])
  if (!token) return <View style={[{ backgroundColor: colors.chip, borderRadius: 6 }, style as object]} />
  return (
    <Image
      source={{ uri: `${API_BASE}${path}`, headers: { Authorization: `Bearer ${token}` } }}
      style={[{ backgroundColor: colors.border }, style]}
      resizeMode={resizeMode}
    />
  )
}

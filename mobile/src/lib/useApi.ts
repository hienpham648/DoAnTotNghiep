import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Tải dữ liệu một lần (và tải lại khi deps đổi hoặc gọi reload). enabled=false thì chưa tải.
 * Lỗi trả thành chữ tiếng Việt trong error. setData để cập nhật tại chỗ sau khi sửa.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[], enabled = true) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState('')
  const seq = useRef(0)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    const id = ++seq.current
    setLoading(true)
    setError('')
    try {
      const result = await fetcher()
      if (id === seq.current) setData(result)
    } catch (e) {
      if (id === seq.current) setError(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.')
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, deps)

  useEffect(() => {
    if (enabled) void run()
  }, [run, enabled])

  return { data, loading, error, reload: run, setData }
}

/** Gọi lại hàm mỗi khi màn hình được quay lại (ví dụ sau khi ứng tuyển ở trang khác). */
export function useReloadOnFocus(reload: () => void) {
  const first = useRef(true)
  useFocusEffect(
    useCallback(() => {
      // Lần đầu vào màn hình đã tải rồi, chỉ tải lại từ lần quay lại sau
      if (first.current) {
        first.current = false
        return
      }
      reload()
    }, [reload]),
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from './api'
import { useAutoRefresh } from './useAutoRefresh'

interface ApiState<T> {
  data: T | undefined
  loading: boolean
  error: string
}

/**
 * Gọi API khi trang mở và mỗi khi deps thay đổi. Trả về dữ liệu, trạng thái đang tải, lỗi,
 * hàm reload (tải lại) và setData (sửa dữ liệu tại chỗ sau khi thao tác thành công).
 * Kết quả của lần gọi cũ về muộn sẽ bị bỏ qua (ví dụ khi đổi bộ lọc liên tục).
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[], options: { live?: boolean } = {}) {
  const [state, setState] = useState<ApiState<T>>({ data: undefined, loading: true, error: '' })
  const requestId = useRef(0)
  const busy = useRef(false)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    const id = ++requestId.current
    busy.current = true
    setState(s => ({ ...s, loading: true, error: '' }))
    try {
      const data = await fetcher()
      if (id === requestId.current) setState({ data, loading: false, error: '' })
    } catch (err) {
      if (id === requestId.current) setState(s => ({ ...s, loading: false, error: errorMessage(err) }))
    } finally {
      if (id === requestId.current) busy.current = false
    }
  }, deps)

  // Làm mới ngầm: giữ dữ liệu đang hiển thị, không hiện vòng xoay, lỗi thì bỏ qua và thử lại lần sau
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const refresh = useCallback(async () => {
    if (busy.current) return
    const id = ++requestId.current
    try {
      const data = await fetcher()
      if (id === requestId.current) setState({ data, loading: false, error: '' })
    } catch {
      /* giữ nguyên màn hình hiện tại */
    }
  }, deps)
  useAutoRefresh(refresh, !!options.live)

  useEffect(() => {
    void load()
  }, [load])

  const setData = useCallback((update: (prev: T | undefined) => T | undefined) => {
    setState(s => ({ ...s, data: update(s.data) }))
  }, [])

  return { ...state, reload: load, setData }
}

import { useEffect, useState, type ReactNode } from 'react'
import { Pagination } from '../components/ui'
import { useApi } from './useApi'

/** Số dòng mỗi trang của các danh sách */
export const PAGE_SIZE = 10

function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

/**
 * Số trang hiện tại gắn với một "khóa": khóa đổi (đổi tab, đổi bộ lọc) thì tự quay về trang 1,
 * không cần gọi setPage(1) ở từng chỗ đổi bộ lọc.
 */
function usePageFor(key: string): [number, (page: number) => void] {
  const [state, setState] = useState({ key, page: 1 })
  const page = state.key === key ? state.page : 1
  return [page, p => setState({ key, page: p })]
}

/**
 * Chia một danh sách đã tải sẵn thành từng trang ngay tại trình duyệt. Dùng cho danh sách của riêng một người
 * (tin của tôi, hồ sơ của tôi...) hoặc danh sách server đã giới hạn sẵn.
 *
 * @param resetKey đổi giá trị này (ví dụ tab đang chọn) thì quay về trang 1
 * @returns shown: các dòng của trang hiện tại; pager: thanh chuyển trang (null khi chỉ có một trang)
 */
export function usePaged<T>(items: T[] | undefined, size = PAGE_SIZE, resetKey: unknown = ''): { shown: T[]; pager: ReactNode } {
  const [page, setPage] = usePageFor(String(resetKey))
  const all = items ?? []
  const totalPages = Math.ceil(all.length / size)
  // Danh sách ngắn lại (ví dụ vừa xử lý xong dòng cuối của trang cuối) thì lùi về trang còn dữ liệu
  const current = Math.min(page, Math.max(totalPages, 1))
  return {
    shown: all.slice((current - 1) * size, current * size),
    pager: <Pagination page={current} totalPages={totalPages} onChange={p => { setPage(p); toTop() }} />,
  }
}

/**
 * Tải một danh sách theo từng trang từ server (server trả các dòng của một trang kèm tổng số dòng).
 * Dùng cho danh sách chung của cả hệ thống, có thể rất dài: người dùng, tin chờ duyệt, ứng viên...
 *
 * @param fetcher hàm gọi API cho một trang (trang bắt đầu từ 1)
 * @param deps    bộ lọc đang chọn; đổi thì tải lại từ trang 1
 */
export function usePagedApi<T>(fetcher: (page: number, size: number) => Promise<{ items: T[]; total: number }>, deps: unknown[], size = PAGE_SIZE, live = false) {
  const [page, setPage] = usePageFor(JSON.stringify(deps))
  const api = useApi(() => fetcher(page, size), [...deps, page], { live })
  const total = api.data?.total ?? 0
  const totalPages = Math.ceil(total / size)
  // Trang hiện tại hết dữ liệu (vừa xử lý xong dòng cuối của trang cuối): lùi về trang cuối còn dữ liệu
  const empty = !api.loading && api.data != null && api.data.items.length === 0 && page > 1
  useEffect(() => {
    if (empty) setPage(Math.max(1, totalPages))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empty])
  return {
    data: api.data?.items,
    total,
    loading: api.loading,
    error: api.error,
    reload: api.reload,
    pager: <Pagination page={page} totalPages={totalPages} onChange={p => { setPage(p); toTop() }} />,
  }
}

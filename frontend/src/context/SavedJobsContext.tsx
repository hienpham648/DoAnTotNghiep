import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { studentApi } from '../lib/endpoints'
import type { Job } from '../types'
import { useAuth } from './AuthContext'

// Danh sách việc làm sinh viên đã lưu (lấy từ database qua API /student/saved-jobs),
// dùng chung cho nút dấu trang trên mọi thẻ việc làm và trang "Việc làm đã lưu".
// Giữ cả tin (không chỉ mã) để bấm lưu thì trang "Việc làm đã lưu" có ngay, không phải chờ máy chủ.
interface SavedJobsValue {
  savedJobs: Job[]
  savedJobIds: number[]
  // false: đang tải danh sách lần đầu
  loaded: boolean
  loadError: string
  reloadSaved: () => void
  toggleSaved: (job: Job) => Promise<void>
}

const SavedJobsContext = createContext<SavedJobsValue | null>(null)

export function SavedJobsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [savedJobs, setSavedJobs] = useState<Job[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  // Số lần lưu / bỏ lưu đang chờ máy chủ: đang chờ thì không ghi đè danh sách bằng bản tải về (có thể cũ hơn)
  const pending = useRef(0)

  const load = useCallback(() => {
    if (user?.role !== 'student') return () => undefined
    let active = true
    setLoadError('')
    studentApi.savedJobs()
      .then(jobs => { if (active && pending.current === 0) setSavedJobs(jobs) })
      .catch(() => { if (active) setLoadError('Chưa tải được danh sách việc đã lưu.') })
      .finally(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [user?.role])

  useEffect(() => {
    if (user?.role !== 'student') {
      setSavedJobs([])
      setLoaded(false)
      return
    }
    return load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, user?.email])

  const savedJobIds = useMemo(() => savedJobs.map(j => j.id), [savedJobs])

  // Cập nhật giao diện ngay, gọi API sau; lỗi thì trả lại như cũ
  const toggleSaved = useCallback(async (job: Job) => {
    const wasSaved = savedJobs.some(j => j.id === job.id)
    setSavedJobs(list => (wasSaved ? list.filter(j => j.id !== job.id) : [job, ...list]))
    pending.current += 1
    try {
      if (wasSaved) await studentApi.unsave(job.id)
      else await studentApi.save(job.id)
    } catch {
      setSavedJobs(list => (wasSaved ? [job, ...list] : list.filter(j => j.id !== job.id)))
    } finally {
      pending.current -= 1
    }
  }, [savedJobs])

  const reloadSaved = useCallback(() => { void load() }, [load])

  return (
    <SavedJobsContext.Provider value={{ savedJobs, savedJobIds, loaded, loadError, reloadSaved, toggleSaved }}>
      {children}
    </SavedJobsContext.Provider>
  )
}

export function useSavedJobs() {
  const ctx = useContext(SavedJobsContext)
  if (!ctx) throw new Error('useSavedJobs phải dùng bên trong SavedJobsProvider')
  return ctx
}

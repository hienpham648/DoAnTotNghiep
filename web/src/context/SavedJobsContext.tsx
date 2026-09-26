import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { studentApi } from '../lib/endpoints'
import { useAuth } from './AuthContext'

// Danh sách việc làm sinh viên đã lưu (lấy từ database qua API /student/saved-jobs),
// dùng chung cho nút dấu trang trên mọi thẻ việc làm.
interface SavedJobsValue {
  savedJobIds: number[]
  toggleSaved: (jobId: number) => Promise<void>
}

const SavedJobsContext = createContext<SavedJobsValue | null>(null)

export function SavedJobsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [savedJobIds, setSavedJobIds] = useState<number[]>([])

  useEffect(() => {
    if (user?.role !== 'student') {
      setSavedJobIds([])
      return
    }
    let active = true
    studentApi.savedJobs()
      .then(jobs => { if (active) setSavedJobIds(jobs.map(j => j.id)) })
      .catch(() => { /* chưa tải được thì coi như chưa lưu gì */ })
    return () => { active = false }
  }, [user?.role, user?.email])

  // Cập nhật giao diện ngay, gọi API sau; lỗi thì trả lại như cũ
  const toggleSaved = useCallback(async (jobId: number) => {
    const wasSaved = savedJobIds.includes(jobId)
    setSavedJobIds(ids => (wasSaved ? ids.filter(i => i !== jobId) : [...ids, jobId]))
    try {
      if (wasSaved) await studentApi.unsave(jobId)
      else await studentApi.save(jobId)
    } catch {
      setSavedJobIds(ids => (wasSaved ? [...ids, jobId] : ids.filter(i => i !== jobId)))
    }
  }, [savedJobIds])

  return <SavedJobsContext.Provider value={{ savedJobIds, toggleSaved }}>{children}</SavedJobsContext.Provider>
}

export function useSavedJobs() {
  const ctx = useContext(SavedJobsContext)
  if (!ctx) throw new Error('useSavedJobs phải dùng bên trong SavedJobsProvider')
  return ctx
}

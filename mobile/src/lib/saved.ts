import { useEffect, useSyncExternalStore } from 'react'
import { studentApi } from './api'
import { session } from './session'

// Danh sách việc đã lưu của sinh viên, dùng chung cho nút trái tim trên mọi thẻ việc làm.
let ids: number[] = []
let loadedFor: string | null = null
const listeners = new Set<() => void>()

function set(next: number[]) {
  ids = next
  listeners.forEach(fn => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

async function load(email: string) {
  if (loadedFor === email) return
  loadedFor = email
  try {
    set((await studentApi.savedJobs()).map(j => j.id))
  } catch {
    loadedFor = null
  }
}

/** Việc đã lưu và hàm bật tắt. Chỉ tải khi là sinh viên đã đăng nhập. */
export function useSaved() {
  const saved = useSyncExternalStore(subscribe, () => ids)
  const s = useSyncExternalStore(session.subscribe, session.get)
  const email = s?.user.role === 'student' ? s.user.email : null
  useEffect(() => {
    if (email) void load(email)
    else if (loadedFor) {
      loadedFor = null
      set([])
    }
  }, [email])

  async function toggle(jobId: number) {
    const was = ids.includes(jobId)
    set(was ? ids.filter(i => i !== jobId) : [...ids, jobId])
    try {
      if (was) await studentApi.unsave(jobId)
      else await studentApi.save(jobId)
    } catch {
      set(was ? [...ids, jobId] : ids.filter(i => i !== jobId))
    }
  }

  return { saved, toggle, enabled: email != null }
}

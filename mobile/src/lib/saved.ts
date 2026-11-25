import { useEffect, useSyncExternalStore } from 'react'
import { studentApi } from './api'
import { session } from './session'
import type { Job } from './types'

// Danh sách việc đã lưu của sinh viên, dùng chung cho nút trái tim trên mọi thẻ việc làm và tab "Đã lưu".
// Giữ cả tin (không chỉ mã) để bấm lưu thì tab "Đã lưu" có ngay, không phải chờ máy chủ.
interface State {
  jobs: Job[]
  ids: number[]
  loaded: boolean
}

let state: State = { jobs: [], ids: [], loaded: false }
let loadedFor: string | null = null
// Số lần lưu / bỏ lưu đang chờ máy chủ: đang chờ thì không ghi đè danh sách bằng bản tải về (có thể cũ hơn)
let pending = 0
const listeners = new Set<() => void>()

function set(jobs: Job[], loaded = state.loaded) {
  state = { jobs, ids: jobs.map(j => j.id), loaded }
  listeners.forEach(fn => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Tải lại danh sách từ máy chủ (kéo để làm mới). Đang có thao tác lưu chờ máy chủ thì giữ bản trên máy. */
export async function reloadSaved() {
  const jobs = await studentApi.savedJobs()
  if (pending === 0) set(jobs, true)
}

async function load(email: string) {
  if (loadedFor === email) return
  loadedFor = email
  try {
    await reloadSaved()
  } catch {
    loadedFor = null
    set(state.jobs, true)
  }
}

/** Việc đã lưu và hàm bật tắt. Chỉ tải khi là sinh viên đã đăng nhập. */
export function useSaved() {
  const st = useSyncExternalStore(subscribe, () => state)
  const s = useSyncExternalStore(session.subscribe, session.get)
  const email = s?.user.role === 'student' ? s.user.email : null
  useEffect(() => {
    if (email) void load(email)
    else if (loadedFor) {
      loadedFor = null
      state = { jobs: [], ids: [], loaded: false }
      listeners.forEach(fn => fn())
    }
  }, [email])

  async function toggle(job: Job) {
    const was = state.ids.includes(job.id)
    set(was ? state.jobs.filter(j => j.id !== job.id) : [job, ...state.jobs])
    pending += 1
    try {
      if (was) await studentApi.unsave(job.id)
      else await studentApi.save(job.id)
    } catch {
      set(was ? [job, ...state.jobs] : state.jobs.filter(j => j.id !== job.id))
    } finally {
      pending -= 1
    }
  }

  return { saved: st.ids, savedJobs: st.jobs, loaded: st.loaded, toggle, enabled: email != null }
}

import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../lib/api'
import { useApi } from '../lib/useApi'
import ConfirmDialog from './ConfirmDialog'
import { EmptyState, ErrorBox, Loading, PageHeader } from './ui'

interface CatalogRow {
  id: number
  name: string
}

/**
 * Trang quản lý một danh mục (ngành nghề, địa điểm): ô thêm mới và bảng có nút đổi tên, xóa.
 * Mục đang được sử dụng (inUse > 0) thì khóa nút xóa, chỉ đổi tên được.
 *
 * @param noun    tên gọi của một mục, viết thường (ví dụ "ngành nghề"), dùng trong nhãn và câu hỏi xác nhận
 * @param columns các cột số liệu hiện sau cột tên
 * @param sort    sắp lại danh sách sau khi thêm / đổi tên; bỏ trống thì giữ thứ tự server trả về
 */
export default function CatalogManager<T extends CatalogRow>({
  title, description, noun, placeholder, load, create, rename, remove, columns, inUse, sort, onChanged,
}: {
  title: string
  description: string
  noun: string
  placeholder: string
  load: () => Promise<T[]>
  create: (name: string) => Promise<T>
  rename: (id: number, name: string) => Promise<T>
  remove: (id: number) => Promise<unknown>
  columns: { label: string; value: (row: T) => number }[]
  inUse: (row: T) => number
  sort?: (a: T, b: T) => number
  onChanged?: () => void
}) {
  const list = useApi(load, [])
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)
  // Dòng đang sửa tên và giá trị trong ô sửa
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null)
  const [removing, setRemoving] = useState<T | null>(null)
  const [error, setError] = useState('')

  const ordered = (rows: T[]) => (sort ? [...rows].sort(sort) : rows)

  async function run(action: () => Promise<void>) {
    setError('')
    try {
      await action()
      onChanged?.()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    setAdding(true)
    await run(async () => {
      const created = await create(newName.trim())
      list.setData(old => ordered([...(old ?? []), created]))
      setNewName('')
    })
    setAdding(false)
  }

  function saveRename() {
    if (!editing) return
    void run(async () => {
      const updated = await rename(editing.id, editing.name.trim())
      list.setData(old => old && ordered(old.map(r => (r.id === updated.id ? updated : r))))
      setEditing(null)
    })
  }

  function doRemove(row: T) {
    setRemoving(null)
    void run(async () => {
      await remove(row.id)
      list.setData(old => old?.filter(r => r.id !== row.id))
    })
  }

  return (
    <>
      {removing && (
        <ConfirmDialog
          danger
          title={`Xóa ${noun}`}
          message={`Xóa ${noun} “${removing.name}”? Việc này không hoàn tác được.`}
          confirmLabel="Xóa"
          onConfirm={() => doRemove(removing)}
          onCancel={() => setRemoving(null)}
        />
      )}
      <PageHeader title={title} description={description} />

      <form onSubmit={add} className="card mb-4 flex flex-wrap items-end gap-3 p-5">
        <div className="min-w-0 flex-1">
          <label htmlFor="catalog-new" className="label">Thêm {noun} mới</label>
          <input id="catalog-new" className="input" required minLength={2} maxLength={100} value={newName} onChange={e => setNewName(e.target.value)} placeholder={placeholder} />
        </div>
        <button className="btn btn-primary" disabled={adding}><Plus className="h-4 w-4" />Thêm</button>
      </form>
      {error && <div className="mb-4"><ErrorBox message={error} /></div>}

      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : !list.data?.length ? (
        <EmptyState title={`Chưa có ${noun} nào`} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">{title}</th>
                {columns.map(c => <th key={c.label} className="px-4 py-3 text-right font-semibold">{c.label}</th>)}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.data.map(row => {
                const used = inUse(row) > 0
                const isEditing = editing?.id === row.id
                return (
                  <tr key={row.id}>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          className="input"
                          aria-label={`Tên ${noun}`}
                          autoFocus
                          minLength={2}
                          maxLength={100}
                          value={editing.name}
                          onChange={e => setEditing({ id: row.id, name: e.target.value })}
                          onKeyDown={e => {
                            if (e.key === 'Enter') saveRename()
                            if (e.key === 'Escape') setEditing(null)
                          }}
                        />
                      ) : (
                        <span className="font-medium text-slate-900">{row.name}</span>
                      )}
                    </td>
                    {columns.map(c => <td key={c.label} className="px-4 py-3 text-right tabular-nums">{c.value(row)}</td>)}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {isEditing ? (
                          <>
                            <button type="button" className="btn btn-primary btn-sm" disabled={editing.name.trim().length < 2} onClick={saveRename}>Lưu</button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>Hủy</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing({ id: row.id, name: row.name })}>Đổi tên</button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={used}
                              title={used ? 'Đang được sử dụng nên không xóa được' : undefined}
                              onClick={() => setRemoving(row)}
                            >
                              Xóa
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

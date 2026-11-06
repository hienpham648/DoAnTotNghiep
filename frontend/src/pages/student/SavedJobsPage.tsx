import { Link } from 'react-router-dom'
import JobCard from '../../components/JobCard'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { useSavedJobs } from '../../context/SavedJobsContext'
import { studentApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'

export default function SavedJobsPage() {
  const saved = useApi(() => studentApi.savedJobs(), [])
  const { savedJobIds } = useSavedJobs()
  // Bỏ lưu trên trang này thì ẩn tin đi ngay, không cần tải lại
  const shown = (saved.data ?? []).filter(j => savedJobIds.includes(j.id))
  const paged = usePaged(shown)

  return (
    <>
      <PageHeader title="Việc làm đã lưu" description="Bấm biểu tượng dấu trang trên tin tuyển dụng để lưu hoặc bỏ lưu." />
      {saved.loading ? (
        <Loading />
      ) : saved.error ? (
        <ErrorBox message={saved.error} onRetry={saved.reload} />
      ) : shown.length ? (
        <div className="grid gap-4">{paged.shown.map(j => <JobCard key={j.id} job={j} />)}</div>
      ) : (
        <EmptyState title="Chưa lưu việc làm nào" action={<Link to="/jobs" className="btn btn-primary">Tìm việc</Link>} />
      )}
      {paged.pager}
    </>
  )
}

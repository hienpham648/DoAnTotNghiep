import { Link } from 'react-router-dom'
import JobCard from '../../components/JobCard'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { useSavedJobs } from '../../context/SavedJobsContext'
import { usePaged } from '../../lib/usePaged'

export default function SavedJobsPage() {
  // Danh sách nằm trong context: bấm lưu ở đâu thì trang này có ngay, bỏ lưu thì ẩn ngay, không phải chờ máy chủ
  const { savedJobs, loaded, loadError, reloadSaved } = useSavedJobs()
  const paged = usePaged(savedJobs)

  return (
    <>
      <PageHeader title="Việc làm đã lưu" description="Bấm biểu tượng dấu trang trên tin tuyển dụng để lưu hoặc bỏ lưu." />
      {!loaded ? (
        <Loading />
      ) : loadError && savedJobs.length === 0 ? (
        <ErrorBox message={loadError} onRetry={reloadSaved} />
      ) : savedJobs.length ? (
        <div className="grid gap-4">{paged.shown.map(j => <JobCard key={j.id} job={j} />)}</div>
      ) : (
        <EmptyState title="Chưa lưu việc làm nào" action={<Link to="/jobs" className="btn btn-primary">Tìm việc</Link>} />
      )}
      {paged.pager}
    </>
  )
}

import { BadgeCheck, Building2, Globe, Mail, MapPin, Phone, UserRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import JobCard from '../../components/JobCard'
import { ReviewsSection } from '../../components/Stars'
import { Avatar, EmptyState, Loading } from '../../components/ui'
import { publicApi, reviewApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'

export default function CompanyPage() {
  const { id } = useParams()
  const page = useApi(() => publicApi.company(id!), [id])

  if (page.loading) return <Loading />
  if (page.error || !page.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState title="Không tìm thấy nhà tuyển dụng" action={<Link to="/jobs" className="btn btn-primary">Tìm việc</Link>} />
      </div>
    )
  }
  const { company, openJobs } = page.data

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <section className="card p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar role="employer" userId={company.id} name={company.name} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              {company.name}
              {company.verified && <BadgeCheck className="h-6 w-6 text-brand-600" aria-label="Đã xác minh" />}
            </h1>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
              {(company.industry || company.size) && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  {[company.industry, company.size && `${company.size} nhân viên`].filter(Boolean).join(' · ')}
                </span>
              )}
              {company.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />{[company.address, company.city].filter(Boolean).join(', ')}
                </span>
              )}
            </div>
          </div>
        </div>
        {company.description && <p className="mt-5 max-w-3xl whitespace-pre-line text-slate-700">{company.description}</p>}

        {(company.contactName || company.phone || company.contactEmail || company.website) && (
          <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {company.contactName && (
              <div className="flex min-w-0 gap-2"><UserRound className="h-4 w-4 shrink-0 text-slate-400" /><div><dt className="text-xs text-slate-500">Người phụ trách</dt><dd>{company.contactName}</dd></div></div>
            )}
            {company.phone && (
              <div className="flex min-w-0 gap-2"><Phone className="h-4 w-4 shrink-0 text-slate-400" /><div><dt className="text-xs text-slate-500">Điện thoại</dt><dd className="select-all">{company.phone}</dd></div></div>
            )}
            {company.contactEmail && (
              <div className="flex min-w-0 gap-2"><Mail className="h-4 w-4 shrink-0 text-slate-400" /><div className="min-w-0"><dt className="text-xs text-slate-500">Email</dt><dd className="truncate select-all">{company.contactEmail}</dd></div></div>
            )}
            {company.website && (
              <div className="flex min-w-0 gap-2"><Globe className="h-4 w-4 shrink-0 text-slate-400" /><div className="min-w-0"><dt className="text-xs text-slate-500">Website</dt><dd className="truncate">
                <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline">{company.website}</a>
              </dd></div></div>
            )}
          </dl>
        )}
      </section>

      <div className="mt-6">
        <ReviewsSection
          title="Đánh giá từ sinh viên đã làm việc"
          load={() => reviewApi.ofCompany(company.id)}
          emptyText="Chưa có sinh viên nào đánh giá nhà tuyển dụng này."
          direction="to_employer"
        />
      </div>

      <h2 className="mt-8 mb-4 text-xl font-bold">Đang tuyển ({openJobs.length})</h2>
      {openJobs.length ? (
        <div className="grid gap-4 md:grid-cols-2">{openJobs.map(j => <JobCard key={j.id} job={j} />)}</div>
      ) : (
        <EmptyState title="Hiện chưa có tin tuyển dụng" />
      )}
    </div>
  )
}

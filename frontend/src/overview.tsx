import { localNumber } from './api'
import type { Summary } from './api'
import { ErrorState, Loading } from './components'
import { useRemote } from './useRemote'

export function Overview() {
  const summary = useRemote<Summary>('/api/summary/')
  if (summary.error) return <ErrorState text={summary.error} retry={summary.refresh} />
  if (!summary.data) return <section className="panel"><Loading /></section>

  const { customers, services, active, suspended } = summary.data
  const items = [
    { label: 'مشتریان', count: customers },
    { label: 'کل سرویس‌ها', count: services },
    { label: 'سرویس‌های فعال', count: active },
    { label: 'سرویس‌های تعلیق‌شده', count: suspended },
  ]

  return <dl className="overview" aria-label="خلاصه وضعیت">
    {items.map(({ label, count }) => <div key={label}><dt>{label}</dt><dd>{localNumber.format(count)}</dd></div>)}
  </dl>
}

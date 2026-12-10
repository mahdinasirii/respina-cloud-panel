import { CircleCheck, Server, Users, Pause } from 'lucide-react'
import { localNumber } from './api'
import type { Summary } from './api'
import { ErrorState, Loading } from './components'
import { useRemote } from './useRemote'

export function Overview() {
  const summary = useRemote<Summary>('/api/summary/')
  if (summary.error) return <ErrorState text={summary.error} retry={summary.refresh} />
  if (!summary.data) return <section className="panel"><Loading /></section>

  const { customers, services, active, suspended } = summary.data
  const percent = services ? Math.round(100 * active / services) : 0
  const items = [
    { label: 'مشتریان', count: customers, icon: Users, tone: 'teal' },
    { label: 'سرویس‌های فعال', count: active, icon: CircleCheck, tone: 'green' },
    { label: 'سرویس‌های تعلیق‌شده', count: suspended, icon: Pause, tone: 'amber' },
  ]

  return <section className="overview" aria-label="خلاصه وضعیت">
    <article className="fleet">
      <div className="fleet-copy"><span className="fleet-label"><Server size={17} /> سرویس‌های ابری</span><strong>{localNumber.format(services)}</strong><span>تعداد کل سرویس‌ها</span></div>
      <div className="fleet-ratio">
        <div className="ring" style={{ background: 'conic-gradient(#51dcea ' + percent + '%, #234951 0)' }} aria-hidden="true"><span>{localNumber.format(percent)}٪</span></div>
        <span>{services ? 'سهم سرویس‌های فعال' : 'هنوز سرویسی ثبت نشده'}</span>
        {services > 0 && <span className="sr-only">{localNumber.format(percent)} درصد</span>}
      </div>
    </article>
    <div className="stats">
      {items.map(({ label, count, tone, icon: Icon }) => <article className="stat" key={label}>
        <span className={'stat-mark ' + tone}><Icon size={18} /></span>
        <div><span>{label}</span><strong>{localNumber.format(count)}</strong></div>
      </article>)}
    </div>
  </section>
}

import { localNumber } from './api'
import type { Summary } from './api'
import { ErrorState, Loading } from './components'
import { useRemote } from './useRemote'

export function Overview() {
  const summary = useRemote<Summary>('/api/summary/')
  const counts = summary.data
  const activeShare = counts?.services ? (counts.active / counts.services) * 100 : 0

  return <section className="panel service-summary" aria-labelledby="service-summary-title">
    <header><h2 id="service-summary-title">وضعیت سرویس‌ها</h2></header>
    {summary.error ? <ErrorState text={summary.error} retry={summary.refresh} /> : !counts ? <Loading /> : <>
      <p className="service-total"><strong>{localNumber.format(counts.services)}</strong> سرویس ثبت‌شده</p>
      {counts.services > 0 && <div className="service-meter" dir="rtl" aria-hidden="true"><span style={{ width: activeShare + '%' }} /></div>}
      <dl className="service-counts">
        <div><dt><i className="dot is-active" />فعال</dt><dd>{localNumber.format(counts.active)}</dd></div>
        <div><dt><i className="dot is-suspended" />تعلیق‌شده</dt><dd>{localNumber.format(counts.suspended)}</dd></div>
        <div><dt>تعداد مشتریان</dt><dd>{localNumber.format(counts.customers)}</dd></div>
      </dl>
    </>}
  </section>
}

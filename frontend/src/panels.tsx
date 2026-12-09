import { useState } from 'react'
import type { FormEvent } from 'react'
import { localDate, localNumber, message, request, serviceTypes, statuses } from './api'
import type { Customer, Page, Service, Status, Summary } from './api'
import { Empty, ErrorState, Loading, Modal, Pagination } from './components'
import { CreateForm } from './forms'
import { useRemote } from './useRemote'

type PanelProps = { operator: boolean; csrf: string; notify: (text: string) => void }
const date = (value: string) => localDate.format(new Date(value))
const customerPath = (id: number) => '/api/customers/' + id + '/'

export function Customers({ operator, csrf, notify, open }: PanelProps & { open: (id: number) => void }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [create, setCreate] = useState(false)
  const params = new URLSearchParams({ page: String(page), q: query })
  const customers = useRemote<Page<Customer>>('/api/customers/?' + params)
  const summary = useRemote<Summary>('/api/summary/')
  const stats = [
    { label: 'مشتریان', count: summary.data?.customers, mark: '◎', tone: 'blue' },
    { label: 'کل سرویس‌ها', count: summary.data?.services, mark: '▤', tone: 'purple' },
    { label: 'سرویس‌های فعال', count: summary.data?.active, mark: '↗', tone: 'green' },
    { label: 'سرویس‌های تعلیق‌شده', count: summary.data?.suspended, mark: 'Ⅱ', tone: 'amber' },
  ]
  function searchCustomers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery(search.trim())
    setPage(1)
  }
  return <>
    <header className="hero">
      <div><h1>{operator ? 'مدیریت مشتریان' : 'پرونده من'}</h1><p>{operator ? 'پرونده‌ها و سرویس‌های ابری مشتریان را مدیریت کنید.' : 'اطلاعات حساب و سرویس‌های ابری خود را ببینید.'}</p></div>
      {operator && <button className="button primary" onClick={() => setCreate(true)}><span aria-hidden="true">＋</span> مشتری جدید</button>}
    </header>
    {summary.error ? <ErrorState text={summary.error} retry={summary.refresh} /> : <section className="stats" aria-label="خلاصه وضعیت">
      {stats.map(item => <article className="stat" key={item.label}><span className={'stat-mark ' + item.tone} aria-hidden="true">{item.mark}</span><div><span>{item.label}</span><strong>{item.count === undefined ? '…' : localNumber.format(item.count)}</strong></div></article>)}
    </section>}
    <section className="panel" aria-labelledby="customers-title">
      <header className="panel-heading"><h2 id="customers-title">{operator ? 'فهرست مشتریان' : 'حساب مشتری'}</h2>
        {operator && <form className="search" onSubmit={searchCustomers}>
          <input type="search" aria-label="نام، ایمیل یا شماره تماس" placeholder="نام، ایمیل یا شماره تماس" value={search} maxLength={120} onChange={event => setSearch(event.target.value)} />
          <button className="button secondary">جستجو</button>
          {query && <button className="button secondary" type="button" onClick={() => { setSearch(''); setQuery(''); setPage(1) }}>پاک‌کردن</button>}
        </form>}
      </header>
      {customers.error ? <ErrorState text={customers.error} retry={customers.refresh} />
        : !customers.data ? <Loading />
        : !customers.data.results.length ? <Empty filtered={!!query} text="هنوز مشتری‌ای ثبت نشده است." />
        : <>
          <div className="responsive-table">
            <table><thead><tr><th>نام مشتری</th><th>ایمیل</th><th>شماره تماس</th><th>تاریخ ثبت</th><th><span className="sr-only">عملیات</span></th></tr></thead>
              <tbody>{customers.data.results.map(customer => <tr key={customer.id}>
                <td data-label="نام مشتری"><span className="identity"><span className="avatar" aria-hidden="true">{customer.full_name[0]}</span><strong>{customer.full_name}</strong></span></td>
                <td data-label="ایمیل"><bdi>{customer.email}</bdi></td><td data-label="شماره تماس"><bdi>{customer.phone}</bdi></td>
                <td data-label="تاریخ ثبت">{date(customer.created_at)}</td>
                <td><a className="button text-button" href={'#/customers/' + customer.id} aria-label={'مشاهده پرونده ' + customer.full_name}>مشاهده پرونده <span aria-hidden="true">←</span></a></td>
              </tr>)}</tbody></table>
          </div>
          <Pagination page={page} count={customers.data.count} next={!!customers.data.next} previous={!!customers.data.previous} onPage={setPage} />
        </>}
    </section>
    {create && <CreateForm kind="customer" csrf={csrf} onClose={() => setCreate(false)} onCreated={customer => { setCreate(false); open(customer.id); notify('پرونده مشتری ایجاد شد.') }} />}
  </>
}

export function CustomerDetail({ id, operator, csrf, notify }: PanelProps & { id: number }) {
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [create, setCreate] = useState(false)
  const [selected, setSelected] = useState<Service | null>(null)
  const customer = useRemote<Customer>(customerPath(id))
  const params = new URLSearchParams({ status, service_type: type, page: String(page) })
  const services = useRemote<Page<Service>>(customerPath(id) + 'services/?' + params)
  if (customer.error) return <><a className="back" href="#/">→ بازگشت</a><ErrorState text={customer.error} retry={customer.refresh} /></>
  if (!customer.data) return <Loading />
  return <>
    <a className="back" href="#/">→ بازگشت به فهرست</a>
    <header className="hero detail-hero"><div><h1>{customer.data.full_name}</h1><p>پرونده مشتری · شناسه {localNumber.format(id)}</p></div>
      <div className="hero-actions"><a className="button secondary" href={'/legacy/?customer_id=' + id}>نمای PHP</a>
        {operator && <button className="button primary" onClick={() => setCreate(true)}><span aria-hidden="true">＋</span> افزودن سرویس</button>}</div>
    </header>
    <dl className="contact-strip"><div><dt>ایمیل</dt><dd><bdi>{customer.data.email}</bdi></dd></div><div><dt>شماره تماس</dt><dd><bdi>{customer.data.phone}</bdi></dd></div><div><dt>تاریخ ثبت</dt><dd>{date(customer.data.created_at)}</dd></div></dl>
    <section className="panel">
      <header className="panel-heading"><h2>سرویس‌های ابری</h2><div className="filters">
        <label><span className="sr-only">وضعیت سرویس</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">همه وضعیت‌ها</option>{Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label><span className="sr-only">نوع سرویس</span><select value={type} onChange={event => { setType(event.target.value); setPage(1) }}><option value="">همه نوع‌ها</option>{Object.entries(serviceTypes).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        {(status || type) && <button className="button secondary" onClick={() => { setStatus(''); setType(''); setPage(1) }}>پاک‌کردن</button>}
      </div></header>
      {services.error ? <ErrorState text={services.error} retry={services.refresh} />
        : !services.data ? <Loading />
        : !services.data.results.length ? <Empty filtered={!!(status || type)} text="برای این مشتری هنوز سرویسی ثبت نشده است." />
        : <>
          <div className="responsive-table"><table>
            <thead><tr><th>نام سرویس</th><th>نوع سرویس</th><th>وضعیت</th><th>تاریخ ایجاد</th>{operator && <th><span className="sr-only">عملیات</span></th>}</tr></thead>
            <tbody>{services.data.results.map(service => <tr key={service.id}>
              <td data-label="نام سرویس"><strong><bdi>{service.name}</bdi></strong><small className="row-meta">شناسه {localNumber.format(service.id)}</small></td>
              <td data-label="نوع سرویس">{serviceTypes[service.service_type]}</td>
              <td data-label="وضعیت"><span className={'badge ' + service.status}>{statuses[service.status]}</span></td>
              <td data-label="تاریخ ایجاد">{date(service.created_at)}</td>
              {operator && <td><button className="button text-button" onClick={() => setSelected(service)} aria-label={'تغییر وضعیت ' + service.name}>تغییر وضعیت</button></td>}
            </tr>)}</tbody>
          </table></div>
          <Pagination page={page} count={services.data.count} next={!!services.data.next} previous={!!services.data.previous} onPage={setPage} />
        </>}
    </section>
    {create && <CreateForm kind="service" csrf={csrf} customerId={id} onClose={() => setCreate(false)} onCreated={() => { setCreate(false); setStatus(''); setType(''); setPage(1); services.refresh(); notify('سرویس جدید ثبت شد.') }} />}
    {selected && <ConfirmStatus service={selected} csrf={csrf} close={() => setSelected(null)} save={() => { setSelected(null); if (services.data?.results.length === 1 && page > 1 && status) setPage(page - 1); services.refresh(); notify('وضعیت سرویس تغییر کرد.') }} />}
  </>
}

function ConfirmStatus({ service, csrf, close, save }: { service: Service; csrf: string; close: () => void; save: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const target: Status = service.status === 'active' ? 'suspended' : 'active'
  async function update() {
    setBusy(true)
    setError('')
    try {
      await request(customerPath(service.customer) + 'services/' + service.id + '/status/', { method: 'PATCH', body: JSON.stringify({ status: target }) }, csrf)
      save()
    } catch (error) {
      setError(message(error))
    } finally {
      setBusy(false)
    }
  }
  return <Modal title="تغییر وضعیت سرویس" busy={busy} onClose={close}>
    <p>وضعیت <strong><bdi>{service.name}</bdi></strong> به «{statuses[target]}» تغییر کند؟</p>
    {error && <ErrorState text={error} />}
    <div className="form-actions"><button className="button primary" disabled={busy} onClick={update}>{busy ? 'در حال ذخیره…' : 'تأیید تغییر'}</button><button className="button secondary" disabled={busy} onClick={close}>انصراف</button></div>
  </Modal>
}

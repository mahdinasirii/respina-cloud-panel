import { ArrowLeft, ArrowRight, CalendarDays, CodeXml, Mail, Phone, Plus, Search, Server, Users } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { localDate, localNumber, message, request, serviceTypes, statuses } from './api'
import type { Customer, Page, Service, Status, StatusEvent } from './api'
import { Empty, ErrorState, Loading, Modal, Pagination } from './components'
import { CreateForm } from './forms'
import { useRemote } from './useRemote'
import { Overview } from './overview'

type PanelProps = { operator: boolean; csrf: string; notify: (text: string) => void }
const date = (value: string) => localDate.format(new Date(value))
const customerPath = (id: number) => '/api/customers/' + id + '/'

export function Customers({ csrf, notify, open, overview }: PanelProps & { open: (id: number) => void; overview: boolean }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [create, setCreate] = useState(false)
  const params = new URLSearchParams(overview ? { page_size: '6' } : { page: String(page), q: query })
  const customers = useRemote<Page<Customer>>('/api/customers/?' + params)
  function searchCustomers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery(search.trim())
    setPage(1)
  }
  return <>
    <header className="page-heading">
      <div><h1>{overview ? 'نمای کلی' : 'مشتریان'}</h1></div>
      <button className="button primary" onClick={() => setCreate(true)}><Plus size={18} /> ثبت مشتری</button>
    </header>
    <div className={overview ? 'overview-layout' : undefined}>
    <section className="panel" aria-labelledby="customers-title">
      <header className="panel-heading"><div className="panel-title"><span className="section-icon"><Users size={19} /></span><h2 id="customers-title">{overview ? 'مشتریان اخیر' : 'فهرست مشتریان'}</h2></div>
        {overview ? <a className="button text-button" href="#/customers">مشاهده همه <ArrowLeft size={15} /></a> : <form className="search" onSubmit={searchCustomers}>
          <div className="search-field"><Search size={17} /><input type="search" aria-label="نام، ایمیل یا شماره تماس" placeholder="نام، ایمیل یا شماره تماس" value={search} maxLength={120} onChange={event => setSearch(event.target.value)} /></div>
          <button className="button secondary">جست‌وجو</button>
          {query && <button className="button secondary" type="button" onClick={() => { setSearch(''); setQuery(''); setPage(1) }}>پاک‌کردن</button>}
        </form>}
      </header>
      {customers.error ? <ErrorState text={customers.error} retry={customers.refresh} />
        : !customers.data ? <Loading />
        : !customers.data.results.length ? <Empty filtered={!!query} text="هنوز مشتری‌ای ثبت نشده است." />
        : <>
          <div className="responsive-table">
            <table><thead><tr><th>نام مشتری</th><th>ایمیل</th>{!overview && <th>شماره تماس</th>}<th>تاریخ ثبت</th><th><span className="sr-only">عملیات</span></th></tr></thead>
              <tbody>{customers.data.results.map(customer => <tr key={customer.id}>
                <td data-label="نام مشتری"><span className="identity"><strong>{customer.full_name}</strong><small>شناسه {localNumber.format(customer.id)}</small></span></td>
                <td data-label="ایمیل"><bdi>{customer.email}</bdi></td>{!overview && <td data-label="شماره تماس"><bdi>{customer.phone}</bdi></td>}
                <td data-label="تاریخ ثبت">{date(customer.created_at)}</td>
                <td><a className="button text-button" href={'#/customers/' + customer.id} aria-label={'مشاهده پرونده ' + customer.full_name}>مشاهده پرونده <ArrowLeft size={15} /></a></td>
              </tr>)}</tbody></table>
          </div>
          {!overview && <Pagination page={page} count={customers.data.count} next={!!customers.data.next} previous={!!customers.data.previous} onPage={setPage} />}
        </>}
    </section>
    {overview && <Overview />}
    </div>
    {create && <CreateForm kind="customer" csrf={csrf} onClose={() => setCreate(false)} onCreated={customer => { setCreate(false); open(customer.id); notify('پرونده مشتری ایجاد شد.') }} />}
  </>
}

export function CustomerHome(props: PanelProps) {
  const customers = useRemote<Page<Customer>>('/api/customers/?page_size=1')
  if (customers.error) return <ErrorState text={customers.error} retry={customers.refresh} />
  if (!customers.data) return <Loading />
  const customer = customers.data.results[0]
  return customer
    ? <CustomerDetail {...props} id={customer.id} />
    : <section className="panel"><Empty filtered={false} text="پرونده‌ای به حساب شما متصل نیست." /></section>
}

export function CustomerDetail({ id, operator, csrf, notify }: PanelProps & { id: number }) {
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [create, setCreate] = useState(false)
  const [selected, setSelected] = useState<Service | null>(null)
  const [history, setHistory] = useState<Service | null>(null)
  const customer = useRemote<Customer>(customerPath(id))
  const params = new URLSearchParams({ status, service_type: type, page: String(page) })
  const services = useRemote<Page<Service>>(customerPath(id) + 'services/?' + params)
  if (customer.error) return <><a className="back" href="#/customers"><ArrowRight size={17} /> بازگشت</a><ErrorState text={customer.error} retry={customer.refresh} /></>
  if (!customer.data) return <Loading />
  return <>
    {operator && <a className="back" href="#/customers"><ArrowRight size={17} /> بازگشت به مشتریان</a>}
    <header className="page-heading detail-heading"><div className="profile-name"><div><h1>{customer.data.full_name}</h1><p>پرونده مشتری · شناسه {localNumber.format(id)}</p></div></div>
      {operator && <div className="hero-actions">
        <a className="button secondary" href={'/legacy/?customer_id=' + id}><CodeXml size={17} /> نمای PHP</a>
        <button className="button primary" onClick={() => setCreate(true)}><Plus size={18} /> افزودن سرویس</button>
      </div>}
    </header>
    <dl className="contact-strip"><div><dt><Mail size={16} /> ایمیل</dt><dd><bdi>{customer.data.email}</bdi></dd></div><div><dt><Phone size={16} /> شماره تماس</dt><dd><bdi>{customer.data.phone}</bdi></dd></div><div><dt><CalendarDays size={16} /> تاریخ ثبت</dt><dd>{date(customer.data.created_at)}</dd></div></dl>
    <section className="panel">
      <header className="panel-heading"><div className="panel-title"><span className="section-icon"><Server size={19} /></span><h2>سرویس‌های ابری</h2></div><div className="filters">
        <select aria-label="وضعیت سرویس" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">همه وضعیت‌ها</option>{Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>
        <select aria-label="نوع سرویس" value={type} onChange={event => { setType(event.target.value); setPage(1) }}><option value="">همه نوع‌ها</option>{Object.entries(serviceTypes).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>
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
              {operator && <td><button className="button text-button" onClick={() => setSelected(service)} aria-label={'تغییر وضعیت ' + service.name}>تغییر وضعیت</button><button className="button text-button" onClick={() => setHistory(service)} aria-label={'تاریخچه ' + service.name}>تاریخچه</button></td>}
            </tr>)}</tbody>
          </table></div>
          <Pagination page={page} count={services.data.count} next={!!services.data.next} previous={!!services.data.previous} onPage={setPage} />
        </>}
    </section>
    {create && <CreateForm kind="service" csrf={csrf} customerId={id} onClose={() => setCreate(false)} onCreated={() => { setCreate(false); setStatus(''); setType(''); setPage(1); services.refresh(); notify('سرویس جدید ثبت شد.') }} />}
    {history && <StatusHistory service={history} close={() => setHistory(null)} />}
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
    <p className="confirm-copy">وضعیت <strong><bdi>{service.name}</bdi></strong> به «{statuses[target]}» تغییر کند؟</p>
    {error && <ErrorState text={error} />}
    <div className="form-actions"><button className="button primary" disabled={busy} onClick={update}>{busy ? 'در حال ذخیره…' : 'تأیید تغییر'}</button><button className="button secondary" disabled={busy} onClick={close}>انصراف</button></div>
  </Modal>
}

const eventDate = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran',
})

function StatusHistory({ service, close }: { service: Service; close: () => void }) {
  const [page, setPage] = useState(1)
  const events = useRemote<Page<StatusEvent>>(
    customerPath(service.customer) + 'services/' + service.id + '/history/?page=' + page,
  )
  return <Modal title="تاریخچه وضعیت سرویس" busy={false} onClose={close}>
    <p className="confirm-copy"><strong><bdi>{service.name}</bdi></strong></p>
    {events.error ? <ErrorState text={events.error} retry={events.refresh} />
      : !events.data ? <Loading />
      : !events.data.results.length ? <Empty filtered={false} text="هنوز تغییری برای این سرویس ثبت نشده است." />
      : <>
        <ul className="status-history">{events.data.results.map(event => <li key={event.id}>
          <strong>{statuses[event.previous_status]} ← {statuses[event.status]}</strong>
          <span><bdi>{event.actor_label}</bdi> · {eventDate.format(new Date(event.created_at))}</span>
        </li>)}</ul>
        <Pagination page={page} count={events.data.count} next={!!events.data.next} previous={!!events.data.previous} onPage={setPage} />
      </>}
  </Modal>
}

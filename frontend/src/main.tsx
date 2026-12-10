import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronLeft, LayoutGrid, LogOut, Users, X } from 'lucide-react'
import { message, request } from './api'
import type { Session } from './api'
import { Brand, ErrorState, Loading } from './components'
import { Login } from './forms'
import { CustomerDetail, Customers } from './panels'
import { useRemote } from './useRemote'
import '@fontsource-variable/vazirmatn'
import './style.css'

function readRoute() {
  const hash = window.location.hash
  const match = /^#\/customers\/([1-9][0-9]*)$/.exec(hash)
  const id = match ? Number(match[1]) : null
  return { id: id && Number.isSafeInteger(id) ? id : null, directory: hash === '#/customers' || !!match }
}

function App() {
  const initial = useRemote<Session>('/api/session/')
  const [session, setSession] = useState<Session | null>(null)
  const [route, setRoute] = useState(readRoute)
  const [notice, setNotice] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [leaving, setLeaving] = useState(false)
  const current = session ?? initial.data

  useEffect(() => {
    function update() { setRoute(readRoute()) }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  if (!current) return <main className="bootstrap">{initial.error ? <ErrorState text={initial.error} retry={initial.refresh} /> : <Loading />}</main>
  if (!current.user) return <Login session={current} onLogin={setSession} />

  const props = { operator: current.user.operator, csrf: current.csrf_token, notify: setNotice }
  const overview = props.operator && !route.directory

  async function signOut(csrf: string) {
    setLeaving(true)
    setLogoutError('')
    try {
      setSession(await request<Session>('/api/session/', { method: 'DELETE' }, csrf))
      setNotice('')
      window.location.hash = '/'
    } catch (error) {
      setLogoutError(message(error))
    } finally {
      setLeaving(false)
    }
  }

  return <div className="shell">
    <aside className="sidebar">
      <Brand />
      <nav aria-label="منوی پنل">
        {props.operator && <a className="nav-link" href="#/" aria-current={overview ? 'page' : undefined}><LayoutGrid size={18} />نمای کلی</a>}
        <a className="nav-link" href="#/customers" aria-current={!overview ? 'page' : undefined}><Users size={18} />{props.operator ? 'مشتریان' : 'پرونده من'}</a>
      </nav>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="breadcrumb"><span>عملیات ابری</span><ChevronLeft size={15} /><strong>{route.id ? 'جزئیات پرونده' : overview ? 'نمای کلی' : props.operator ? 'مشتریان' : 'پرونده من'}</strong></div>
        <div className="account">
          <span className="account-avatar" aria-hidden="true">{[...current.user.name][0]}</span>
          <span className="user-name">{current.user.name}<small>{props.operator ? 'اپراتور' : 'مشتری'}</small></span>
          <button className="icon-button logout-button" type="button" title="خروج" aria-label="خروج" disabled={leaving} onClick={() => signOut(current.csrf_token)}><LogOut size={17} /></button>
        </div>
      </header>
      <main className="content">
        {logoutError && <ErrorState text={logoutError} />}
        {route.id ? <CustomerDetail key={route.id} {...props} id={route.id} /> : <Customers key={overview ? 'overview' : 'directory'} {...props} overview={overview} open={customerId => { window.location.hash = '/customers/' + customerId }} />}
      </main>
    </div>
    {notice && <div className="toast"><span role="status">✓ {notice}</span><button className="icon-button" type="button" aria-label="بستن اعلان" onClick={() => setNotice('')}><X size={17} /></button></div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)

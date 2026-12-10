import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutGrid, LogOut, Menu, Users, X } from 'lucide-react'
import { message, request } from './api'
import type { Session } from './api'
import { Brand, ErrorState, Loading } from './components'
import { Login } from './forms'
import { CustomerDetail, CustomerHome, Customers } from './panels'
import { useRemote } from './useRemote'
import '@fontsource-variable/vazirmatn'
import './style.css'

function readRoute() {
  const hash = window.location.hash
  const match = /^#\/customers\/([1-9][0-9]*)$/.exec(hash)
  const id = match ? Number(match[1]) : null
  return { id: id && Number.isSafeInteger(id) ? id : null, overview: hash === '' || hash === '#/' || hash === '#/overview' }
}

function App() {
  const initial = useRemote<Session>('/api/session/')
  const [session, setSession] = useState<Session | null>(null)
  const [route, setRoute] = useState(readRoute)
  const [notice, setNotice] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const current = session ?? initial.data

  useEffect(() => {
    function update() { setRoute(readRoute()); setMenuOpen(false) }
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
  const overview = props.operator && route.overview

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
    <header className="mobile-header">
      <Brand />
      <button className="icon-button" type="button" aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'} aria-controls="panel-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
    </header>
    <aside id="panel-navigation" className={menuOpen ? 'sidebar is-open' : 'sidebar'}>
      <a href="#/" className="home-link"><Brand /></a>
      <nav className="side-nav" aria-label="منوی پنل">
        {props.operator && <a className="nav-link" href="#/overview" onClick={() => setMenuOpen(false)} aria-current={overview ? 'page' : undefined}><LayoutGrid size={18} />نمای کلی</a>}
        <a className="nav-link" href="#/customers" onClick={() => setMenuOpen(false)} aria-current={!overview ? 'page' : undefined}><Users size={18} />{props.operator ? 'مشتریان' : 'پرونده من'}</a>
      </nav>
      <div className="account">
        <span className="user-name"><bdi>{current.user.name}</bdi><small>{props.operator ? 'اپراتور' : 'مشتری'}</small></span>
        <button className="icon-button logout-button" type="button" title="خروج" aria-label="خروج" disabled={leaving} onClick={() => signOut(current.csrf_token)}><LogOut size={17} /></button>
      </div>
    </aside>
    <main className="content">
      {logoutError && <ErrorState text={logoutError} />}
      {route.id
        ? <CustomerDetail key={route.id} {...props} id={route.id} />
        : props.operator
          ? <Customers key={overview ? 'overview' : 'directory'} {...props} overview={overview} open={customerId => { window.location.hash = '/customers/' + customerId }} />
          : <CustomerHome {...props} />}
    </main>
    {notice && <div className="toast"><span role="status">✓ {notice}</span><button className="icon-button" type="button" aria-label="بستن اعلان" onClick={() => setNotice('')}><X size={17} /></button></div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)

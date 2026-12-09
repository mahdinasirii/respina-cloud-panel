import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { message, request } from './api'
import type { Session } from './api'
import { Brand, ErrorState, Loading } from './components'
import { Login } from './forms'
import { CustomerDetail, Customers } from './panels'
import { useRemote } from './useRemote'
import '@fontsource-variable/vazirmatn'
import './style.css'

function routeCustomer() {
  const match = /^#\/customers\/([1-9][0-9]*)$/.exec(window.location.hash)
  const id = match && Number(match[1])
  return id && Number.isSafeInteger(id) ? id : null
}

function App() {
  const initial = useRemote<Session>('/api/session/')
  const [session, setSession] = useState<Session | null>(null)
  const [id, setId] = useState(routeCustomer)
  const [notice, setNotice] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [leaving, setLeaving] = useState(false)
  const current = session ?? initial.data

  useEffect(() => {
    function update() { setId(routeCustomer()) }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])

  if (!current) return <main className="bootstrap">{initial.error ? <ErrorState text={initial.error} retry={initial.refresh} /> : <Loading />}</main>
  if (!current.user) return <Login session={current} onLogin={setSession} />

  const props = { operator: current.user.operator, csrf: current.csrf_token, notify: setNotice }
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
    <aside className="sidebar"><Brand /><nav aria-label="منوی پنل"><a className="nav-link" href="#/" aria-current={id ? undefined : 'page'}><span aria-hidden="true">▦</span>{props.operator ? 'مشتریان' : 'پرونده من'}</a></nav></aside>
    <div className="workspace"><header className="topbar"><span className="workspace-name">مدیریت سرویس‌های ابری</span><div className="account"><span className="user-name">{current.user.name}<small>{props.operator ? 'اپراتور' : 'مشتری'}</small></span><button className="button secondary" disabled={leaving} onClick={() => signOut(current.csrf_token)}>{leaving ? 'در حال خروج…' : 'خروج'}</button></div></header>
      <main className="content">
        {logoutError && <ErrorState text={logoutError} />}
        {id ? <CustomerDetail key={id} {...props} id={id} /> : <Customers {...props} open={customerId => { window.location.hash = '/customers/' + customerId }} />}
      </main>
    </div>
    {notice && <div role="status" className="toast">✓ {notice}</div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)

import { useState } from 'react'
import type { FormEvent } from 'react'
import { message, request, serviceTypes } from './api'
import type { Customer, Service } from './api'
import { Brand, ErrorState, Modal } from './components'
import type { Session } from './api'

export function Login({ session, onLogin }: { session: Session; onLogin: (session: Session) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setBusy(true)
    try {
      onLogin(await request<Session>('/api/session/', { method: 'POST', body: JSON.stringify(data) }, session.csrf_token))
    } catch (error) {
      setError(message(error))
    } finally {
      setBusy(false)
    }
  }
  return <main className="login-page">
    <section className="login-intro">
      <Brand />
      <div className="login-copy"><p>مرکز عملیات ابری</p><h1>مشتریان و سرویس‌ها، در یک پنل</h1><p>پرونده مشتریان را ببینید و وضعیت سرویس‌های ابری را مدیریت کنید.</p></div>
    </section>
    <section className="login-side">
      <form onSubmit={submit} className="form-stack login-form">
        <div><h2>ورود به پنل</h2><p>نام کاربری و رمز عبور خود را وارد کنید.</p></div>
        <label>نام کاربری<input dir="ltr" name="username" autoComplete="username" maxLength={150} required /></label>
        <label>رمز عبور<input dir="ltr" name="password" type="password" autoComplete="current-password" maxLength={256} required /></label>
        {error && <ErrorState text={error} />}
        <button className="button primary" disabled={busy}>{busy ? 'در حال ورود…' : 'ورود'}</button>
      </form>
    </section>
  </main>
}

type CommonProps = { csrf: string; onClose: () => void }

export function CreateForm(props: CommonProps & ({ kind: 'customer'; onCreated: (item: Customer) => void } | { kind: 'service'; customerId: number; onCreated: (item: Service) => void })) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const customer = props.kind === 'customer'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const options = { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) }
    setBusy(true)
    setError('')
    try {
      if (props.kind === 'customer') {
        props.onCreated(await request<Customer>('/api/customers/', options, props.csrf))
      } else {
        props.onCreated(await request<Service>('/api/customers/' + props.customerId + '/services/', options, props.csrf))
      }
    } catch (error) {
      setError(message(error))
    } finally {
      setBusy(false)
    }
  }

  return <Modal title={customer ? 'ثبت مشتری جدید' : 'افزودن سرویس'} busy={busy} onClose={props.onClose}>
    <form className="form-stack" onSubmit={submit}>
      {customer ? <>
        <label>نام و نام خانوادگی<input name="full_name" autoComplete="name" maxLength={120} required autoFocus /></label>
        <label>ایمیل<input dir="ltr" name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <label>شماره تماس<input dir="ltr" name="phone" type="tel" autoComplete="tel" maxLength={32} required /></label>
      </> : <>
        <label>نام سرویس<input name="name" maxLength={100} required autoFocus /></label>
        <label>نوع سرویس<select name="service_type" required>{Object.entries(serviceTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </>}
      {error && <ErrorState text={error} />}
      <div className="form-actions"><button className="button primary" disabled={busy}>{busy ? 'در حال ثبت…' : 'ثبت'}</button><button className="button secondary" type="button" disabled={busy} onClick={props.onClose}>انصراف</button></div>
    </form>
  </Modal>
}

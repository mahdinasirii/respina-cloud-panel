import { ArrowLeft, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { message, request, serviceTypes } from './api'
import type { Customer, Service } from './api'
import { Brand, ErrorState, Modal } from './components'
import type { Session } from './api'

export function Login({ session, onLogin }: { session: Session; onLogin: (session: Session) => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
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
    <aside className="login-intro">
      <Brand />
      <div className="infrastructure" aria-hidden="true">
        <div className="network-orbit orbit-one" /><div className="network-orbit orbit-two" /><div className="network-orbit orbit-three" />
        <div className="network-core"><span /><span /><span /></div>
        <i className="network-node node-one" /><i className="network-node node-two" /><i className="network-node node-three" />
      </div>
    </aside>
    <section className="login-side">
      <form onSubmit={submit} className="form-stack login-form">
        <div className="login-title"><span className="login-icon"><LockKeyhole size={21} /></span><h1>ورود به پنل</h1><p>با حساب اپراتور یا مشتری وارد شوید.</p></div>
        <label>نام کاربری<input dir="ltr" name="username" autoComplete="username" maxLength={150} required /></label>
        <label>رمز عبور<span className="password-field"><input dir="ltr" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" maxLength={256} required /><button type="button" className="icon-button password-toggle" aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'} onClick={() => setShowPassword(previous => !previous)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
        {error && <ErrorState text={error} />}
        <button className="button primary login-submit" disabled={busy}>{busy ? 'در حال ورود…' : 'ورود به پنل'} <ArrowLeft size={17} /></button>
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

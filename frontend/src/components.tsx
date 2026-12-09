import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { localNumber } from './api'

export function Brand() {
  return <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><div><strong>فضای ابری</strong><small>پنل مدیریت سرویس‌ها</small></div></div>
}

export function Loading() {
  return <div role="status" className="state"><span className="spinner" aria-hidden="true" /> در حال دریافت اطلاعات…</div>
}

export function ErrorState({ text, retry }: { text: string; retry?: () => void }) {
  return <div role="alert" className="error-state"><span>{text}</span>{retry && <button className="button secondary" type="button" onClick={retry}>تلاش دوباره</button>}</div>
}

export function Empty({ filtered, text }: { filtered: boolean; text: string }) {
  return <div className="state empty"><span aria-hidden="true">◎</span><strong>{filtered ? 'نتیجه‌ای پیدا نشد' : text}</strong>{filtered && <small>عبارت جستجو یا فیلترها را تغییر دهید.</small>}</div>
}

export function Pagination({ page, count, previous, next, onPage }: { page: number; count: number; previous: boolean; next: boolean; onPage: (page: number) => void }) {
  return <nav className="pagination" aria-label="صفحه‌بندی">
    <span>{localNumber.format(count)} نتیجه · صفحه {localNumber.format(page)}</span>
    <div>
      <button className="button secondary" type="button" disabled={!previous} onClick={() => onPage(page - 1)}>قبلی</button>
      <button className="button secondary" type="button" disabled={!next} onClick={() => onPage(page + 1)}>بعدی</button>
    </div>
  </nav>
}

export function Modal({ title, onClose, busy, children }: { title: string; onClose: () => void; busy: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby="modal-title" onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" type="button" onClick={onClose} disabled={busy} aria-label="بستن">×</button></div>
    {children}
  </dialog>
}

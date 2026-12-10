export type Session = { user: { name: string; operator: boolean } | null; csrf_token: string }
export type Customer = { id: number; full_name: string; email: string; phone: string; created_at: string }
export type Status = 'active' | 'suspended'
export type ServiceType = 'cloud_server' | 'vps' | 'storage'
export type Service = { id: number; customer: number; name: string; service_type: ServiceType; status: Status; created_at: string }
export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] }
export type StatusEvent = { id: number; previous_status: Status; status: Status; actor_label: string; created_at: string }
export type Summary = { customers: number; services: number; active: number; suspended: number }
export const serviceTypes: Record<ServiceType, string> = { cloud_server: 'سرور ابری', vps: 'سرور مجازی', storage: 'فضای ذخیره‌سازی' }
export const statuses: Record<Status, string> = { active: 'فعال', suspended: 'تعلیق‌شده' }

const fieldNames: Record<string, string> = {
  full_name: 'نام و نام خانوادگی', email: 'ایمیل', phone: 'شماره تماس',
  name: 'نام سرویس', service_type: 'نوع سرویس', status: 'وضعیت',
}

export async function request<T>(path: string, options: RequestInit = {}, csrf?: string): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body) headers.set('Content-Type', 'application/json')
  if (csrf) headers.set('X-CSRFToken', csrf)
  const response = await fetch(path, { ...options, headers, credentials: 'same-origin' })
  if (response.ok) return response.json() as Promise<T>
  const error = await response.json().catch(() => null)
  if (response.status === 404) throw new Error('اطلاعات درخواستی در دسترس نیست.')
  if (typeof error?.detail === 'string') {
    if (response.status === 403 && /^[A-Za-z]/.test(error.detail)) {
      throw new Error('دسترسی به این عملیات مجاز نیست. در صورت نیاز دوباره وارد شوید.')
    }
    throw new Error(error.detail)
  }
  const fields = Object.entries(error ?? {}).flatMap(([key, value]) =>
    Array.isArray(value) ? value.map(message => fieldNames[key] ? fieldNames[key] + ' — ' + message : String(message)) : [],
  )
  throw new Error(fields.join(' / ') || 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.')
}

export function message(error: unknown) {
  if (error instanceof TypeError) return 'اتصال به سرور برقرار نشد. دوباره تلاش کنید.'
  return error instanceof Error ? error.message : 'خطایی رخ داد.'
}

export const localNumber = new Intl.NumberFormat('fa-IR')
export const localDate = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Tehran' })

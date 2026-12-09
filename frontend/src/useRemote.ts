import { useEffect, useState } from 'react'
import { message, request } from './api'

type Result<T> = { key: string; data: T | null; error: string }

export function useRemote<T>(url: string) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)
  const key = url + '::' + version
  useEffect(() => {
    const controller = new AbortController()
    request<T>(url, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult({ key, data, error: '' }) })
      .catch(error => { if (!controller.signal.aborted) setResult({ key, data: null, error: message(error) }) })
    return () => controller.abort()
  }, [url, key])
  return {
    data: result?.key === key ? result.data : null,
    error: result?.key === key ? result.error : '',
    refresh: () => setVersion(value => value + 1),
  }
}

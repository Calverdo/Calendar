import { useEffect, useState } from 'react'
import { hasRequiredLegalLinks, loadTenantConfig } from './tenantConfig.ts'
import type { CalendarOptions } from './options.ts'

const PREFIX = '[calendar]'

type Loaded =
  { key: string; status: 'ready'; options: CalendarOptions } | { key: string; status: 'unavailable' | 'failed' }

export function useTenantConfig(tenant: string | undefined, apiBaseUrl: string, enabled: boolean, attempt: number) {
  const key = enabled && tenant ? `${attempt}\n${apiBaseUrl}\n${tenant}` : null
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (key === null || !tenant) return
    const controller = new AbortController()
    loadTenantConfig(apiBaseUrl, tenant, controller.signal)
      .then((result) => {
        if (!result.available) {
          console.error(
            `${PREFIX} The tenant "${tenant}" is not available. Its settings need an imprint and a privacy link, and an owner has to accept the current terms in the host dashboard.`,
          )
          setLoaded({ key, status: 'unavailable' })
          return
        }
        if (result.issues.length > 0) console.warn(`${PREFIX} Tenant configuration:\n- ${result.issues.join('\n- ')}`)
        if (!hasRequiredLegalLinks(result.options)) {
          console.error(
            `${PREFIX} The tenant "${tenant}" is not available. Set legal.imprintUrl and legal.privacyUrl (https) in its settings.`,
          )
          setLoaded({ key, status: 'unavailable' })
          return
        }
        setLoaded({ key, status: 'ready', options: result.options })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(`${PREFIX} Could not load the tenant configuration.`, error)
        setLoaded({ key, status: 'failed' })
      })
    return () => controller.abort()
  }, [key, tenant, apiBaseUrl])

  if (key === null) return { status: 'ready' as const, options: null }
  if (loaded?.key !== key) return { status: 'loading' as const, options: null }
  return loaded.status === 'ready'
    ? { status: 'ready' as const, options: loaded.options }
    : { status: loaded.status, options: null }
}

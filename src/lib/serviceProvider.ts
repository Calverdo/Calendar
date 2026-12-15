import { useEffect, useState } from 'react'
import { isRecord } from '../utils/parse.ts'
import { isLegalUrl, type LegalLinks } from './options.ts'

export type ServiceProvider = LegalLinks & { name: string; aboutUrl?: string; logo?: string }

const PROVIDER_LINK_NAMES = ['imprintUrl', 'privacyUrl', 'aboutUrl'] as const

const PREFIX = '[calendar]'
const MAX_PROVIDER_NAME = 100
const MAX_LOGO_LENGTH = 32_768
const LOGO = /^data:image\/(?:svg\+xml|png|webp)[;,]/

const isLogo = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_LOGO_LENGTH && LOGO.test(value)

export const toProvider = (value: unknown, issues: string[]): ServiceProvider | null => {
  const name = isRecord(value) && typeof value.name === 'string' ? value.name.trim() : ''
  if (!isRecord(value) || name === '' || name.length > MAX_PROVIDER_NAME) {
    issues.push('The service provider needs a name of at most 100 characters.')
    return null
  }
  const provider: ServiceProvider = { name }
  for (const key of PROVIDER_LINK_NAMES) {
    const url = value[key]
    if (isLegalUrl(url)) provider[key] = url.trim()
    else if (url !== undefined) issues.push(`The service provider link "${key}" is not an https address.`)
  }
  if (isLogo(value.logo)) provider.logo = value.logo
  else if (value.logo !== undefined) issues.push('The service provider logo is not a data: image of at most 32 KB.')
  return provider
}

const normalizeUrl = (value: string) => {
  const url = new URL(value)
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}${url.search}${url.hash}`
}

export const withoutSharedLinks = (provider: ServiceProvider, own: LegalLinks): ServiceProvider => {
  const ownUrls = new Set(
    [own.imprintUrl, own.privacyUrl].filter((url): url is string => isLegalUrl(url)).map(normalizeUrl),
  )
  const rest: ServiceProvider = { ...provider }
  for (const key of ['imprintUrl', 'privacyUrl'] as const) {
    const url = provider[key]
    if (url && ownUrls.has(normalizeUrl(url))) delete rest[key]
  }
  return rest
}

export const serviceProviderUrl = (apiBaseUrl: string) => `${apiBaseUrl.replace(/\/+$/, '')}/provider`

export async function loadServiceProvider(apiBaseUrl: string, signal?: AbortSignal) {
  const response = await fetch(serviceProviderUrl(apiBaseUrl), {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    signal,
  })
  if (response.status === 404) return { provider: null, issues: [] }
  if (!response.ok) throw new Error(`The service provider answered ${response.status}.`)
  const issues: string[] = []
  return { provider: toProvider(await response.json(), issues), issues }
}

type Loaded = { key: string; provider: ServiceProvider | null }

export function useServiceProvider(apiBaseUrl: string, enabled: boolean) {
  const key = enabled ? apiBaseUrl : null
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    loadServiceProvider(key, controller.signal)
      .then(({ provider, issues }) => {
        if (issues.length > 0) console.warn(`${PREFIX} Service provider:\n- ${issues.join('\n- ')}`)
        setLoaded({ key, provider })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.warn(`${PREFIX} Could not load the service provider.`, error)
        setLoaded({ key, provider: null })
      })
    return () => controller.abort()
  }, [key])

  return key !== null && loaded?.key === key ? loaded.provider : null
}

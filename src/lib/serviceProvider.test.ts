import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadServiceProvider, toProvider, withoutSharedLinks } from './serviceProvider.ts'

describe('toProvider', () => {
  it('keeps the name and only https links', () => {
    const issues: string[] = []
    const provider = toProvider(
      { name: ' Calverdo ', imprintUrl: 'https://calverdo.example/imprint', privacyUrl: 'http://x.example' },
      issues,
    )
    expect(provider).toEqual({ name: 'Calverdo', imprintUrl: 'https://calverdo.example/imprint' })
    expect(issues).toHaveLength(1)
  })

  it('keeps a small data: image as logo and ignores other logos', () => {
    const logo = 'data:image/svg+xml;base64,PHN2Zy8+'
    expect(toProvider({ name: 'Calverdo', logo }, [])).toEqual({ name: 'Calverdo', logo })
    const issues: string[] = []
    expect(toProvider({ name: 'Calverdo', logo: 'https://calverdo.example/logo.svg' }, issues)).toEqual({
      name: 'Calverdo',
    })
    expect(toProvider({ name: 'Calverdo', logo: `data:image/png;base64,${'A'.repeat(40_000)}` }, [])).toEqual({
      name: 'Calverdo',
    })
    expect(issues).toHaveLength(1)
  })

  it('keeps the about page of the provider', () => {
    expect(toProvider({ name: 'Calverdo', aboutUrl: 'https://calverdo.example/about' }, [])).toEqual({
      name: 'Calverdo',
      aboutUrl: 'https://calverdo.example/about',
    })
  })

  it('ignores a provider without a name', () => {
    expect(toProvider({ imprintUrl: 'https://calverdo.example/imprint' }, [])).toBeNull()
    expect(toProvider({ name: 'x'.repeat(101) }, [])).toBeNull()
  })
})

describe('loadServiceProvider', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('loads the provider without credentials', async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ name: 'Calverdo', privacyUrl: 'https://calverdo.example/privacy' })),
    )
    vi.stubGlobal('fetch', fetchMock)
    const { provider } = await loadServiceProvider('https://api.example.com/v2/')
    expect(provider).toEqual({ name: 'Calverdo', privacyUrl: 'https://calverdo.example/privacy' })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/v2/provider',
      expect.objectContaining({ credentials: 'omit' }),
    )
  })

  it('has no provider when the backend does not know one', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 404 })),
    )
    expect((await loadServiceProvider('/api')).provider).toBeNull()
  })
})

describe('withoutSharedLinks', () => {
  const calverdo = {
    name: 'Calverdo',
    imprintUrl: 'https://calverdo.example/impressum',
    privacyUrl: 'https://calverdo.example/datenschutz',
  }

  it('keeps the about page when the host uses the same legal pages', () => {
    const own = { imprintUrl: calverdo.imprintUrl, privacyUrl: calverdo.privacyUrl }
    expect(withoutSharedLinks({ ...calverdo, aboutUrl: 'https://calverdo.example/about' }, own)).toEqual({
      name: 'Calverdo',
      aboutUrl: 'https://calverdo.example/about',
    })
  })

  it('keeps only the name when the host uses the same pages', () => {
    const own = {
      imprintUrl: 'https://calverdo.example/impressum/',
      privacyUrl: 'https://CALVERDO.example/datenschutz',
    }
    expect(withoutSharedLinks(calverdo, own)).toEqual({ name: 'Calverdo' })
  })

  it('keeps only the links the host does not show itself', () => {
    expect(withoutSharedLinks(calverdo, { imprintUrl: calverdo.imprintUrl })).toEqual({
      name: 'Calverdo',
      privacyUrl: calverdo.privacyUrl,
    })
  })

  it('keeps every link of the provider when the host has its own pages', () => {
    const own = { imprintUrl: 'https://verein.example/impressum', privacyUrl: 'https://verein.example/datenschutz' }
    expect(withoutSharedLinks(calverdo, own)).toEqual(calverdo)
    expect(withoutSharedLinks(calverdo, {})).toEqual(calverdo)
  })

  it('treats another query as another page', () => {
    expect(withoutSharedLinks(calverdo, { imprintUrl: `${calverdo.imprintUrl}?lang=en` })).toEqual(calverdo)
  })
})

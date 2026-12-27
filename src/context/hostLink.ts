import type { HostLinks } from './HostContext.ts'

const buildLink = (path: string, links: HostLinks | undefined, pageUrl: string, part: 'hash' | 'search') => {
  if (!links || !URL.canParse(pageUrl)) return null
  const url = new URL(pageUrl)
  url.hash = ''
  url.search = ''
  if (links.routing === 'browser') {
    const [pathname, search = ''] = path.split('?')
    url.pathname = `${(links.basename ?? '').replace(/\/+$/, '')}${pathname}`
    url.search = search
    return url.toString()
  }
  if (!links.linkParam) return null
  url[part] = new URLSearchParams({ [links.linkParam]: path }).toString()
  return url.toString()
}

export const buildHostLink = (path: string, links: HostLinks | undefined, pageUrl: string) =>
  buildLink(path, links, pageUrl, 'hash')

export const buildReturnLink = (path: string, links: HostLinks | undefined, pageUrl: string) =>
  buildLink(path, links, pageUrl, 'search')

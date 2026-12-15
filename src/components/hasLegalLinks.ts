import type { HostLegal } from '../context/HostContext.ts'

type Links = { imprintUrl?: string; privacyUrl?: string }

export const hasLinks = (links: Links | undefined) => Boolean(links?.imprintUrl || links?.privacyUrl)

export const hasLegalLinks = (legal: HostLegal | undefined) =>
  hasLinks(legal) || hasLinks(legal?.provider) || Boolean(legal?.provider?.aboutUrl)

import { useHost, type HostLegal } from '../context/HostContext.ts'
import { useI18n } from '../i18n/index.ts'
import { classNames } from '../utils/classNames.ts'
import { ExternalLink } from './ExternalLink.tsx'
import { hasLegalLinks, hasLinks } from './hasLegalLinks.ts'

type Links = { imprintUrl?: string; privacyUrl?: string }

function LinkPair({ links }: { links: Links }) {
  const { m } = useI18n()
  return (
    <>
      {links.imprintUrl && <ExternalLink href={links.imprintUrl}>{m.legal.imprint}</ExternalLink>}
      {links.privacyUrl && <ExternalLink href={links.privacyUrl}>{m.legal.privacy}</ExternalLink>}
    </>
  )
}

function ProviderCredit({ provider }: { provider: NonNullable<HostLegal['provider']> }) {
  const { m } = useI18n()
  const content = (
    <>
      {m.legal.poweredBy}{' '}
      {provider.logo && <img className="providerCreditLogo" src={provider.logo} alt="" width={16} height={16} />}
      <strong>{provider.name}</strong>
    </>
  )
  return provider.aboutUrl ? (
    <ExternalLink href={provider.aboutUrl} className="providerCredit">
      {content}
    </ExternalLink>
  ) : (
    <span className="providerCredit">{content}</span>
  )
}

export function LegalLinks({ variant = 'page' }: { variant?: 'page' | 'menu' }) {
  const { legal } = useHost()
  const { m } = useI18n()
  const provider = legal?.provider
  if (!hasLegalLinks(legal)) return null
  return (
    <nav className={classNames('legalLinks', variant === 'menu' && 'legalLinks--menu')} aria-label={m.legal.label}>
      {variant === 'menu' && (
        <h3 className="drawerMenuGroupTitle" aria-hidden="true">
          {m.legal.label}
        </h3>
      )}
      {hasLinks(legal) && (
        <span className="legalGroup">
          <LinkPair links={legal ?? {}} />
        </span>
      )}
      {provider && hasLinks(provider) && (
        <span className="legalGroup" role="group" aria-label={m.legal.provider(provider.name)}>
          <span className="legalProvider">{provider.name}:</span>
          <LinkPair links={provider} />
        </span>
      )}
      {provider && <ProviderCredit provider={provider} />}
    </nav>
  )
}

import { useCallback } from 'react'
import { useLocation } from 'react-router'
import { Button } from '../../../../components/Button.tsx'
import { ErrorMessage } from '../../../../components/StatusMessage.tsx'
import { useAsyncAction } from '../../../../hooks/useAsyncAction.ts'
import { useAsyncResource } from '../../../../hooks/useAsyncResource.ts'
import { useOAuthRedirect } from '../../../../hooks/useOAuthRedirect.ts'
import { useI18n } from '../../../../i18n/index.ts'
import { OAUTH_PROVIDERS, type OAuthProvider } from '../../../../utils/oauth.ts'
import { useAuth } from '../../hooks/useAuth.ts'
import type { SignInIdentity } from '../../types/auth.ts'
import { ProviderLogo } from '../../../../components/ProviderLogo.tsx'

const NO_IDENTITIES: SignInIdentity[] = []

export function ReauthPrompt() {
  const { m } = useI18n()
  const { social } = useAuth()
  const { pathname, search } = useLocation()
  const redirect = useOAuthRedirect()
  const load = useCallback(() => (social ? social.listIdentities() : Promise.resolve(NO_IDENTITIES)), [social])
  const { data: identities } = useAsyncResource(load, NO_IDENTITIES)
  const start = useAsyncAction(async (provider: OAuthProvider) => {
    if (social)
      await redirect((returnUrl) => social.start({ provider, purpose: 'reauth', returnUrl }), `${pathname}${search}`)
  })
  const providers = OAUTH_PROVIDERS.filter((provider) => identities.some((entry) => entry.provider === provider))

  if (providers.length === 0) return null
  return (
    <>
      <div className="buttonRow">
        {providers.map((provider) => (
          <Button key={provider} variant="outline" disabled={start.isPending} onClick={() => void start.run(provider)}>
            <ProviderLogo provider={provider} />
            {start.isPending ? m.auth.social.redirecting : m.security.signInMethods.confirmWith[provider]}
          </Button>
        ))}
      </div>
      <ErrorMessage message={start.error} />
    </>
  )
}

import { useCallback } from 'react'
import { useHost } from '../context/HostContext.ts'
import { buildReturnLink } from '../context/hostLink.ts'

export function useOAuthRedirect() {
  const { links } = useHost()
  return useCallback(
    async (start: (returnUrl: string) => Promise<string>, path?: string) => {
      const href = window.location.href
      const returnUrl = (path && buildReturnLink(path, links, href)) || href
      window.location.assign(await start(returnUrl))
    },
    [links],
  )
}

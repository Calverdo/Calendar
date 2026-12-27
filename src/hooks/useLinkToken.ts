import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { TOKEN_PARAM } from '../config/routes.ts'
import { isRecord } from '../utils/parse.ts'

const readStored = (state: unknown) => {
  const token = isRecord(state) ? state[TOKEN_PARAM] : null
  return typeof token === 'string' ? token : null
}

export function useLinkToken() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const linked = new URLSearchParams(search).get(TOKEN_PARAM)

  useEffect(() => {
    if (!linked) return
    const rest = new URLSearchParams(search)
    rest.delete(TOKEN_PARAM)
    void navigate({ pathname, search: rest.toString() }, { replace: true, state: { [TOKEN_PARAM]: linked } })
  }, [linked, pathname, search, navigate])

  return linked ?? readStored(state)
}

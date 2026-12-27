import { useEffect, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router'
import { useHost } from '../context/HostContext.ts'
import { readLinkedPath } from '../utils/linkedPath.ts'

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

const readFragment = () => window.location.hash.slice(1)

const removeFragment = () => {
  const { pathname, search } = window.location
  window.history.replaceState(window.history.state, '', `${pathname}${search}`)
}

export function useLinkedPath() {
  const { links } = useHost()
  const navigate = useNavigate()
  const fragment = useSyncExternalStore(subscribe, readFragment, () => '')
  const path = links?.linkParam ? readLinkedPath(fragment, links.linkParam) : undefined

  useEffect(() => {
    if (!path) return
    removeFragment()
    void navigate(path, { replace: true })
  }, [path, navigate])

  return path
}

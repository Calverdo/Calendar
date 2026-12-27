const BASE = 'http://localhost'

export const isLocalPath = (path: string | null): path is string =>
  path !== null && path.startsWith('/') && URL.canParse(path, BASE) && new URL(path, BASE).origin === BASE

export const readLinkedPath = (source: string, param: string) => {
  const path = new URLSearchParams(source).get(param)
  return isLocalPath(path) ? path : undefined
}

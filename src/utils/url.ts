export const isWebUrl = (value: string) => {
  if (/\s/.test(value)) return false
  try {
    const { protocol, hostname } = new URL(value)
    return (protocol === 'http:' || protocol === 'https:') && hostname !== '' && !hostname.includes('%')
  } catch {
    return false
  }
}

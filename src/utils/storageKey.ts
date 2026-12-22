const PREFIX = 'calendar.'

const STORAGE_NAME = /^[\w-]{1,40}$/

export const isStorageName = (value: unknown): value is string => typeof value === 'string' && STORAGE_NAME.test(value)

export const scopedKey = (key: string, storageName: string | undefined) =>
  storageName === undefined ? key : key.replace(PREFIX, `${PREFIX}${storageName}.`)

import { readFileSync } from 'node:fs'
import { parse } from 'yaml'

const FILE = 'api/openapi.yaml'
const contract = parse(readFileSync(FILE, 'utf8'))

const refs = new Set()
const collect = (value) => {
  if (Array.isArray(value)) value.forEach(collect)
  else if (value && typeof value === 'object')
    for (const [key, child] of Object.entries(value)) {
      if (key === '$ref' && typeof child === 'string') refs.add(child)
      else collect(child)
    }
}
collect(contract)

const resolve = (ref) =>
  ref
    .replace(/^#\//, '')
    .split('/')
    .reduce((value, key) => value?.[key.replaceAll('~1', '/').replaceAll('~0', '~')], contract)

const missing = [...refs].filter((ref) => !ref.startsWith('#/') || resolve(ref) === undefined)
if (missing.length > 0) {
  console.error(`${FILE}: ${missing.length} unresolved references`)
  for (const ref of missing) console.error(`  ${ref}`)
  process.exit(1)
}
console.log(`${FILE}: ${refs.size} references resolve.`)

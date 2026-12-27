import { readFileSync } from 'node:fs'

const { name, version, license, author } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as Record<'name' | 'version' | 'license' | 'author', string>

export const versionDefine = { __CALENDAR_VERSION__: JSON.stringify(version) }

export const licenseBanner = `/*! ${name} ${version} | (c) ${author} | ${license} | https://github.com/calverdo/calendar/blob/v${version}/NOTICE */`

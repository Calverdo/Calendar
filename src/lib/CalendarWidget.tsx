import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Button } from '../components/Button.tsx'
import { HostBridge } from '../context/HostBridge.ts'
import { HostContext, type HostOptions } from '../context/HostContext.ts'
import { localDataSource, restDataSource, tenantDataSource } from '../data/index.ts'
import { I18nProvider, useI18n } from '../i18n/index.ts'
import { HOLIDAYS_OFF, isHolidayRegion } from '../domain/holidays.ts'
import { isMapUrlTemplate } from '../domain/location.ts'
import { isStorageName } from '../utils/storageKey.ts'
import { isTimeZone } from '../utils/timeZone.ts'
import { CalendarApp } from './CalendarApp.tsx'
import { DEFAULT_CONFIG, type CalendarProps } from './config.ts'
import { resolveApiBaseUrl, resolveFeatures, resolveViews } from '../config/defaults.ts'
import type { EventCallbacks } from './eventCallbacks.ts'
import { createCalendarHandle } from './handle.ts'
import { IsolatedRoot } from './IsolatedRoot.tsx'
import { DEFAULT_LINK_PARAM, readLinkedPath } from './linkParam.ts'
import { isLegalUrl, LEGAL_LINK_NAMES, mergeCalendarOptions, type CalendarOptions, type LegalLinks } from './options.ts'
import { useCalendarOptions } from './useCalendarOptions.ts'
import { useServiceProvider, withoutSharedLinks, type ServiceProvider } from './serviceProvider.ts'
import { applyTenantConfig, usesTenant } from './tenantConfig.ts'
import { useTenantConfig } from './useTenantConfig.ts'

type ConfiguredCalendarProps = EventCallbacks &
  Pick<CalendarProps, 'dataSource' | 'getUserToken'> & {
    options: CalendarOptions
    bridge: HostBridge
  }

type ConfigState = 'loading' | 'failed' | 'unavailable'

function ConfigStatus({ state, onRetry }: { state: ConfigState; onRetry: () => void }) {
  const { m } = useI18n()
  const text =
    state === 'loading' ? m.common.loading : state === 'failed' ? m.common.configError : m.errors.tenantUnavailable
  return (
    <div className="appLoading">
      <p role={state === 'loading' ? 'status' : 'alert'}>{text}</p>
      {state === 'failed' && <Button onClick={onRetry}>{m.common.retry}</Button>}
    </div>
  )
}

function ConfiguredCalendar({
  options,
  bridge,
  dataSource: providedDataSource,
  getUserToken,
  onEventCreate,
  onEventUpdate,
  onEventDelete,
}: ConfiguredCalendarProps) {
  const {
    tenant,
    storageMode = DEFAULT_CONFIG.storageMode,
    storageName: requestedStorageName,
    apiTimeoutMs = DEFAULT_CONFIG.apiTimeoutMs,
    routing = 'memory',
    basename,
    initialPath,
    linkParam = DEFAULT_LINK_PARAM,
    theme,
    initialView,
    timeZone,
    holidays,
    holidaySource,
    mapUrl,
    readOnly = false,
    legal,
  } = options
  const storageName = isStorageName(requestedStorageName) ? requestedStorageName : undefined
  const apiBaseUrl = resolveApiBaseUrl(options)
  const featureKey = JSON.stringify(options.features ?? {})
  const features = useMemo(() => resolveFeatures(JSON.parse(featureKey) as CalendarOptions['features']), [featureKey])
  const viewKey = options.views?.join() ?? ''
  const views = useMemo(
    () => resolveViews(viewKey ? (viewKey.split(',') as CalendarOptions['views']) : undefined, features),
    [viewKey, features],
  )
  const { auth, chat, liveUpdates, notifications } = features
  const holidayBackend = features.holidays ? holidaySource : 'library'
  const dataSource = useMemo(() => {
    if (providedDataSource) return providedDataSource
    const rest = {
      baseUrl: apiBaseUrl,
      timeoutMs: apiTimeoutMs,
      getUserToken,
      holidaySource: holidayBackend,
      chat,
      liveUpdates,
      notifications,
      storageName,
    }
    if (tenant) return tenantDataSource({ ...rest, tenant })
    return auth || storageMode === 'remote' ? restDataSource({ ...rest, auth }) : localDataSource({ storageName })
  }, [
    providedDataSource,
    tenant,
    getUserToken,
    auth,
    chat,
    liveUpdates,
    notifications,
    storageMode,
    storageName,
    apiBaseUrl,
    apiTimeoutMs,
    holidayBackend,
  ])
  const provider = useServiceProvider(
    apiBaseUrl,
    !providedDataSource && (Boolean(tenant) || auth || storageMode === 'remote'),
  )
  const viewerTimeZone = timeZone && isTimeZone(timeZone) ? timeZone : undefined
  const holidayRegion = holidays?.trim().toUpperCase()
  const hostHolidays =
    holidays?.trim().toLowerCase() === HOLIDAYS_OFF
      ? HOLIDAYS_OFF
      : isHolidayRegion(holidayRegion)
        ? holidayRegion
        : undefined
  const hostMapUrl = isMapUrlTemplate(mapUrl) ? mapUrl : undefined
  const hostView = initialView && views.includes(initialView) ? initialView : undefined
  const links = useMemo(() => ({ routing, basename, linkParam }), [routing, basename, linkParam])
  const legalKey = JSON.stringify([legal ?? null, provider])
  const hostLegal = useMemo(() => {
    const [own, service] = JSON.parse(legalKey) as [CalendarOptions['legal'] | null, ServiceProvider | null]
    const links: LegalLinks = Object.fromEntries(
      LEGAL_LINK_NAMES.filter((name) => isLegalUrl(own?.[name])).map((name) => [name, own?.[name]]),
    )
    const result = { ...links, ...(service ? { provider: withoutSharedLinks(service, links) } : {}) }
    return Object.keys(result).length > 0 ? result : undefined
  }, [legalKey])
  const host = useMemo<HostOptions>(
    () => ({
      features,
      views,
      theme,
      initialView: hostView,
      timeZone: viewerTimeZone,
      holidays: hostHolidays,
      mapUrl: hostMapUrl,
      readOnly,
      bridge,
      links,
      legal: hostLegal,
      storageName,
    }),
    [
      features,
      views,
      theme,
      hostView,
      viewerTimeZone,
      hostHolidays,
      hostMapUrl,
      readOnly,
      bridge,
      links,
      hostLegal,
      storageName,
    ],
  )
  const callbacks = useRef<EventCallbacks>({})
  useEffect(() => {
    callbacks.current = { onEventCreate, onEventUpdate, onEventDelete }
  }, [onEventCreate, onEventUpdate, onEventDelete])
  const startPath = initialPath ?? (routing === 'memory' && linkParam ? readLinkedPath(linkParam) : undefined)

  return (
    <HostContext value={host}>
      <CalendarApp
        dataSource={dataSource}
        eventCallbacks={callbacks}
        routing={routing}
        basename={basename}
        initialPath={startPath}
      />
    </HostContext>
  )
}

export function CalendarWidget({
  config,
  dataSource,
  getUserToken,
  onEventCreate,
  onEventUpdate,
  onEventDelete,
  onViewChange,
  ref,
  className,
  style,
  ...direct
}: CalendarProps) {
  const [bridge] = useState(() => new HostBridge())
  useImperativeHandle(ref, () => createCalendarHandle(bridge), [bridge])
  useEffect(() => {
    bridge.listen(onViewChange ?? null)
  }, [bridge, onViewChange])
  const [attempt, setAttempt] = useState(0)
  const state = useCalendarOptions(config, attempt)
  const pageOptions = state.status === 'ready' ? mergeCalendarOptions(state.options, direct) : direct
  const tenantState = useTenantConfig(
    pageOptions.tenant,
    resolveApiBaseUrl(pageOptions),
    state.status === 'ready' && !dataSource && usesTenant(pageOptions),
    attempt,
  )
  const options = dataSource ? pageOptions : applyTenantConfig(pageOptions, tenantState.options)
  const routing = options.routing ?? 'memory'
  const configState: ConfigState | null =
    state.status === 'error' || tenantState.status === 'failed'
      ? 'failed'
      : tenantState.status === 'unavailable'
        ? 'unavailable'
        : state.status === 'ready' && tenantState.status === 'ready'
          ? null
          : 'loading'

  return (
    <IsolatedRoot className={className} style={style} autoFocus={routing === 'browser'} appearance={options.appearance}>
      <I18nProvider locale={options.locale} messages={options.messages}>
        {configState === null ? (
          <ConfiguredCalendar
            options={options}
            bridge={bridge}
            dataSource={dataSource}
            getUserToken={getUserToken}
            onEventCreate={onEventCreate}
            onEventUpdate={onEventUpdate}
            onEventDelete={onEventDelete}
          />
        ) : (
          <ConfigStatus state={configState} onRetry={() => setAttempt((count) => count + 1)} />
        )}
      </I18nProvider>
    </IsolatedRoot>
  )
}

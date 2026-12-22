import { Navigate } from 'react-router'
import { PageLayout } from '../components/PageLayout.tsx'
import { Tabs, type TabDefinition } from '../components/Tabs.tsx'
import { useTabParam } from '../hooks/useTabParam.ts'
import { useSectionParam } from '../hooks/useSectionParam.ts'
import {
  AccountSettings,
  DataExportSection,
  SecuritySettings,
  useAuth,
  useSignInRedirect,
} from '../features/authorization/index.ts'
import { CalendarSettings, InvitationList, useCalendars } from '../features/calendars/index.ts'
import { useFeatures } from '../context/HostContext.ts'
import { CustomColorSettings } from '../features/events/index.ts'
import {
  AppearanceSettings,
  DailyDigestSettings,
  NotificationSettings,
  RegionSettings,
} from '../features/preferences/index.ts'
import { HolidaySettings } from '../features/holidays/index.ts'
import { HostEventsSettings } from '../features/hostEvents/index.ts'
import { TaskPlanningSettings } from '../features/tasks/index.ts'
import { ExternalCalendarSettings, useExternalCalendars } from '../features/external/index.ts'
import {
  CaldavAccountSettings,
  CaldavServerSettings,
  useCaldav,
  useIsCaldavServerAvailable,
} from '../features/caldav/index.ts'
import { PeerCalendarSettings, PeerInvitationList, usePeerCalendars } from '../features/peers/index.ts'
import { FreeBusySettings, useFreeBusyRepository } from '../features/freebusy/index.ts'
import { PushSettings } from '../features/push/index.ts'
import { AppInstallSettings } from '../features/pwa/index.ts'
import { TemplateSettings, useTemplates } from '../features/templates/index.ts'
import { useStorage } from '../features/storage/index.ts'
import { AbsenceSettings } from '../features/absence/index.ts'
import { useCanSetAbsence } from './useCanSetAbsence.ts'
import { useI18n } from '../i18n/index.ts'
import { compact } from '../utils/list.ts'
import {
  BellIcon,
  CalendarIcon,
  ChecklistIcon,
  DatabaseIcon,
  GlobeIcon,
  LinkIcon,
  LockIcon,
  MailIcon,
  PaletteIcon,
  ShareIcon,
  TemplateIcon,
  UserIcon,
} from '../components/Icons.tsx'

type SettingsTab =
  | 'calendars'
  | 'sharing'
  | 'connections'
  | 'invitations'
  | 'general'
  | 'appearance'
  | 'planning'
  | 'templates'
  | 'notifications'
  | 'account'
  | 'security'
  | 'data'

export function SettingsPage() {
  const { m } = useI18n()
  const { enabled, method, user } = useAuth()
  const { teams, holidays, customColors, emailNotifications, dataExport, tasks, dailyDigest } = useFeatures()
  const { exportData } = useAuth()
  const { invitations } = useCalendars()
  const external = useExternalCalendars()
  const caldavAccounts = useCaldav()
  const caldavServer = useIsCaldavServerAvailable()
  const peers = usePeerCalendars()
  const freeBusy = useFreeBusyRepository()
  const hasPush = useStorage().push !== undefined
  const hasTemplates = useTemplates().isAvailable
  const canSetAbsence = useCanSetAbsence()
  const groups = m.settings.tabGroups
  const icon = (Icon: typeof CalendarIcon) => <Icon size={18} />
  const tabs = compact<TabDefinition<SettingsTab>>([
    {
      value: 'calendars',
      label: m.settings.tabs.calendars,
      group: groups.calendars,
      icon: icon(CalendarIcon),
      content: <CalendarSettings />,
    },
    (peers.isAvailable || freeBusy) && {
      value: 'sharing',
      label: m.settings.tabs.sharing,
      group: groups.calendars,
      icon: icon(ShareIcon),
      content: (
        <>
          <PeerCalendarSettings />
          {freeBusy && <FreeBusySettings />}
        </>
      ),
    },
    (external.isAvailable || caldavAccounts.isAvailable || caldavServer) && {
      value: 'connections',
      label: m.settings.tabs.connections,
      group: groups.calendars,
      icon: icon(LinkIcon),
      content: (
        <>
          <ExternalCalendarSettings />
          <CaldavAccountSettings />
          <CaldavServerSettings />
        </>
      ),
    },
    (teams || peers.isAvailable) &&
      user?.emailVerified && {
        value: 'invitations',
        label: m.calendars.settings.withCount(
          m.settings.tabs.invitations,
          (teams ? invitations.length : 0) + peers.invitations.length,
        ),
        group: groups.calendars,
        icon: icon(MailIcon),
        content: (
          <>
            <PeerInvitationList hideWhenEmpty={teams} />
            {teams && <InvitationList />}
          </>
        ),
      },
    {
      value: 'general',
      label: m.settings.tabs.general,
      group: groups.personal,
      icon: icon(GlobeIcon),
      content: (
        <>
          <RegionSettings />
          {holidays && <HolidaySettings />}
          <HostEventsSettings />
          <AppInstallSettings />
        </>
      ),
    },
    {
      value: 'appearance',
      label: m.settings.tabs.appearance,
      group: groups.personal,
      icon: icon(PaletteIcon),
      content: (
        <>
          <AppearanceSettings />
          {customColors && <CustomColorSettings />}
        </>
      ),
    },
    tasks && {
      value: 'planning',
      label: m.settings.tabs.planning,
      group: groups.personal,
      icon: icon(ChecklistIcon),
      content: <TaskPlanningSettings />,
    },
    hasTemplates && {
      value: 'templates',
      label: m.settings.tabs.templates,
      group: groups.personal,
      icon: icon(TemplateIcon),
      content: <TemplateSettings />,
    },
    (emailNotifications || hasPush || canSetAbsence) &&
      enabled &&
      user && {
        value: 'notifications',
        label: m.settings.tabs.notifications,
        group: groups.personal,
        icon: icon(BellIcon),
        content: (
          <>
            {emailNotifications && <NotificationSettings emailVerified={user.emailVerified} />}
            <PushSettings />
            {dailyDigest && (
              <DailyDigestSettings canPush={hasPush} canEmail={emailNotifications} emailVerified={user.emailVerified} />
            )}
            {canSetAbsence && <AbsenceSettings />}
          </>
        ),
      },
    enabled &&
      user &&
      method === 'password' && {
        value: 'account',
        label: m.settings.tabs.account,
        group: groups.account,
        icon: icon(UserIcon),
        content: <AccountSettings />,
      },
    enabled &&
      user &&
      method === 'password' && {
        value: 'security',
        label: m.settings.tabs.security,
        group: groups.account,
        icon: icon(LockIcon),
        content: <SecuritySettings />,
      },
    dataExport &&
      (!user || exportData) && {
        value: 'data',
        label: m.settings.tabs.data,
        group: groups.account,
        icon: icon(DatabaseIcon),
        content: <DataExportSection />,
      },
  ])
  const [active, select, isMissing] = useTabParam(tabs)
  const signIn = useSignInRedirect(isMissing)
  useSectionParam()

  if (signIn) return <Navigate to={signIn} replace />

  return (
    <PageLayout title={m.common.settings} variant="full">
      <Tabs label={m.settings.tabsLabel} tabs={tabs} value={active} layout="sidebar" onChange={select} />
    </PageLayout>
  )
}

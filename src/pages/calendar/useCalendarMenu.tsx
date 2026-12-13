import {
  BookingIcon,
  ChartIcon,
  AwayIcon,
  PollIcon,
  SettingsIcon,
  ShareIcon,
  SwapIcon,
  TeamIcon,
  TrashIcon,
} from '../../components/Icons.tsx'
import { calendarSettingsPath, ROUTES, SETTINGS_ABSENCE_PATH } from '../../config/routes.ts'
import { useAbsence } from '../../features/absence/index.ts'
import { useCanSetAbsence } from '../useCanSetAbsence.ts'
import { ResourceIcon } from '../../features/resources/index.ts'
import type { CalendarMenuItem } from '../../features/calendar/index.ts'
import { useCalendarSettingsTabs, type CalendarSummary } from '../../features/calendars/index.ts'
import { useI18n } from '../../i18n/index.ts'
import { compact } from '../../utils/list.ts'

type CalendarMenuOptions = {
  activeCalendar: CalendarSummary
  isPeer: boolean
  canOpenSettings: boolean
  hasAccountMenu: boolean
  onOpenPolls?: () => void
  onOpenTimeStats?: () => void
}

export function useCalendarMenu({
  activeCalendar,
  isPeer,
  canOpenSettings,
  hasAccountMenu,
  onOpenPolls,
  onOpenTimeStats,
}: CalendarMenuOptions) {
  const { m } = useI18n()
  const settingsTabs = useCalendarSettingsTabs(activeCalendar)
  const canSetAbsence = useCanSetAbsence()
  const { absence } = useAbsence()
  if (!canOpenSettings) return []
  const settings: CalendarMenuItem | false = !hasAccountMenu && {
    key: 'settings',
    label: m.common.settings,
    icon: <SettingsIcon size={18} />,
    to: ROUTES.settings,
  }
  const away: CalendarMenuItem | false = canSetAbsence && {
    key: 'absence',
    label: m.absence.menu,
    icon: <AwayIcon size={18} />,
    badge: absence ? m.calendar.menu.active : undefined,
    to: SETTINGS_ABSENCE_PATH,
  }
  if (isPeer) return compact<CalendarMenuItem>([settings, away])
  const path = calendarSettingsPath(activeCalendar.id)
  const tab = (name: string) => `${path}?tab=${name}`
  const { tabs } = m.calendars.settings
  const group = m.calendar.menu.calendarGroup(activeCalendar.name)
  return compact<CalendarMenuItem>([
    settings,
    away,
    {
      key: 'calendarSettings',
      group,
      label: m.calendar.menu.calendarSettings,
      icon: <SettingsIcon size={18} />,
      to: path,
    },
    settingsTabs.members && {
      key: 'members',
      group,
      label: tabs.members,
      icon: <TeamIcon size={18} />,
      to: tab('members'),
    },
    settingsTabs.sharing && {
      key: 'sharing',
      group,
      label: tabs.sharing,
      icon: <ShareIcon size={18} />,
      to: tab('sharing'),
    },
    settingsTabs.booking && {
      key: 'booking',
      group,
      label: tabs.booking,
      icon: <BookingIcon size={18} />,
      to: tab('booking'),
    },
    settingsTabs.resources && {
      key: 'resources',
      group,
      label: m.resources.settings.manage,
      icon: <ResourceIcon name="room" size={18} />,
      to: tab('resources'),
    },
    onOpenPolls && {
      key: 'polls',
      group,
      label: m.polls.menu,
      icon: <PollIcon size={18} />,
      onSelect: onOpenPolls,
    },
    onOpenTimeStats && {
      key: 'timeStats',
      group,
      label: m.timeStats.menu,
      icon: <ChartIcon size={18} />,
      onSelect: onOpenTimeStats,
    },
    settingsTabs.exchange && {
      key: 'exchange',
      group,
      label: tabs.exchange,
      icon: <SwapIcon size={18} />,
      to: tab('exchange'),
    },
    settingsTabs.trash && { key: 'trash', group, label: tabs.trash, icon: <TrashIcon size={18} />, to: tab('trash') },
  ])
}

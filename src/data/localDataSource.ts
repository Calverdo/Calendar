import { LocalCalendarRepository } from '../features/calendars/index.ts'
import { LocalCategoryRepository } from '../features/categories/index.ts'
import { LocalColorRepository, LocalPreferencesRepository } from '../features/preferences/index.ts'
import { LocalEventRepository } from '../features/events/index.ts'
import { LocalTaskRepository } from '../features/tasks/index.ts'
import { LocalTemplateRepository } from '../features/templates/index.ts'
import type { CalendarDataSource, DataRepositories } from './types.ts'

export const createLocalRepositories = (storageName?: string): DataRepositories => {
  const events = new LocalEventRepository(storageName)
  return {
    mode: 'local',
    events,
    calendars: new LocalCalendarRepository(),
    colors: new LocalColorRepository(storageName),
    preferences: new LocalPreferencesRepository(storageName),
    categories: new LocalCategoryRepository(storageName),
    tasks: new LocalTaskRepository(storageName, events),
    templates: new LocalTemplateRepository(storageName),
  }
}

export type LocalDataSourceOptions = { storageName?: string }

export const localDataSource = ({ storageName }: LocalDataSourceOptions = {}): CalendarDataSource => ({
  connect: () => createLocalRepositories(storageName),
})

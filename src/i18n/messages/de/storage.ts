import type { Messages } from '../types.ts'

export const storage: Messages['storage'] = {
  importTitle: 'Lokale Daten übernehmen?',
  importMessage: (summary) =>
    `In diesem Browser sind ohne Konto gespeichert: ${summary}. Sollen sie in dein Konto übernommen werden? Danach sind sie auf allen Geräten verfügbar und werden hier lokal entfernt.`,
  counts: {
    events: (count) => (count === 1 ? 'ein Termin' : `${count} Termine`),
    tasks: (count) => (count === 1 ? 'eine Aufgabe' : `${count} Aufgaben`),
    templates: (count) => (count === 1 ? 'eine Vorlage' : `${count} Vorlagen`),
    settings: 'deine Einstellungen',
  },
  importing: 'Wird übernommen …',
  importConfirm: 'In mein Konto übernehmen',
  keepLocal: 'Nur in diesem Browser behalten',
}

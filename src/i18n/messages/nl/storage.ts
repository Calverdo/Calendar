import type { Messages } from '../types.ts'

export const storage: Messages['storage'] = {
  importTitle: 'Lokale gegevens overnemen?',
  importMessage: (summary) =>
    `Zonder account in deze browser opgeslagen: ${summary}. Wil je alles naar je account verplaatsen? Daarna is het op al je apparaten beschikbaar en wordt het uit deze browser verwijderd.`,
  counts: {
    events: (count) => (count === 1 ? 'één afspraak' : `${count} afspraken`),
    tasks: (count) => (count === 1 ? 'één taak' : `${count} taken`),
    templates: (count) => (count === 1 ? 'één sjabloon' : `${count} sjablonen`),
    settings: 'je instellingen',
  },
  importing: 'Overnemen …',
  importConfirm: 'Naar mijn account verplaatsen',
  keepLocal: 'Alleen in deze browser bewaren',
}

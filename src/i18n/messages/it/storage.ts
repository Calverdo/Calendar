import type { Messages } from '../types.ts'

export const storage: Messages['storage'] = {
  importTitle: 'Importare i dati locali?',
  importMessage: (summary) =>
    `Salvato in questo browser senza account: ${summary}. Vuoi spostare tutto nel tuo account? Poi sarà disponibile su tutti i tuoi dispositivi e verrà rimosso da questo browser.`,
  counts: {
    events: (count) => (count === 1 ? 'un evento' : `${count} eventi`),
    tasks: (count) => (count === 1 ? 'un’attività' : `${count} attività`),
    templates: (count) => (count === 1 ? 'un modello' : `${count} modelli`),
    settings: 'le tue impostazioni',
  },
  importing: 'Importazione …',
  importConfirm: 'Sposta nel mio account',
  keepLocal: 'Mantieni solo in questo browser',
}

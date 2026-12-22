import type { Messages } from '../types.ts'

export const storage: Messages['storage'] = {
  importTitle: 'Importer les données locales\u202f?',
  importMessage: (summary) =>
    `Enregistré dans ce navigateur sans compte\u00a0: ${summary}. Voulez-vous tout transférer vers votre compte\u202f? Tout sera alors disponible sur tous vos appareils et supprimé de ce navigateur.`,
  counts: {
    events: (count) => (count === 1 ? 'un événement' : `${count}\u00a0événements`),
    tasks: (count) => (count === 1 ? 'une tâche' : `${count}\u00a0tâches`),
    templates: (count) => (count === 1 ? 'un modèle' : `${count}\u00a0modèles`),
    settings: 'vos paramètres',
  },
  importing: 'Importation …',
  importConfirm: 'Transférer vers mon compte',
  keepLocal: 'Garder uniquement dans ce navigateur',
}

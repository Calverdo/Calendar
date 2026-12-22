import type { Messages } from '../types.ts'

export const storage: Messages['storage'] = {
  importTitle: '¿Importar los datos locales?',
  importMessage: (summary) =>
    `Guardado en este navegador sin cuenta: ${summary}. ¿Quieres pasarlo todo a tu cuenta? Después estará disponible en todos tus dispositivos y se eliminará de este navegador.`,
  counts: {
    events: (count) => (count === 1 ? 'un evento' : `${count} eventos`),
    tasks: (count) => (count === 1 ? 'una tarea' : `${count} tareas`),
    templates: (count) => (count === 1 ? 'una plantilla' : `${count} plantillas`),
    settings: 'tu configuración',
  },
  importing: 'Importando …',
  importConfirm: 'Pasar a mi cuenta',
  keepLocal: 'Mantener solo en este navegador',
}

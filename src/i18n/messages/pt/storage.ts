import type { Messages } from '../types.ts'

export const storage: Messages['storage'] = {
  importTitle: 'Importar os dados locais?',
  importMessage: (summary) =>
    `Salvo neste navegador sem conta: ${summary}. Deseja mover tudo para sua conta? Depois estará disponível em todos os seus dispositivos e será removido deste navegador.`,
  counts: {
    events: (count) => (count === 1 ? 'um evento' : `${count} eventos`),
    tasks: (count) => (count === 1 ? 'uma tarefa' : `${count} tarefas`),
    templates: (count) => (count === 1 ? 'um modelo' : `${count} modelos`),
    settings: 'suas configurações',
  },
  importing: 'Importando …',
  importConfirm: 'Mover para minha conta',
  keepLocal: 'Manter só neste navegador',
}

import type { Messages } from '../types.ts'
import { plural } from './grammar.ts'

export const storage: Messages['storage'] = {
  importTitle: 'Przenieść lokalne dane?',
  importMessage: (summary) =>
    `Zapisane w tej przeglądarce bez konta: ${summary}. Czy przenieść wszystko na Twoje konto? Potem będzie dostępne na wszystkich Twoich urządzeniach i zostanie usunięte z tej przeglądarki.`,
  counts: {
    events: (count) =>
      count === 1 ? 'jedno wydarzenie' : `${count} ${plural(count, 'wydarzenie', 'wydarzenia', 'wydarzeń')}`,
    tasks: (count) => (count === 1 ? 'jedno zadanie' : `${count} ${plural(count, 'zadanie', 'zadania', 'zadań')}`),
    templates: (count) =>
      count === 1 ? 'jeden szablon' : `${count} ${plural(count, 'szablon', 'szablony', 'szablonów')}`,
    settings: 'Twoje ustawienia',
  },
  importing: 'Przenoszenie …',
  importConfirm: 'Przenieś na moje konto',
  keepLocal: 'Zostaw tylko w tej przeglądarce',
}

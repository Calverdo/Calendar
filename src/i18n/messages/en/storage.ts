export const storage = {
  importTitle: 'Import local data?',
  importMessage: (summary: string) =>
    `Stored in this browser without an account: ${summary}. Do you want to move everything to your account? It will then be available on all your devices and removed from this browser.`,
  counts: {
    events: (count: number) => (count === 1 ? 'one event' : `${count} events`),
    tasks: (count: number) => (count === 1 ? 'one task' : `${count} tasks`),
    templates: (count: number) => (count === 1 ? 'one template' : `${count} templates`),
    settings: 'your settings',
  },
  importing: 'Importing …',
  importConfirm: 'Move to my account',
  keepLocal: 'Keep in this browser only',
}

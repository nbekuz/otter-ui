/** Quick snooze options for the reminder «Перенести» panel. */

export type ReminderSnoozeOption =
  | { id: 'm15' | 'm30' | 'h1' | 'h3'; kind: 'minutes'; minutes: number; label: string }
  | { id: 'tomorrow'; kind: 'tomorrow'; label: string }
  | { id: 'change-date'; kind: 'change-date'; label: string }

export const REMINDER_SNOOZE_OPTIONS: ReminderSnoozeOption[] = [
  { id: 'm15', kind: 'minutes', minutes: 15, label: '15 мин' },
  { id: 'm30', kind: 'minutes', minutes: 30, label: '30 мин' },
  { id: 'h1', kind: 'minutes', minutes: 60, label: '1 час' },
  { id: 'h3', kind: 'minutes', minutes: 180, label: '3 часа' },
  { id: 'tomorrow', kind: 'tomorrow', label: 'Завтра' },
  { id: 'change-date', kind: 'change-date', label: 'Изменить дату' },
]

/** Minutes from now until tomorrow at the same clock time (clamped 1…1440). */
export function minutesUntilTomorrowSameTime(now = new Date()): number {
  const target = new Date(now)
  target.setDate(target.getDate() + 1)
  const ms = target.getTime() - now.getTime()
  const minutes = Math.round(ms / 60_000)
  return Math.max(1, Math.min(1440, minutes))
}

export function snoozeSuccessLabel(option: ReminderSnoozeOption): string {
  switch (option.id) {
    case 'm15':
      return 'Отложено на 15 мин'
    case 'm30':
      return 'Отложено на 30 мин'
    case 'h1':
      return 'Отложено на 1 час'
    case 'h3':
      return 'Отложено на 3 часа'
    case 'tomorrow':
      return 'Отложено на завтра'
    default:
      return 'Отложено'
  }
}

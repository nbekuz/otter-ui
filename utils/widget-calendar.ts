import dayjs from 'dayjs'
import 'dayjs/locale/ru'
import type { Task } from '~/data/mockData'

dayjs.locale('ru')

export const WIDGET_WEEKDAY_LABELS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'] as const

export type WidgetDayCell = {
  dateKey: string
  day: number
  weekdayLabel: string
  isSelected: boolean
  isToday: boolean
}

export function weekMondayOf(dateKey: string) {
  const d = dayjs(dateKey)
  return d.subtract((d.day() + 6) % 7, 'day')
}

export function buildWeekDays(selectedKey: string): WidgetDayCell[] {
  const start = weekMondayOf(selectedKey)
  const today = dayjs().format('YYYY-MM-DD')
  return Array.from({ length: 7 }, (_, i) => {
    const d = start.add(i, 'day')
    const key = d.format('YYYY-MM-DD')
    return {
      dateKey: key,
      day: d.date(),
      weekdayLabel: WIDGET_WEEKDAY_LABELS[i]!,
      isSelected: key === selectedKey,
      isToday: key === today,
    }
  })
}

export function monthTitleRu(dateKey: string) {
  return dayjs(dateKey).format('MMMM')
}

export function tasksForWidgetDate(tasks: Task[], dateKey: string) {
  const today = dayjs().format('YYYY-MM-DD')
  return tasks
    .filter(t => t.dueDate === dateKey)
    .slice()
    .sort((a, b) => {
      const at = a.dueTime || ''
      const bt = b.dueTime || ''
      if (!at && !bt) return a.title.localeCompare(b.title)
      if (!at) return 1
      if (!bt) return -1
      return at.localeCompare(bt)
    })
    .map(t => ({
      ...t,
      widgetLabel: t.dueTime
        ? t.dueTime
        : dateKey === today
          ? 'Сегодня'
          : (t.dueDate || ''),
    }))
}

export function shiftWeek(dateKey: string, weeks: number) {
  return dayjs(dateKey).add(weeks * 7, 'day').format('YYYY-MM-DD')
}

import dayjs from 'dayjs'
import type { ApiNotificationItem } from '~/types/mobile-api'
import type { Priority, Task } from '~/data/mockData'

export type TaskReminderToastState = {
  visible: boolean
  title: string
  body: string
  taskId: string
  notificationId: number | null
  dueLabel: string
  priority: Priority
  busy: boolean
}

/** Reminder card stays until the user acts (or times out). */
const DEFAULT_MS = 60_000

/** Shared across plugin + component so dismiss cancels the auto-hide timer. */
let hideTimer: ReturnType<typeof setTimeout> | null = null

function formatDueLabel(task: Task | undefined, fallbackBody: string): string {
  if (task?.dueDate) {
    const due = dayjs(task.dueDate)
    const today = dayjs().startOf('day')
    const tomorrow = today.add(1, 'day')
    let dayPart = due.format('D MMM')
    if (due.isSame(today, 'day')) dayPart = 'Сегодня'
    else if (due.isSame(tomorrow, 'day')) dayPart = 'Завтра'
    else if (due.isSame(today.subtract(1, 'day'), 'day')) dayPart = 'Вчера'

    if (task.dueTime) return `${dayPart}, ${task.dueTime}`
    return dayPart
  }

  const fromBody = fallbackBody?.trim()
  if (fromBody) return fromBody
  return 'Напоминание'
}

function resolveTask(taskId: string): Task | undefined {
  if (!taskId) return undefined
  try {
    const tasksStore = useTasksStore()
    return tasksStore.tasks.find(t => t.id === taskId)
      || tasksStore.calendarTasks.find(t => t.id === taskId)
  }
  catch {
    return undefined
  }
}

/**
 * In-app reminder card for WS `task.reminder` (web / desktop browser).
 * Actions: Перенести (snooze), Выполнено, Отмена.
 */
export function useTaskReminderToast() {
  const toast = useState<TaskReminderToastState>('app-task-reminder-toast', () => ({
    visible: false,
    title: '',
    body: '',
    taskId: '',
    notificationId: null,
    dueLabel: '',
    priority: 'none',
    busy: false,
  }))

  function hideReminder() {
    if (hideTimer) {
      clearTimeout(hideTimer)
      hideTimer = null
    }
    toast.value.visible = false
    toast.value.busy = false
  }

  function showReminder(
    notification: ApiNotificationItem,
    options: { durationMs?: number } = {},
  ) {
    if (import.meta.server) return

    hideReminder()
    const taskId = notification.data?.task_id
      || (notification.task != null ? String(notification.task) : '')
    const task = resolveTask(taskId)
    const title = (task?.title || notification.title || notification.data?.task_title || 'Напоминание о задаче').trim()
    const body = (notification.body || '').trim()

    toast.value = {
      visible: true,
      title,
      body,
      taskId,
      notificationId: notification.id ?? null,
      dueLabel: formatDueLabel(task, body),
      priority: task?.priority || 'none',
      busy: false,
    }

    hideTimer = setTimeout(() => {
      toast.value.visible = false
      hideTimer = null
    }, options.durationMs ?? DEFAULT_MS)
  }

  /** Show from local due polling / FCM when only task id + title are known. */
  function showReminderFromTask(
    input: { taskId: string; title?: string; body?: string },
    options: { durationMs?: number } = {},
  ) {
    if (import.meta.server) return
    const task = resolveTask(input.taskId)
    showReminder(
      {
        id: 0,
        type: 'task.reminder',
        title: input.title || task?.title || 'Напоминание о задаче',
        body: input.body || '',
        data: { task_id: input.taskId },
        task: Number(input.taskId) || null,
        is_read: false,
        read_at: null,
        created_at: new Date().toISOString(),
      },
      options,
    )
  }

  return { toast, showReminder, showReminderFromTask, hideReminder }
}

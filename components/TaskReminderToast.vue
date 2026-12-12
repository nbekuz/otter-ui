<template>
  <Teleport to="body">
    <Transition name="task-reminder-toast">
      <div
        v-if="toast.visible"
        class="pointer-events-none fixed inset-x-0 bottom-0 z-[110] flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-6 sm:px-4"
        role="alertdialog"
        aria-modal="true"
        :aria-label="panel === 'snooze' ? 'Отсрочка' : toast.title"
      >
        <div
          class="pointer-events-auto w-full max-w-[min(100%,420px)] overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.18)]"
        >
          <!-- Main reminder card -->
          <template v-if="panel === 'main'">
            <div class="flex items-start gap-2 px-4 pb-1 pt-3.5">
              <Flag
                class="mt-0.5 h-4 w-4 shrink-0"
                :style="{ color: priorityColor(toast.priority) }"
                aria-hidden="true"
              />
              <p class="min-w-0 flex-1 text-sm font-medium leading-snug text-sber-blue">
                {{ toast.dueLabel }}
              </p>
              <button
                type="button"
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sber-gray/70 hover:bg-sber-gray-light hover:text-sber-black"
                aria-label="Закрыть"
                :disabled="toast.busy"
                @click.stop="onCancel"
              >
                <X class="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              class="block w-full px-4 pb-3 pt-1 text-left"
              :disabled="!toast.taskId || toast.busy"
              @click="openTask"
            >
              <p class="text-lg font-semibold leading-snug text-sber-black">
                {{ toast.title }}
              </p>
            </button>

            <div class="grid grid-cols-3 gap-2 border-t border-sber-gray-mid/60 px-3 py-3">
              <button
                type="button"
                class="rounded-xl bg-sber-gray-light px-2 py-2.5 text-center text-sm font-medium text-sber-gray transition hover:bg-sber-gray-mid/40 disabled:opacity-50"
                :disabled="toast.busy || !toast.taskId"
                @click="openSnoozePanel"
              >
                Перенести
              </button>
              <button
                type="button"
                class="rounded-xl bg-sber-blue-light px-2 py-2.5 text-center text-sm font-semibold text-sber-blue transition hover:opacity-90 disabled:opacity-50"
                :disabled="toast.busy || !toast.taskId"
                @click="onComplete"
              >
                Выполнено
              </button>
              <button
                type="button"
                class="rounded-xl bg-sber-gray-light px-2 py-2.5 text-center text-sm font-medium text-sber-gray transition hover:bg-sber-gray-mid/40 disabled:opacity-50"
                :disabled="toast.busy"
                @click="onCancel"
              >
                Отмена
              </button>
            </div>
          </template>

          <!-- Snooze / postpone options -->
          <template v-else>
            <div class="flex items-center gap-1 px-2 pb-1 pt-2.5">
              <button
                type="button"
                class="flex h-9 w-9 items-center justify-center rounded-full text-sber-gray hover:bg-sber-gray-light hover:text-sber-black"
                aria-label="Назад"
                :disabled="toast.busy"
                @click="panel = 'main'"
              >
                <ArrowLeft class="h-4 w-4" />
              </button>
              <p class="flex-1 text-center text-base font-semibold text-sber-black">
                Отсрочка
              </p>
              <span class="w-9" aria-hidden="true" />
            </div>

            <div class="grid grid-cols-4 gap-2 px-3 pb-2 pt-1">
              <button
                v-for="opt in minuteOptions"
                :key="opt.id"
                type="button"
                class="flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-sber-blue transition hover:bg-sber-blue-light/60 disabled:opacity-50"
                :disabled="toast.busy || !toast.taskId"
                @click="onSnoozeOption(opt)"
              >
                <span class="flex h-11 w-11 items-center justify-center rounded-full bg-sber-blue-light">
                  <History class="h-5 w-5" aria-hidden="true" />
                </span>
                <span class="text-center text-[11px] font-medium leading-tight text-sber-black">
                  {{ opt.label }}
                </span>
              </button>
            </div>

            <div class="grid grid-cols-4 gap-2 px-3 pb-1">
              <button
                type="button"
                class="flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-sber-blue transition hover:bg-sber-blue-light/60 disabled:opacity-50"
                :disabled="toast.busy || !toast.taskId"
                @click="onSnoozeOption(tomorrowOption)"
              >
                <span class="flex h-11 w-11 items-center justify-center rounded-full bg-sber-blue-light">
                  <Sunrise class="h-5 w-5" aria-hidden="true" />
                </span>
                <span class="text-center text-[11px] font-medium leading-tight text-sber-black">
                  Завтра
                </span>
              </button>
            </div>

            <div class="border-t border-sber-gray-mid/60 px-3 py-3">
              <button
                type="button"
                class="w-full rounded-xl py-2.5 text-center text-sm font-semibold text-sber-blue transition hover:bg-sber-blue-light/50 disabled:opacity-50"
                :disabled="toast.busy || !toast.taskId"
                @click="onChangeDate"
              >
                Изменить дату
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ArrowLeft, Flag, History, Sunrise, X } from 'lucide-vue-next'
import { priorityColor } from '~/utils/priority-colors'
import { apiPost, getApiErrorMessage } from '~/utils/api'
import {
  minutesUntilTomorrowSameTime,
  REMINDER_SNOOZE_OPTIONS,
  snoozeSuccessLabel,
  type ReminderSnoozeOption,
} from '~/utils/reminder-snooze'

const route = useRoute()
const { toast, hideReminder } = useTaskReminderToast()
const tasksStore = useTasksStore()
const { showToast } = useAppToast()

const panel = ref<'main' | 'snooze'>('main')

const minuteOptions = REMINDER_SNOOZE_OPTIONS.filter(
  (o): o is Extract<ReminderSnoozeOption, { kind: 'minutes' }> => o.kind === 'minutes',
)
const tomorrowOption = REMINDER_SNOOZE_OPTIONS.find(o => o.id === 'tomorrow')!

watch(() => toast.value.visible, (visible) => {
  if (visible) panel.value = 'main'
})

async function openTask() {
  const taskId = toast.value.taskId
  if (!taskId || toast.value.busy) return
  hideReminder()
  await navigateTo({
    path: '/app/new-task',
    query: { id: taskId, returnTo: route.fullPath },
  })
}

function openSnoozePanel() {
  if (!toast.value.taskId || toast.value.busy) return
  panel.value = 'snooze'
}

async function withBusy(action: () => Promise<void>) {
  if (toast.value.busy) return
  toast.value.busy = true
  try {
    await action()
  }
  finally {
    toast.value.busy = false
  }
}

async function snoozeMinutes(taskId: string, minutes: number) {
  await apiPost(`reminders/${taskId}/snooze/`, {
    minutes: Math.max(1, Math.min(1440, minutes)),
  })
}

async function onSnoozeOption(option: ReminderSnoozeOption) {
  const taskId = toast.value.taskId
  if (!taskId || option.kind === 'change-date') return

  await withBusy(async () => {
    try {
      const minutes = option.kind === 'minutes'
        ? option.minutes
        : minutesUntilTomorrowSameTime()
      await snoozeMinutes(taskId, minutes)
      hideReminder()
      showToast(snoozeSuccessLabel(option), 'success')
    }
    catch (err) {
      showToast(getApiErrorMessage(err, 'Не удалось перенести'), 'error')
    }
  })
}

async function onChangeDate() {
  const taskId = toast.value.taskId
  if (!taskId) return
  hideReminder()
  await navigateTo({
    path: '/app/new-task',
    query: { id: taskId, returnTo: route.fullPath, focus: 'due' },
  })
}

async function onComplete() {
  const taskId = toast.value.taskId
  if (!taskId) return
  await withBusy(async () => {
    try {
      try {
        await apiPost(`reminders/${taskId}/complete/`, {})
      }
      catch {
        const existing = tasksStore.tasks.find(t => t.id === taskId)
          || tasksStore.calendarTasks.find(t => t.id === taskId)
        if (existing && !existing.completed) {
          await tasksStore.completeTask(taskId)
        }
        else {
          await apiPost(`tasks/${taskId}/complete/`, {})
        }
      }
      await tasksStore.fetchGrouped().catch(() => undefined)
      hideReminder()
      showToast('Задача выполнена', 'success')
    }
    catch (err) {
      showToast(getApiErrorMessage(err, 'Не удалось завершить'), 'error')
    }
  })
}

async function onCancel() {
  const taskId = toast.value.taskId
  await withBusy(async () => {
    if (taskId) {
      try {
        await apiPost(`reminders/${taskId}/ack/`, {})
      }
      catch {
        /* dismiss locally even if ack fails */
      }
    }
    hideReminder()
  })
}
</script>

<style scoped>
.task-reminder-toast-enter-active,
.task-reminder-toast-leave-active {
  transition: opacity 0.28s ease, transform 0.28s ease;
}
.task-reminder-toast-enter-from {
  opacity: 0;
  transform: translateY(16px);
}
.task-reminder-toast-leave-to {
  opacity: 0;
  transform: translateY(20px);
}
</style>

<template>
  <div class="flex min-h-dvh items-stretch justify-center bg-sber-gray-light p-3 dark:bg-[#0f1115] sm:p-6">
    <div
      class="flex w-full max-w-[480px] flex-col overflow-hidden rounded-[20px] border border-black/5 bg-[#2A2D35] text-white shadow-xl dark:border-white/10"
      :style="{ minHeight: 'min(720px, calc(100dvh - 1.5rem))' }"
    >
      <!-- Header -->
      <div class="flex items-center gap-0.5 px-1.5 pb-1 pt-3 sm:gap-1 sm:px-2">
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-md border border-white/25 text-xs font-bold"
          title="Сегодня"
          @click="goToday"
        >
          {{ todayDay }}
        </button>
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center text-white/60 hover:text-white"
          aria-label="Предыдущая неделя"
          @click="prevWeek"
        >
          <ChevronLeft class="h-5 w-5" />
        </button>
        <p class="min-w-0 flex-1 truncate text-center text-base font-semibold capitalize">
          {{ monthTitle }}
        </p>
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center text-white/60 hover:text-white"
          aria-label="Следующая неделя"
          @click="nextWeek"
        >
          <ChevronRight class="h-5 w-5" />
        </button>
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center text-white/60 hover:text-white"
          title="Новая задача"
          @click="addTask"
        >
          <Plus class="h-5 w-5" />
        </button>
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center text-white/60 hover:text-white disabled:opacity-40"
          title="Обновить"
          :disabled="refreshing"
          @click="refreshTasks"
        >
          <RefreshCw class="h-4 w-4" :class="refreshing ? 'animate-spin' : ''" />
        </button>
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center text-white/60 hover:text-white"
          title="Настройки"
          @click="settingsOpen = true"
        >
          <Settings class="h-4 w-4" />
        </button>
      </div>

      <!-- Week strip -->
      <div class="grid grid-cols-7 gap-0.5 px-2 pb-3 pt-2">
        <button
          v-for="d in weekDays"
          :key="d.dateKey"
          type="button"
          class="flex flex-col items-center gap-1.5 rounded-xl py-1"
          @click="selectedDate = d.dateKey"
        >
          <span class="text-[11px] font-medium text-white/50">{{ d.weekdayLabel }}</span>
          <span
            class="flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold"
            :class="d.isSelected
              ? 'bg-sber-blue text-white'
              : d.isToday
                ? 'text-sber-blue'
                : 'text-white'"
          >
            {{ d.day }}
          </span>
        </button>
      </div>

      <!-- Tasks -->
      <div class="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <p
          v-if="dayTasks.length === 0"
          class="py-10 text-center text-sm text-white/45"
        >
          Нет задач
        </p>
        <button
          v-for="task in dayTasks"
          :key="task.id"
          type="button"
          class="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-white/5"
          @click="openTask(task.id)"
        >
          <span
            class="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border-2"
            :style="{
              borderColor: priorityColor(task.priority),
              backgroundColor: task.completed ? priorityColor(task.priority) : 'transparent',
            }"
            @click.stop="toggleComplete(task.id)"
          >
            <Check v-if="task.completed" class="h-3 w-3 text-white" />
          </span>
          <span class="min-w-0 flex-1 truncate text-sm font-medium" :class="task.completed ? 'text-white/45 line-through' : ''">
            {{ task.title }}
          </span>
          <Repeat
            v-if="task.repeat && task.repeat !== 'none'"
            class="h-3 w-3 shrink-0 text-white/40"
          />
          <span class="shrink-0 text-xs text-white/45">
            {{ task.widgetLabel }}
          </span>
        </button>
      </div>
    </div>

    <!-- Settings sheet -->
    <Teleport to="body">
      <div
        v-if="settingsOpen"
        class="fixed inset-0 z-[120] flex items-end justify-center bg-black/40 p-3 sm:items-center"
        @click.self="settingsOpen = false"
      >
        <div class="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-[#171A21]">
          <div class="border-b border-sber-gray-mid px-4 py-3">
            <p class="text-base font-semibold text-sber-black">
              Настройки виджета
            </p>
          </div>
          <div class="divide-y divide-sber-gray-mid/70">
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm text-sber-black hover:bg-sber-gray-light/60"
              @click="toggleTheme"
            >
              <span>Тёмная тема</span>
              <span class="text-sber-gray">{{ isDarkTheme ? 'Вкл' : 'Выкл' }}</span>
            </button>
            <button
              type="button"
              class="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm text-sber-black hover:bg-sber-gray-light/60"
              @click="toggleNotifications"
            >
              <span>Уведомления</span>
              <span class="text-sber-gray">{{ notificationsOn ? 'Вкл' : 'Выкл' }}</span>
            </button>
            <button
              type="button"
              class="flex w-full items-center px-4 py-3.5 text-left text-sm text-sber-black hover:bg-sber-gray-light/60"
              @click="openAppSettings"
            >
              Настройки приложения
            </button>
            <button
              type="button"
              class="flex w-full items-center px-4 py-3.5 text-left text-sm text-sber-black hover:bg-sber-gray-light/60"
              @click="openCalendar"
            >
              Открыть календарь
            </button>
          </div>
          <div class="border-t border-sber-gray-mid p-3">
            <button
              type="button"
              class="w-full rounded-xl bg-sber-gray-light py-2.5 text-sm font-medium text-sber-gray"
              @click="settingsOpen = false"
            >
              Закрыть
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { Check, ChevronLeft, ChevronRight, Plus, RefreshCw, Repeat, Settings } from 'lucide-vue-next'
import { priorityColor } from '~/utils/priority-colors'
import {
  buildWeekDays,
  monthTitleRu,
  shiftWeek,
  tasksForWidgetDate,
} from '~/utils/widget-calendar'
import { setAppNotificationsEnabled } from '~/utils/notification-preference'

definePageMeta({ layout: false })

const tasksStore = useTasksStore()
const settingsStore = useSettingsStore()
const { showToast } = useAppToast()

const selectedDate = ref(dayjs().format('YYYY-MM-DD'))
const refreshing = ref(false)
const settingsOpen = ref(false)
const todayDay = computed(() => dayjs().date())
const monthTitle = computed(() => monthTitleRu(selectedDate.value))
const weekDays = computed(() => buildWeekDays(selectedDate.value))
const isDarkTheme = computed(() => settingsStore.appSettings.theme === 'dark')
const notificationsOn = computed(() => settingsStore.appSettings.notifications !== false)

const allTasks = computed(() => {
  const byId = new Map(tasksStore.tasks.map(t => [t.id, t]))
  for (const t of tasksStore.calendarTasks) {
    if (!byId.has(t.id)) byId.set(t.id, t)
  }
  return Array.from(byId.values())
})

const dayTasks = computed(() => tasksForWidgetDate(allTasks.value, selectedDate.value))

onMounted(async () => {
  await refreshTasks(true)
})

function goToday() {
  selectedDate.value = dayjs().format('YYYY-MM-DD')
}

function prevWeek() {
  selectedDate.value = shiftWeek(selectedDate.value, -1)
}

function nextWeek() {
  selectedDate.value = shiftWeek(selectedDate.value, 1)
}

function addTask() {
  navigateTo({
    path: '/app/new-task',
    query: { dueDate: selectedDate.value, returnTo: '/app/widget' },
  })
}

function openTask(id: string) {
  // Existing task → open regular in-app editor, then back to widget via returnTo.
  navigateTo({
    path: '/app/new-task',
    query: { id, returnTo: '/app/widget' },
  })
}

async function toggleComplete(id: string) {
  await tasksStore.completeTask(id)
}

async function refreshTasks(silent = false) {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await tasksStore.fetchGrouped()
    if (!silent) showToast('Список задач обновлён', 'success')
  }
  catch {
    if (!silent) showToast('Не удалось обновить', 'error')
  }
  finally {
    refreshing.value = false
  }
}

async function toggleTheme() {
  await settingsStore.updateSettings({
    theme: isDarkTheme.value ? 'light' : 'dark',
  })
}

async function toggleNotifications() {
  const next = !notificationsOn.value
  const result = await setAppNotificationsEnabled(next)
  showToast(result.message, result.ok ? 'success' : 'error')
}

function openAppSettings() {
  settingsOpen.value = false
  navigateTo('/app/settings')
}

function openCalendar() {
  settingsOpen.value = false
  navigateTo('/app/calendar')
}
</script>

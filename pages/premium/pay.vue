<template>
  <div class="min-h-dvh bg-sber-gray-light px-4 py-10">
    <div class="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-card text-center">
      <div
        class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sber-green-light text-3xl"
      >
        ₽
      </div>
      <h1 class="text-2xl font-bold text-sber-black">Оплата Premium</h1>
      <p class="mt-3 text-sm leading-relaxed text-sber-gray">
        {{ statusMessage }}
      </p>

      <p v-if="error" class="mt-6 text-sm text-red-500">
        {{ error }}
      </p>

      <div class="mt-8 space-y-3">
        <button
          v-if="canRetry"
          class="btn-primary w-full"
          type="button"
          :disabled="busy"
          @click="startCheckout"
        >
          {{ busy ? 'Открываем оплату…' : 'Оплатить' }}
        </button>
        <NuxtLink
          v-if="needsLogin && !handoffInProgress"
          class="btn-primary block w-full text-center"
          :to="loginRedirect"
        >
          Войти для оплаты
        </NuxtLink>
        <NuxtLink
          to="/app/settings?openPremium=1"
          class="btn-secondary block w-full text-center"
        >
          К настройкам Premium
        </NuxtLink>
        <a
          v-if="fromApp"
          class="block text-sm font-medium text-sber-green"
          :href="appReturnHref"
        >
          Вернуться в приложение
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/api'
import { openRobokassaCheckout } from '~/utils/robokassa-checkout'
import { getAccessToken } from '~/utils/auth-session'
import {
  applyPremiumHandoffTokens,
  readQueryToken,
} from '~/utils/premium-handoff'

definePageMeta({ layout: false })

const route = useRoute()
const authStore = useAuthStore()
const premiumStore = usePremiumStore()

const busy = ref(false)
const error = ref('')
const started = ref(false)
const handoffInProgress = ref(false)
const handoffSettled = ref(false)

const tariff = computed(() => {
  const raw = String(route.query.tariff || '').trim()
  return raw || 'monthly'
})

const recurringConsent = computed(() => {
  const raw = String(route.query.recurring_consent || '').toLowerCase()
  return raw === '1' || raw === 'true' || raw === 'yes'
})

const fromApp = computed(() => {
  const source = String(route.query.source || '').toLowerCase()
  return source === 'app' || source === 'desktop' || source === 'android' || source === 'windows'
})

const handoffAccess = computed(() => readQueryToken(route.query.access_token))
const needsLogin = computed(() => {
  if (authStore.isLoggedIn || handoffInProgress.value) return false
  if (handoffAccess.value && !handoffSettled.value) return false
  return true
})
const canRetry = computed(() => authStore.isLoggedIn && !!error.value && !busy.value)

const statusMessage = computed(() => {
  if (handoffInProgress.value || (handoffAccess.value && !handoffSettled.value)) {
    return 'Входим в аккаунт из приложения и готовим оплату Robokassa…'
  }
  if (needsLogin.value) {
    return 'Чтобы оплатить выбранный тариф, войдите в тот же аккаунт, что и в приложении.'
  }
  if (busy.value) {
    return 'Готовим оплату Robokassa…'
  }
  if (error.value) {
    return 'Не удалось начать оплату. Попробуйте ещё раз.'
  }
  if (started.value) {
    return 'Окно оплаты открыто. После успешной оплаты вернитесь в приложение Оттер — Premium обновится автоматически.'
  }
  return 'Сейчас откроется безопасная оплата через Robokassa.'
})

const loginRedirect = computed(() => ({
  path: '/login',
  query: {
    redirect: route.fullPath,
  },
}))

const appReturnHref = computed(() => 'otter://premium/return')

function stripTokensFromAddressBar() {
  if (!import.meta.client) return
  const url = new URL(window.location.href)
  if (!url.searchParams.has('access_token') && !url.searchParams.has('refresh_token')) return
  url.searchParams.delete('access_token')
  url.searchParams.delete('refresh_token')
  const next = `${url.pathname}${url.search}${url.hash}`
  window.history.replaceState(window.history.state, '', next)
}

async function applyAppTokensFromQuery() {
  const applied = applyPremiumHandoffTokens(route.query as Record<string, unknown>)
  if (applied) authStore.syncTokensFromStorage()
  if (!applied && !getAccessToken()) return false

  // Strip without a router navigation. A replace() re-enters auth middleware and
  // can abort the in-flight profile request, which previously logged the user out.
  stripTokensFromAddressBar()

  if (applied || getAccessToken()) {
    try {
      await authStore.fetchMyProfile()
    }
    catch {
      // Profile optional for checkout; token may still be valid for premium API.
    }
  }
  return !!getAccessToken()
}

if (import.meta.client && handoffAccess.value) {
  handoffInProgress.value = true
  applyPremiumHandoffTokens(route.query as Record<string, unknown>)
  authStore.syncTokensFromStorage()
}

async function startCheckout() {
  if (!getAccessToken()) {
    error.value = 'Войдите в аккаунт, чтобы оплатить Premium'
    return
  }

  busy.value = true
  error.value = ''
  try {
    premiumStore.selectTariff(tariff.value)
    const { checkout_url, payment_url, checkout_params } = await premiumStore.checkout(
      tariff.value,
      { recurringConsent: recurringConsent.value },
    )
    started.value = true
    if (fromApp.value && import.meta.client) {
      try {
        sessionStorage.setItem('otter.premium.from_app', '1')
      }
      catch {
        /* ignore */
      }
    }
    openRobokassaCheckout({
      checkoutUrl: checkout_url,
      paymentUrl: payment_url,
      params: checkout_params,
      // App handoff: keep Success/Fail URL in this same browser tab.
      target: fromApp.value ? '_self' : '_blank',
    })
  }
  catch (err) {
    error.value = getApiErrorMessage(err, 'Не удалось создать платёж')
  }
  finally {
    busy.value = false
  }
}

onMounted(async () => {
  try {
    await applyAppTokensFromQuery()
    authStore.syncTokensFromStorage()
    if (!getAccessToken()) return
    await startCheckout()
  }
  finally {
    handoffInProgress.value = false
    handoffSettled.value = true
  }
})
</script>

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
          v-if="needsLogin"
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
import { setAuthTokens } from '~/utils/auth-session'
import { openRobokassaCheckout } from '~/utils/robokassa-checkout'

definePageMeta({ layout: false })

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const premiumStore = usePremiumStore()

const busy = ref(false)
const error = ref('')
const started = ref(false)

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

const needsLogin = computed(() => !authStore.isLoggedIn)
const canRetry = computed(() => authStore.isLoggedIn && !!error.value && !busy.value)

const statusMessage = computed(() => {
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

async function applyAppTokensFromQuery() {
  const access = String(route.query.access_token || '').trim()
  if (!access) return false

  const refresh = String(route.query.refresh_token || '').trim()
  setAuthTokens({
    access,
    refresh: refresh || access,
  })
  authStore.syncTokensFromStorage()

  // Strip tokens from the address bar ASAP.
  const nextQuery = { ...route.query }
  delete nextQuery.access_token
  delete nextQuery.refresh_token
  await router.replace({ path: route.path, query: nextQuery })

  try {
    await authStore.fetchMyProfile()
  }
  catch {
    // Profile optional for checkout; token may still be valid for premium API.
  }
  return true
}

async function startCheckout() {
  if (!authStore.isLoggedIn) {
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
  await applyAppTokensFromQuery()
  if (!authStore.isLoggedIn) return
  await startCheckout()
})
</script>

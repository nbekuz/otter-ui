import { applyPremiumHandoffTokens } from '~/utils/premium-handoff'

export default defineNuxtPlugin(() => {
  const route = useRoute()
  const path = route.path
  if (path !== '/premium/pay' && path !== '/premium') return
  if (!applyPremiumHandoffTokens(route.query as Record<string, unknown>)) return
  useAuthStore().syncTokensFromStorage()
})

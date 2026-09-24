/** Yangi parol qoidalari — bitta joydan barcha formalar */
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 20

/**
 * Rules: 8–20 chars, ≥1 lowercase, ≥1 uppercase Latin letter, ≥1 digit.
 * `@returns` xatolik matni yoki `null` (to‘g‘ri bo‘lsa)
 */
export function validateNewPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Пароль должен содержать не менее ${PASSWORD_MIN_LENGTH} символов`
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Пароль должен содержать не более ${PASSWORD_MAX_LENGTH} символов`
  }
  if (!/[a-z]/.test(password)) {
    return 'Пароль должен содержать минимум одну строчную латинскую букву'
  }
  if (!/[A-Z]/.test(password)) {
    return 'Пароль должен содержать минимум одну заглавную латинскую букву'
  }
  if (!/\d/.test(password)) {
    return 'Пароль должен содержать минимум одну цифру'
  }
  return null
}

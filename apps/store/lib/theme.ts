// Shared by the root layout (server) and ThemeToggle (client): keep this file free of server-only imports.
export const THEME_COOKIE = 'tn_theme'

export type Theme = 'day' | 'night'

export function parseTheme(value: string | undefined): Theme {
  return value === 'night' ? 'night' : 'day'
}

import type { KeyboardEvent } from 'react'

/** Arrow keys move through a group of role="radio" buttons (roving tabindex): focus the neighbour and select it. */
export function arrowKeys(e: KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!step) return
  const radios = [...(e.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])]
  const next = radios[(radios.indexOf(e.currentTarget) + step + radios.length) % radios.length]
  e.preventDefault()
  next?.focus()
  next?.click()
}

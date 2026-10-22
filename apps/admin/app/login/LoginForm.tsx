'use client'

import { useActionState } from 'react'
import { Button, InlineMessage, TextField } from '@triplen/ui'
import { signIn } from './actions'

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action, pending] = useActionState(signIn, null)
  const message = state?.error ?? notice
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      {message && <InlineMessage tone="danger">{message}</InlineMessage>}
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <TextField label="Kata sandi" name="password" type="password" autoComplete="current-password" required />
      <Button type="submit" full disabled={pending}>
        {pending ? 'Masuk…' : 'Masuk'}
      </Button>
    </form>
  )
}

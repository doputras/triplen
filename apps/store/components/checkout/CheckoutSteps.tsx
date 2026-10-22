import Link from 'next/link'
import { Icon } from '@triplen/ui'

const STEPS = [
  { label: 'Keranjang', href: '/keranjang' },
  { label: 'Pengiriman', href: '/checkout' },
  { label: 'Bayar', href: '/checkout/bayar' },
]

/** `current` is the index of the step the customer is on: 1 = Pengiriman, 2 = Bayar. Earlier steps link back. */
export function CheckoutSteps({ current }: { current: 1 | 2 }) {
  return (
    <ol aria-label="Langkah checkout" className="m-0 flex list-none items-center gap-2 border-b border-line px-0 py-3.5 text-caption font-semibold text-ink-muted">
      {STEPS.map((step, i) => {
        const done = i < current
        const on = i === current
        return [
          i > 0 && <li key={`${step.label}-line`} aria-hidden="true" className={`h-px flex-1 ${i <= current ? 'bg-plum' : 'bg-line'}`} />,
          <li key={step.label} aria-current={on ? 'step' : undefined} className={`flex items-center gap-1.5 ${on ? 'text-plum' : done ? 'text-ink' : ''}`}>
            {done ? (
              <Link href={step.href} className="flex items-center gap-1.5 text-inherit no-underline hover:underline">
                <span className="flex size-5 items-center justify-center rounded-full bg-success-soft text-success">
                  <Icon name="check" size={12} strokeWidth={2.6} />
                </span>
                {step.label}
              </Link>
            ) : (
              <>
                <span className={`flex size-5 items-center justify-center rounded-full text-[11px] ${on ? 'bg-plum text-on-plum' : 'border-[1.5px] border-line-strong'}`}>{i + 1}</span>
                {step.label}
              </>
            )}
          </li>,
        ]
      })}
    </ol>
  )
}

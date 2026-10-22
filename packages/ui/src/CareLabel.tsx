import { cx } from './cx'
import { Icon, type IconName } from './Icon'

export const CARE_LABELS = {
  'care-wash-30': 'Cuci maks. 30°C',
  'care-no-bleach': 'Jangan diputihkan',
  'care-iron-low': 'Setrika suhu rendah',
  'care-no-tumble': 'Jangan dikeringkan mesin',
  'care-line-dry': 'Jemur digantung',
  'care-no-dryclean': 'Jangan dry clean',
} as const

type CareIcon = keyof typeof CARE_LABELS

const DEFAULT_ITEMS: CareIcon[] = ['care-wash-30', 'care-no-bleach', 'care-iron-low', 'care-no-tumble', 'care-line-dry']

export interface CareLabelProps {
  /** Any `care-*` icon names; other icon names are ignored. */
  items?: IconName[]
  /** Icons only (names stay available to screen readers). */
  compact?: boolean
  className?: string
}

export function CareLabel({ items = DEFAULT_ITEMS, compact, className }: CareLabelProps) {
  return (
    <ul
      aria-label="Petunjuk perawatan"
      className={cx('m-0 flex list-none flex-wrap p-0 text-ink', compact ? 'gap-2' : 'gap-4', className)}
    >
      {items
        .filter((name): name is CareIcon => name in CARE_LABELS)
        .map((name) => (
          <li
            key={name}
            className={cx(
              'flex flex-col items-center gap-1 text-center text-[11px] leading-[14px] text-ink-muted',
              !compact && 'w-21',
            )}
          >
            <Icon name={name} size={compact ? 20 : 28} className="text-ink" />
            <span className={compact ? 'sr-only' : undefined}>{CARE_LABELS[name]}</span>
          </li>
        ))}
    </ul>
  )
}

import Link from 'next/link'
import { PatternSwatch, SWATCHES, type SwatchKey } from '@triplen/ui'

/** Each set has its own pattern, so a chip links to that set's page instead of switching a variant. */
export function PatternChips({ sets, currentSlug }: { sets: { slug: string; name: string; swatch: string }[]; currentSlug: string }) {
  return (
    <nav aria-label="Motif">
      <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
        {sets.map((s) => {
          const current = s.slug === currentSlug
          return (
            <li key={s.slug}>
              <Link
                href={`/set/${s.slug}`}
                aria-current={current ? 'page' : undefined}
                className="relative inline-flex rounded-full after:absolute after:top-1/2 after:left-1/2 after:size-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']"
              >
                <PatternSwatch swatch={s.swatch in SWATCHES ? (s.swatch as SwatchKey) : undefined} size={36} label={s.name} selected={current} />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

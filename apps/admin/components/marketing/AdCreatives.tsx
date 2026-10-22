import Image from 'next/image'
import { StatusPill } from '@/components/admin/StatusPill'
import { STORE_URL } from '@/lib/store-url'
import type { Creative } from '@/app/(studio)/marketing/sample-data'

// Photos are served by the store app (same convention as ProductThumb). ponytail: unoptimized and absolute, no remotePatterns config.

/** The best-performing ads as 4:5 stills with their hook, CTR and ROAS. */
export function AdCreatives({ creatives }: { creatives: Creative[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0">
      {creatives.map((c) => (
        <li key={c.hook} className="min-w-0">
          <figure className="m-0 flex flex-col gap-2">
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-oat">
              <Image
                src={`${STORE_URL}${c.image}`}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 1001px) 260px, 33vw"
                className="object-cover"
                style={{ objectPosition: c.position, transform: c.zoom ? `scale(${c.zoom})` : undefined, transformOrigin: c.position }}
              />
              {c.top && (
                <StatusPill tone="warning" size="sm" className="absolute top-2 left-2">
                  Terbaik
                </StatusPill>
              )}
            </div>
            <figcaption className="text-caption min-[560px]:text-body-sm">
              <div className="font-semibold">{c.hook}</div>
              <div className="text-ink-muted tabular-nums">
                CTR {c.ctr} · ROAS {c.roas}
              </div>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}

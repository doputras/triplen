import Image from 'next/image'
import Link from 'next/link'
import { Icon } from '@triplen/ui'

/** The grid's one editorial moment: a mood photo on plum-deep, linking to the Plum Satin Set. */
export function EditorialTile() {
  return (
    <Link
      href="/set/plum-satin-set"
      className="relative col-span-2 flex h-[260px] items-end overflow-hidden rounded-md bg-plum-deep text-on-plum-deep no-underline md:h-auto md:min-h-full"
    >
      <Image
        src="/mood/cottonbro-3738094.jpg"
        alt=""
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-cover opacity-55"
      />
      <span className="relative box-border flex w-full flex-col gap-1.5 bg-linear-to-b from-plum-deep/0 from-0% via-plum-deep/90 via-45% to-plum-deep/90 px-[18px] pt-20 pb-[18px] md:gap-2.5 md:px-[clamp(20px,3vw,36px)] md:pt-[120px] md:pb-[clamp(20px,3vw,36px)]">
        <span className="eyebrow text-on-plum-deep/85">Untuk malam hujan</span>
        <span className="serif text-[26px] leading-[30px] font-[360] md:text-[clamp(28px,3vw,40px)] md:leading-[1.08]">
          Satin plum yang jatuh <em className="italic">pelan.</em>
        </span>
        <span className="inline-flex items-center gap-2 text-body-sm font-semibold md:text-label">
          Lihat Plum Satin Set
          <Icon name="chevron-right" size={16} />
        </span>
      </span>
    </Link>
  )
}

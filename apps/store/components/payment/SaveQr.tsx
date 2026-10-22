'use client'

import { Button } from '@triplen/ui'
import { DownloadIcon } from '@/components/checkout/icons'

/** Saves the QR on the page as a PNG, so it can be uploaded from the gallery in a bank app on the same phone. */
export function SaveQr({ filename }: { filename: string }) {
  async function save() {
    const frame = document.querySelector<HTMLElement>('[data-qr]')
    const svg = frame?.querySelector('svg')
    if (!frame || !svg) return
    const copy = svg.cloneNode(true) as SVGSVGElement
    copy.setAttribute('width', '1024') // Firefox won't draw an SVG image that has no intrinsic size
    copy.setAttribute('height', '1024')
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      const margin = 96 // quiet zone around the symbol
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1024 + margin * 2
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = getComputedStyle(frame).backgroundColor
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, margin, margin, 1024, 1024)
      const png = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
      if (!png) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(png)
      link.download = `${filename}.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <Button variant="secondary" onClick={save} className="flex-1">
      <span className="inline-flex items-center gap-2">
        <DownloadIcon size={18} />
        Simpan QR
      </span>
    </Button>
  )
}

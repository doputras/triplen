// Each product has one real photo, so the gallery's detail views are zooms into it.
// [x, y, zoom]: the point of the photo to centre (0..1 from the top-left) and how far in.
type Spot = [number, number, number]
type Crops = { aspect: number; kerah: Spot; lengan: Spot; motif: Spot }

const DEFAULT: Crops = { aspect: 2 / 3, kerah: [0.5, 0.2, 2.4], lengan: [0.3, 0.3, 3], motif: [0.5, 0.6, 3] }

// ponytail: hand-placed per photo (width / height as aspect). A new product falls back to DEFAULT;
// move this onto the product row when merchandising needs to set it.
const BY_SLUG: Record<string, Crops> = {
  'sky-gingham-set': { aspect: 1024 / 1536, kerah: [0.51, 0.2, 2.4], lengan: [0.31, 0.29, 3], motif: [0.5, 0.56, 3.5] },
  'sky-gingham-long-set': { aspect: 1078 / 1600, kerah: [0.51, 0.19, 2.4], lengan: [0.38, 0.4, 3], motif: [0.55, 0.64, 3] },
  'cherry-dot-set': { aspect: 1024 / 1536, kerah: [0.42, 0.19, 2.4], lengan: [0.53, 0.29, 3], motif: [0.33, 0.35, 3.5] },
  'sage-gingham-set': { aspect: 690 / 1143, kerah: [0.48, 0.18, 2.4], lengan: [0.26, 0.3, 3], motif: [0.6, 0.62, 3] },
  'sage-gingham-short-set': { aspect: 1024 / 1536, kerah: [0.5, 0.19, 2.4], lengan: [0.3, 0.31, 3], motif: [0.5, 0.55, 3] },
  'blue-stripe-set': { aspect: 1024 / 1536, kerah: [0.51, 0.19, 2.4], lengan: [0.39, 0.41, 3], motif: [0.5, 0.65, 3] },
  'rose-paisley-dress': { aspect: 1086 / 1448, kerah: [0.56, 0.27, 2.4], lengan: [0.33, 0.25, 2.6], motif: [0.5, 0.5, 3] },
  'plum-satin-set': { aspect: 899 / 1599, kerah: [0.43, 0.18, 2.4], lengan: [0.24, 0.31, 3], motif: [0.45, 0.54, 3] },
}

export type GalleryView = { key: 'foto' | 'kerah' | 'lengan' | 'motif'; label: string; position: string; zoom: number }

const FRAME = 4 / 5
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

// The crop scales about the same point as its object-position, which therefore stays put on screen.
// Solve for the position that lands the photo point `f` in the middle of the frame. `r` is how much
// taller (or equal, 1) the photo is than the frame once it fills the frame's width.
const place = (f: number, r: number, zoom: number) => `${(((r * f - 0.5 / zoom) / (r - 1 / zoom)) * 100).toFixed(1)}%`

export function galleryViews(slug: string): GalleryView[] {
  const c = BY_SLUG[slug] ?? DEFAULT
  const r = Math.max(1, FRAME / c.aspect)
  const crop = (key: GalleryView['key'], label: string, [x, y, zoom]: Spot): GalleryView => ({
    key,
    label,
    zoom,
    position: `${place(clamp(x, 0.5 / zoom, 1 - 0.5 / zoom), 1, zoom)} ${place(clamp(y, 0.5 / (zoom * r), 1 - 0.5 / (zoom * r)), r, zoom)}`,
  })
  return [
    { key: 'foto', label: 'Foto produk', position: '50% 10%', zoom: 1 },
    crop('kerah', 'Detail kerah', c.kerah),
    crop('lengan', 'Detail lengan', c.lengan),
    crop('motif', 'Motif bahan', c.motif),
  ]
}

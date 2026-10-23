// Pure catalog rules shared by the collection and set forms (no I/O, no server-only import, so client forms and node:test can use them).

/** "Edisi Musim Hujan" -> "edisi-musim-hujan": lowercase ASCII, hyphen-separated, no leading or trailing hyphen. */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // accents fold to their base letter
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

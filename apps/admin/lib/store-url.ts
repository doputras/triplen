/** Where the store app lives: product photos and the customer order links point there. */
export const STORE_URL = (process.env.STORE_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

/** A stored image or swatch value as the admin can show it: the dev uploads (`/uploads/...`) live on the store, everything else is used as is. */
export const storeAsset = (value: string) => (value.startsWith('/') ? `${STORE_URL}${value}` : value)

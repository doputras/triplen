/** Where the store app lives: product photos and the customer order links point there. */
export const STORE_URL = (process.env.STORE_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

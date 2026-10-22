'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { CartError, addItem, applyVoucher, removeItem, removeVoucher, setGift, setItemQuantity } from '@triplen/db'
import { bagId, ensureBagId } from '@/lib/bag'
import { voucherMessage } from '@/lib/voucher-copy'

export type BagResult = { ok: true } | { ok: false; message: string }

const id = z.uuid()
const qty = z.number().int().min(0).max(10)

// Customer-facing copy: Bahasa Indonesia, "kamu", calm, no exclamation marks.
const MESSAGES: Record<CartError['code'], string> = {
  not_found: 'Set ini sudah tidak tersedia.',
  sold_out: 'Ukuran ini sedang habis.',
  limit: 'Stok ukuran ini tidak cukup untuk jumlah itu.',
}

async function run(fn: () => Promise<void>): Promise<BagResult> {
  try {
    await fn()
  } catch (e) {
    if (e instanceof CartError) return { ok: false, message: MESSAGES[e.code] }
    if (e instanceof z.ZodError) return { ok: false, message: 'Permintaan tidak valid.' }
    throw e
  }
  revalidatePath('/', 'layout') // header bag count + bag page
  return { ok: true }
}

export async function addToBag(variantId: string, quantity = 1): Promise<BagResult> {
  return run(async () => addItem(await ensureBagId(), id.parse(variantId), qty.min(1).parse(quantity)))
}

export async function updateBagLine(itemId: string, quantity: number): Promise<BagResult> {
  return run(async () => {
    const bag = await bagId()
    if (bag) await setItemQuantity(bag, id.parse(itemId), qty.parse(quantity))
  })
}

export async function removeBagLine(itemId: string): Promise<BagResult> {
  return run(async () => {
    const bag = await bagId()
    if (bag) await removeItem(bag, id.parse(itemId))
  })
}

export async function setBagGift(giftWrap: boolean, message: string): Promise<BagResult> {
  return run(async () => setGift(await ensureBagId(), z.boolean().parse(giftWrap), z.string().max(200).parse(message)))
}

export async function applyBagVoucher(code: string): Promise<BagResult> {
  const bag = await bagId()
  if (!bag) return { ok: false, message: voucherMessage('unknown') }
  const r = await applyVoucher(bag, z.string().max(40).parse(code))
  if (!r.ok) return { ok: false, message: voucherMessage(r.reason, r.minSubtotalIdr) }
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function removeBagVoucher(): Promise<BagResult> {
  return run(async () => {
    const bag = await bagId()
    if (bag) await removeVoucher(bag)
  })
}

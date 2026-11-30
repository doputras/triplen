import assert from 'node:assert/strict'
import { test } from 'node:test'
import { materialNeeds, nextStage, poNumber, stageProgress, totalPieces } from './production'

test('materialNeeds: 20 M + 20 L with M 2.4 / L 2.6 needs 100 m', () => {
  const recipe = [
    { materialId: 'kain', size: 'M', quantity: 2.4 },
    { materialId: 'kain', size: 'L', quantity: 2.6 },
    { materialId: 'kain', size: 'XL', quantity: 2.8 }, // not ordered
    { materialId: 'kancing', size: 'M', quantity: 6 },
  ]
  assert.deepEqual(materialNeeds({ M: 20, L: 20 }, recipe), [
    { materialId: 'kain', needed: 100 },
    { materialId: 'kancing', needed: 120 },
  ])
})

test('materialNeeds: decimals do not drift (3 x 0.1)', () => {
  assert.deepEqual(materialNeeds({ M: 3 }, [{ materialId: 'a', size: 'M', quantity: 0.1 }]), [{ materialId: 'a', needed: 0.3 }])
})

test('stageProgress: before full, current half, later empty; done all full; cancelled empty', () => {
  assert.deepEqual(stageProgress('fabric'), [0.5, 0, 0, 0])
  assert.deepEqual(stageProgress('sewing'), [1, 1, 0.5, 0])
  assert.deepEqual(stageProgress('qc'), [1, 1, 1, 0.5])
  assert.deepEqual(stageProgress('done'), [1, 1, 1, 1])
  assert.deepEqual(stageProgress('cancelled'), [0, 0, 0, 0])
})

test('nextStage: walks to done, then stops', () => {
  assert.equal(nextStage('fabric'), 'cutting')
  assert.equal(nextStage('qc'), 'done')
  assert.equal(nextStage('done'), null)
  assert.equal(nextStage('cancelled'), null)
})

test('poNumber: next sequence within the WIB month, zero-padded', () => {
  const oct = new Date('2026-10-15T03:00:00Z')
  assert.equal(poNumber(oct, []), 'PO-2610-01')
  assert.equal(poNumber(oct, ['PO-2610-02', 'PO-2610-03', 'PO-2609-09']), 'PO-2610-04')
  assert.equal(poNumber(oct, ['PO-2610-09']), 'PO-2610-10')
})

test('poNumber: the month is WIB, so 17:30 UTC on the 31st is already next month', () => {
  assert.equal(poNumber(new Date('2026-10-31T17:30:00Z'), ['PO-2610-03']), 'PO-2611-01')
})

test('totalPieces', () => {
  assert.equal(totalPieces({ M: 20, L: 20 }), 40)
})

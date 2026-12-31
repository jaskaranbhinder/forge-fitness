import assert from 'node:assert/strict'
import {
  BODY_MEASUREMENTS_STORAGE_KEY,
  BODY_MEASUREMENTS_VERSION,
  bodyMetricRegistry,
  createMeasurementEntry,
  deleteMeasurementEntry,
  getTodayLocalDate,
  isCanonicalLocalDate,
  readBodyMeasurements,
  sortMeasurementEntries,
  updateMeasurementEntry,
  validateMeasurementInput,
  validateMeasurementDate,
} from '../src/utils/bodyMeasurements.js'
import {
  buildBodyProgressOverview,
  buildMetricChartPoints,
  filterMetricEntriesByRange,
  formatMetricChange,
  getBaselineMetricEntry,
  getLatestMetricEntry,
  getMetricChange,
  getMetricEntries,
  getMetricPercentageChange,
  getPreviousMetricEntry,
} from '../src/utils/bodyProgress.js'

class MemoryStorage {
  values = new Map()
  failWrites = false
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null }
  setItem(key, value) {
    if (this.failWrites) throw new Error('write failure')
    this.values.set(key, String(value))
  }
}

function entry(id, date, { weightKg = null, measurementsCm = {}, createdAt = `${date}T12:00:00.000Z`, notes = '' } = {}) {
  return {
    id,
    date,
    weightKg,
    measurementsCm: Object.fromEntries(bodyMetricRegistry.filter((metric) => metric.key !== 'weightKg').map((metric) => [metric.key, measurementsCm[metric.key] ?? null])),
    notes,
    createdAt,
    updatedAt: createdAt,
  }
}

function envelope(entries) { return { version: BODY_MEASUREMENTS_VERSION, entries } }
function nearly(actual, expected, epsilon = 1e-8) { assert.ok(Math.abs(actual - expected) < epsilon, `${actual} was not within ${epsilon} of ${expected}`) }

const empty = buildBodyProgressOverview([])
assert.equal(empty.metrics.weightKg.latest, null)
assert.equal(empty.metrics.weightKg.baseline, null)
assert.equal(empty.metrics.weightKg.previous, null)
assert.deepEqual(buildMetricChartPoints([], 'weightKg').points, [])
assert.equal(empty.metrics.waist.latestValue, null)

const single = [entry('single', '2026-06-16', { weightKg: 83.5 })]
assert.equal(getLatestMetricEntry(single, 'weightKg').weightKg, 83.5)
assert.equal(getBaselineMetricEntry(single, 'weightKg').weightKg, 83.5)
assert.equal(getPreviousMetricEntry(single, 'weightKg'), null)
assert.equal(getMetricChange(83.5, null), null)
assert.equal(buildMetricChartPoints(single, 'weightKg').points.length, 1)

const weightEntries = [
  entry('weight-a', '2026-06-16', { weightKg: 83.5 }),
  entry('weight-b', '2026-06-23', { weightKg: 82.4 }),
  entry('weight-c', '2026-07-01', { weightKg: 81.2 }),
]
assert.equal(getLatestMetricEntry(weightEntries, 'weightKg').weightKg, 81.2)
assert.equal(getPreviousMetricEntry(weightEntries, 'weightKg').weightKg, 82.4)
assert.equal(getBaselineMetricEntry(weightEntries, 'weightKg').weightKg, 83.5)
nearly(getMetricChange(81.2, 82.4), -1.2)
nearly(getMetricChange(81.2, 83.5), -2.3)
nearly(getMetricPercentageChange(81.2, 83.5), -2.754491017964073)
assert.equal(formatMetricChange(-2.5, 'waist'), '−2.5 cm')
assert.equal(formatMetricChange(1.5, 'waist', { percent: true }), '+1.5%')
assert.equal(getMetricPercentageChange(10, 0), null)

const independent = [
  entry('ind-a', '2026-06-16', { weightKg: 83.5 }),
  entry('ind-b', '2026-06-20', { measurementsCm: { waist: 86 } }),
  entry('ind-c', '2026-06-23', { weightKg: 82.4 }),
  entry('ind-d', '2026-06-30', { measurementsCm: { waist: 84 } }),
]
assert.equal(getBaselineMetricEntry(independent, 'weightKg').weightKg, 83.5)
assert.equal(getBaselineMetricEntry(independent, 'waist').measurementsCm.waist, 86)
assert.equal(getLatestMetricEntry(independent, 'weightKg').weightKg, 82.4)
assert.equal(getLatestMetricEntry(independent, 'waist').measurementsCm.waist, 84)
assert.equal(getMetricChange(84, 86), -2)

const sparse = [
  entry('sparse-a', '2026-06-16', { weightKg: 83.5 }),
  entry('sparse-b', '2026-06-20', { measurementsCm: { waist: 86 } }),
  entry('sparse-c', '2026-06-23', { weightKg: 82.4 }),
]
assert.equal(getMetricEntries(sparse, 'weightKg').length, 2)
assert.equal(getMetricEntries(sparse, 'waist').length, 1)

const decimals = [entry('arm-a', '2026-06-16', { measurementsCm: { leftUpperArm: 36.5 } }), entry('arm-b', '2026-06-23', { measurementsCm: { leftUpperArm: 36.8 } })]
assert.equal(getLatestMetricEntry(decimals, 'leftUpperArm').measurementsCm.leftUpperArm, 36.8)
nearly(getMetricChange(36.8, 36.5), 0.3)

const identical = [entry('same-a', '2026-06-16', { measurementsCm: { waist: 86 } }), entry('same-b', '2026-06-23', { measurementsCm: { waist: 86 } })]
assert.equal(getMetricChange(86, 86), 0)
assert.equal(getMetricPercentageChange(86, 86), 0)
assert.ok(buildMetricChartPoints(identical, 'waist').points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y)))

const unsorted = [weightEntries[2], weightEntries[0], weightEntries[1]]
const frozenEntries = Object.freeze(unsorted.map((item) => Object.freeze(item)))
assert.equal(getBaselineMetricEntry(frozenEntries, 'weightKg').id, 'weight-a')
assert.equal(getPreviousMetricEntry(frozenEntries, 'weightKg').id, 'weight-b')
assert.equal(getLatestMetricEntry(frozenEntries, 'weightKg').id, 'weight-c')
assert.deepEqual(frozenEntries.map((item) => item.id), ['weight-c', 'weight-a', 'weight-b'])

const sameDate = [
  entry('same-late', '2026-06-16', { weightKg: 82, createdAt: '2026-06-16T15:00:00.000Z' }),
  entry('same-early', '2026-06-16', { weightKg: 83, createdAt: '2026-06-16T09:00:00.000Z' }),
]
assert.equal(sortMeasurementEntries(sameDate)[0].id, 'same-early')
assert.equal(getLatestMetricEntry(sameDate, 'weightKg').id, 'same-late')
assert.equal(buildMetricChartPoints(sameDate, 'weightKg').points.length, 2)
assert.ok(buildMetricChartPoints(sameDate, 'weightKg').points.every((point) => Number.isFinite(point.x)))
const offsetDateEntries = [
  entry('offset-late', '2026-06-16', { weightKg: 81, createdAt: '2026-06-16T10:00:00-05:00' }),
  entry('offset-early', '2026-06-16', { weightKg: 82, createdAt: '2026-06-16T14:00:00Z' }),
]
assert.equal(sortMeasurementEntries(offsetDateEntries)[0].id, 'offset-early')
assert.deepEqual(getMetricEntries([null, {}, { id: 'invalid', date: 'not-a-date', createdAt: 'bad', weightKg: 80 }], 'weightKg'), [])
assert.equal(validateMeasurementInput(null).valid, false)

const rangeEntries = [
  entry('range-old', '2026-01-01', { weightKg: 90 }),
  entry('range-90-boundary', '2026-04-03', { weightKg: 89 }),
  entry('range-30-boundary', '2026-06-02', { weightKg: 88 }),
  entry('range-anchor', '2026-07-01', { weightKg: 87 }),
]
assert.deepEqual(filterMetricEntriesByRange(rangeEntries, 'weightKg', '30d').map((item) => item.id), ['range-30-boundary', 'range-anchor'])
assert.deepEqual(filterMetricEntriesByRange(rangeEntries, 'weightKg', '90d').map((item) => item.id), ['range-90-boundary', 'range-30-boundary', 'range-anchor'])
assert.equal(filterMetricEntriesByRange(rangeEntries, 'weightKg', 'all').length, 4)
assert.deepEqual(filterMetricEntriesByRange(rangeEntries, 'waist', '30d'), [])
assert.ok(buildMetricChartPoints(rangeEntries, 'weightKg', '30d').points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y)))

const futureDate = new Date()
futureDate.setDate(futureDate.getDate() + 1)
const futureKey = getTodayLocalDate(futureDate)
assert.equal(isCanonicalLocalDate('2026-06-16'), true)
assert.equal(isCanonicalLocalDate('2026-02-30'), false)
assert.equal(isCanonicalLocalDate('2026-13-01'), false)
assert.ok(validateMeasurementDate(futureKey))
assert.equal(validateMeasurementDate(getTodayLocalDate()), null)
assert.equal(validateMeasurementDate('2026-02-30'), 'Enter a valid calendar date.')

for (const value of [-10, 0, NaN, Infinity, 'abc', null, undefined]) {
  const result = validateMeasurementInput({ date: getTodayLocalDate(), weightKg: value })
  assert.equal(result.valid, false, `Expected invalid weight ${String(value)} to be rejected or treated as missing`)
}
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), weightKg: '0x50' }).valid, false)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), weightKg: 351 }).valid, false)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), measurementsCm: { waist: 251 } }).valid, false)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), weightKg: '83.5' }).valid, true)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), measurementsCm: { waist: '81.2' } }).valid, true)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), notes: 'note only' }).valid, false)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), weightKg: 80, notes: ' '.repeat(20) }).normalized.notes, '')
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), weightKg: 80, notes: 'x'.repeat(500) }).valid, true)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), weightKg: 80, notes: 'x'.repeat(501) }).valid, false)
assert.equal(validateMeasurementInput({ date: getTodayLocalDate(), weightKg: 80, notes: '<b>plain text</b>' }).normalized.notes, '<b>plain text</b>')

const storage = new MemoryStorage()
assert.equal(readBodyMeasurements(storage).status, 'missing')
const fixedNow = new Date('2026-07-02T10:00:00.000Z')
const created = createMeasurementEntry({ date: '2026-06-16', weightKg: '83.5', measurementsCm: { waist: '86' }, notes: 'baseline' }, { storage, now: fixedNow, id: 'stable-entry' })
assert.equal(created.ok, true)
assert.equal(created.entry.id, 'stable-entry')
assert.equal(created.entry.measurementsCm.chest, null)
assert.equal(created.entry.createdAt, fixedNow.toISOString())
assert.equal(createMeasurementEntry({ date: '2026-06-16', measurementsCm: { waist: 80 } }, { storage, now: fixedNow, id: 'waist-only' }).ok, true)
assert.equal(createMeasurementEntry({ date: '2026-06-16', notes: 'only' }, { storage, now: fixedNow, id: 'notes-only' }).ok, false)
assert.equal(JSON.parse(storage.getItem(BODY_MEASUREMENTS_STORAGE_KEY)).version, 1)
assert.equal(readBodyMeasurements(storage).entries.length, 2)

const beforeEdit = readBodyMeasurements(storage).entries.find((item) => item.id === 'stable-entry')
const edited = updateMeasurementEntry('stable-entry', { date: '2026-06-18', weightKg: '', measurementsCm: { waist: '' , chest: '101' }, notes: 'edited' }, { storage, now: new Date('2026-07-03T10:00:00.000Z') })
assert.equal(edited.ok, true)
assert.equal(edited.entry.id, beforeEdit.id)
assert.equal(edited.entry.createdAt, beforeEdit.createdAt)
assert.equal(edited.entry.measurementsCm.waist, null)
assert.equal(edited.entry.measurementsCm.chest, 101)
assert.notEqual(edited.entry.updatedAt, beforeEdit.updatedAt)
assert.equal(updateMeasurementEntry('stable-entry', { date: '2026-06-18', notes: '' }, { storage, now: fixedNow }).ok, false)
assert.equal(readBodyMeasurements(storage).entries.filter((item) => item.id === 'stable-entry').length, 1)

const deletedLatest = deleteMeasurementEntry('stable-entry', { storage })
assert.equal(deletedLatest.ok, true)
assert.equal(readBodyMeasurements(storage).entries.some((item) => item.id === 'stable-entry'), false)
const deleteLast = deleteMeasurementEntry('waist-only', { storage })
assert.equal(deleteLast.ok, true)
assert.equal(readBodyMeasurements(storage).entries.length, 0)

const baselineRemoval = [entry('baseline', '2026-06-16', { weightKg: 83.5 }), entry('middle', '2026-06-23', { weightKg: 82.4 }), entry('latest', '2026-07-01', { weightKg: 81.2 })]
const afterBaselineDelete = baselineRemoval.filter((item) => item.id !== 'baseline')
assert.equal(getBaselineMetricEntry(afterBaselineDelete, 'weightKg').id, 'middle')
nearly(getMetricPercentageChange(81.2, 82.4), ((81.2 - 82.4) / 82.4) * 100)
assert.equal(getLatestMetricEntry(baselineRemoval.filter((item) => item.id !== 'latest'), 'weightKg').id, 'middle')

const storageText = JSON.stringify(envelope(single))
const malformed = new MemoryStorage()
malformed.setItem(BODY_MEASUREMENTS_STORAGE_KEY, '{bad json')
assert.equal(readBodyMeasurements(malformed).status, 'invalid-json')
assert.equal(malformed.getItem(BODY_MEASUREMENTS_STORAGE_KEY), '{bad json')
malformed.setItem(BODY_MEASUREMENTS_STORAGE_KEY, JSON.stringify({ version: 77, entries: [] }))
assert.equal(readBodyMeasurements(malformed).status, 'unsupported-version')
malformed.setItem(BODY_MEASUREMENTS_STORAGE_KEY, JSON.stringify({ version: 1 }))
assert.equal(readBodyMeasurements(malformed).status, 'invalid')
malformed.setItem(BODY_MEASUREMENTS_STORAGE_KEY, JSON.stringify(envelope([...single, { ...single[0] }, { ...single[0], id: 'bad-date', date: '2026-02-30' }])))
assert.equal(readBodyMeasurements(malformed).status, 'partial')
assert.equal(readBodyMeasurements(malformed).entries.length, 1)
const originalPartial = malformed.getItem(BODY_MEASUREMENTS_STORAGE_KEY)
assert.equal(createMeasurementEntry({ date: getTodayLocalDate(), weightKg: 81 }, { storage: malformed, id: 'must-not-write' }).ok, false)
assert.equal(malformed.getItem(BODY_MEASUREMENTS_STORAGE_KEY), originalPartial)
malformed.setItem(BODY_MEASUREMENTS_STORAGE_KEY, storageText)
const duplicateStored = JSON.stringify(envelope([single[0], { ...single[0] }]))
malformed.setItem(BODY_MEASUREMENTS_STORAGE_KEY, duplicateStored)
assert.equal(readBodyMeasurements(malformed).status, 'partial')
malformed.setItem(BODY_MEASUREMENTS_STORAGE_KEY, JSON.stringify(envelope([entry('future', getTodayLocalDate(futureDate), { weightKg: 90 })])))
assert.equal(readBodyMeasurements(malformed).status, 'partial')

const writeFail = new MemoryStorage()
writeFail.setItem(BODY_MEASUREMENTS_STORAGE_KEY, JSON.stringify(envelope(single)))
const originalWriteFailData = writeFail.getItem(BODY_MEASUREMENTS_STORAGE_KEY)
writeFail.failWrites = true
assert.equal(createMeasurementEntry({ date: getTodayLocalDate(), weightKg: 85 }, { storage: writeFail, now: fixedNow, id: 'fail' }).ok, false)
assert.equal(writeFail.getItem(BODY_MEASUREMENTS_STORAGE_KEY), originalWriteFailData)
assert.equal(updateMeasurementEntry('single', { date: '2026-06-16', weightKg: 82 }, { storage: writeFail, now: fixedNow }).ok, false)
assert.equal(deleteMeasurementEntry('single', { storage: writeFail }).ok, false)
assert.equal(writeFail.getItem(BODY_MEASUREMENTS_STORAGE_KEY), originalWriteFailData)
assert.equal(readBodyMeasurements({ getItem() { throw new Error('read failure') } }).status, 'unavailable')

const timestampInvalid = new MemoryStorage()
timestampInvalid.setItem(BODY_MEASUREMENTS_STORAGE_KEY, JSON.stringify(envelope([{ ...single[0], createdAt: '2026-06-16' }])))
assert.equal(readBodyMeasurements(timestampInvalid).status, 'partial')

const dashboard = buildBodyProgressOverview(independent)
assert.equal(dashboard.metrics.weightKg.latest.id, 'ind-c')
assert.equal(dashboard.metrics.waist.latest.id, 'ind-d')
assert.notEqual(dashboard.metrics.weightKg.latest.date, dashboard.metrics.waist.latest.date)

for (const key of ['weightKg', 'waist']) {
  const chart = buildMetricChartPoints([...sameDate, ...weightEntries].map((item) => item), key === 'weightKg' ? key : 'waist', 'all')
  assert.ok(chart.points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y)))
  assert.ok(!chart.path.includes('NaN') && !chart.path.includes('Infinity'))
}

console.log('Body progress validation passed: empty and sparse analytics, independent metric baselines, local dates and ranges, deterministic same-date ordering, decimal values, chart coordinates, CRUD identity and timestamps, notes validation, malformed/partial storage preservation, failed writes, dashboard selection, and source immutability.')

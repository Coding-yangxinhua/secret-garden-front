const DEFAULT_LIMIT = 3

export const isPresent = (value) => value !== null && value !== undefined && value !== ''
export const sameValue = (left, right) => String(left ?? '') === String(right ?? '')
export const enabled = (value) => value === true || Number(value) === 1

export const changedValue = (
  label,
  before,
  after,
  formatter = (value) => String(value),
) => {
  if (sameValue(before, after)) return null
  return `${label} ${formatter(before)} → ${formatter(after)}`
}

const comparableValue = (value) => {
  if (Array.isArray(value)) return value.map(comparableValue)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .filter((key) => key !== 'ruleId' && key !== '_auditKey')
        .sort()
        .map((key) => [key, comparableValue(value[key])]),
    )
  }
  return value
}

const stableKey = (value) => JSON.stringify(comparableValue(value))

const auditKey = (rule) => rule?._auditKey || rule?.ruleId || null

const removeExactRules = (before, after) => {
  const remainingAfter = [...after]
  const remainingBefore = []
  before.forEach((rule) => {
    const key = stableKey(rule)
    const index = remainingAfter.findIndex((candidate) => stableKey(candidate) === key)
    if (index >= 0) remainingAfter.splice(index, 1)
    else remainingBefore.push(rule)
  })
  return { remainingBefore, remainingAfter }
}

const matchScore = (before, after, similarity) => {
  const beforeKey = auditKey(before)
  const afterKey = auditKey(after)
  if (beforeKey && afterKey && beforeKey === afterKey) return 10000
  return similarity?.(before, after) || 0
}

const pairChangedRules = (before, after, similarity) => {
  const pairs = []
  const unmatchedBefore = [...before]
  const unmatchedAfter = [...after]

  while (unmatchedBefore.length && unmatchedAfter.length) {
    let best = { beforeIndex: -1, afterIndex: -1, score: 0 }
    unmatchedBefore.forEach((beforeRule, beforeIndex) => {
      unmatchedAfter.forEach((afterRule, afterIndex) => {
        const score = matchScore(beforeRule, afterRule, similarity)
        if (score > best.score) best = { beforeIndex, afterIndex, score }
      })
    })
    if (best.score === 0 && (unmatchedBefore.length !== 1 || unmatchedAfter.length !== 1)) break
    const beforeIndex = best.beforeIndex < 0 ? 0 : best.beforeIndex
    const afterIndex = best.afterIndex < 0 ? 0 : best.afterIndex
    pairs.push([
      unmatchedBefore.splice(beforeIndex, 1)[0],
      unmatchedAfter.splice(afterIndex, 1)[0],
    ])
  }
  return { pairs, removed: unmatchedBefore, added: unmatchedAfter }
}

const limitedDetails = (details, limit) => {
  if (details.length <= limit) return details
  return [...details.slice(0, limit), `另有 ${details.length - limit} 条变更`]
}

export const createRuleCollectionPresenter = ({
  paths,
  module,
  labels = {},
  describe,
  changedTitle,
  fieldChanges,
  similarity,
  limit = DEFAULT_LIMIT,
  fallbackSummary = '规则内容已调整',
}) => ({
  matches: (change) => paths.includes(change.path),
  module: typeof module === 'function' ? module : () => module,
  label: (change) => labels[change.path],
  summary(change, context = {}) {
    const before = Array.isArray(change.beforeValue) ? change.beforeValue : []
    const after = Array.isArray(change.afterValue) ? change.afterValue : []
    const { remainingBefore, remainingAfter } = removeExactRules(before, after)
    const { pairs, removed, added } = pairChangedRules(
      remainingBefore,
      remainingAfter,
      (left, right) => similarity?.(left, right, change, context) || 0,
    )
    const details = []

    pairs.forEach(([beforeRule, afterRule]) => {
      const fields = fieldChanges(beforeRule, afterRule, change, context).filter(Boolean)
      if (fields.length) {
        const title = changedTitle(beforeRule, afterRule, change, context)
        details.push(`修改 ${title}：${fields.join('，')}`)
      }
    })
    removed.forEach((rule) => details.push(`删除：${describe(rule, change, context)}`))
    added.forEach((rule) => details.push(`新增：${describe(rule, change, context)}`))

    if (!details.length) return fallbackSummary
    return limitedDetails(details, limit).join('\n')
  },
})

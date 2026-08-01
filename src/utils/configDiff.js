import { isEqual } from 'lodash-es'

const TECHNICAL_FIELDS = new Set(['ruleId', '_auditKey'])
const SENSITIVE_FIELDS = new Set(['password', 'token', 'authorization'])
const NUMERIC_VALUE_FIELDS = new Set([
  'beginTime', 'color', 'count', 'enable', 'endTime', 'maxExchangeCount',
  'num', 'openId', 'price', 'seedId', 'status', 'stealCount', 'targetOpenId',
  'type', 'userId',
])

const normalizeForComparison = (value, field = '') => {
  if (Array.isArray(value)) return value.map((item) => normalizeForComparison(item, field))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !TECHNICAL_FIELDS.has(key))
        .map(([key, item]) => [key, normalizeForComparison(item, key)]),
    )
  }
  // 页面组件常把服务端 null 归一化为空字符串；两者都表示未设置。
  if (value == null || value === '') return null
  // DTO 中部分数字使用字符串承载，编辑器操作后会变成 number；业务值相同时不应产生假变更。
  if (NUMERIC_VALUE_FIELDS.has(field) && (typeof value === 'number' || /^-?\d+(\.\d+)?$/.test(value))) {
    return String(value)
  }
  return value
}

const sensitiveState = (value) => (
  value === null || value === undefined || value === '' ? '未设置' : '已设置'
)

const counterpartArrayItem = (item, counterpart, index) => {
  if (!Array.isArray(counterpart)) return null
  if (item?.ruleId) {
    return counterpart.find((candidate) => candidate?.ruleId === item.ruleId) ?? null
  }
  return counterpart[index] ?? null
}

const sanitizeValue = (value, field = '', counterpart = null, afterSide = false) => {
  if (SENSITIVE_FIELDS.has(field.toLowerCase())) {
    const state = sensitiveState(value)
    if (
      afterSide
      && state === '已设置'
      && sensitiveState(counterpart) === '已设置'
      && !isEqual(value, counterpart)
    ) return '已更新'
    return state
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => sanitizeValue(
      item,
      '',
      counterpartArrayItem(item, counterpart, index),
      afterSide,
    ))
  }
  if (value && typeof value === 'object') {
    const sanitized = {}
    Object.entries(value).forEach(([key, item]) => {
      if (key === 'ruleId' && item) sanitized._auditKey = String(item)
      else if (!TECHNICAL_FIELDS.has(key)) {
        sanitized[key] = sanitizeValue(item, key, counterpart?.[key], afterSide)
      }
    })
    return sanitized
  }
  return value ?? null
}

const compare = (
  path,
  beforeSource,
  afterSource,
  beforeValue,
  afterValue,
  changes,
) => {
  beforeValue ??= null
  afterValue ??= null
  if (isEqual(beforeValue, afterValue)) return

  const beforeIsObject = beforeValue && typeof beforeValue === 'object' && !Array.isArray(beforeValue)
  const afterIsObject = afterValue && typeof afterValue === 'object' && !Array.isArray(afterValue)
  if (beforeIsObject && afterIsObject) {
    const keys = new Set([...Object.keys(beforeValue), ...Object.keys(afterValue)])
    ;[...keys]
      .filter((key) => !TECHNICAL_FIELDS.has(key))
      .sort()
      .forEach((key) => compare(
        path ? `${path}.${key}` : key,
        beforeSource?.[key],
        afterSource?.[key],
        beforeValue[key],
        afterValue[key],
        changes,
      ))
    return
  }

  const leaf = path.split('.').pop() || ''
  changes.push({
    path,
    beforeValue: sanitizeValue(beforeSource ?? beforeValue, leaf, afterSource ?? afterValue, false),
    afterValue: sanitizeValue(afterSource ?? afterValue, leaf, beforeSource ?? beforeValue, true),
  })
}

export const buildConfigChanges = (beforeSnapshot, afterSnapshot) => {
  if (beforeSnapshot == null || afterSnapshot == null) return []
  const changes = []
  const beforeComparable = normalizeForComparison(beforeSnapshot)
  const afterComparable = normalizeForComparison(afterSnapshot)
  compare(
    '',
    beforeSnapshot,
    afterSnapshot,
    beforeComparable,
    afterComparable,
    changes,
  )
  return changes
}

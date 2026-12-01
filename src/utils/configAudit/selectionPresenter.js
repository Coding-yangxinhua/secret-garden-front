import { flowerName, qualityName } from './formatters'
import { activityFieldLabel, activityNameForPath } from './activityMetadata'
import { configDomainLabel, configDomainModule } from './domainMetadata'

const FLOWER_PATHS = new Set([
  'config.club.clubPlant.flowerIds',
  'config.club.clubShare.takeFlowerIds',
  'config.club.clubShare.shareFlowerIds',
  'config.race.flowerIds',
])

const QUALITY_PATHS = new Set([
  'config.quality.color',
  'config.order.color',
  'config.club.clubPlant.color',
  'config.club.clubShare.takeColors',
  'config.club.clubShare.shareColors',
])

const OTHER_SELECTION_PATHS = new Set([
  'config.accepts',
  'config.rejects',
  'config.race.accepts',
  'config.race.otherUpgradeFriendIds',
])

const isFlowerPath = (path) => FLOWER_PATHS.has(path) || path?.endsWith('.flowerIds')
const isQualityPath = (path) => QUALITY_PATHS.has(path) || path?.endsWith('.color')
const isOtherSelectionPath = (path) => (
  OTHER_SELECTION_PATHS.has(path) || path?.endsWith('.accepts') || path?.endsWith('.rejects')
)

const comparable = (value) => String(value)

const valuesOnlyIn = (left, right) => {
  const rightValues = new Set(right.map(comparable))
  return left.filter((value) => !rightValues.has(comparable(value)))
}

const formatItem = (path, value, gameId) => {
  if (path === 'config.race.otherUpgradeFriendIds') return `好友 ${value}`
  if (isFlowerPath(path)) return flowerName(value, gameId)
  if (isQualityPath(path)) return qualityName(value)
  if (path === 'config.race.accepts') {
    return { 1: '已有进度的任务', 2: '自己升级的任务', 3: '他人升级的任务' }[value] || String(value)
  }
  return String(value)
}

const formatItems = (path, values, gameId) => {
  const visible = values.slice(0, 5).map((value) => formatItem(path, value, gameId))
  if (values.length > 5) visible.push(`另 ${values.length - 5} 项`)
  return visible.join('、')
}

export default {
  matches: (change) => (
    Array.isArray(change.beforeValue) || Array.isArray(change.afterValue)
  ) && (
    isFlowerPath(change.path)
    || isQualityPath(change.path)
    || isOtherSelectionPath(change.path)
  ),
  module: (change, context = {}) => {
    if (change.path?.startsWith('config.activity.')) return activityNameForPath(change.path, context.gameId)
    return configDomainModule(change.path, context)
  },
  label: (change, context = {}) => {
    if (change.path?.startsWith('config.activity.')) return activityFieldLabel(change.path)
    return configDomainLabel(change.path, context)
  },
  summary(change, { gameId } = {}) {
    const before = Array.isArray(change.beforeValue) ? change.beforeValue : []
    const after = Array.isArray(change.afterValue) ? change.afterValue : []
    const added = valuesOnlyIn(after, before)
    const removed = valuesOnlyIn(before, after)
    const details = []
    if (added.length) details.push(`新增：${formatItems(change.path, added, gameId)}`)
    if (removed.length) details.push(`取消：${formatItems(change.path, removed, gameId)}`)
    if (change.path === 'config.race.otherUpgradeFriendIds' && !details.length) return '范围改为所有其他人'
    return details.length ? details.join('\n') : '选择顺序已调整'
  },
}

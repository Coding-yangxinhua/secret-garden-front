import flowerUtil from '@/utils/flowerUtil'
import { enabled, isPresent, sameValue } from './ruleCollectionPresenter'

export const readableStoredLabel = (label) =>
  typeof label === 'string' && /[\u3400-\u9fff]/.test(label)

export const flowerName = (ruleOrId, gameId) => {
  const rule = ruleOrId && typeof ruleOrId === 'object' ? ruleOrId : { seedId: ruleOrId }
  if (readableStoredLabel(rule.seedName)) return rule.seedName
  const seedId = Number(rule.seedId)
  if (seedId === -1) return '所有花'
  if (seedId === -2 || !Number.isFinite(seedId)) return '未选择鲜花'
  const name = flowerUtil.getFlowerNameByGameAndFlowerId(gameId, seedId)
  return name && name !== '未知鲜花' ? name : `鲜花 ID ${seedId}`
}

export const targetName = (rule) => {
  const storedName = rule?.targetName || rule?.townName || rule?.name
  if (readableStoredLabel(storedName)) return storedName
  if (sameValue(rule?.userId, -1)) return '所有人'
  const targetId = rule?.targetUserId || rule?.targetOpenId || rule?.userId
  return isPresent(targetId) ? `账号 ${targetId}` : '未选择账号'
}

export const price = (value) => (isPresent(value) ? String(value) : '未设置')
export const status = (value) => (enabled(value) ? '启用' : '停用')

export const passwordStatus = (value) => {
  if (value === '已设置' || value === '未设置' || value === '已更新') return value
  return isPresent(value) ? '已设置' : '未设置'
}

export const minuteOfDay = (value) => {
  const total = Math.max(0, Number(value) || 0)
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export const millisecondOfDay = (value) => minuteOfDay(Math.floor((Number(value) || 0) / 60000))

const QUALITY_LABELS = { 1: '绿', 2: '蓝', 3: '紫', 4: '橙', 5: '红' }
export const qualityName = (value) => QUALITY_LABELS[value] || `品质 ${value}`

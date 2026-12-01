import flowerUtil from '@/utils/flowerUtil'
import {
  activityFieldFromPath,
  activityFieldLabel,
  activityNameForPath,
} from './activityMetadata'

const BOOLEAN_FIELDS = new Set([
  'status', 'autoRefresh', 'autoFinish', 'autoOffShelf', 'taskFirst', 'pointFirst',
  'autoMake', 'autoPlant', 'taskRwd', 'freeRefresh', 'doubleFirst', 'speedUp',
  'doubleOnly', 'noSeed', 'autoPlay', 'autoRwd', 'autoBuy', 'autoSpeedUp',
  'stageTaskRwd', 'puzzleTaskRwd',
])

const formatArrangement = (value, gameId) => {
  if (value === null || value === undefined || value === '') return '未选择'
  const catalog = flowerUtil.getArrangementCatalog(gameId || 2)
  const arrangement = catalog.find((item) => String(item.id) === String(value))
  if (!arrangement) return `花艺 ID ${value}`
  const flowers = (arrangement.flowers || [])
    .map((flowerId) => flowerUtil.getFlowerNameByGameAndFlowerId(gameId || 2, flowerId))
  return flowers.length ? `${flowers.join(' + ')}（${value}）` : `花艺 ID ${value}`
}

const formatActivityValue = (change, value, gameId) => {
  if (value === null || value === undefined || value === '') return '未设置'
  const field = activityFieldFromPath(change.path)
  if (BOOLEAN_FIELDS.has(field)) return Number(value) === 1 || value === true ? '开启' : '关闭'
  if (field === 'arrangeId') return formatArrangement(value, gameId)
  if (field === 'taskStar') return `${value} 星`
  if (field === 'multiple') return `${value} 倍`
  if (['stoneNum'].includes(field)) return `${value} 个`
  if (['coinNum', 'atkNum'].includes(field)) return `${value} 次`
  if (field === 'taskScore') return `${value} 积分`
  if (field === 'score') {
    if (change.path.includes('.hd22.')) return `${value} 份`
    if (change.path.includes('.hd13.')) return `${value} 次`
    return `${value} 积分`
  }
  return String(value)
}

export default {
  matches: (change) => (
    change.path?.startsWith('config.activity.')
    && !Array.isArray(change.beforeValue)
    && !Array.isArray(change.afterValue)
  ),
  module: (change, context = {}) => activityNameForPath(change.path, context.gameId),
  label: (change) => activityFieldLabel(change.path),
  summary: (change, { gameId } = {}) => (
    `${formatActivityValue(change, change.beforeValue, gameId)}`
    + ` → ${formatActivityValue(change, change.afterValue, gameId)}`
  ),
}

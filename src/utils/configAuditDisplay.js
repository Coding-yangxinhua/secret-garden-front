import { dragonBallFightGroups, dailyTaskOptions, spyModeOptions, wishRewardOptions } from '@/config/dragonBallFight'
import flowerUtil from '@/utils/flowerUtil'
import { findConfigAuditPresenter } from '@/utils/configAudit/presenters'

const MODULE_LABELS = {
  userAlts: '小号配置',
  login: '登录设置',
  activity: '活动设置',
  club: '公会设置',
  trade: '摆摊交易',
  race: '花园竞赛',
  quality: '种植补仓',
  order: '订单设置',
  ad: '自动领取',
  other: '更多功能',
  periods: '种植时段',
  steals: '摸花设置',
  accepts: '好友设置',
}

const PATH_LABELS = {
  userAlts: '小号列表',
  'config.enable': '启用配置',
  'config.autoPlant': '种植模式',
  'config.autoHarvest': '收获模式',
  'config.harvestWaitingTime': '定时收获等待时间',
  'config.minWaterNum': '水滴阈值',
  'config.autoSale': '自动售卖花艺',
  'config.autoChallenge': '订单挑战',
  'config.autoComplete': '居民订单',
  'config.autoMonster': '自动打地鼠',
  'config.autoRob': '自动雇佣',
  'config.autoSteal': '自动摸花',
  'config.autoAccept': '自动接受好友',
  'config.autoSell': '自动上架',
  'config.autoBuy': '自动购买',
  'config.autoTradeOut': '自动上架',
  'config.autoTradeIn': '自动购买',
  'config.trade.outs': '自动上架规则',
  'config.trade.ins': '自动购买规则',
  'config.autoAd': '自动领取功能',
  'config.autoDonate': '公会建设',
  'config.autoCultivate': '自动鲜花升级',
  'config.autoShop': '自动买商店',
  'config.autoTask': '自动任务',
  'config.autoFlowerUp': '自动鲜花升级',
  'config.autoFlowerFoster': '自动鲜花培育',
  'config.autoHelp': '公会协助',
  'config.autoPalace': '自动皇室特供',
  'config.autoRace': '公会竞赛',
  'config.periods': '种植时段',
  'config.steals': '摸花规则',
  'config.accepts': '接受好友范围',
  'config.rejects': '拒绝好友范围',
  'config.login.relogin.status': '保持启用',
  'config.login.relogin.waitingTime': '自动上号等待时间',
  'config.login.loop.status': '循环上号',
  'config.login.loop.interval': '循环上号间隔',
  'config.login.loop.duration': '循环上号时长',
  'config.login.scheduled.status': '定时上号',
  'config.login.scheduled.times': '定时上号时间段',
  'config.quality.status': '补仓种植',
  'config.quality.level': '补仓等级限制',
  'config.quality.categoryNum': '补仓种类数量',
  'config.quality.tidy': '补仓整齐',
  'config.quality.taskTidy': '任务整齐',
  'config.quality.color': '补仓品质选择',
  'config.quality.taskPlant.status': '任务种植',
  'config.quality.taskPlant.tasks': '任务种植列表',
  'config.quality.elves.status': '星灵种植',
  'config.quality.elves.mainSeedId': '星灵种植主花',
  'config.quality.elves.subSeedId': '星灵种植副花',
  'config.quality.elves.mainSeedNum': '星灵种植主花数量',
  'config.quality.elves.plantTime': '星灵种植时间',
  'config.quality.elves.helpCount': '星灵协助次数',
  'config.quality.elves.clearMode': '星灵清地方式',
  'config.quality.elves.harvestMode': '星灵收获方式',
  'config.quality.elves.harvestSpeedMode': '星灵收获加速方式',
  'config.order.autoChallenge': '顾客订单',
  'config.order.seedOnly': '鲜花不足时自动种植',
  'config.order.color': '订单种植品质',
  'config.club.clubPlant.status': '公会种植',
  'config.club.clubPlant.autoPlant': '公会自动种植',
  'config.club.clubPlant.plantMode': '公会种植模式',
  'config.club.clubPlant.priorityMode': '公会种植优先级',
  'config.club.clubPlant.flowerIds': '公会种植鲜花',
  'config.club.clubPlant.color': '公会种植品质',
  'config.club.clubShare.autoTake': '自动领取分享鲜花',
  'config.club.clubShare.takeMode': '分享鲜花领取方式',
  'config.club.clubShare.takeColors': '允许领取的鲜花品质',
  'config.club.clubShare.takeFlowerIds': '允许领取的鲜花',
  'config.club.clubShare.noSeedOnly': '仅领取没有种子的鲜花',
  'config.club.clubShare.autoShare': '自动分享鲜花',
  'config.club.clubShare.shareMode': '鲜花分享方式',
  'config.club.clubShare.shareColors': '允许分享的鲜花品质',
  'config.club.clubShare.shareFlowerIds': '允许分享的鲜花',
  'config.race.accepts': '竞赛任务范围',
  'config.race.flowerIds': '竞赛鲜花范围',
  'config.ad.water.autoWaterAd': '定时水滴',
  'config.ad.water.autoWater': '水桶领取',
  'config.ad.water.maxWaterNum': '水桶领取数量',
  'config.ad.water.lackGet': '按需领取水滴',
  'config.ad.land.autoSpeedAd': '视频加速',
  'config.ad.land.autoSpeedMode': '视频加速类型',
  'config.ad.land.minAdHarvestGap': '视频加速限制',
  'config.ad.land.autoSpeedCard': '自动加速卡',
  'config.other.flowerUp.status': '自动鲜花升级',
  'config.other.flowerUp.maxLevel': '鲜花升级等级限制',
  'config.other.palace.status': '自动皇室特供',
  'config.other.elves.status': '星灵派遣',
  'config.other.foster.status': '自动鲜花培育',
  'config.other.task.status': '自动任务',
}

const LEAF_LABELS = {
  status: '启用状态',
  enable: '启用状态',
  interval: '间隔时间',
  duration: '启用时长',
  waitingTime: '等待时间',
  times: '时间段',
  tasks: '任务列表',
  flowerIds: '鲜花范围',
  color: '品质范围',
  level: '等级限制',
  num: '数量',
  count: '数量',
  score: '积分限制',
  autoPlant: '自动种植',
  autoComplete: '自动完成',
  autoBuy: '自动购买',
  autoShare: '自动分享',
  autoTake: '自动领取',
  autoHelp: '自动协助',
  autoSpeedUp: '自动加速',
  autoOpenBox: '自动开宝箱',
}

const ENUM_LABELS = {
  'config.autoPlant': {
    0: '关闭', 1: '自选种植', 2: '补仓（1级以上）', 3: '补仓（8级以上）',
    4: '补仓（12级以上）', 5: '品质补仓',
  },
  'config.autoHarvest': { 0: '自动收获', 1: '手动收获', 2: '定时收获' },
  'config.autoSale': { 0: '关闭', 1: '缺库存补种', 2: '缺库存不管' },
  'config.autoComplete': { 0: '关闭', 1: '缺库存补种', 2: '缺库存不管', 3: '缺库存拒绝' },
  'config.order.autoChallenge': { 0: '关闭', 1: '免费订单', 2: '免费及付费订单' },
  'config.autoDonate': { 0: '关闭', 1: '5000金币', 2: '金币建设', 3: '钻石建设' },
  'config.club.clubPlant.plantMode': { 0: '品质模式', 1: '自选鲜花' },
  'config.club.clubPlant.priorityMode': { 0: '等级较低优先', 1: '数量较少优先' },
  'config.club.clubShare.takeMode': { 0: '按品质领取', 1: '指定鲜花' },
  'config.club.clubShare.shareMode': { 0: '按品质分享', 1: '指定鲜花' },
  'config.quality.elves.clearMode': { 0: '不清地', 1: '视频清地', 2: '加速卡清地' },
  'config.quality.elves.harvestMode': { 1: '定时收获', 2: '自动收获' },
  'config.quality.elves.harvestSpeedMode': { 0: '不加速', 1: '视频加速', 2: '加速卡加速' },
  'config.ad.land.autoSpeedMode': { 0: '所有鲜花', 1: '仅竞赛鲜花' },
  'config.other.elves.dispatchType': { 1107: '星灵币', 1173: '星芒币' },
}

const NON_SWITCH_AUTO_PATHS = new Set([
  'config.autoPlant',
  'config.autoHarvest',
  'config.autoComplete',
  'config.autoDonate',
  'config.activity.hd68.autoBuy',
  'config.ad.land.autoSpeedMode',
])

const pathParts = (path = '') => path.split('.').filter(Boolean)
const leafOf = (path) => {
  const parts = pathParts(path)
  return parts[parts.length - 1] || ''
}

const FLOWER_ID_PATHS = new Set([
  'config.quality.elves.mainSeedId',
  'config.quality.elves.subSeedId',
])

const isReadableStoredLabel = (label) =>
  typeof label === 'string' && /[\u3400-\u9fff]/.test(label)

const isSwitchValue = (change) => {
  const { path = '', beforeValue, afterValue } = change
  if (NON_SWITCH_AUTO_PATHS.has(path)) return false
  if (![0, 1].includes(beforeValue) || ![0, 1].includes(afterValue)) return false
  const leaf = leafOf(path)
  return leaf === 'status'
    || leaf === 'enable'
    || leaf.startsWith('auto')
    || ['tidy', 'taskTidy', 'lackGet', 'seedOnly', 'pointFirst', 'doubleOnly'].includes(leaf)
}

const arrayNoun = (path) => {
  if (path === 'userAlts') return '个小号'
  if (path.includes('tasks') || path.endsWith('.taskIds')) return '项任务设置'
  if (path.includes('times') || path.includes('periods')) return '个时间段'
  if (path.includes('steals')) return '条摸花规则'
  if (path.includes('flowerIds') || path.toLowerCase().includes('color') || path.includes('accept')) return '项选择'
  return '项配置'
}

const formatArrayChange = (change) => {
  const before = Array.isArray(change.beforeValue) ? change.beforeValue : []
  const after = Array.isArray(change.afterValue) ? change.afterValue : []
  const noun = arrayNoun(change.path)
  if (!before.length && !after.length) return '内容已调整'
  if (!before.length) return `新增 ${after.length} ${noun}`
  if (!after.length) return `清空原有 ${before.length} ${noun}`
  if (before.length === after.length) return `调整了 ${after.length} ${noun}`
  return `${before.length} ${noun} → ${after.length} ${noun}`
}

const formatScalar = (change, value, gameId) => {
  if (value === null || value === undefined || value === '') return '未设置'
  const enumMap = ENUM_LABELS[change.path]
  if (enumMap && Object.prototype.hasOwnProperty.call(enumMap, value)) return enumMap[value]
  if (isSwitchValue(change)) return value === 1 ? '开启' : '关闭'
  if (value === true) return '开启'
  if (value === false) return '关闭'
  if (FLOWER_ID_PATHS.has(change.path) && Number.isFinite(Number(value))) {
    const id = Number(value)
    const name = flowerUtil.getFlowerNameByGameAndFlowerId(gameId, id)
    return name && name !== '未知鲜花' ? `${name}（${id}）` : `鲜花 ID ${id}`
  }
  const leaf = leafOf(change.path)
  if (typeof value === 'number') {
    if (['interval', 'duration', 'waitingTime', 'minAdHarvestGap', 'minHarvestGap'].includes(leaf)) {
      return `${value} 分钟`
    }
    if (leaf === 'harvestWaitingTime') return `${value} 秒`
    if (leaf.toLowerCase().includes('level')) return `${value} 级`
  }
  return String(value)
}

export const configChangeModule = (change, options = {}) => {
  if (change.path?.startsWith('config.lzjd.')) {
    return dragonBallFightGroups.find((group) => group.key === change.path.split('.')[2]
      || group.fields.some((field) => field.configGroup === change.path.split('.')[2]))?.title || '龙珠激斗'
  }
  const presenter = findConfigAuditPresenter(change)
  const presentedModule = presenter?.module?.(change, options)
  if (presentedModule) return presentedModule
  if (change.path?.startsWith('config.quality.elves.')) {
    return '星灵种植'
  }
  if (
    change.path === 'config.autoTradeOut'
    || change.path === 'config.autoTradeIn'
    || change.path?.startsWith('config.trade.')
  ) return '店铺管理'
  const parts = pathParts(change.path)
  const root = change.path === 'userAlts' ? 'userAlts' : parts[1]
  return MODULE_LABELS[root] || change.module || '配置设置'
}

export const configChangeLabel = (change, options = {}) => {
  if (change.path?.startsWith('config.lzjd.')) {
    const [, , groupKey, ...fieldPath] = change.path.split('.')
    const field = fieldPath.join('.')
    if (field === 'wish.rewardType') return '许愿奖励'
    if (field === 'spyMode') return '跨服侦查'
    if (groupKey === 'dailyTask' && field === 'taskIds') return '每日自动完成项目'
    return dragonBallFightGroups.find((group) => group.key === groupKey
      || group.fields.some((item) => item.configGroup === groupKey))?.fields.find((item) => item.key === field)?.title || '龙珠配置'
  }
  const presenter = findConfigAuditPresenter(change)
  const presentedLabel = presenter?.label?.(change, options)
  if (presentedLabel) return presentedLabel
  if (PATH_LABELS[change.path]) return PATH_LABELS[change.path]
  if (isReadableStoredLabel(change.label)) return change.label
  return LEAF_LABELS[leafOf(change.path)] || '配置内容'
}

export const configChangeSummary = (change, options = {}) => {
  if (change.path === 'config.lzjd.dailyTask.taskIds') {
    const text = (value) => Array.isArray(value) && value.length
      ? value.map((id) => dailyTaskOptions.find((option) => option.value === Number(id))?.text || String(id)).join('、')
      : '未选择'
    return text(change.beforeValue) + ' → ' + text(change.afterValue)
  }
  const choices = change.path === 'config.lzjd.worldBoss.spyMode' ? spyModeOptions
    : change.path === 'config.lzjd.dragonBall.wish.rewardType' ? wishRewardOptions : null
  if (choices) {
    const text = (value) => choices.find((item) => item.value === Number(value))?.text || '未设置'
    return text(change.beforeValue) + ' → ' + text(change.afterValue)
  }
  const presenter = findConfigAuditPresenter(change)
  if (presenter?.summary) return presenter.summary(change, options)
  if (Array.isArray(change.beforeValue) || Array.isArray(change.afterValue)) {
    return formatArrayChange(change)
  }
  if (
    (change.beforeValue && typeof change.beforeValue === 'object')
    || (change.afterValue && typeof change.afterValue === 'object')
  ) {
    return '详细设置已调整'
  }
  return `${formatScalar(change, change.beforeValue, options.gameId)} → ${formatScalar(change, change.afterValue, options.gameId)}`
}

import { createRuleCollectionPresenter, changedValue, enabled, isPresent, sameValue } from './ruleCollectionPresenter'
import { flowerName, millisecondOfDay, minuteOfDay, qualityName, status, targetName } from './formatters'
import { ACTIVITY_TASK_NAMES, activityFieldLabel, activityNameForPath } from './activityMetadata'

const schedulePresenter = createRuleCollectionPresenter({
  paths: ['config.login.scheduled.times'],
  module: '登录设置',
  labels: { 'config.login.scheduled.times': '定时上号时间段' },
  describe: (rule) => `${minuteOfDay(rule?.beginTime)}–${minuteOfDay(rule?.endTime)} · ${status(rule?.status)}`,
  changedTitle: (before) => `${minuteOfDay(before?.beginTime)}–${minuteOfDay(before?.endTime)}`,
  fieldChanges: (before, after) => [
    changedValue('开始时间', before?.beginTime, after?.beginTime, minuteOfDay),
    changedValue('结束时间', before?.endTime, after?.endTime, minuteOfDay),
    changedValue('状态', enabled(before?.status), enabled(after?.status), status),
  ],
  similarity: (before, after) => {
    let score = 0
    if (sameValue(before?.beginTime, after?.beginTime)) score += 4
    if (sameValue(before?.endTime, after?.endTime)) score += 4
    return score
  },
})

const plantingPeriodPresenter = createRuleCollectionPresenter({
  paths: ['config.periods'],
  module: '种植设置',
  labels: { 'config.periods': '种植时段' },
  describe: (rule, change, { gameId }) => [
    flowerName(rule, gameId),
    `${millisecondOfDay(rule?.beginTime)}–${millisecondOfDay(rule?.endTime)}`,
    isPresent(rule?.num) ? `数量 ${rule.num}` : null,
  ].filter(Boolean).join(' · '),
  changedTitle: (before, after, change, { gameId }) => flowerName(after, gameId),
  fieldChanges: (before, after, change, { gameId }) => [
    changedValue('鲜花', flowerName(before, gameId), flowerName(after, gameId)),
    changedValue('开始时间', before?.beginTime, after?.beginTime, millisecondOfDay),
    changedValue('结束时间', before?.endTime, after?.endTime, millisecondOfDay),
    changedValue('数量', before?.num, after?.num),
  ],
  similarity: (before, after) => {
    let score = 0
    if (sameValue(before?.seedId, after?.seedId) && isPresent(before?.seedId)) score += 6
    if (sameValue(before?.beginTime, after?.beginTime)) score += 2
    if (sameValue(before?.endTime, after?.endTime)) score += 2
    return score
  },
})

const taskPlantPresenter = createRuleCollectionPresenter({
  paths: ['config.quality.taskPlant.tasks'],
  module: '任务种植',
  labels: { 'config.quality.taskPlant.tasks': '任务种植列表' },
  describe: (rule, change, { gameId }) => [
    flowerName(rule, gameId),
    `目标库存 ${Number(rule?.num) || 0}`,
    status(rule?.status),
  ].join(' · '),
  changedTitle: (before, after, change, { gameId }) => flowerName(after, gameId),
  fieldChanges: (before, after, change, { gameId }) => [
    changedValue('鲜花', flowerName(before, gameId), flowerName(after, gameId)),
    changedValue('目标库存', before?.num, after?.num, (value) => String(Number(value) || 0)),
    changedValue('状态', enabled(before?.status), enabled(after?.status), status),
  ],
  similarity: (before, after) => (
    sameValue(before?.seedId, after?.seedId) && isPresent(before?.seedId) ? 8 : 0
  ),
})

const listValues = (value) => (Array.isArray(value) ? [...value] : [])
  .map((item) => String(item))
  .sort((left, right) => left.localeCompare(right, 'zh-CN', { numeric: true }))

const stealScope = (rule) => {
  const names = { 1: '所有人', 2: '公会成员', 3: '闺蜜', 4: '指定好友' }
  const values = listValues(rule?.type).map((value) => names[value] || `类型 ${value}`)
  return values.length ? values.join('、') : '未选择摸花对象'
}

const friendNameMap = (friends) => new Map((Array.isArray(friends) ? friends : []).map((friend) => [
  String(friend?.userId ?? friend?.value ?? friend?.id),
  String(friend?.nickName ?? friend?.townName ?? friend?.text ?? friend?.name ?? '').trim(),
]))

const stealFriends = (rule, { friends } = {}) => {
  const values = listValues(rule?.friendIds)
  if (!values.length) return '未指定好友'
  const names = friendNameMap(friends)
  const visible = values.slice(0, 5).map((value) => names.get(value) || `账号 ${value}`)
  if (values.length > 5) visible.push(`另 ${values.length - 5} 人`)
  return visible.join('、')
}

const stealQualities = (rule) => {
  const values = listValues(rule?.color)
  return values.length ? values.map(qualityName).join('、') : '未选择品质'
}

const isAdvancedStealRule = (rule) => (
  Array.isArray(rule?.type)
  || Array.isArray(rule?.friendIds)
  || Array.isArray(rule?.color)
  || rule?.special !== undefined
  || rule?.unowned !== undefined
)

const stealEnabled = (rule) => rule?.status ?? rule?.enable

const advancedStealDescription = (rule, { gameId, friends } = {}) => [
  rule?.name || '未命名配置',
  stealScope(rule),
  listValues(rule?.type).includes('4') ? stealFriends(rule, { friends }) : null,
  stealQualities(rule),
  isPresent(rule?.stealCount) ? `摸花 ${rule.stealCount} 次` : null,
  enabled(rule?.special) ? (Number(gameId) === 3 ? '摸花灵' : '摸星灵') : null,
  enabled(rule?.unowned) ? '只摸未拥有鲜花' : null,
  status(stealEnabled(rule)),
].filter(Boolean).join(' · ')

const stealPresenter = createRuleCollectionPresenter({
  paths: ['config.steals'],
  module: '摸花设置',
  labels: { 'config.steals': '摸花规则' },
  describe: (rule, change, context) => {
    const { gameId } = context
    if (isAdvancedStealRule(rule)) return advancedStealDescription(rule, context)
    return [
      targetName(rule),
      flowerName(rule, gameId),
      isPresent(rule?.stealCount) ? `摸花 ${rule.stealCount} 次` : null,
      isPresent(rule?.maxExchangeCount) ? `兑换上限 ${rule.maxExchangeCount} 次` : null,
      status(stealEnabled(rule)),
    ].filter(Boolean).join(' · ')
  },
  changedTitle: (before, after, change, { gameId }) => {
    if (isAdvancedStealRule(before) || isAdvancedStealRule(after)) {
      return after?.name || before?.name || '未命名摸花配置'
    }
    return `${targetName(after)} · ${flowerName(after, gameId)}`
  },
  fieldChanges: (before, after, change, { gameId, friends }) => {
    const common = [
      changedValue('规则名称', before?.name, after?.name),
      changedValue('状态', enabled(stealEnabled(before)), enabled(stealEnabled(after)), status),
    ]
    if (isAdvancedStealRule(before) || isAdvancedStealRule(after)) {
      return [
        ...common,
        changedValue('摸花对象', stealScope(before), stealScope(after)),
        changedValue(
          '指定好友',
          stealFriends(before, { friends }),
          stealFriends(after, { friends }),
        ),
        changedValue('摸花品质', stealQualities(before), stealQualities(after)),
        changedValue(
          Number(gameId) === 3 ? '摸花灵' : '摸星灵',
          enabled(before?.special),
          enabled(after?.special),
          status,
        ),
        changedValue('摸花次数', before?.stealCount, after?.stealCount),
        changedValue('只摸未拥有鲜花', enabled(before?.unowned), enabled(after?.unowned), status),
        changedValue('星灵保留次数', before?.specialCount, after?.specialCount),
      ]
    }
    return [
      ...common,
      changedValue('目标账号', targetName(before), targetName(after)),
      changedValue('鲜花', flowerName(before, gameId), flowerName(after, gameId)),
      changedValue('摸花次数', before?.stealCount, after?.stealCount),
      changedValue('兑换上限', before?.maxExchangeCount, after?.maxExchangeCount),
    ]
  },
  similarity: (before, after) => {
    let score = 0
    if (before?.name && before.name === after?.name) score += 8
    if (sameValue(before?.userId, after?.userId) && isPresent(before?.userId)) score += 5
    if (sameValue(before?.seedId, after?.seedId) && isPresent(before?.seedId)) score += 4
    return score
  },
})

const altPresenter = createRuleCollectionPresenter({
  paths: ['userAlts'],
  module: '小号配置',
  labels: { userAlts: '小号列表' },
  describe: (rule) => [
    rule?.userName || '未命名小号',
    isPresent(rule?.openId) ? `账号 ${rule.openId}` : null,
    isPresent(rule?.type) ? `权限 ${Number(rule.type) === 1 ? '完整功能' : '基础功能'}` : null,
  ].filter(Boolean).join(' · '),
  changedTitle: (before, after) => after?.userName || before?.userName || '小号',
  fieldChanges: (before, after) => [
    changedValue('名称', before?.userName, after?.userName),
    changedValue('账号', before?.openId, after?.openId),
    changedValue(
      '权限类型',
      Number(before?.type) === 1 ? '完整功能' : '基础功能',
      Number(after?.type) === 1 ? '完整功能' : '基础功能',
    ),
  ],
  similarity: (before, after) => {
    let score = 0
    if (sameValue(before?.openId, after?.openId) && isPresent(before?.openId)) score += 8
    if (before?.userName && before.userName === after?.userName) score += 5
    return score
  },
})

const taskName = (rule) => ACTIVITY_TASK_NAMES[rule?.id] || `任务 ${rule?.id ?? '未知'}`

const genericTaskPresenter = createRuleCollectionPresenter({
  paths: [],
  module: (change) => (
    change.path.startsWith('config.race.') ? '公会竞赛' : activityNameForPath(change.path)
  ),
  labels: {},
  describe: (rule) => `${taskName(rule)} · ${status(rule?.status)}`,
  changedTitle: (before, after) => taskName(after || before),
  fieldChanges: (before, after) => [
    changedValue('状态', enabled(before?.status), enabled(after?.status), status),
  ],
  similarity: (before, after) => (
    sameValue(before?.id, after?.id) && isPresent(before?.id) ? 10 : 0
  ),
})
genericTaskPresenter.matches = (change) => (
  change.path?.endsWith('.tasks') && change.path !== 'config.quality.taskPlant.tasks'
)
genericTaskPresenter.label = (change) => activityFieldLabel(change.path) || '任务配置'

export default [
  schedulePresenter,
  plantingPeriodPresenter,
  taskPlantPresenter,
  stealPresenter,
  altPresenter,
  genericTaskPresenter,
]

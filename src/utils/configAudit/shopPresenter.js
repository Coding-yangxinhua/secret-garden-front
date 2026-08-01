import { createRuleCollectionPresenter, changedValue, enabled, isPresent, sameValue } from './ruleCollectionPresenter'
import { flowerName, passwordStatus, price, status, targetName } from './formatters'

const tradeSimilarity = (before, after, change) => {
  let score = 0
  if (sameValue(before?.seedId, after?.seedId) && isPresent(before?.seedId)) score += 6
  if (change.path === 'config.trade.outs') return score
  const beforeTarget = before?.targetUserId || before?.targetOpenId || before?.userId
  const afterTarget = after?.targetUserId || after?.targetOpenId || after?.userId
  if (sameValue(beforeTarget, afterTarget) && isPresent(beforeTarget)) score += 8
  return score
}

const outDescription = (rule, change, { gameId }) => [
  flowerName(rule, gameId),
  `价格 ${price(rule?.price)}`,
  `上架 ${Math.max(1, Number(rule?.count) || 1)} 次`,
  `已${status(rule?.enable)}`,
  `密码${passwordStatus(rule?.password)}`,
].join(' · ')

const inDescription = (rule, change, { gameId }) => [
  `目标 ${targetName(rule)}`,
  flowerName(rule, gameId),
  `最高价 ${price(rule?.price)}`,
  `${Math.max(1, Number(rule?.count) || 1)} 个架子`,
  `已${status(rule?.enable)}`,
  `密码${passwordStatus(rule?.password)}`,
].join(' · ')

const description = (rule, change, context) => (
  change.path === 'config.trade.outs'
    ? outDescription(rule, change, context)
    : inDescription(rule, change, context)
)

const title = (before, after, change, { gameId }) => {
  if (change.path === 'config.trade.outs') return flowerName(after, gameId)
  return `${targetName(after)} · ${flowerName(after, gameId)}`
}

const fields = (before, after, change, { gameId }) => {
  const common = [
    changedValue('鲜花', flowerName(before, gameId), flowerName(after, gameId)),
    changedValue(
      change.path === 'config.trade.outs' ? '价格' : '最高价格',
      before?.price,
      after?.price,
      price,
    ),
    changedValue('状态', enabled(before?.enable), enabled(after?.enable), status),
    changedValue('密码', passwordStatus(before?.password), passwordStatus(after?.password)),
  ]
  if (change.path === 'config.trade.outs') {
    common.splice(2, 0, changedValue(
      '上架次数', before?.count, after?.count,
      (value) => `${Math.max(1, Number(value) || 1)} 次`,
    ))
  } else {
    common.unshift(changedValue('目标账号', targetName(before), targetName(after)))
    common.splice(3, 0, changedValue(
      '架子数量', before?.count, after?.count,
      (value) => `${Math.max(1, Number(value) || 1)} 个`,
    ))
  }
  return common
}

export default createRuleCollectionPresenter({
  paths: ['config.trade.outs', 'config.trade.ins'],
  module: '店铺管理',
  labels: {
    'config.trade.outs': '自动上架规则',
    'config.trade.ins': '自动购买规则',
  },
  describe: description,
  changedTitle: title,
  fieldChanges: fields,
  similarity: tradeSimilarity,
})

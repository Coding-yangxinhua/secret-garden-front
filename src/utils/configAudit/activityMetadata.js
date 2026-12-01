export const ACTIVITY_NAMES = {
  hd13: '奇芳争艳',
  hd17: '花绣时光',
  hd22: '百花辑录',
  hd23: '镶芳聚华',
  hd24: '花香茶韵',
  hd3025: '缤纷果趣',
  hd61: '甜芯花焙',
  hd1034: '花入瓷境',
  hd50: '赏花大会',
  hd54: '公会红包',
  hd63: '深海大赢家',
  hd68: '寻芳之旅',
  hd69: '果叽农场',
  hd1009: '御敌守玉',
  hd3003: '采药济将',
}

const ACTIVITY_FIELD_LABELS = {
  hd13: { status: '功能开关', score: '累计点赞' },
  hd17: {
    status: '功能开关',
    taskStar: '任务星级',
    autoRefresh: '刷新任务',
    autoFinish: '自动完成',
    taskScore: '达成积分',
    autoOffShelf: '花艺自动下架',
    tasks: '任务配置',
  },
  hd22: { status: '功能开关', score: '标本记录数量', autoPlant: '自动种植' },
  hd23: {
    status: '功能开关',
    stoneNum: '流彩原石数量',
    arrangeId: '花艺组合',
    autoMake: '自动制作',
    autoPlant: '自动种植',
  },
  hd24: {
    status: '功能开关',
    multiple: '单次消耗倍率',
    taskFirst: '任务优先',
    pointFirst: '积分优先',
  },
  hd3025: {
    status: '功能开关',
    multiple: '合成倍率',
    autoTaskReward: '自动领取任务奖励',
    autoOpenBox: '自动开启宝箱',
  },
  hd61: {
    status: '功能开关',
    multiple: '合成倍率',
    autoTaskReward: '自动领取任务和进度奖励',
    autoOpenBox: '自动开启宝箱',
  },
  hd1034: {
    status: '启用状态',
    multiple: '活动倍率',
    autoTaskReward: '自动领取奖励',
    autoSell: '自动售卖',
  },
  hd50: {
    status: '功能开关',
    tasks: '大赛委托任务',
    taskRwd: '任务奖励领取',
    freeRefresh: '免费加速',
    doubleFirst: '热门鲜花种植',
    coinNum: '金币提交次数',
    speedUp: '鲜花钻石加速',
    doubleOnly: '只加速双倍',
    color: '加速品质选择',
    score: '积分限制',
    noSeed: '缺少种子时处理',
  },
  hd54: { status: '功能开关' },
  hd63: { status: '功能开关' },
  hd68: {
    status: '功能开关',
    autoRwd: '自动领取达标奖励',
    autoBuy: '自动购买免费礼包',
    autoSpeedUp: '自动加速',
  },
  hd69: { status: '功能开关', autoPlay: '自动施肥' },
  hd1009: {
    status: '功能开关',
    atkNum: '自动攻击次数',
    stageTaskRwd: '自动领取阶段任务',
    puzzleTaskRwd: '自动领取拼图奖励',
  },
  hd3003: { status: '功能开关' },
}

export const activityKeyFromPath = (path = '') => path.split('.')[2] || ''
export const activityFieldFromPath = (path = '') => path.split('.').pop() || ''

export const activityNameForPath = (path, gameId) => {
  const key = activityKeyFromPath(path)
  if (key === 'hd61' && Number(gameId) === 4) return '果趣横生'
  return ACTIVITY_NAMES[key] || `活动 ${key.replace(/^hd/, '') || '设置'}`
}

export const activityFieldLabel = (path) => {
  const key = activityKeyFromPath(path)
  const field = activityFieldFromPath(path)
  return ACTIVITY_FIELD_LABELS[key]?.[field] || null
}

export const ACTIVITY_TASK_NAMES = {
  2005: '材料商店购买',
  20003: '培育鲜花',
  20007: '顾客订单',
  20008: '种植鲜花',
  20009: '居民订单',
  20010: '珍珠雇佣',
  20011: '皇室特供订单',
  20015: '升级鲜花',
  20019: '花艺售卖',
  20045: '制作花艺',
  20046: '收获鲜花',
  20053: '使用加速卡',
}

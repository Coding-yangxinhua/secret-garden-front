import { getGameFeatureDescribe, getGameFeatureTitle } from '@/config/gameFeatures'

const featureText = (key, field) => (context = {}) =>
  field === 'title'
    ? getGameFeatureTitle(context.gameId, key)
    : getGameFeatureDescribe(context.gameId, key)

const OTHER_CONFIG_FIELDS = {
  // 花之密令既可能以 status 叶子字段记录，也可能在旧配置缺失对象时整体记录。
  // 两种路径都按开关状态展示，避免回退为“详细设置已调整”。
  'config.other.hd12': {
    module: '花之密令',
    label: '功能开关',
    format: (value) => (Number(value?.status) === 1 ? '开启' : '关闭'),
  },
  'config.other.hd12.status': { module: '花之密令', label: '功能开关', type: 'switch' },
  'config.other.flowerUp.status': { module: '自动鲜花升级', label: '功能开关', type: 'switch' },
  'config.other.flowerUp.maxLevel': { module: '自动鲜花升级', label: '等级限制', unit: '级' },
  'config.other.flowerUp.minGold': { module: '自动鲜花升级', label: '保留金币数', unit: '万金币' },

  'config.other.palace.status': { module: '自动皇室特供', label: '功能开关', type: 'switch' },
  'config.other.palace.num': { module: '自动皇室特供', label: '每日提交次数', unit: '次' },
  'config.other.palace.refreshNum': { module: '自动皇室特供', label: '每日刷新次数', unit: '次' },
  'config.other.palace.autoPlant': { module: '自动皇室特供', label: '缺花时自动种植', type: 'switch' },
  'config.other.palace.color': { module: '自动皇室特供', label: '提交品质选择' },

  'config.other.elves.status': { module: '星灵派遣', label: '功能开关', type: 'switch' },
  'config.other.elves.autoHelp': { module: '星灵派遣', label: '自动协助好友', type: 'switch' },
  'config.other.elves.autoDispatch': { module: '星灵派遣', label: '自动派遣', type: 'switch' },
  'config.other.elves.dispatchType': {
    module: '星灵派遣',
    label: '派遣奖励类型',
    values: { 1107: '星灵币', 1173: '星芒币' },
  },
  'config.other.elves.dispatchNum': { module: '星灵派遣', label: '单个位置派遣数量', unit: '个' },
  'config.other.elves.onlyDouble': { module: '星灵派遣', label: '仅派遣当周双倍星灵', type: 'switch' },
  'config.other.elves.speedUpDouble': { module: '星灵派遣', label: '临期自动加速', type: 'switch' },

  'config.other.foster.status': { module: '自动鲜花培育', label: '功能开关', type: 'switch' },
  'config.other.foster.color': { module: '自动鲜花培育', label: '培育品质选择' },

  'config.other.task.status': { module: '自动任务', label: '功能开关', type: 'switch' },
  'config.other.task.main.status': { module: '主线任务', label: '自动领取奖励', type: 'switch' },
  'config.other.task.main.autoComplete': { module: '主线任务', label: '自动完成任务', type: 'switch' },
  'config.other.task.daily.status': { module: '日常任务', label: '自动领取奖励', type: 'switch' },
  'config.other.task.daily.autoComplete': { module: '日常任务', label: '自动完成任务', type: 'switch' },

  'config.autoSell': {
    module: '更多功能',
    label: featureText('other.autoSell', 'title'),
    type: 'switch',
  },
  'config.autoCultivate': { module: '更多功能', label: '培育忘忧树', type: 'switch' },
  'config.autoShop': { module: '更多功能', label: '自动买商店', type: 'switch' },
  'config.autoMonster': { module: '更多功能', label: '自动打地鼠', type: 'switch' },
  'config.autoRob': {
    module: '更多功能',
    label: featureText('other.autoRob', 'title'),
    type: 'switch',
  },
  'config.betterGame': { module: '更多功能', label: '更好的游戏', type: 'switch' },
  'config.autoGame': { module: '更多功能', label: '自动小游戏', type: 'switch' },
  'config.autoAd': { module: '更多功能', label: '自动领取广告及活动奖励', type: 'switch' },
  'config.other.autoPet': { module: '更多功能', label: '自动喂养宠物', type: 'switch' },
  'config.other.autoOpenLand': { module: '更多功能', label: '自动开土地', type: 'switch' },
}

export const otherConfigMetadata = (path) => OTHER_CONFIG_FIELDS[path] || null

const resolveText = (value, context = {}) => (
  typeof value === 'function' ? value(context) : value
)

export const otherConfigModule = (path, context) => (
  resolveText(otherConfigMetadata(path)?.module, context) || null
)

export const otherConfigLabel = (path, context) => (
  resolveText(otherConfigMetadata(path)?.label, context) || null
)

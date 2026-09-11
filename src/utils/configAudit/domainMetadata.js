import { otherConfigMetadata } from './otherMetadata'

const switchField = (module, label) => ({ module, label, type: 'switch' })
const numberField = (module, label, unit) => ({ module, label, unit })

const plantSpiritModule = ({ gameId } = {}) => (Number(gameId) === 3 ? '花灵种植' : '星灵种植')
const guildModule = ({ gameId } = {}) => (Number(gameId) === 1 ? '社团功能' : '公会功能')

const DOMAIN_FIELDS = {
  // 自动种植与顶层业务入口
  'config.autoPlant': {
    module: '自动种植',
    label: '种植模式',
    values: { 0: '关闭', 1: '自选种植', 2: '补仓（1级以上）', 3: '补仓（8级以上）', 4: '补仓（12级以上）', 5: '品质补仓' },
  },
  'config.autoHarvest': {
    module: '自动种植', label: '收获模式', values: { 0: '自动收获', 1: '手动收获', 2: '定时收获' },
  },
  'config.harvestWaitingTime': numberField('自动种植', '定时收获等待时间', '秒'),
  'config.minWaterNum': numberField('自动种植', '停止种植水滴阈值', '滴'),
  'config.autoAccept': switchField('小号管理', '小号功能开关'),
  'config.autoSteal': switchField('摸花设置', '自动摸花'),
  'config.autoExchange': switchField('兑换码功能', '自动兑换'),
  'config.enable': switchField('启用配置', '功能开关'),

  // 订单管理
  'config.autoComplete': {
    module: '订单管理',
    label: ({ gameId } = {}) => (Number(gameId) === 1 ? '客户订单' : '顾客订单'),
    values: { 0: '关闭', 1: '缺库存补种', 2: '缺库存不管', 3: '缺库存拒绝' },
  },
  'config.autoSale': {
    module: '订单管理',
    label: ({ gameId } = {}) => (Number(gameId) === 1 ? '鲜花订单' : '居民订单'),
    values: { 0: '关闭', 1: '缺库存补种', 2: '缺库存不管' },
  },
  'config.order.orderMaxNum': numberField('订单管理', '居民订单数量上限', '单'),
  'config.order.clothOrderMaxNum': numberField('订单管理', '云布订单数量上限', '单'),
  'config.order.materialOrderMaxNum': numberField('订单管理', '材料订单数量上限', '单'),
  'config.order.autoChallenge': {
    module: '订单管理',
    label: ({ gameId } = {}) => (Number(gameId) === 1 ? '订单挑战自动完成' : '组团订单自动完成'),
    values: { 0: '关闭', 1: '仅免费', 2: '免费及付费' },
  },
  'config.order.seedOnly': switchField('订单管理', '仅提交有种子的鲜花'),
  'config.order.color': { module: '订单管理', label: '组团订单品质选择' },

  // 公会、社团与竞赛
  'config.autoDonate': {
    module: guildModule,
    label: ({ gameId } = {}) => (Number(gameId) === 1 ? '社团捐献' : '公会建设'),
    values: ({ gameId } = {}) => (Number(gameId) === 1
      ? { 0: '关闭', 1: '5000金币', 2: '20000金币', 3: '10玉石' }
      : { 0: '关闭', 2: '金币建设', 3: '钻石建设' }),
  },
  'config.autoGuildAd': {
    module: guildModule,
    label: ({ gameId } = {}) => (Number(gameId) === 1 ? '视频捐献' : '视频建设'),
    type: 'switch',
  },
  'config.autoHelp': switchField('公会功能', '自动协助公会成员'),
  'config.autoRace': switchField('公会竞赛', '功能开关'),
  'config.club.clubPlant.status': switchField('公会种植', '功能开关'),
  'config.club.clubPlant.autoPlant': switchField('公会种植', '自动种植'),
  'config.club.clubPlant.plantMode': {
    module: '公会种植', label: '种植模式', values: { 0: '品质模式', 1: '指定鲜花' },
  },
  'config.club.clubPlant.priorityMode': {
    module: '公会种植', label: '种植优先级', values: { 0: '等级较低优先', 1: '数量较少优先' },
  },
  'config.club.clubPlant.level': numberField('公会种植', '种植等级限制', '级'),
  'config.club.clubPlant.color': { module: '公会种植', label: '种植品质选择' },
  'config.club.clubPlant.flowerIds': { module: '公会种植', label: '指定种植鲜花' },
  'config.club.clubShare.takeColors': { module: '公会分享', label: '领取品质' },
  'config.club.clubShare.takeFlowerIds': { module: '公会分享', label: '指定领取鲜花' },
  'config.club.clubShare.noSeedOnly': switchField('公会分享', '仅领取没有种子的鲜花'),
  'config.club.clubShare.autoTake': switchField('公会分享', '自动领取鲜花'),
  'config.club.clubShare.takeMode': {
    module: '公会分享', label: '鲜花领取方式', values: { 0: '按品质领取', 1: '指定鲜花' },
  },
  'config.club.clubShare.shareColors': { module: '公会分享', label: '分享品质' },
  'config.club.clubShare.shareFlowerIds': { module: '公会分享', label: '指定分享鲜花' },
  'config.club.clubShare.autoShare': switchField('公会分享', '自动分享鲜花'),
  'config.club.clubShare.shareMode': {
    module: '公会分享', label: '鲜花分享方式', values: { 0: '按品质分享', 1: '指定鲜花' },
  },
  'config.race.accepts': { module: '公会竞赛', label: '特殊任务类型' },
  'config.race.otherUpgradeFriendIds': { module: '公会竞赛', label: '他人升级任务好友范围' },
  'config.race.flowerIds': { module: '公会竞赛', label: '收获鲜花范围' },
  'config.race.racePoint': {
    module: '公会竞赛', label: '竞赛任务最低积分', format: (value) => Number(value) === -1 ? '不接取竞赛任务' : `${value} 积分`,
  },
  'config.race.highPoint': {
    module: '公会竞赛', label: '原金任务最低积分', format: (value) => Number(value) === -1 ? '不接取原金任务' : `${value} 积分`,
  },
  'config.race.upPoint': {
    module: '公会竞赛', label: '任务自动升级积分', format: (value) => Number(value) === -1 ? '不自动升级' : `${value} 积分`,
  },
  'config.race.abandonAfterUpgrade': switchField('公会竞赛', '升级后丢出任务'),
  'config.race.buyCount': numberField('公会竞赛', '购买任务次数', '次'),
  'config.race.deletePoint': numberField('公会竞赛', '自动删除任务积分上限', '积分'),
  'config.race.abandon': switchField('公会竞赛', '自动放弃无法完成的任务'),
  'config.race.autoSpeedCard': switchField('公会竞赛', '鲜花任务自动加速'),
  'config.race.autoOpenBox': switchField('公会竞赛', '自动开启竞赛宝箱'),

  // 自动领取与广告
  'config.ad.water.autoWaterAd': switchField('水滴领取', '定时领取水滴广告'),
  'config.ad.water.autoWater': switchField('水滴领取', '自动领取水桶'),
  'config.ad.water.maxWaterNum': numberField('水滴领取', '水桶领取数量上限', '滴'),
  'config.ad.water.lackGet': switchField('水滴领取', '仅在浇水不足时领取'),
  'config.ad.pearl.autoPearlAd': switchField('珍珠领取', '珍珠广告'),
  'config.ad.pearl.autoPearlHarvest': switchField('珍珠领取', '珍珠收获'),
  'config.ad.pearl.autoPearlDraw': switchField('珍珠领取', '珍珠抽奖'),
  'config.ad.pearl.buyHireTicket': switchField('珍珠领取', '雇佣券购买'),
  'config.ad.pearl.hireBuyId': { module: '珍珠领取', label: '购买档位', type: 'number' },
  'config.ad.land.autoSpeedAd': switchField('土地加速', '视频加速'),
  'config.ad.land.autoSpeedMode': {
    module: '土地加速', label: '视频加速范围', values: { 0: '所有鲜花', 1: '仅竞赛鲜花' },
  },
  'config.ad.land.minAdHarvestGap': numberField('土地加速', '视频加速最低剩余时间', '分钟'),
  'config.ad.land.minAdLand': numberField('土地加速', '视频加速最低土地数量', '块'),
  'config.ad.land.autoSpeedCard': switchField('土地加速', '自动使用加速卡'),
  'config.ad.land.minHarvestGap': numberField('土地加速', '加速卡最低剩余时间', '分钟'),
  'config.ad.land.minSpeedCard': numberField('土地加速', '保留加速卡数量', '张'),
  'config.ad.autoStory': switchField('自动领取', '自动推进主线剧情'),
  'config.ad.autoShopAd': switchField('自动领取', '免费钻石礼包'),
  'config.ad.autoAdExpired': switchField('自动领取', '视频双倍奖励'),
  'config.ad.autoLike': switchField('自动领取', '排行榜点赞'),
  'config.ad.autoWelfare': switchField('自动领取', '深海寻宝'),
  'config.ad.autoRandEvent': switchField('自动领取', '随机小动物互动'),
  'config.ad.autoSign': switchField('自动领取', '每日签到'),
  'config.ad.autoShare': switchField('自动领取', '自动分享'),
  'config.ad.autoFosterAd': switchField('自动领取', '培育广告加速'),
  'config.ad.antoAntiFraud': switchField('自动领取', '反诈骗奖励'),
  'config.ad.autoMail': switchField('自动领取', '邮件奖励'),
  'config.ad.autoBox': switchField('自动领取', '订单及日常宝箱奖励'),

  // 品质补仓与星灵/花灵种植
  'config.quality.color': { module: '种植补仓', label: '种植品质选择' },
  'config.quality.elves.harvestWaitingTime': {
    module: plantSpiritModule, label: '定时收获等待时间', unit: '秒',
  },
  'config.quality.elves.mainSeedNum': {
    module: plantSpiritModule, label: '主花数量', unit: '块土地',
  },
}

export const configDomainMetadata = (path) => otherConfigMetadata(path) || DOMAIN_FIELDS[path] || null

const resolveText = (value, context = {}) => (
  typeof value === 'function' ? value(context) : value
)

export const configDomainModule = (path, context) => (
  resolveText(configDomainMetadata(path)?.module, context) || null
)

export const configDomainLabel = (path, context) => (
  resolveText(configDomainMetadata(path)?.label, context) || null
)

export const resolveMetadataValueMap = (metadata, context) => (
  resolveText(metadata?.values, context) || null
)

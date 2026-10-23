export default {
  modules: {
    enable: { title: '启用配置' },
    plant: { title: '自动种植' },
    order: { title: '订单管理' },
    alt: { title: '小号管理' },
    stealFlower: { title: '摸花管理' },
    shop: { title: '店铺管理' },
    guild: { title: '社团配置' },
    other: { title: '其他配置' },
  },
  plant: { autoPlant: { title: '自动种植', describe: '开启自动种植配置' }, autoHarvest: { title: '自动收获', describe: '配置鲜花收获模式' }, strategy: { title: '种植模式', describe: '配置种植策略和时间计划' }, periods: { title: '定时种植', describe: '按时间段自动种植' } },
  order: { autoComplete: { title: '客户订单', describe: '若无订单所需鲜花，则会自动拒绝' }, autoSale: { title: '鲜花订单', describe: '当订单所需鲜花不足时，会优先自动种植' }, orderMaxNum: { title: '居民订单数量上限', describe: '配置居民订单数量上限' }, order: { title: '订单规则', describe: '配置订单数量和完成规则' } },
  shop: { autoTradeOut: { title: '自动出售', describe: '按规则自动出售鲜花' }, autoTradeIn: { title: '自动收购', describe: '按规则自动收购鲜花' }, trade: { title: '交易规则', describe: '配置交易规则' } },
  guild: { autoDonate: { title: '社团捐献', describe: '自动捐献指定资源' }, clubPlant: { title: '社团收获', describe: '自动收获社团花盆' }, autoGuildAd: { title: '视频捐献', describe: '自动观看社团广告获取奖励' } },
  other: { autoSell: { title: '摆台', describe: '仓库由多到少自动摆台' }, autoCultivate: { title: '培育忘忧树', describe: '自动培育最高数量道具' }, autoShop: { title: '自动买商店', describe: '培育商店自动购买' }, autoMonster: { title: '自动打地鼠', describe: '每日自动完成打地鼠' }, autoGame: { title: '自动小游戏', describe: '自动完成小游戏' }, betterGame: { title: '更好的游戏', describe: 'VIP功能和免广告' }, autoRob: { title: '自动抓花农', describe: '随机抓捕推荐玩家' } },
}

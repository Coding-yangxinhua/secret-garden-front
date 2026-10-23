export default {
  modules: {
    enable: { title: '启用配置' },
    plant: { title: '自动种植' },
    order: { title: '订单管理' },
    steal: { title: '摸花/爬架管理' },
    shop: { title: '店铺管理' },
    guild: { title: '公会配置' },
    exchangeCode: { title: '兑换码' },
    activity: { title: '活动配置' },
    autoAd: { title: '自动广告', describe: '自动领取各类广告、分享、转盘奖励和活动奖励' },
    other: { title: '其他配置' },
  },
  activity: {
    hd13: { title: '百果争鲜', describe: '自动点赞、领取任务奖励' },
    hd22: { title: '果香绘色', describe: '果香绘色活动自动配置' },
    hd23: {
      title: '穿丝绣锦',
      describe: '穿丝绣锦活动自动配置',
      stoneNum: {
          title: '金丝绣线数量',
          describe: '达到此数量后不再上架果艺',
      },
      arrangeId: { title: '果艺组合', describe: '选择需要上架的果艺' },
      autoMake: { title: '自动制作', describe: '自动制作所选果艺' },
      autoPlant: { title: '自动种植', describe: '对应水果不足时，自动种植' },
    },
    hd24: { title: '甘之如饴', describe: '自动消消乐' },
    hd54: { title: '公会红包', describe: '自动领取公会红包' },
    hd68: { title: '果香之旅', describe: '自动领取奖励并完成活动任务' }
  },
  plant: { autoPlant: { title: '自动种植' }, autoHarvest: { title: '自动收获' }, minWaterNum: { title: '水滴阈值' }, quality: { title: '品质种植' }, periods: { title: '定时种植' } },
  order: { autoComplete: { title: '顾客订单', describe: '若无订单所需鲜花，则会自动拒绝' }, autoSale: { title: '居民订单', describe: '当订单所需水果不足时，会优先自动种植' }, orderMaxNum: { title: '居民订单数量上限', describe: '配置居民订单数量上限' }, clothOrderMaxNum: { title: '云布订单数量上限', describe: '配置云布订单数量上限' }, materialOrderMaxNum: { title: '材料订单数量上限', describe: '配置材料订单数量上限' }, autoChallenge: { title: '组团订单自动完成', describe: '自动完成团单' } },
  steal: { autoSteal: { title: '自动摸花' }, steals: { title: '摸花规则' } },
  shop: { autoTradeOut: { title: '自动出售' }, autoTradeIn: { title: '自动收购' } },
  guild: { autoDonate: { title: '公会建设', describe: '自动捐献指定资源' }, clubPlant: { title: '公会种植', describe: '自动收获公会土地', autoPlant: { title: '自动种植', describe: '开启后自动种植公会所需水果' } }, clubShare: { title: '公会分享' }, autoGuildAd: { title: '视频建设', describe: '自动进行视频建设' }, autoHelp: { title: '公会协助' }, hd54: { title: '公会红包' }, autoRace: { title: '公会竞赛' }, race: { title: '竞赛配置' } },
  ad: {
    water: { title: '水滴', describe: '自动领取水滴奖励' }, pearl: { title: '珍珠', describe: '自动领取珍珠相关奖励', buyHireTicket: { title: '雇佣券不足时购买', describe: '无券时自动用钻石购买雇佣券' }, hireBuyId: { title: '购买档位', describe: '花费对应钻石购买雇佣券' } }, land: { title: '土地', describe: '自动加速土地收益' },
    autoStory: { title: '主线剧情', describe: '自动推进主线剧情' }, autoShopAd: { title: '免费钻石礼包', describe: '自动领取免费钻石礼包' }, autoAdExpired: { title: '视频双倍', describe: '观看视频获得双倍奖励' }, autoLike: { title: '排行榜点赞', describe: '自动为排行榜好友点赞' }, autoMail: { title: '邮件奖励', describe: '自动领取邮件奖励' }, autoSign: { title: '每日签到', describe: '自动完成每日签到' }, autoWelfare: { title: '锦鲤探宝', describe: '自动参与锦鲤探宝活动' }, autoRandEvent: { title: '随机小动物互动', describe: '自动与小动物互动' }, autoShare: { title: '自动分享', describe: '自动分享到社交平台' }, autoFosterAd: { title: '培育广告加速', describe: '观看广告加速培育' }, antoAntiFraud: { title: '反诈骗奖励', describe: '自动领取反诈骗奖励' }, autoBox: { title: '宝箱奖励', describe: '领取订单和日常目标奖励' },
  },
  other: {
    flowerUp: { title: '自动鲜花升级', describe: '鲜花自动升级' },
    palace: { title: '自动特供订单', describe: '自动提交特供订单' },
    autoRob: { title: '自动雇佣', describe: '随机抓捕推荐玩家' },
    autoPet: { title: '自动喂养宠物', describe: '自动抚摸、购买宠物粮、喂养宠物' },
    flowerShare: { title: '果艺分享领取', describe: '自动领取已完成果艺的分享奖励' }, elves: { title: '果灵派遣', describe: '自动申请果灵协助并派遣' }, foster: { title: '自动水果培育', describe: '自动培育、视频加速、求助、分享' }, hd12: { title: '水果密令', describe: '自动领取档位、每日任务和成就奖励' }, task: { title: '自动任务', describe: '自动领取并完成任务' }, autoSell: { title: '售卖果艺', describe: '仓库由多到少自动售卖' }, autoShop: { title: '自动买商店', describe: '材料商店自动购买' }, autoOpenLand: { title: '自动开土地', describe: '自动开符合条件的土地' }, autoAd: { title: '自动领取', describe: '领取所有广告和活动奖励' },
  },
  login: { reloginWait: { title: '上号倒计时' } },
}

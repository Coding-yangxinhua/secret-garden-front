// 我的花园世界当前只开放已经进入实现范围的配置模块。
// 使用共用配置字段名，但不继承其他游戏的完整功能清单；
// 后续玩法按真实协议逐项加入对应模块。
export default {
  modules: {
    enable: { title: '启用配置' },
    plant: { title: '自动种植' },
    order: { title: '订单管理' },
  },
  plant: {
    strategy: { title: '种植模式', describe: '选择自动种植的花卉补充方式' },
    autoPlant: { title: '自动种植' },
    autoHarvest: { title: '自动收获' },
    minWaterNum: { title: '水滴阈值', describe: '低于阈值时暂停需要浇水的操作' },
    periods: { title: '定时种植', describe: '按配置的时间段执行自动种植' },
  },
  order: {
    autoSale: { title: '居民订单', describe: '订单所需花卉不足时自动补种' },
    orderMaxNum: { title: '居民订单数量上限', describe: '配置同时处理的居民订单数量' },
    autoChallenge: { title: '团队订单', describe: '按配置自动处理团队订单' },
  },
  login: {
    reloginWait: { title: '上号倒计时' },
  },
}

// 龙珠配置卡片、字段说明与默认值由同一份目录提供。
export const dragonBallFightGroups = [
  {
    key: 'task',
    moduleKey: 'dragonBallFightTask',
    title: '任务',
    icon: 'calendar-clock',
    fields: [{
      key: 'status',
      configGroup: 'dailyTask',
      title: '日常任务',
      describe: '按勾选项目补足每日任务进度，领取已达成的每日、成长、特殊、通行证及活跃度奖励',
    }],
  },
  {
    "key": "challenge",
    "moduleKey": "dragonBallFightChallenge",
    "title": "推关挑战",
    "icon": "gears",
    "fields": [
      {
        "key": "autoAdventure",
        "title": "自动冒险",
        "describe": "自动挑战最新解锁关卡和挑战书，并领取冒险宝箱及章节星级奖励"
      },
      {
        "key": "autoTower",
        "title": "极限挑战",
        "describe": "自动推层、启动扫荡并领取到期奖励"
      },
      {
        "key": "autoKarin",
        "title": "进阶玛斯鲁塔",
        "describe": "自动挑战可完成关卡及最终挑战，并领取星级奖励"
      },
      {
        "key": "autoBeyondRoad",
        "title": "超越之路",
        "describe": "自动扫荡已通关且本轮可扫荡的事件"
      },
      {
        "key": "autoUniverseWarrior",
        "title": "超宇宙战士",
        "describe": "使用可用次数自动挑战当前敌人"
      },
      {
        "key": "autoDailyTrial",
        "title": "每日试炼",
        "describe": "自动完成金币、经验、龙魂、伙伴和基因试炼"
      },
      {
        "key": "autoFrieza",
        "title": "弗利萨军团",
        "describe": "自动完成可用扫荡"
      },
      {
        "key": "autoBabidi",
        "title": "巴比迪宇宙飞船",
        "describe": "自动完成可用扫荡"
      }
    ]
  },
  {
    "key": "dragonBall",
    "moduleKey": "dragonBallFightDragonBall",
    "title": "龙珠大冒险",
    "icon": "gift",
    "fields": [
      {
        "key": "autoAdventure",
        "title": "自动冒险",
        "describe": "自动掷骰、处理沿途事件和小游戏，领取奖励、管理建筑并安排好友驻扎"
      },
      {
        "key": "wish.status",
        "title": "自动许愿",
        "describe": "集齐龙珠后自动许愿，领取指定奖励"
      }
    ]
  },
  {
    "key": "strongEnemy",
    "moduleKey": "dragonBallFightStrongEnemy",
    "title": "强敌入侵",
    "icon": "gears",
    "fields": [
      {
        "key": "autoLocal",
        "title": "世界首领",
        "describe": "使用免费挑战券自动扫荡首领和活动期间的奇遇，并领取击杀、成就及累计奖励",
        "configGroup": "worldBoss"
      },
      {
        "key": "autoCrossServer",
        "title": "跨服世界首领",
        "describe": "活动开放时自动扫荡首领和符合资格的奇遇，做完可用次数并领取相关奖励",
        "configGroup": "worldBoss"
      },
      {
        "key": "autoRedArmy",
        "title": "消灭红绸军",
        "describe": "活动开放且已有扫荡资格时使用剩余次数扫荡，领取战斗与翻牌奖励"
      },
      {
        "key": "autoSuperWarrior",
        "title": "超战士传说",
        "describe": "自动挑战已解锁且未通关的普通、困难关卡，失败关卡本次运行暂停"
      },
      {
        "key": "autoBeyondLimit",
        "title": "激战超越极限",
        "describe": "自动选择角色完成挑战，并领取达成奖励",
        "configGroup": "challenge"
      },
      {
        "key": "autoNamek",
        "title": "那美克星组队战",
        "describe": "自动快速加入队伍、快速闯关并领取免费宝箱奖励"
      },
      {
        "key": "autoEarthDefense",
        "title": "地球保卫战",
        "describe": "使用已有队伍完成普通扫荡，友情挑战时段自动消耗友情扫荡次数"
      }
    ]
  },
  {
    "key": "family",
    "moduleKey": "dragonBallFightFamily",
    "title": "家族",
    "icon": "users",
    "fields": [
      {
        "key": "autoFamilyTerritory",
        "title": "家族领地",
        "describe": "优先人物和伙伴万能宝箱，动态规划并顺路领取资源及资源点产出"
      },
      {
        "key": "autoContestTerritory",
        "title": "激斗领地",
        "describe": "根据行动力和宝箱冷却规划下一步，处理事件、传送、休养及资源点脱离"
      },
      {
        "key": "autoExploration",
        "title": "家族探宝",
        "describe": "自动领取到期奖励，并选择战力高且未占用的角色派遣"
      },
      {
        "key": "autoHeavenSuperSaiyan",
        "title": "天赐超赛",
        "describe": "使用各轮免费次数，免费抽取后按剩余轮次换轮"
      },
      {
        "key": "autoFamilyTask",
        "title": "家族任务",
        "describe": "只完成五星任务，先用免费刷新，再消耗金币一键刷新至五星；材料不足时扫荡冒险关卡"
      },
      {
        "key": "autoFamilyBoss",
        "title": "家族首领",
        "describe": "使用已有阵容扫荡符合资格的首领，领取击杀、排名和伤害奖励"
      },
      {
        "key": "autoDonation",
        "title": "家族捐献",
        "describe": "按所选档位完成每日目标次数，计入当天手动捐献，自动领取累计宝箱"
      },
      {
        "key": "autoMercenary",
        "title": "佣兵派驻",
        "describe": "自动补齐派驻角色，每名累计满 5 小时领取收益后重新派遣"
      },
      {
        "key": "autoLuckyBag",
        "title": "家族福袋",
        "describe": "自动领取符合条件的普通家族福袋"
      },
      {
        "key": "autoDragonDiamondBag",
        "parentKey": "autoLuckyBag",
        "title": "领取龙钻福袋",
        "describe": "独立控制龙钻福袋领取，按每日剩余次数领取"
      },
      {
        "key": "autoSendDragonDiamondBag",
        "parentKey": "autoLuckyBag",
        "title": "自动发龙钻福袋",
        "describe": "消耗龙石，按每日目标次数发送，计入当天手动已发次数，需 VIP 5 且入族满 24 小时"
      },
      {
        "key": "autoVillageParty",
        "title": "西格村聚会",
        "describe": "优先选择品质最高的空座，参与活动并领取奖励"
      }
    ]
  },
  {
    "key": "sign",
    "moduleKey": "dragonBallFightSign",
    "title": "签到",
    "icon": "calendar-clock",
    "fields": [
      {
        "key": "autoDaily",
        "title": "自动签到",
        "describe": "自动完成每日签到，并领取累计次数奖励及 VIP 补领奖励"
      },
      {
        "key": "autoEnergyLab",
        "title": "能量实验室签到",
        "describe": "自动领取能量实验室签到奖励"
      }
    ]
  },
  {
    "key": "other",
    "moduleKey": "dragonBallFightOther",
    "title": "其他",
    "icon": "settings",
    "fields": [
      {
        "key": "autoMail",
        "title": "自动领取邮件附件",
        "describe": "一键领取未领取的邮件附件，按游戏一键领取规则跳过不支持的邮件"
      },
      {
        "key": "autoRadar",
        "title": "龙珠雷达",
        "describe": "可领取时自动选择龙珠，共享同渠道、系统、区服当天的幸运编号，冷却或未开放时跳过"
      },
      {
        "key": "autoFreeSummon",
        "title": "免费召唤",
        "describe": "使用金币和龙石免费召唤次数，选角优先未拥有，都有时选第一个"
      },
      {
        "key": "autoFreeAwakenBox",
        "title": "免费觉醒宝箱",
        "describe": "自动使用免费开启觉醒宝箱的机会"
      },
      {
        "key": "autoFreeDivination",
        "title": "免费占卜",
        "describe": "自动使用金币和龙石占卜的免费次数"
      },
      {
        "key": "autoBrawlReward",
        "title": "大乱斗每日奖励",
        "describe": "自动领取可领取的每日奖励"
      },
      {
        "key": "autoBeanHarvest",
        "title": "仙豆产出",
        "describe": "自动领取已有仙豆产出"
      },
      {
        "key": "autoRefiningReward",
        "title": "炼力挑战奖励",
        "describe": "自动领取炼力挑战扫荡奖励"
      },
      {
        "key": "autoBeanDelivery",
        "title": "悟空送仙豆",
        "describe": "自动派遣队伍，到期领取奖励并继续派遣"
      },
      {
        "key": "autoDragonPowerReward",
        "title": "星龙之力",
        "describe": "满足条件时自动领取进阶奖励"
      }
    ]
  }
]

export const dragonBallFightModules = dragonBallFightGroups.map((group) => ({
  key: group.moduleKey, label: group.title, icon: group.icon, color: 'var(--theme-action-text)', gameId: [5],
}))

export const wishRewardOptions = [
  { value: 1, text: '我要有钱' }, { value: 2, text: '我要战士' },
  { value: 3, text: '我要龙石' }, { value: 4, text: '我要体力' },
  { value: 5, text: '战士进阶' }, { value: 6, text: '速度材料' },
]
export const spyModeOptions = [
  { value: 0, text: '关闭' }, { value: 1, text: '免费' }, { value: 2, text: '金币' },
]

export const dailyTaskOptions = [
  { value: 31000001, text: '点石成金', describe: '任务需要时购买一次金币，消耗龙石' },
  { value: 31000002, text: '再战30年', describe: '任务需要时购买一次体力，消耗龙石' },
  { value: 31000004, text: '聚宝盆', describe: '只用金币和龙石召唤池的免费次数' },
  { value: 31000006, text: '无限提升', describe: '给最低等级战士使用经验最少的道具，每轮使用一个' },
  { value: 31000007, text: '一学就会', describe: '升级符合条件且等级最低的技能' },
  { value: 31000009, text: '直达终点', describe: '仅进行蛇道扫荡' },
  { value: 31000010, text: '神龙传说', describe: '使用现有精力掷骰至每日目标，处理沿途事件' },
  { value: 31000011, text: '格斗天王', describe: '使用竞技场剩余次数扫荡，不购买次数' },
  { value: 31000013, text: '挑战极限吧', describe: '只扫荡已通关层数，到期领取奖励' },
  { value: 31000024, text: '好马配好鞍', describe: '升级符合条件且等级最低的一件装备' },
  { value: 31000027, text: '送仙豆', describe: '派遣仙豆运输，到期领取奖励' },
  { value: 31000028, text: '挑战世界首领', describe: '使用本服首领免费挑战次数' },
  { value: 31000029, text: '每日训练', describe: '选择训练等级最低的战士，只用金币和超神水' },
  { value: 31000031, text: '狂热格斗家', describe: '进行一次免费格斗大赛挑战' },
  { value: 31000032, text: '基因改造', describe: '选择符合条件且等级最低的基因孔位改造' },
  { value: 31000034, text: '进攻红绸军', describe: '活动开放且可扫荡时补足任务次数' },
]

export const normalizeDragonBallFightConfig = (source = {}) => {
  const value = {}
  for (const group of dragonBallFightGroups) {
    for (const field of group.fields) {
      const configGroup = field.configGroup || group.key
      value[configGroup] ??= { ...(source?.[configGroup] || {}) }
      const [key, nestedKey] = field.key.split('.')
      if (nestedKey) {
        value[configGroup][key] = { status: 0, rewardType: 3, ...value[configGroup][key] }
      } else {
        value[configGroup][key] ??= 0
      }
    }
  }
  value.worldBoss.spyMode ??= 0
  value.family.dragonDiamondBagCount ??= 1
  value.family.dragonDiamondBagSize ??= 288
  value.family.donationType ??= 1
  value.family.donationCount ??= 1
  value.dailyTask.taskIds = Array.isArray(source?.dailyTask?.taskIds)
    ? [...source.dailyTask.taskIds]
    : dailyTaskOptions.map((option) => option.value)
  return value
}

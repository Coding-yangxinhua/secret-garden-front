import { dragonBallFightGroups } from '../dragonBallFight'

export default {
  modules: {
    enable: { title: '启用配置' },
    ...Object.fromEntries(dragonBallFightGroups.map((group) => [group.moduleKey, { title: group.title }])),
  },
}

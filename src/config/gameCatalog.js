import request from '@/utils/request'

export let GAME_CATALOG = Object.freeze([
  Object.freeze({ id: 5, name: '龙珠激斗', text: '龙珠激斗', value: 5, qrType: 'MSDK', providers: ['qq', 'wechat'], osTypes: ['IOS', 'ANDROID'] }),
  Object.freeze({ id: 1, name: '秘密花园', text: '秘密花园', value: 1 }),
  Object.freeze({ id: 2, name: '深海花园', text: '深海花园', value: 2 }),
  Object.freeze({ id: 3, name: '我的花园世界', text: '我的花园世界', value: 3 }),
  Object.freeze({ id: 4, name: '奇幻果园', text: '奇幻果园', value: 4 }),
])
export let GAME_LABELS = Object.freeze(Object.fromEntries(GAME_CATALOG.map((game) => [game.id, game.name])))
export const gameLabel = (gameId, fallback = '未知游戏') => GAME_LABELS[Number(gameId)] || fallback
export const gameOptions = (filter = () => true) => GAME_CATALOG.filter(filter).map((game) => ({ ...game }))
export const isSecretGarden = (gameId) => Number(gameId) === 1

export const loadGameCatalog = async () => {
  const response = await request({ url: '/game/options', method: 'GET' })
  if (response.code !== 200 || !Array.isArray(response.data) || !response.data.length) {
    throw new Error(response.remark || '获取游戏列表失败')
  }
  GAME_CATALOG = Object.freeze(response.data.map((game) => Object.freeze({
    ...game,
    id: Number(game.id),
    text: game.name,
    value: Number(game.id),
  })))
  GAME_LABELS = Object.freeze(Object.fromEntries(GAME_CATALOG.map((game) => [game.id, game.name])))
}

import game1 from './game1'
import game2 from './game2'
import game4 from './game4'

export const GAME_FEATURES = Object.freeze({ 1: game1, 2: game2, 4: game4 })

export const getGameFeatures = (gameId) => GAME_FEATURES[Number(gameId)] || null

export const getGameFeature = (gameId, key) => {
  const [group, name] = String(key || '').split('.')
  return getGameFeatures(gameId)?.[group]?.[name] || null
}

export const hasGameFeature = (gameId, key) => Boolean(getGameFeature(gameId, key))

export const getGameModule = (gameId, moduleKey) => getGameFeature(gameId, `modules.${moduleKey}`)

export const getGameActivity = (gameId, activityKey) =>
  getGameFeature(gameId, `activity.${activityKey}`)

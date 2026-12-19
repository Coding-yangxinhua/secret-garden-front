import game1 from './game1'
import game2 from './game2'
import game3 from './game3'
import game4 from './game4'
import game5 from './game5'

export const GAME_FEATURES = Object.freeze({ 1: game1, 2: game2, 3: game3, 4: game4, 5: game5 })

export const getGameFeatures = (gameId) => GAME_FEATURES[Number(gameId)] || null

export const getGameFeature = (gameId, key) => {
  const parts = String(key || '').split('.').filter(Boolean)
  if (!parts.length) return null
  return parts.reduce((value, part) => value?.[part], getGameFeatures(gameId)) || null
}

export const hasGameFeature = (gameId, key) => Boolean(getGameFeature(gameId, key))

export const getGameFeatureText = (gameId, key, field) =>
  getGameFeature(gameId, key)?.[field] || ''

export const getGameFeatureTitle = (gameId, key) =>
  getGameFeatureText(gameId, key, 'title')

export const getGameFeatureDescribe = (gameId, key) =>
  getGameFeatureText(gameId, key, 'describe')

export const getGameModule = (gameId, moduleKey) => getGameFeature(gameId, `modules.${moduleKey}`)

export const getGameActivity = (gameId, activityKey) =>
  getGameFeature(gameId, `activity.${activityKey}`)

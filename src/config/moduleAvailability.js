import { GAME_FEATURES } from './gameFeatures'

export const MODULE_GAME_IDS = Object.freeze(
  Object.fromEntries(
    [...new Set(Object.values(GAME_FEATURES).flatMap((game) => Object.keys(game.modules || {})))].map(
      (moduleKey) => [
        moduleKey,
        Object.entries(GAME_FEATURES)
          .filter(([, game]) => game.modules?.[moduleKey])
          .map(([gameId]) => Number(gameId)),
      ],
    ),
  ),
)

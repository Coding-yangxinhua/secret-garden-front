const hiddenGameIds = new Set()

export const isGameVisible = (gameId) => !hiddenGameIds.has(Number(gameId))

export const filterVisibleGames = (games) => games.filter((game) => isGameVisible(game.value))

export const filterVisibleGameIds = (gameIds) => gameIds.filter((gameId) => isGameVisible(gameId))

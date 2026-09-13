import { ensureGameMetadata, metadataState } from '@/services/gameMetadata'

const flowerMap = (gameId) =>
  new Map((metadataState.flowersByGame[Number(gameId) === 4 ? 2 : Number(gameId)] || []).map((item) => [Number(item.id), item]))

const getFlowerNameMap = () => flowerMap(1)

const noTradePrices = Object.freeze([0])

const getTradePriceOptions = (gameId, flowerId) => {
  const normalizedGameId = Number(gameId)
  const normalizedFlowerId = Number(flowerId)
  const sourceGameId = normalizedGameId === 4 ? 2 : normalizedGameId
  if ((sourceGameId !== 1 && sourceGameId !== 2) || !Number.isFinite(normalizedFlowerId)) {
    return noTradePrices
  }
  return metadataState.tradeByGame[sourceGameId]?.get(normalizedFlowerId) || noTradePrices
}

const getAllFlowers = () => metadataState.flowersByGame

const getFlowerNameByGameAndFlowerId = (gameId, flowerId) => {
  const normalizedGameId = gameId === 'sg' || gameId === 'SG'
    ? 1
    : gameId === 'ds' || gameId === 'DS'
      ? 2
      : Number(gameId) === 4 ? 2 : Number(gameId)
  const id = Number(flowerId)
  if (normalizedGameId === 1 || normalizedGameId === 2) {
    return flowerMap(normalizedGameId).get(id)?.name || '未知鲜花'
  }
  return flowerMap(1).get(id)?.name || flowerMap(2).get(id)?.name || '未知鲜花'
}

const initFlowerName = (flowerInfos) => {
  const names = getFlowerNameMap()
  ;(flowerInfos || []).forEach((flower) => {
    if (flower) flower.value = names.get(Number(flower.key))?.name || '未命名'
  })
}

export default {
  initFlowerName,
  getFlowerNameMap,
  getAllFlowers,
  getFlowerNameByGameAndFlowerId,
  ensureGameMetadata,
  getTradePriceOptions,
  getArrangementCatalog: (gameId) => metadataState.arrangementsByGame[Number(gameId)] || [],
}

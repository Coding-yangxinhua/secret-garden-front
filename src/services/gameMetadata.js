import { reactive } from 'vue'

import request from '@/utils/request'

const DB_NAME = 'garden-helper-game-metadata'
const STORE_NAME = 'modules'

export const metadataState = reactive({
  flowersByGame: [[], [], [], [], []],
  tradeByGame: [new Map(), new Map(), new Map(), new Map(), new Map()],
  arrangementsByGame: [[], [], [], [], []],
  readyByGame: {},
})

const loading = new Map()

const openDatabase = () => new Promise((resolve, reject) => {
  if (!window.indexedDB) return resolve(null)
  const operation = window.indexedDB.open(DB_NAME, 1)
  operation.onupgradeneeded = () => {
    if (!operation.result.objectStoreNames.contains(STORE_NAME)) {
      operation.result.createObjectStore(STORE_NAME, { keyPath: 'key' })
    }
  }
  operation.onsuccess = () => resolve(operation.result)
  operation.onerror = () => reject(operation.error)
})

const readGameCache = async (gameId) => {
  const database = await openDatabase()
  if (!database) return []
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const operation = transaction.objectStore(STORE_NAME).getAll()
    operation.onsuccess = () => resolve((operation.result || []).filter((item) => item.gameId === gameId))
    operation.onerror = () => reject(operation.error)
    transaction.oncomplete = () => database.close()
  })
}

const writeCache = async (record) => {
  const database = await openDatabase()
  if (!database) return
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(record)
    transaction.oncomplete = resolve
    transaction.onerror = () => reject(transaction.error)
  })
  database.close()
}

const normalizeModule = (module, data) => {
  if (!Array.isArray(data)) throw new Error(`${module} must be an array`)
  if (module === 'flower.catalog') {
    return data.map((item) => {
      const id = Number(item?.id)
      if (!Number.isFinite(id) || typeof item?.name !== 'string') throw new Error('invalid flower')
      return { id, name: item.name, value: id, text: item.name }
    })
  }
  if (module === 'market.trade') {
    return data.map((item) => {
      const id = Number(item?.id)
      const prices = (item?.prices || []).map(Number)
      if (!Number.isFinite(id) || prices.length !== 3 || prices.some((price) => !Number.isFinite(price))) {
        throw new Error('invalid trade item')
      }
      return { id, prices }
    })
  }
  if (module === 'arrange.catalog') {
    return data.map((item) => {
      const id = Number(item?.id)
      const flowers = (item?.flowers || []).map(Number)
      if (!Number.isFinite(id) || flowers.length !== 3 || flowers.some((value) => !Number.isFinite(value))) {
        throw new Error('invalid arrangement')
      }
      return { id, flowers }
    })
  }
  throw new Error(`unsupported metadata module: ${module}`)
}

const applyModule = (gameId, module, data) => {
  if (module === 'flower.catalog') metadataState.flowersByGame[gameId].splice(0, Infinity, ...data)
  if (module === 'arrange.catalog') metadataState.arrangementsByGame[gameId].splice(0, Infinity, ...data)
  if (module === 'market.trade') {
    const target = metadataState.tradeByGame[gameId]
    target.clear()
    data.forEach((item) => target.set(item.id, item.prices))
  }
}

const synchronize = async (gameId) => {
  let cached = []
  try {
    cached = await readGameCache(gameId)
    cached.forEach((record) => applyModule(gameId, record.module, normalizeModule(record.module, record.data)))
  } catch (error) {
    console.warn('Failed to read game metadata cache', error)
  }
  metadataState.readyByGame[gameId] = true

  try {
    const manifestResponse = await request({
      url: '/game/metadata/manifest', method: 'GET', params: { gameId },
    })
    if (manifestResponse.code !== 200) return
    const cachedByModule = new Map(cached.map((item) => [item.module, item]))
    await Promise.all(Object.entries(manifestResponse.data?.modules || {}).map(async ([module, summary]) => {
      const previous = cachedByModule.get(module)
      if (previous?.version === summary.version && previous?.checksum === summary.checksum) return
      const response = await request({
        url: '/game/metadata/module', method: 'GET', params: { gameId, module, version: summary.version },
      })
      if (response.code !== 200 || response.data?.checksum !== summary.checksum) return
      const data = normalizeModule(module, response.data.data)
      await writeCache({
        key: `${gameId}:${module}`, gameId, module,
        version: response.data.version, checksum: response.data.checksum, data,
      })
      applyModule(gameId, module, data)
    }))
  } catch (error) {
    console.warn(`Failed to refresh metadata for game ${gameId}`, error)
  }
}

export const ensureGameMetadata = (gameId) => {
  const normalized = Number(gameId)
  const sourceGameId = normalized === 4 ? 2 : normalized
  if (sourceGameId !== 1 && sourceGameId !== 2) return Promise.resolve()
  if (!loading.has(sourceGameId)) {
    loading.set(sourceGameId, synchronize(sourceGameId))
  }
  if (normalized !== 4) return loading.get(sourceGameId)
  return loading.get(sourceGameId).then(() => {
    metadataState.flowersByGame[4].splice(0, Infinity, ...metadataState.flowersByGame[2])
    metadataState.arrangementsByGame[4].splice(0, Infinity, ...metadataState.arrangementsByGame[2])
    metadataState.tradeByGame[4].clear()
    metadataState.tradeByGame[2].forEach((prices, id) => metadataState.tradeByGame[4].set(id, prices))
  })
}

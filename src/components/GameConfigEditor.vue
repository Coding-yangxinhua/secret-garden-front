<template>
  <div v-if="config && currentUser" class="game-config-editor">
    <div class="game-config-module-bar">
      <label for="game-config-module">配置模块</label>
      <select id="game-config-module" v-model="selectedModule" class="manage-select">
        <option v-for="module in modulesForGame" :key="module.key" :value="module.key">
          {{ module.label }}
        </option>
      </select>
    </div>

    <SwipeModule
      v-model="selectedModule"
      v-model:direction="swipeDirection"
      :game-id="currentUser.gameId"
      :module-defs="visibleModules"
    >
      <template #enable>
        <LoginConfig
          v-model:login="loginConfig"
          :current-user="currentUser"
          :next-run-time="currentUser.nextRunTime || 0"
          :schedule-time-info="accountInfo.scheduleTimeInfo"
          @get-config="emit('refresh')"
        />
      </template>
      <template #plant>
        <PlantConfig
          v-model:plantConfig="plantConfig"
          :currentUser="currentUser"
          :availableSeeds="availableSeeds"
        />
      </template>
      <template #order>
        <OrderConfig v-model="orderConfig" :currentUser="currentUser" />
      </template>
      <template #alt>
        <AltConfig
          v-model:autoAccept="autoAccept"
          v-model:userAlts="userAlts"
          :currentUser="currentUser"
          :friends="friends"
        />
      </template>
      <template #stealFlower>
        <StealFlowerConfig
          v-model="stealFlowerConfig"
          :currentUser="currentUser"
          :friends="friends"
          :availableSeeds="availableSeeds"
          :currentUserId="String(currentUserId)"
          manage-access
        />
      </template>
      <template #steal>
        <StealConfig
          :user="currentUser"
          :config="config"
          :friends="currentUser.gameUser?.friends || []"
          :expand-states="expandStates"
          @update:config="handleConfigUpdate"
          @update-expand-states="expandStates = $event"
        />
      </template>
      <template #shop>
        <ShopConfig
          v-model="shopConfig"
          :currentUser="currentUser"
          :friends="friends"
          :availableSeeds="availableSeeds"
        />
      </template>
      <template #guild>
        <GuildConfig
          :user="currentUser"
          :config="config"
          :expand-states="expandStates"
          @update:config="handleConfigUpdate"
          @update-expand-states="expandStates = $event"
        />
      </template>
      <template #exchangeCode>
        <ExchangeCodeConfig
          v-model:autoExchange="autoExchange"
          :currentUserId="String(currentUserId)"
          :sharing-enabled="false"
        />
      </template>
      <template #activity>
        <ActivityConfig
          :user="currentUser"
          :config="config"
          :expand-states="expandStates"
          @update:config="handleConfigUpdate"
          @update-expand-states="expandStates = $event"
        />
      </template>
      <template #autoAd>
        <AutoAdConfig
          :user="currentUser"
          :config="config"
          :expand-states="expandStates"
          @update:config="handleConfigUpdate"
          @update-expand-states="expandStates = $event"
        />
      </template>
      <template #other>
        <OtherConfig
          :user="currentUser"
          :config="config"
          :expand-states="expandStates"
          @update:config="handleConfigUpdate"
          @update-expand-states="expandStates = $event"
        />
      </template>
    </SwipeModule>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import flowerUtil from '@/utils/flowerUtil'
import { filterVisibleGameIds } from '@/config/gameVisibility'
import { MODULE_GAME_IDS } from '@/config/moduleAvailability'
import SwipeModule from '@/components/SwipeModule.vue'

const LoginConfig = defineAsyncComponent(() => import('@/components/LoginConfig.vue'))
const PlantConfig = defineAsyncComponent(() => import('@/components/PlantConfig.vue'))
const OrderConfig = defineAsyncComponent(() => import('@/components/OrderConfig.vue'))
const AltConfig = defineAsyncComponent(() => import('@/components/AltConfig.vue'))
const StealFlowerConfig = defineAsyncComponent(() => import('@/components/StealFlowerConfig.vue'))
const StealConfig = defineAsyncComponent(() => import('@/components/StealConfigModal.vue'))
const ShopConfig = defineAsyncComponent(() => import('@/components/ShopConfig.vue'))
const GuildConfig = defineAsyncComponent(() => import('@/components/GuildConfig.vue'))
const ExchangeCodeConfig = defineAsyncComponent(() => import('@/components/ExchangeCodeConfig.vue'))
const ActivityConfig = defineAsyncComponent(() => import('@/components/ActivityConfig.vue'))
const AutoAdConfig = defineAsyncComponent(() => import('@/components/AutoAdConfig.vue'))
const OtherConfig = defineAsyncComponent(() => import('@/components/OtherConfig.vue'))

const props = defineProps({
  accountInfo: { type: Object, required: true },
  currentUserId: { type: [String, Number], required: true },
})

const emit = defineEmits(['update:accountInfo', 'change', 'refresh'])
const selectedModule = ref('enable')
const swipeDirection = ref('horizontal')
const expandStates = ref({})
const allFlowers = flowerUtil.getAllFlowers()

const currentUser = computed(() => props.accountInfo?.systemUser?.currentUser || null)
watch(
  () => currentUser.value?.gameId,
  (gameId) => flowerUtil.ensureGameMetadata(gameId),
  { immediate: true },
)
const config = computed(() => props.accountInfo?.config || null)
const friends = computed(() =>
  (currentUser.value?.gameUser?.friends || []).map((friend) => ({
    value: friend.userId,
    text: friend.townName,
  })),
)

const availableSeeds = computed(() => {
  const gameId = Number(currentUser.value?.gameId)
  const staticSeeds = [...(allFlowers[gameId] || [])]
  const nameMap = new Map(staticSeeds.map((seed) => [String(seed.value), seed.text]))
  const accountSeeds = (props.accountInfo?.flowers || [])
    .map((item) => (typeof item === 'object' ? item.id : item))
    .filter((id) => id !== undefined && id !== null)
    .map((id) => ({ text: nameMap.get(String(id)) || `鲜花${id}`, value: id }))
  if (gameId === 3 && accountSeeds.length) return accountSeeds
  return staticSeeds.length ? staticSeeds : accountSeeds
})

const updateConfig = (value) => {
  Object.assign(config.value, value)
  emit('change')
}

const modelSlice = (getter) =>
  computed({
    get: getter,
    set: updateConfig,
  })

const loginConfig = computed({
  get: () => config.value.login,
  set: (value) => updateConfig({ login: value }),
})
const plantConfig = modelSlice(() => ({
  autoPlant: config.value.autoPlant,
  autoHarvest: config.value.autoHarvest,
  harvestWaitingTime: config.value.harvestWaitingTime,
  minWaterNum: config.value.minWaterNum,
  quality: config.value.quality,
  periods: config.value.periods,
}))
const orderConfig = modelSlice(() => ({
  autoComplete: config.value.autoComplete,
  autoSale: config.value.autoSale,
  order: config.value.order,
}))
const stealFlowerConfig = modelSlice(() => ({
  autoSteal: config.value.autoSteal,
  steals: config.value.steals,
}))
const shopConfig = modelSlice(() => ({
  autoTradeOut: config.value.autoTradeOut,
  autoTradeIn: config.value.autoTradeIn,
  trade: config.value.trade,
}))
const autoAccept = computed({
  get: () => config.value.autoAccept,
  set: (value) => updateConfig({ autoAccept: value }),
})
const autoExchange = computed({
  get: () => config.value.autoExchange,
  set: (value) => updateConfig({ autoExchange: value }),
})
const userAlts = computed({
  get: () => props.accountInfo.userAlts || [],
  set: (value) => {
    emit('update:accountInfo', { ...props.accountInfo, userAlts: value })
    emit('change')
  },
})

const handleConfigUpdate = (value) => updateConfig(value)

const moduleDefs = [
  { key: 'enable', label: '启用配置', gameId: MODULE_GAME_IDS.enable },
  { key: 'plant', label: '自动种植', gameId: MODULE_GAME_IDS.plant },
  { key: 'order', label: '订单管理', gameId: MODULE_GAME_IDS.order },
  { key: 'alt', label: '小号管理', gameId: MODULE_GAME_IDS.alt },
  { key: 'stealFlower', label: '摸花管理', gameId: MODULE_GAME_IDS.stealFlower },
  { key: 'steal', label: '摸花/爬架管理', gameId: MODULE_GAME_IDS.steal },
  { key: 'shop', label: '店铺管理', gameId: MODULE_GAME_IDS.shop },
  { key: 'guild', label: '公会配置', gameId: MODULE_GAME_IDS.guild },
  { key: 'exchangeCode', label: '兑换码', gameId: MODULE_GAME_IDS.exchangeCode },
  { key: 'activity', label: '活动配置', gameId: MODULE_GAME_IDS.activity },
  { key: 'autoAd', label: '自动广告', gameId: MODULE_GAME_IDS.autoAd },
  { key: 'other', label: '其他配置', gameId: MODULE_GAME_IDS.other },
]
const visibleModules = computed(() =>
  moduleDefs.map((module) => ({ ...module, gameId: filterVisibleGameIds(module.gameId) })),
)
const modulesForGame = computed(() =>
  visibleModules.value.filter((module) => module.gameId.includes(Number(currentUser.value?.gameId))),
)

watch(modulesForGame, (modules) => {
  if (!modules.some((module) => module.key === selectedModule.value)) {
    selectedModule.value = modules[0]?.key || 'enable'
  }
})
</script>

<style scoped>
.game-config-module-bar {
  display: grid;
  grid-template-columns: auto minmax(180px, 280px);
  align-items: center;
  justify-content: end;
  gap: 10px;
  margin-bottom: 12px;
}

.game-config-module-bar label {
  color: #435369;
  font-size: 12px;
  font-weight: 700;
}

@media (max-width: 640px) {
  .game-config-module-bar {
    grid-template-columns: 1fr;
  }
}
</style>

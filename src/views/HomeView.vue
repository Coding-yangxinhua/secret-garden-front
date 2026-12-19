<template>
  <main class="page-container">
    <div v-if="isManageInspect" class="manage-inspect-banner">
      <span class="manage-inspect-kicker">后台排查</span>
      <div class="manage-inspect-account">
        <strong>{{ currentUser?.nickName || currentUser?.userName || '未命名账号' }}</strong>
        <span>
          所属系统账号：{{ systemUser.nickName || systemUser.userName || '-' }}
          <template v-if="systemUser.id">（ID：{{ systemUser.id }}）</template>
        </span>
      </div>
      <button type="button" class="manage-inspect-back" @click="returnToManage">
        <app-icon name="arrow-left" size="14" />
        <span>返回后台</span>
      </button>
    </div>
    <version-checker :system-user="accountInfo.systemUser" :ready="isDataReady" />

    <!-- ========== 骨架屏：数据加载中 ========== -->
    <div v-if="!isDataReady" class="skeleton-container">
      <div class="skeleton-top-card">
        <div class="skeleton-avatar skeleton-pulse"></div>
        <div class="skeleton-lines">
          <div class="skeleton-line skeleton-pulse" style="width: 40%"></div>
          <div class="skeleton-line skeleton-pulse" style="width: 65%"></div>
        </div>
      </div>
      <div class="skeleton-content">
        <div class="skeleton-card skeleton-pulse"></div>
        <div class="skeleton-card skeleton-pulse"></div>
        <div class="skeleton-card skeleton-pulse"></div>
      </div>
    </div>

    <!-- ========== 数据就绪后的真实内容 ========== -->
    <template v-if="isDataReady">
      <section v-if="!currentUser?.id && systemUser.otherUsers?.length" class="account-selection">
        <h2>选择游戏账号</h2>
        <button
          v-for="account in systemUser.otherUsers"
          :key="account.id"
          type="button"
          class="account-selection-item"
          @click="handleUserChange(String(account.id))"
        >
          <span>{{ account.nickName || account.userName || `账号 ${account.id}` }}</span>
          <app-icon name="arrow-right" size="16" />
        </button>
      </section>
      <div class="fixed-top-card" v-if="config != null">
        <user-status-card
          ref="userStatusCardRef"
          class="user-status-card"
          :system-user="systemUser"
          :message-unread-count="totalMessageUnreadCount"
          @update:current-user="handleUserChange"
          @allot-success="getConfig"
          @open-messages="openMessageCenter"
          @open-purchase="openPurchase"
          @open-credential-settings="openCredentialSettings"
        />
      </div>

      <div class="config-wrapper" v-if="currentUser?.id != null && config">
        <!-- 已绑定账号始终可以编辑配置；订阅资格只在启动时校验。 -->
        <SwipeModule
          v-model="selectedModule"
          v-model:direction="swipeDirection"
          :game-id="currentUser.gameId"
          :module-defs="visibleSwipeModules"
        >
          <template #configImport>
            <ConfigApplyCard
              :accounts="systemUser.otherUsers"
              :current-user-id="currentUser.id"
              @apply="applyImportedConfig"
            />
          </template>
                    <template v-for="module in dragonBallFightModules" :key="module.key" #[module.key]>
            <DragonBallFightConfigCard
              :module-key="module.key"
              :model-value="config.lzjd"
              @update:model-value="updateDragonBallFightConfig"
            />
          </template>
<template #enable>
            <LoginConfig
              v-model:login="config.login"
              :current-user="currentUser"
              :next-run-time="nextRunTime"
              :schedule-time-info="accountInfo.scheduleTimeInfo"
              @get-config="getRuntimeState"
              :key="currentUser?.id"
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
              v-model:autoAccept="config.autoAccept"
              v-model:userAlts="accountInfo.userAlts"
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
              :currentUserId="currentUserId"
            />
          </template>
          <template #steal>
            <StealConfig
              :user="currentUser"
              :config="config"
              :friends="currentUser.gameUser.friends || []"
              :expand-states="expandStates"
              @update:config="handleConfigUpdate"
              @update-expand-states="handleExpandStateUpdate"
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
              :friends="currentUser.gameUser?.friends || []"
              :expand-states="expandStates"
              @update:config="handleConfigUpdate"
              @update-expand-states="handleExpandStateUpdate"
            />
          </template>
          <template #exchangeCode>
            <ExchangeCodeConfig
              v-model:autoExchange="config.autoExchange"
              :current-user-id="currentUserId"
            />
          </template>
          <template #activity>
            <ActivityConfig
              :user="currentUser"
              :config="config"
              :expand-states="expandStates"
              @update:config="handleConfigUpdate"
              @update-expand-states="handleExpandStateUpdate"
            />
          </template>
          <template #autoAd>
            <AutoAdConfig
              :user="currentUser"
              :config="config"
              :expand-states="expandStates"
              @update:config="handleConfigUpdate"
              @update-expand-states="handleExpandStateUpdate"
            />
          </template>
          <template #other>
            <OtherConfig
              :user="currentUser"
              :config="config"
              :expand-states="expandStates"
              @update:config="handleConfigUpdate"
              @update-expand-states="handleExpandStateUpdate"
            />
          </template>
        </SwipeModule>
      </div>

      <!-- 只要绑定账号即可切换配置模块。 -->
      <ModuleSelector
        v-if="currentUser?.id != null && config"
        :game-id="currentUser.gameId"
        v-model:current-module="selectedModule"
        v-model:swipe-direction="swipeDirection"
      />

      <!-- 底部导航 -->
      <SetupGuide
        v-model="showSetupSpotlight"
        :step="activeSetupGuideStep"
        @primary="handleSetupGuidePrimary"
        @dismiss="dismissSetupGuide"
      />
    </template>
    <bottom-nav
      ref="bottomNavRef"
      :running-status="runningStatus"
      :session-state="currentUser.sessionState"
      :config-changes="unsavedConfigChanges"
      :game-id="currentUser.gameId"
      :friends="currentUser.gameUser?.friends || []"
      :exchange-default-open-id="currentUser.openId"
      @save-config="saveConfig"
      @to-log="toLog"
      @trigger-robot="triggerRobot"
      @handle-user-action="handleUserAction"
      @go-to-profile="goToProfile"
      @go-to-security="goToSecurity"
      @logout="logout"
      @account-updated="handleAccountUpdated"
      @account-data-updated="refreshAccountSnapshot"
    />
    <NotificationPanel
      v-model="showMessageCenter"
      v-model:unread-count="stationUnreadCount"
      v-model:feedback-unread-count="feedbackUnreadCount"
      v-model:announcement-unread-count="announcementUnreadCount"
    />
  </main>
</template>

<script setup>
import DragonBallFightConfigCard from '@/components/DragonBallFightConfigCard.vue'
import { onMounted, onUnmounted, ref, computed, defineAsyncComponent, watch } from 'vue'
import request from '@/utils/request'
import { showLoadingToast, showNotify } from 'vant'
import flowerUtil from '@/utils/flowerUtil'
import router from '@/router'
import { storeToRefs } from 'pinia'
import { useUserStore } from '@/stores/user'
import BottomNav from '@/components/BottomNav.vue'
import SwipeModule from '@/components/SwipeModule.vue'
import SetupGuide from '@/components/SetupGuide.vue'
import NotificationPanel from '@/components/NotificationPanel.vue'
import { filterVisibleGameIds, isGameVisible } from '@/config/gameVisibility'
import { MODULE_GAME_IDS } from '@/config/moduleAvailability'
import { dragonBallFightModules } from '@/config/dragonBallFight'
import { buildConfigChanges } from '@/utils/configDiff'
import { getSavedSwipeDirection } from '@/utils/swipeNavigation'
import { OVERLAY_LAYER } from '@/utils/overlayLayers'

// 异步加载组件（按需加载，减少首屏 JS 体积）
const VersionChecker = defineAsyncComponent(() => import('@/components/VersionChecker.vue'))
const StealConfig = defineAsyncComponent(() => import('@/components/StealConfigModal.vue'))
const UserStatusCard = defineAsyncComponent(() => import('@/components/UserStatusCard.vue'))
const GuildConfig = defineAsyncComponent(() => import('@/components/GuildConfig.vue'))
const OtherConfig = defineAsyncComponent(() => import('@/components/OtherConfig.vue'))
const ActivityConfig = defineAsyncComponent(() => import('@/components/ActivityConfig.vue'))
const AutoAdConfig = defineAsyncComponent(() => import('@/components/AutoAdConfig.vue'))
const LoginConfig = defineAsyncComponent(() => import('@/components/LoginConfig.vue'))
const PlantConfig = defineAsyncComponent(() => import('@/components/PlantConfig.vue'))
const OrderConfig = defineAsyncComponent(() => import('@/components/OrderConfig.vue'))
const AltConfig = defineAsyncComponent(() => import('@/components/AltConfig.vue'))
const StealFlowerConfig = defineAsyncComponent(() => import('@/components/StealFlowerConfig.vue'))
const ShopConfig = defineAsyncComponent(() => import('@/components/ShopConfig.vue'))
const ExchangeCodeConfig = defineAsyncComponent(() => import('@/components/ExchangeCodeConfig.vue'))
const ModuleSelector = defineAsyncComponent(() => import('@/components/ModuleSelector.vue'))
const ConfigApplyCard = defineAsyncComponent(() => import('@/components/ConfigApplyCard.vue'))

const userStore = useUserStore()
const { userInfo: systemUserLocal } = storeToRefs(userStore)

const isManageInspect = computed(() => router.currentRoute.value.name === 'manageInspect')
userStore.hydrate(isManageInspect.value)
const inspectionUserId = computed(() => String(router.currentRoute.value.query?.accountId || ''))
const accountStorage = isManageInspect.value ? sessionStorage : localStorage

const returnToManage = () =>
  router.push({
    name: 'manage',
    query: {
      tab: 'gameUser',
      gameUserKeyword: router.currentRoute.value.query?.gameUserKeyword || undefined,
    },
  })

const CURRENT_USER_ID_KEY = 'currentUserId'
const getCurrentUserIdStorageKey = () => {
  const accountKey = systemUserLocal.value?.id || systemUserLocal.value?.userName
  return accountKey ? `${CURRENT_USER_ID_KEY}:${accountKey}` : CURRENT_USER_ID_KEY
}
const loadCurrentUserId = () => accountStorage.getItem(getCurrentUserIdStorageKey()) || ''
const persistCurrentUserId = (userId) => {
  const storageKey = getCurrentUserIdStorageKey()
  if (userId) {
    accountStorage.setItem(storageKey, userId)
  } else {
    accountStorage.removeItem(storageKey)
  }
  if (storageKey !== CURRENT_USER_ID_KEY) {
    accountStorage.removeItem(CURRENT_USER_ID_KEY)
  }
  userStore.setSelectedGameUserId(userId, isManageInspect.value)
}

// 引用
const bottomNavRef = ref(null)
const userStatusCardRef = ref(null)
const saveToast = ref()

// 当前选中的模块（默认显示启用配置，从 localStorage 恢复）
const selectedModule = ref(localStorage.getItem('currentSelectedModule') || 'enable')

// 滑动方向（默认左右滑动，从 localStorage 恢复）
const swipeDirection = ref(getSavedSwipeDirection())

// 用户与配置
const currentUserId = ref(inspectionUserId.value || loadCurrentUserId())
userStore.setSelectedGameUserId(currentUserId.value, isManageInspect.value)
const accountInfo = ref({ config: {} })
const nextRunTime = ref(0)
const friends = ref([])

// 最近一次由服务端确认的可编辑配置快照。
const savedConfigSnapshot = ref(null)
const showMessageCenter = ref(false)
const stationUnreadCount = ref(0)
const feedbackUnreadCount = ref(0)
const announcementUnreadCount = ref(0)
const totalMessageUnreadCount = computed(
  () => stationUnreadCount.value + feedbackUnreadCount.value + announcementUnreadCount.value,
)

const fetchMessageUnreadSummary = async () => {
  if (!systemUser.value?.id) return
  try {
    const res = await request({ url: '/system/notification/unreadSummary', method: 'GET' })
    if (res.code !== 200 || !res.data) return
    stationUnreadCount.value = Number(res.data.stationUnread || 0)
    feedbackUnreadCount.value = Number(res.data.feedbackUnread || 0)
    announcementUnreadCount.value = Number(res.data.announcementUnread || 0)
  } catch {
    // 消息角标属于辅助信息，网络恢复后会在下次进入首页时重新同步。
  }
}

const openMessageCenter = () => {
  if (!systemUser.value?.id) {
    router.push({ name: 'login' })
    return
  }
  showMessageCenter.value = true
}

// 数据就绪状态：接口返回数据后设为 true
const isDataReady = ref(false)
const configGetCode = ref(null)
const showSetupSpotlight = ref(false)
const dismissedSetupGuideId = ref(localStorage.getItem('dismissedSetupGuideId') || '')

// 缓存 key（用于从日志返回时快速回显）
const ACCOUNT_INFO_CACHE_KEY = 'home_account_info_cache'
const CACHE_USER_ID_KEY = 'home_cache_user_id'

// 展开状态（供 StealConfig、GuildConfig 等仍需要的地方）
const expandStates = ref({})

// 工具映射
const allFlowers = flowerUtil.getAllFlowers()

// 系统用户
const systemUser = computed(() => {
  const user = accountInfo.value.systemUser
  if (!user) {
    return {
      otherUsers: [],
      currentUser: null,
      times: {},
      userName: '',
      nickName: '',
    }
  }
  const otherUsers = (user.otherUsers || []).filter((otherUser) => isGameVisible(otherUser.gameId))
  const currentUser = isGameVisible(user.currentUser?.gameId) ? user.currentUser : null
  return {
    ...user,
    otherUsers,
    currentUser,
  }
})

const currentUser = computed(
  () =>
    systemUser.value.currentUser || {
      refreshNeed: false,
      subscribe: { subscribeId: -1 },
      gameUser: {},
      userName: '',
    },
)

watch(
  () => currentUser.value?.gameId,
  (gameId) => flowerUtil.ensureGameMetadata(gameId),
  { immediate: true },
)

const config = computed(() => accountInfo.value.config)

const gameId = computed(() => currentUser.value.gameId)

// 系统用户（API 返回）的 times 总可用时长（小时）
const systemUserTimesTotalDays = computed(() => {
  const times = systemUser.value?.times
  if (!times || !Array.isArray(times)) return 0
  const totalHours = times.reduce((sum, t) => sum + (t.hours || 0), 0)
  return Math.floor(totalHours / 24)
})

const currentSubscriptionUnavailable = computed(() => {
  const subscribe = currentUser.value?.subscribe
  if (!subscribe || !(Number(subscribe.subscribeId) > 0)) return true
  if (!subscribe.validUtil) return false
  if (subscribe.effectiveRemainingMs !== null && subscribe.effectiveRemainingMs !== undefined) {
    return Number(subscribe.effectiveRemainingMs) <= 0
  }
  return new Date(subscribe.validUtil).getTime() <= Date.now()
})

const shouldShowSetupGuide = computed(() => configGetCode.value === 204)

const showLoginSetupGuideCard = computed(() => shouldShowSetupGuide.value && !systemUserLocal.value)

const showBindSetupGuideCard = computed(
  () => systemUserLocal.value && !systemUser.value.currentUser,
)

const showTrialSetupGuideCard = computed(
  () =>
    systemUserLocal.value &&
    systemUser.value.currentUser &&
    !(Number(currentUser.value?.subscribe?.subscribeId) > 0) &&
    systemUserTimesTotalDays.value === 0,
)

const showAllotSetupGuideCard = computed(
  () =>
    systemUserLocal.value &&
    systemUser.value.currentUser &&
    !(Number(currentUser.value?.subscribe?.subscribeId) > 0) &&
    systemUserTimesTotalDays.value > 0,
)

const activeSetupGuideStep = computed(() => {
  if (showLoginSetupGuideCard.value) {
    return {
      id: 'setup-login',
      target: '[data-guide="login-entry"]',
      kicker: '还差一步',
      title: '当前还没有可用配置',
      desc: '你可以登录后绑定游戏账号，生成专属配置。',
      actionText: '去登录',
      accent: 'var(--theme-action-text)',
      radius: 18,
    }
  }
  if (showBindSetupGuideCard.value) {
    return {
      id: 'setup-bind-account',
      target: '[data-guide="more-entry"]',
      kicker: '账号绑定',
      title: '绑定游戏账号',
      desc: '绑定后才能为对应账号生成和执行配置。',
      actionText: '去绑定',
      accent: 'var(--theme-action-text)',
      radius: 18,
    }
  }
  if (showTrialSetupGuideCard.value) {
    return {
      id: 'setup-trial',
      target: '[data-guide="more-entry"]',
      kicker: '新人试用',
      title: '领取新人试用',
      desc: '领取后就可以开始使用小助手。',
      actionText: '去领取',
      accent: '#faad14',
      radius: 18,
    }
  }
  if (showAllotSetupGuideCard.value) {
    return {
      id: 'setup-allot',
      target: '[data-guide="vip-status"]',
      kicker: '分配时长',
      title: '分配可用订阅时长',
      desc: '点击上方有效期卡片，把可用时长分配给当前游戏账号。',
      actionText: '去分配',
      accent: '#faad14',
      radius: 16,
    }
  }
  return null
})

// 可用种子列表
const availableSeeds = computed(() => {
  const staticSeeds = [...(allFlowers[gameId.value] || [])]
  return staticSeeds
})

// 各子配置对象（用于 v-model）
const plantConfig = computed({
  get() {
    const c = config.value
    return {
      autoPlant: c.autoPlant,
      autoHarvest: c.autoHarvest,
      harvestWaitingTime: c.harvestWaitingTime,
      minWaterNum: c.minWaterNum,
      quality: c.quality,
      periods: c.periods,
    }
  },
  set(val) {
    Object.assign(config.value, val)
  },
})

const orderConfig = computed({
  get() {
    const c = config.value
    return { autoComplete: c.autoComplete, autoSale: c.autoSale, order: c.order }
  },
  set(val) {
    Object.assign(config.value, val)
  },
})

const stealFlowerConfig = computed({
  get() {
    const c = config.value
    return { autoSteal: c.autoSteal, steals: c.steals }
  },
  set(val) {
    Object.assign(config.value, val)
  },
})

const shopConfig = computed({
  get() {
    const c = config.value
    return { autoTradeOut: c.autoTradeOut, autoTradeIn: c.autoTradeIn, trade: c.trade }
  },
  set(val) {
    Object.assign(config.value, val)
  },
})

// 所有可滑动模块定义（供 SwipeModule 组件使用）
const updateDragonBallFightConfig = (value) => { config.value.lzjd = value }

const allSwipeModules = [
  { key: 'configImport', label: '配置导入', gameId: MODULE_GAME_IDS.enable },
  { key: 'enable', label: '启用配置', gameId: MODULE_GAME_IDS.enable },
  ...dragonBallFightModules,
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

const visibleSwipeModules = computed(() =>
  allSwipeModules.map((module) => ({
    ...module,
    gameId: filterVisibleGameIds(module.gameId),
  })),
)

const normalizeUserRunStatus = (status) => {
  return status
}

// 运行态接口已经拆分，用户侧直接展示启动/运行/停止的真实收敛阶段。
const runningStatus = computed(() => {
  if (currentUser.value.refreshNeed == 1) return -1
  return normalizeUserRunStatus(currentUser.value.runStatus)
})

// ===== 缓存读写 =====
// 将最新的 accountInfo 快照写入缓存
function cacheAccountInfo(data) {
  try {
    accountStorage.setItem(ACCOUNT_INFO_CACHE_KEY, JSON.stringify(data))
    accountStorage.setItem(CACHE_USER_ID_KEY, currentUserId.value)
  } catch {
    // localStorage 满或不可用时静默失败
  }
}

// 从缓存中恢复 accountInfo，返回 true 表示成功恢复
function restoreFromCache() {
  const cachedUserId = accountStorage.getItem(CACHE_USER_ID_KEY)
  // 仅当缓存的用户 ID 与当前一致时才恢复
  if (cachedUserId && cachedUserId === currentUserId.value) {
    const cached = accountStorage.getItem(ACCOUNT_INFO_CACHE_KEY)
    if (cached) {
      try {
        const parsed = JSON.parse(cached)
        if (parsed && parsed.config) {
          accountInfo.value = parsed
          return true
        }
      } catch {
        // 缓存损坏则忽略
      }
    }
  }
  return false
}

// 清除缓存（切换用户时调用）
function clearAccountInfoCache() {
  accountStorage.removeItem(ACCOUNT_INFO_CACHE_KEY)
  accountStorage.removeItem(CACHE_USER_ID_KEY)
}

function clearCurrentUserSelection() {
  currentUserId.value = ''
  userStore.setSelectedGameUserId('', isManageInspect.value)
  accountStorage.removeItem(getCurrentUserIdStorageKey())
  accountStorage.removeItem(CURRENT_USER_ID_KEY)
  clearAccountInfoCache()
}

const switchFromHiddenGameIfNeeded = async (data) => {
  const current = data?.systemUser?.currentUser
  if (!current || isGameVisible(current.gameId)) return false

  const nextUser = (data.systemUser.otherUsers || []).find((user) => isGameVisible(user.gameId))
  if (!nextUser) {
    clearCurrentUserSelection()
    return false
  }

  currentUserId.value = nextUser.id
  persistCurrentUserId(currentUserId.value)
  clearAccountInfoCache()
  await getConfig()
  return true
}

const selectDefaultGameUserIfNeeded = async (data) => {
  if (currentUserId.value || isManageInspect.value) return false
  const accounts = [data?.systemUser?.currentUser, ...(data?.systemUser?.otherUsers || [])]
  const firstAccount = accounts.find((user) => user?.id != null && isGameVisible(user.gameId))
  if (!firstAccount) return false

  currentUserId.value = String(firstAccount.id)
  persistCurrentUserId(currentUserId.value)
  clearAccountInfoCache()
  await getConfig()
  return true
}

// 获取可编辑配置快照。只在首次加载、账号切换和明确需要完整刷新的操作后调用。
let configRequestSequence = 0

const getConfig = async () => {
  const requestSequence = ++configRequestSequence
  const url = '/config/get'
  try {
    const { data, code } = await request({ method: 'get', url })
    configGetCode.value = code
    if (requestSequence !== configRequestSequence) return
    if (code === 204) {
      accountInfo.value = {
        ...(data || {}),
        config: null,
        systemUser: data?.systemUser || accountInfo.value.systemUser,
      }
      isDataReady.value = true
      return
    }
    if (code !== 200) {
      showNotify({ type: 'warning', message: '请先登陆游戏！' })
      return
    }
    if (await switchFromHiddenGameIfNeeded(data)) return
    if (await selectDefaultGameUserIfNeeded(data)) return
    if (requestSequence !== configRequestSequence) return
    accountInfo.value = { ...data }
    savedConfigSnapshot.value = editableConfigSnapshot(accountInfo.value)
    friends.value = (currentUser.value.gameUser.friends || []).map((item) => ({
      value: item.userId,
      text: item.townName,
    }))
    nextRunTime.value =
      currentUser.value.sessionState?.plannedRemainMs ?? currentUser.value.nextRunTime ?? 0

    // 写入缓存，供下次快速回显
    cacheAccountInfo(accountInfo.value)

    // 标记数据已就绪（可能有缓存提前标记过，但以接口返回为准）
    isDataReady.value = true
  } catch (error) {
    if (error?.isAuthError) return
    const response = error?.response?.data
    const message = response?.remark || response?.message || error?.message
    const isStaleAccountSelection =
      error?.response?.status === 403 &&
      currentUserId.value &&
      String(message || '').includes('无权访问该游戏账号')
    if (isStaleAccountSelection) {
      clearCurrentUserSelection()
      accountInfo.value = { config: {} }
      isDataReady.value = false
      return getConfig()
    }
    showNotify({ type: 'danger', message: message || '网络错误，无法获取配置' })
  }
}

const mergeRuntimeUser = (runtimeUser) => {
  const rawSystemUser = accountInfo.value?.systemUser
  if (!rawSystemUser || !runtimeUser) return
  const users = [rawSystemUser.currentUser, ...(rawSystemUser.otherUsers || [])]
  users
    .filter((item) => String(item?.id) === String(runtimeUser.id))
    .forEach((user) => {
      const { subscribe, ...runtimeFields } = runtimeUser
      Object.assign(user, runtimeFields)
      if (subscribe) user.subscribe = subscribe
    })
}

// 运行态轮询只合并服务状态，绝不替换用户正在编辑的 config/userAlts。
const getRuntimeState = async () => {
  if (!currentUserId.value || document.hidden) return
  const requestedUserId = String(currentUserId.value)
  const requestSequence = ++runtimeStateRequestSequence
  const url = '/config/runtime-state'
  try {
    const { data, code } = await request({ method: 'get', url })
    if (code !== 200 || !data) return
    if (
      String(currentUserId.value) !== requestedUserId ||
      requestSequence < runtimeStateAppliedSequence
    )
      return
    runtimeStateAppliedSequence = requestSequence
    ;(data.users || []).forEach(mergeRuntimeUser)
    accountInfo.value.scheduleTimeInfo = data.scheduleTimeInfo
    nextRunTime.value =
      currentUser.value.sessionState?.plannedRemainMs ?? currentUser.value.nextRunTime ?? 0
    cacheAccountInfo(accountInfo.value)
  } catch {
    // 后台轮询失败不打断用户编辑；下一轮会继续从服务端运行态收敛。
  }
}

// 保存配置
const editableConfigSnapshot = (source = accountInfo.value) => {
  const compareNullable = (left, right, numeric = false) => {
    if (left == null && right == null) return 0
    if (left == null) return -1
    if (right == null) return 1
    if (numeric) {
      const result = Number(left) - Number(right)
      if (Number.isFinite(result) && result !== 0) return result
    }
    return String(left).localeCompare(String(right))
  }
  const alts = (source?.userAlts || [])
    .map(({ userName, openId, type }) => ({ userName, openId, type }))
    .sort(
      (left, right) =>
        compareNullable(left.userName, right.userName) ||
        compareNullable(left.openId, right.openId, true) ||
        compareNullable(left.type, right.type, true),
    )
  return JSON.parse(JSON.stringify({ config: source?.config || null, userAlts: alts }))
}

const unsavedConfigChanges = computed(() =>
  buildConfigChanges(savedConfigSnapshot.value, editableConfigSnapshot()),
)
// 首屏缓存还没有服务端基线时，启动仍需走一次保存以避免把缓存配置当成已确认配置。
// 但此时不展示数量，因为我们无法把“未知基线”伪装成准确的字段差异。
const hasUnsavedChanges = computed(
  () => savedConfigSnapshot.value == null || unsavedConfigChanges.value.length > 0,
)

const saveConfig = async ({ silent = false } = {}) => {
  if (!accountInfo.value) return
  if (!hasUnsavedChanges.value) return true
  const url = '/config/update'

  saveToast.value = showLoadingToast({
    duration: 0,
    forbidClick: true,
    message: '保存中...',
    loadingType: 'spinner',
  })

  try {
    const config = normalizeSwitchFields(accountInfo.value.config)
    const payload = {
      config,
      userAlts: accountInfo.value.userAlts || [],
    }
    const { code, remark, data } = await request({ method: 'post', url, data: payload })
    if (code === 200) {
      if (!silent) {
        showNotify({
          type: 'success',
          message: data?.message || remark || '保存成功',
          zIndex: OVERLAY_LAYER.FEEDBACK,
        })
      }
      await getConfig()
      return true
    } else {
      showNotify({ type: 'danger', message: remark || '保存失败', zIndex: OVERLAY_LAYER.FEEDBACK })
    }
  } catch (error) {
    const message =
      error?.response?.data?.remark ||
      error?.response?.data?.message ||
      error?.message ||
      '保存失败，请检查交易中心规则后重试'
    showNotify({ type: 'danger', message, zIndex: OVERLAY_LAYER.FEEDBACK })
  } finally {
    saveToast.value?.close()
  }
  return false
}

const normalizeSwitchFields = (source) => {
  const config = JSON.parse(JSON.stringify(source || {}))
  const fields = [
    ['ad', 'water', 'autoWaterAd'], ['ad', 'water', 'autoWater'],
    ['ad', 'water', 'lackGet'], ['ad', 'pearl', 'autoPearlAd'],
    ['ad', 'pearl', 'autoPearlHarvest'], ['ad', 'pearl', 'autoPearlDraw'], ['ad', 'pearl', 'buyHireTicket'],
    ['ad', 'land', 'autoSpeedAd'], ['ad', 'land', 'autoSpeedCard'],
    ['ad', 'autoWelfare'], ['ad', 'autoStory'], ['ad', 'autoShopAd'],
    ['ad', 'autoAdExpired'], ['ad', 'autoLike'], ['ad', 'autoShare'],
    ['ad', 'autoRandEvent'], ['ad', 'autoFosterAd'], ['ad', 'autoSign'],
    ['ad', 'antoAntiFraud'], ['ad', 'autoMail'], ['ad', 'autoBox'],
  ]
  for (const path of fields) {
    let parent = config
    for (let i = 0; i < path.length - 1; i += 1) parent = parent?.[path[i]]
    const key = path[path.length - 1]
    if (parent && parent[key] != null) parent[key] = parent[key] === true || parent[key] === 'true' || parent[key] === 1 || parent[key] === '1' ? 1 : 0
  }
  return config
}

const userById = (userId) =>
  [currentUser.value, ...(systemUser.value.otherUsers || [])].find(
    (user) => String(user?.id) === String(userId),
  )

const applyRunStatus = (userId, runStatus) => {
  const user = userById(userId)
  if (!user) return
  user.runStatus = runStatus
  user.nextRunTime = 0
  if (user.sessionState) {
    user.sessionState = {
      ...user.sessionState,
      desiredState: runStatus === 0 || runStatus === 3 ? 'STOP' : 'RUN',
      displayState:
        runStatus === 3
          ? 'STOPPING'
          : runStatus === 2
            ? 'STARTING'
            : runStatus === 0
              ? 'PAUSED'
              : 'ENABLED',
      displayPhase:
        runStatus === 3
          ? 'STOPPING'
          : runStatus === 2
            ? 'STARTING'
            : runStatus === 0
              ? 'PAUSED'
              : 'RUNNING',
      displayReason: 'MANUAL',
      plannedAction: null,
      plannedAt: null,
      plannedRemainMs: 0,
      nextActionAt: null,
      retryAt: null,
      canStart: runStatus === 0,
      canStop: runStatus === 1 || runStatus === 2,
    }
  }
  if (
    (runStatus === 0 || runStatus === 3) &&
    user.subscribe?.pauseEnable === 1 &&
    !(Number(user.subscribe.pauseTime) > 0)
  ) {
    // STOP intent has already paused billing synchronously on the backend.
    // Freeze the local countdown immediately instead of waiting for a refresh.
    user.subscribe.pauseTime = Date.now()
  }
  cacheAccountInfo(accountInfo.value)
}

let runtimeConvergenceToken = 0
let runtimeStateRequestSequence = 0
let runtimeStateAppliedSequence = 0

const billingDisplayMatches = (enabled) => {
  const subscribe = currentUser.value?.subscribe
  if (!subscribe || subscribe.pauseEnable !== 1) return true
  if (enabled) {
    if (subscribe.usageMode === 'FREE' && subscribe.timeConsumptionReason === 'GAME_FREE_POLICY')
      return true
    return subscribe.usageMode === 'BILLED' && subscribe.timeConsumptionState === 'CONSUMING'
  }
  const paused = Number(subscribe.pauseTime) > 0
  return paused
}

const runtimeDisplayMatches = (enabled) => {
  const sessionState = currentUser.value?.sessionState
  const phase = sessionState?.displayPhase
  if (phase)
    return enabled ? phase === 'RUNNING' : phase === 'PAUSED' || phase === 'ACTION_REQUIRED'
  return enabled
    ? sessionState?.displayState === 'ENABLED'
    : sessionState?.displayState === 'PAUSED'
}

const refreshRuntimeConvergence = async (userId, enabled, token) => {
  const delays = [500, 1000, 1500, 2000, 3000, 5000, 8000, 10000]
  for (const delay of delays) {
    await new Promise((resolve) => setTimeout(resolve, delay))
    if (token !== runtimeConvergenceToken || String(currentUserId.value) !== String(userId)) return
    await getRuntimeState()
    if (runtimeDisplayMatches(enabled) && billingDisplayMatches(enabled)) return
  }
}

// 启动/停止
const triggerRobot = async (isBatch = false, projectedDesiredState = null) => {
  if (!accountInfo.value) return
  const convergenceToken = ++runtimeConvergenceToken
  const currentStatus = runningStatus.value
  let desiredState =
    !isBatch && ['RUN', 'STOP'].includes(projectedDesiredState) ? projectedDesiredState : null
  if (!desiredState && currentStatus == 0) desiredState = 'RUN'
  if (!desiredState && (currentStatus == 1 || currentStatus == 2)) desiredState = 'STOP'
  if (!desiredState) return

  if (desiredState === 'RUN') {
    if (!isBatch && currentSubscriptionUnavailable.value) {
      userStatusCardRef.value?.openAllocationPopup()
      return
    }
    if (hasUnsavedChanges.value && !(await saveConfig({ silent: true }))) return
  }

  saveToast.value = showLoadingToast({
    duration: 0,
    forbidClick: true,
    message: `${isBatch ? '一键' : ''}${desiredState === 'RUN' ? '启动' : '停止'}中...`,
    loadingType: 'spinner',
  })

  let accounts = []
  try {
    const { code, remark, data } = await request({
      method: 'post',
      url: '/config/session/intent',
      data: {
        desiredState,
        allOwned: isBatch,
        userIds: isBatch ? [] : [currentUserId.value],
      },
    })
    if (code !== 200) throw new Error(remark || '操作失败')
    accounts = data?.accounts || []
  } catch (error) {
    saveToast.value?.close()
    const response = error.response?.data
    showNotify({
      type: 'danger',
      message: response?.remark || error.message || '请求失败',
    })
    return
  }
  saveToast.value?.close()

  const successfulAccounts = accounts.filter((account) => account.success)
  const failedAccounts = accounts.filter((account) => !account.success)
  successfulAccounts.forEach((account) => {
    applyRunStatus(account.userId, desiredState === 'RUN' ? 2 : 3)
  })
  const success = successfulAccounts.length
  const fail = failedAccounts.length
  const failureMessages = failedAccounts.map((account) => {
    const user = userById(account.userId)
    const message = account.message || '操作失败'
    return `${user?.nickName || user?.userName || account.userId}：${message}`
  })
  const summary = `操作完成：成功${success}个，失败${fail}个`
  showNotify({
    type: fail === 0 ? 'success' : success > 0 ? 'warning' : 'danger',
    message: failureMessages.length
      ? `${summary}；${failureMessages.slice(0, 2).join('；')}`
      : summary,
  })
  await getRuntimeState()
  const currentUserWasUpdated = successfulAccounts.some(
    (account) => String(account.userId) === String(currentUserId.value),
  )
  const enabling = desiredState === 'RUN'
  if (
    success > 0 &&
    currentUserWasUpdated &&
    (!runtimeDisplayMatches(enabling) || !billingDisplayMatches(enabling))
  ) {
    void refreshRuntimeConvergence(currentUserId.value, enabling, convergenceToken)
  }
}

// 用户切换
const handleUserChange = async (newUserId, restart = false) => {
  runtimeConvergenceToken++
  currentUserId.value = newUserId
  userStore.setSelectedGameUserId(newUserId, isManageInspect.value)
  persistCurrentUserId(newUserId)
  if (isManageInspect.value) {
    await router.replace({ query: { ...router.currentRoute.value.query, accountId: String(newUserId) } })
  }
  // 切换用户，清除旧缓存；接口返回后会重新写入新缓存
  clearAccountInfoCache()
  isDataReady.value = false
  await getConfig()
  if (restart) await restartRobot()
}

const handleAccountUpdated = async (event = {}) => {
  const unboundCurrentUser =
    event.action === 'unbind' && String(event.userId) === String(currentUserId.value)
  if (unboundCurrentUser) {
    runtimeConvergenceToken++
    clearCurrentUserSelection()
    accountInfo.value = { config: {} }
    isDataReady.value = false
  } else {
    clearAccountInfoCache()
  }
  await getConfig()
}

const refreshAccountSnapshot = async () => {
  clearAccountInfoCache()
  await getConfig()
}

// 重启机器人（如果正在运行则先停止再启动）
const restartRobot = async () => {
  if (runningStatus.value === 1 || runningStatus.value === 2) {
    await triggerRobot()
    await new Promise((resolve) => setTimeout(resolve, 500))
    await triggerRobot()
  }
}

// 其他方法
const toLog = () => {
  const query = {
    gameId: currentUser.value.gameId,
    accountId: String(currentUserId.value),
  }
  if (isManageInspect.value) {
    query.manageAccess = 'true'
    query.accountId = String(currentUserId.value)
    query.accountName = currentUser.value.nickName || currentUser.value.userName || ''
  }
  router.push({ name: 'log', query })
}
const openAccountModal = () => {
  if (!systemUserLocal.value) return router.push({ name: 'login' })
  // 通过 BottomNav 的 AccountBindSheet 子组件打开账号绑定
  if (bottomNavRef.value?.openAccountBindSheet) {
    bottomNavRef.value.openAccountBindSheet()
  } else {
    showNotify({ type: 'primary', message: '请点击底部「更多 → 账号绑定」' })
  }
}

const openCredentialSettings = (gameUserId) => {
  if (!systemUserLocal.value) return router.push({ name: 'login' })
  if (bottomNavRef.value?.openAccountBindSheet) {
    bottomNavRef.value.openAccountBindSheet(gameUserId)
  } else {
    showNotify({ type: 'primary', message: '请点击底部「更多 → 账号绑定」' })
  }
}

const openPurchase = () => {
  bottomNavRef.value?.openGroupBindPanel()
}
// 跳转到登录/注册页
const goToLogin = () => {
  router.push({ name: 'login' })
}

// 打开活动面板（通过触发 BottomNav 的更多菜单 → 活动）
const openActivityPanel = () => {
  // 尝试直接触发 BottomNav 的 openActivityPanel 方法
  if (bottomNavRef.value && bottomNavRef.value.openActivityPanel) {
    bottomNavRef.value.openActivityPanel()
    return
  }
  // 降级：滚动到底部导航并提示
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  showNotify({ type: 'primary', message: '请点击底部「更多 → 活动」领取新人试用' })
}

// 滚动到 UserStatusCard 位置并打开时长分配弹窗
const scrollToVipCard = () => {
  const el = document.querySelector('.user-status-card')
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('highlight-flash')
    setTimeout(() => el.classList.remove('highlight-flash'), 1500)
  }
  // 延迟打开时长分配弹窗（等待滚动完成）
  setTimeout(() => {
    if (userStatusCardRef.value) {
      userStatusCardRef.value.openAllocationPopup()
    }
  }, 500)
}

const handleSetupGuidePrimary = () => {
  const id = activeSetupGuideStep.value?.id
  showSetupSpotlight.value = false
  if (id === 'setup-login') return goToLogin()
  if (id === 'setup-bind-account') return openAccountModal()
  if (id === 'setup-trial') return openActivityPanel()
  if (id === 'setup-allot') return scrollToVipCard()
}

const dismissSetupGuide = () => {
  const id = activeSetupGuideStep.value?.id
  if (id) {
    dismissedSetupGuideId.value = id
    localStorage.setItem('dismissedSetupGuideId', id)
  }
  showSetupSpotlight.value = false
}

const handleUserAction = () => {
  /* 由 BottomNav 处理 */
}
const goToProfile = () => {}
const goToSecurity = () => {}
const logout = () => {
  showMessageCenter.value = false
  stationUnreadCount.value = 0
  feedbackUnreadCount.value = 0
  announcementUnreadCount.value = 0
  userStore.clearUserInfo()
  clearCurrentUserSelection()
  clearAccountInfoCache()
  isDataReady.value = false
}

watch(
  () => systemUser.value?.id,
  (systemUserId) => {
    if (systemUserId) void fetchMessageUnreadSummary()
    else {
      stationUnreadCount.value = 0
      feedbackUnreadCount.value = 0
      announcementUnreadCount.value = 0
    }
  },
  { immediate: true },
)
const handleConfigUpdate = (newConfig) => {
  Object.assign(accountInfo.value.config, newConfig)
}

const applyImportedConfig = (importedConfig) => {
  if (!accountInfo.value?.config || !importedConfig) return
  accountInfo.value.config = importedConfig
}
const handleExpandStateUpdate = (newStates) => {
  expandStates.value = { ...newStates }
}

// 初始化
onMounted(() => {
  // 第一步：尝试从缓存恢复数据，让视图立即渲染（无闪烁）
  const hasCache = restoreFromCache()
  if (hasCache) {
    // 有缓存：直接标记就绪，先展示上次的视图
    isDataReady.value = true
    // 复用了缓存数据的 friends 和 nextRunTime 也需要恢复
    const cached = accountInfo.value
    if (cached?.systemUser?.currentUser?.gameUser?.friends) {
      friends.value = cached.systemUser.currentUser.gameUser.friends.map((item) => ({
        value: item.userId,
        text: item.townName,
      }))
    }
    if (cached?.systemUser?.currentUser?.nextRunTime) {
      nextRunTime.value = cached.systemUser.currentUser.nextRunTime
    }
  }
  // 第二步：发起网络请求获取最新数据
  // 有缓存时 isDataReady 已为 true，但接口返回后会用最新数据覆盖
  getConfig()
  // 常规后台刷新为 20 秒；启停后的计费状态由上面的短周期同步负责。
  const interval = setInterval(() => {
    if (!document.hidden) void getRuntimeState()
  }, 20000)
  // 页面不可见时暂停轮询
  const handleVisibilityChange = () => {
    if (!document.hidden) void getRuntimeState()
  }
  document.addEventListener('visibilitychange', handleVisibilityChange)
  window.addEventListener('beforeunload', () => clearInterval(interval))

  // 组件卸载时清除定时器，避免离开页面后仍在请求
  onUnmounted(() => {
    runtimeConvergenceToken++
    clearInterval(interval)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })
})

watch(
  activeSetupGuideStep,
  (step) => {
    if (!step || dismissedSetupGuideId.value === step.id) {
      showSetupSpotlight.value = false
      return
    }
    window.setTimeout(() => {
      if (activeSetupGuideStep.value?.id === step.id && dismissedSetupGuideId.value !== step.id) {
        showSetupSpotlight.value = true
      }
    }, 480)
  },
  { immediate: true },
)

watch(
  gameId,
  (id) => {
    const modules = visibleSwipeModules.value.filter((m) => m.gameId.includes(id))
    if (modules.length > 0 && !modules.some((m) => m.key === selectedModule.value)) {
      selectedModule.value = modules[0].key
      localStorage.setItem('currentSelectedModule', selectedModule.value)
    }
  },
  { immediate: true },
)
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  max-width: 780px;
  background: var(--theme-page-bg);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  position: relative;
  padding-bottom: 120px;
  margin: auto;
}
.account-selection {
  max-width: 520px;
  margin: 32px auto;
  padding: 0 16px;
}
.account-selection h2 {
  margin: 0 0 14px;
  color: var(--apple-text-primary, #1d1d1f);
  font-size: 18px;
  font-weight: 600;
}
.account-selection-item {
  display: flex;
  width: 100%;
  min-height: 52px;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
  border: 0;
  border-bottom: 1px solid rgba(60, 60, 67, 0.12);
  background: #fff;
  color: var(--apple-text-primary, #1d1d1f);
  text-align: left;
}

.fixed-top-card {
  position: sticky;
  top: 0;
  width: 100%;
  max-width: 780px;
  margin: 0 auto;
  z-index: 10;
  background: var(--theme-header-bg);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border-radius: 0 0 18px 18px;
  box-shadow: 0 2px 12px rgba(var(--theme-accent-rgb), 0.08);
}

.user-status-card {
  background: transparent !important;
  box-shadow: none !important;
  margin: 0;
}

.config-wrapper {
  padding: 4px 0 30px;
  position: relative;
  z-index: 1;
}

.config-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 0 16px;
}

.non-vip-section {
  margin-top: 16px;
}

.upgrade-tip-card {
  background: linear-gradient(135deg, #fff7e6 0%, #fffbe6 100%);
  border: 1px solid #ffe58f;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.upgrade-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background-color: rgba(250, 173, 20, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.upgrade-content {
  flex: 1;
}

.upgrade-title {
  font-size: 15px;
  font-weight: 600;
  color: #faad14;
  margin-bottom: 4px;
}

.upgrade-desc {
  font-size: 12px;
  color: #8c8c8c;
}

.upgrade-btn {
  white-space: nowrap;
}

/* 高亮闪烁动画（滚动到 VIP 卡片时） */
:global(.highlight-flash) {
  animation: highlightPulse 1.5s ease;
}

@keyframes highlightPulse {
  0%,
  100% {
    box-shadow: none;
  }
  50% {
    box-shadow: 0 0 0 4px rgba(250, 173, 20, 0.4);
  }
}

/* ========== 🦴 骨架屏 ========== */
.skeleton-container {
  padding: 16px;
  animation: skeletonFadeIn 0.3s ease;
}

@keyframes skeletonFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.skeleton-top-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #fff;
  border-radius: 16px;
  margin-bottom: 16px;
  box-shadow: 0 2px 12px rgba(var(--theme-accent-rgb), 0.08);
}

.skeleton-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--theme-skeleton);
  flex-shrink: 0;
}

.skeleton-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skeleton-line {
  height: 14px;
  border-radius: 8px;
  background: var(--theme-skeleton);
}

.skeleton-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 4px;
}

.skeleton-card {
  height: 90px;
  border-radius: 16px;
  background: var(--theme-skeleton);
}

@keyframes skeletonPulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

.skeleton-pulse {
  animation: skeletonPulse 1.6s ease-in-out infinite;
}

.manage-inspect-banner {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 8px 16px;
  color: #1d1d1f;
  background: rgba(255, 255, 255, 0.94);
  border-bottom: 1px solid rgba(60, 60, 67, 0.16);
  backdrop-filter: blur(18px);
}

.manage-inspect-account {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.manage-inspect-account > span {
  color: #6e6e73;
  font-size: 13px;
}

.manage-inspect-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
  min-height: 30px;
  margin-left: auto;
  padding: 5px 9px;
  color: #1d1d1f;
  font: inherit;
  font-size: 13px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(60, 60, 67, 0.18);
  border-radius: 6px;
  cursor: pointer;
}

.manage-inspect-back:active {
  background: rgba(118, 118, 128, 0.12);
}

.manage-inspect-kicker {
  padding: 3px 7px;
  color: #fff;
  font-size: 12px;
  line-height: 1.2;
  background: #007aff;
  border-radius: 5px;
}

@media (max-width: 640px) {
  .manage-inspect-banner {
    align-items: center;
  }

  .manage-inspect-account {
    align-items: flex-start;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 2px;
  }

  .manage-inspect-account > span {
    overflow-wrap: anywhere;
  }
}
</style>

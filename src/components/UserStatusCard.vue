<template>
  <div class="status-section">
    <!-- 【新增】顶部标题区域 -->
    <div class="top-title-bar">
      <h1 class="app-title">莳花小助手</h1>
      <button
        class="message-center-button"
        type="button"
        :aria-label="messageUnreadCount > 0 ? `消息中心，${messageUnreadCount} 条未读` : '消息中心'"
        @click="emit('open-messages')"
      >
        <cute-icon name="envelope" size="19" color="#2a3554" />
        <span v-if="messageUnreadCount > 0" class="message-unread-badge">
          {{ messageUnreadCount > 99 ? '99+' : messageUnreadCount }}
        </span>
      </button>
    </div>

    <div class="status-grid" :class="{ 'has-user-card': otherUsers?.length > 1 }">
      <!-- 运行状态卡片 -->
      <div
        class="status-card"
        :class="{ 'credential-invalid-card': needsCredentialUpdate }"
        :role="needsCredentialUpdate ? 'button' : undefined"
        :tabindex="needsCredentialUpdate ? 0 : undefined"
        :aria-label="needsCredentialUpdate ? '更新游戏账号凭据' : undefined"
        :style="{
          backgroundColor: projectedRunningStatusDesc.bgColor,
          borderColor: projectedRunningStatusDesc.borderColor,
          color: projectedRunningStatusDesc.color,
        }"
        @click="openCredentialSettings"
        @keydown.enter="openCredentialSettings"
        @keydown.space.prevent="openCredentialSettings"
      >
        <van-loading
          v-if="projectedRunningStatusDesc.icon === 'loading'"
          class="runtime-state-icon"
          type="spinner"
          :size="statusIconSize"
          :color="projectedRunningStatusDesc.color"
        />
        <app-icon
          v-else-if="statusVantIcons.includes(projectedRunningStatusDesc.icon)"
          :name="projectedRunningStatusDesc.icon"
          :size="statusIconSizeFor(projectedRunningStatusDesc.icon)"
          :color="projectedRunningStatusDesc.color"
          class="runtime-state-icon"
        />
        <cute-icon
          v-else
          :name="projectedRunningStatusDesc.icon"
          :size="statusIconSize"
          :color="projectedRunningStatusDesc.color"
        />
        <div class="runtime-status-copy">
          <div class="status-text">{{ projectedRunningStatusDesc.text }}</div>
          <div v-if="projectedRunningStatusDesc.detail" class="runtime-status-detail">
            {{ projectedRunningStatusDesc.detail }}
          </div>
        </div>
      </div>

      <!-- VIP状态卡片 -->
      <div
        class="status-card"
        data-guide="vip-status"
        :style="{
          backgroundColor: vipStatusStyle.bgColor,
          color: vipStatusStyle.color,
        }"
        @click="showTimeAllocationPopup = true"
      >
        <cute-icon name="vip" size="22" :color="vipStatusStyle.color" />
        <div class="vip-status-copy">
          <div class="status-text vip-status-text">{{ vipStatusDisplay }}</div>
          <div v-if="vipStatusHint" class="vip-status-hint">{{ vipStatusHint }}</div>
        </div>
      </div>

      <!-- 用户选择卡片 -->
      <div
        class="status-card user-card mobile-full-width"
        :class="{ 'is-open': showUserDropdown }"
        v-if="otherUsers?.length > 1"
      >
        <cute-icon name="users" size="22" color="#ff6767" />
        <div class="user-selector">
          <div class="selected-user" @click="toggleUserDropdown">
            <span class="user-name">{{
              currentSelectedUser?.nickName ||
              currentSelectedUser?.userName ||
              currentSelectedUser?.openId
            }}</span>
            <cute-icon
              :name="showUserDropdown ? 'arrow-up' : 'arrow-down'"
              size="22"
              color="#8c8c8c"
              class="dropdown-arrow"
            />
          </div>
        </div>

        <transition name="dropdown">
          <div
            v-show="showUserDropdown"
            class="user-dropdown"
            @touchstart.stop
            @touchmove.stop
            @pointerdown.stop
            @pointermove.stop
          >
            <div class="user-list-toolbar">
              <button
                type="button"
                class="user-sort-toggle"
                :class="{ active: sortMode }"
                :aria-label="sortMode ? '完成账号排序' : '开启账号排序'"
                :title="sortMode ? '完成账号排序' : '开启账号排序'"
                @pointerdown.stop
                @touchstart.stop
                @click="toggleSortMode"
              >
                <cute-icon
                  name="sort-alt"
                  size="14"
                  :color="sortMode ? '#1677ff' : '#4b5563'"
                />
              </button>
            </div>
            <div class="user-list" @pointermove="handleUserListPointerMove">
              <template v-for="group in groupedOtherUsers" :key="group.gameId">
                <div v-if="groupedOtherUsers.length > 1" class="user-game-divider">
                  <span>{{ group.label }}</span>
                  <button
                    type="button"
                    class="user-game-toggle"
                    :aria-label="group.hidden ? `显示${group.label}` : `隐藏${group.label}`"
                    @click.stop="toggleGameGroup(group.gameId)"
                  >
                    <app-icon :name="group.hidden ? 'arrow-down' : 'arrow-up'" size="14" />
                  </button>
                </div>
                <template v-if="!group.hidden">
                  <div
                    v-for="otherUser in group.users"
                    :key="otherUser.id"
                    class="user-item"
                    :data-user-id="otherUser.id"
                    :data-game-id="group.gameId"
                    :class="{
                      selected: otherUser.id === currentUserValue,
                      dragging: sortMode && draggedUser?.id === String(otherUser.id),
                      'drag-over': sortMode && dragOverUser?.id === String(otherUser.id),
                    }"
                    :style="sortMode && draggedUser?.id === String(otherUser.id) ? { '--drag-offset-y': `${dragOffsetY}px` } : undefined"
                    :draggable="sortMode"
                    @pointerdown="startUserPointerDrag(otherUser, group.gameId, $event)"
                    @pointerup="endUserPointerDrag($event)"
                    @pointercancel="endUserPointerDrag($event)"
                    @dragstart="startUserDrag(otherUser, group.gameId, $event)"
                    @dragover.prevent
                    @drop="dropUser(group.gameId, otherUser.id, $event)"
                    @dragend="endUserDrag"
                    @click="selectUser(otherUser.id)"
                  >
                    <div class="user-info">
                      <span class="user-name">{{ otherUser.nickName || otherUser.userName }}</span>
                      <span class="user-openid" v-if="otherUser.nickName && otherUser.userName">
                        {{ otherUser.userName }}
                      </span>
                    </div>
                    <div class="user-status">
                      <div class="user-status-badges">
                        <span class="user-status-badge" :class="getProjectedUserStatusClass(otherUser)">
                          {{ getProjectedUserStatusText(otherUser) }}
                        </span>
                      </div>
                      <app-icon
                        v-if="otherUser.id === currentUserValue"
                        name="success"
                        size="14"
                        color="#ff6767"
                        class="user-selected-check"
                      />
                    </div>
                  </div>
                </template>
              </template>
            </div>
          </div>
        </transition>
      </div>

      <!-- 用户名展示（单用户情况） -->
      <div class="status-card user-card mobile-full-width" v-else>
        <cute-icon name="user" size="22" color="#ff6767" />
        <div class="status-text username-text">
          {{
            currentSelectedUser?.nickName ||
            currentSelectedUser?.userName ||
            currentSelectedUser?.openId
          }}
        </div>
      </div>
    </div>

    <Teleport to="body">
      <!-- ⬆️ 分配时间 - iOS 17 底部 Sheet -->
      <div v-if="showTimeAllocationPopup" class="modal-overlay" @click="closePopup">
        <div class="modal-content" @click.stop>
          <!-- 灰色把手 -->
          <div class="modal-handle"></div>

          <!-- ⚡ 标题区 -->
          <div class="modal-title-block">
            <div class="modal-title-copy">
              <p class="modal-subtitle">分配到</p>
              <div class="modal-title-row">
                <h2 class="modal-title">{{ allocationSelectedUser?.nickName || '未知用户' }}</h2>
                <button
                  v-if="otherUsers.length > 1"
                  type="button"
                  class="allocation-account-trigger"
                  aria-label="切换分配账号"
                  @click.stop="showTemporaryUserPicker = true"
                >
                  <app-icon name="arrow-down" size="14" color="#6b6b70" />
                </button>
              </div>
            </div>
            <div class="apple-segment allocation-mode-tabs" role="tablist" aria-label="分配功能">
              <button type="button" class="apple-segment-btn" :class="{ active: allocationView === 'allocation' && allocationTimeType === 'SUBSCRIPTION' }" @click="selectAllocationType('SUBSCRIPTION')">订阅时长</button>
              <button type="button" class="apple-segment-btn" :class="{ active: allocationView === 'allocation' && allocationTimeType === 'IP' }" @click="selectAllocationType('IP')">固定 IP 时长</button>
              <button type="button" class="apple-segment-btn" :class="{ active: allocationView === 'renewal' }" @click="allocationView = 'renewal'">自动续期</button>
            </div>
          </div>

          <div class="modal-body">
            <div class="allocation-content-panel">
            <div v-if="allocationView === 'allocation'" class="allocation-mode-content">
            <div class="allocation-top-spacer" aria-hidden="true"></div>
            <!-- 权限警告 -->
            <div v-if="showPermissionWarning" class="modal-alert">
              <span>⚠️ 仅到期可操作</span>
            </div>

            <!-- 📦 库存展示 - 胶囊标签 -->
            <div v-if="allocationTimeType === 'IP'" class="stock-row ip-stock-row">
              <div class="stock-pill stock-pill-primary">
                <span class="stock-label">代理时长库存</span>
                <span class="stock-value" :class="realIpDaysClass">{{ availableTimes.ipDays }}</span>
                <span class="stock-unit">天</span>
              </div>
            </div>
            <div v-else class="stock-row">
              <div class="stock-pill">
                <span class="stock-label">不可暂停</span>
                <span class="stock-value" :class="realNonPauseableDaysClass">{{
                  availableTimes.nonPauseableDays
                }}</span>
                <span class="stock-unit">天</span>
              </div>
              <div class="stock-pill">
                <span class="stock-label">可暂停</span>
                <span class="stock-value" :class="realPauseableDaysClass">
                  {{
                    showRecycleAdd
                      ? availableTimes.pauseableDays + Math.abs(allocationPauseDays)
                      : availableTimes.pauseableDays
                  }}
                </span>
                <span class="stock-unit">天</span>
              </div>
            </div>

            <!-- 🔢 天数调整 -->
            <div class="adjust-block">
              <div class="adjust-header">
                <span>调整天数</span>
                <span class="adjust-to" :class="timePartClass">{{ previewVipTimeRemaining }}</span>
              </div>
              <div class="adjust-controls">
                <button
                  class="adjust-btn"
                  :disabled="!canDecreaseDays || showPermissionWarning"
                  @click="decreaseDays"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                  >
                    <path d="M5 12h14" />
                  </svg>
                </button>
                <div class="adjust-display">
                  <span class="adjust-number">{{ allocationPauseDays }}</span>
                  <span class="adjust-unit">天</span>
                </div>
                <button
                  class="adjust-btn"
                  :disabled="!canIncreaseDays || showPermissionWarning"
                  @click="increaseDays"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                  >
                    <path d="M5 12h14M12 5v14" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- 🚀 主要操作 -->
            <button
              v-if="shouldOpenPurchase"
              class="modal-primary"
              @click="openPurchase"
            >
              开卡购买
            </button>
            <button
              v-else
              class="modal-primary"
              :disabled="!canConfirmAllocation || showPermissionWarning || allocationSubmitting"
              @click="confirmAllocation"
            >
              {{
                allocationSubmitting
                  ? '分配中...'
                  : allocationPauseDays < 0
                    ? '确认回收'
                    : '确认分配'
              }}
            </button>
            <p v-if="shouldOpenPurchase" class="allocation-empty-hint">
              暂无可分配时长，开卡后可继续为该账号分配。
            </p>
            <button class="modal-dismiss" @click="closePopup">取消</button>
            </div>
            <div v-else class="renewal-settings-content">
              <div class="renewal-intro">
                <span class="renewal-intro-icon">↻</span>
                <div><strong>自动续期</strong><p>时长不足时自动续期，每次补充 24 小时，可随时关闭。</p></div>
              </div>
              <div class="renewal-settings-group">
                <div class="renewal-setting-row">
                  <div><strong>订阅时长</strong><span>订阅时长不足时自动续期</span></div>
                  <van-switch v-model="subscriptionAutoRenew" size="22" aria-label="订阅时长自动续期" :loading="renewalSaving.subscription" :disabled="renewalSaving.subscription" @change="updateAutoRenew('SUBSCRIPTION', $event)" />
                </div>
                <div class="renewal-setting-row">
                  <div><strong>固定 IP 时长</strong><span>固定 IP 时长不足时自动续期</span></div>
                  <van-switch v-model="ipAutoRenew" size="22" aria-label="固定 IP 时长自动续期" :loading="renewalSaving.ip" :disabled="renewalSaving.ip" @change="updateAutoRenew('IP', $event)" />
                </div>
              </div>
              <p class="renewal-note">自动续期会从对应时长库存中扣除 24 小时。</p>
            </div>
            </div>
          </div>
        </div>
      </div>
      <AccountSelectSheet
        v-model="showTemporaryUserPicker"
        :current-value="temporaryUserId"
        :accounts="otherUsers"
        title="选择分配账号"
        @update:current-value="selectTemporaryUser"
      />
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick, defineExpose } from 'vue'
import CuteIcon from '@/components/CuteIcon.vue'
import AccountSelectSheet from '@/components/AccountSelectSheet.vue'
import request from '@/utils/request'
import { showLoadingToast, showNotify } from 'vant'

// 🔥 全局安全日期解析（兼容所有设备：iOS/安卓/所有浏览器）
const safeParseDate = (dateStr) => {
  if (!dateStr) return 0
  try {
    if (dateStr instanceof Date) return dateStr.getTime()
    if (typeof dateStr === 'number') return dateStr < 1e12 ? dateStr * 1000 : dateStr
    // 核心：把横杠 - 替换为斜杠 /，解决iOS/Safari不兼容问题
    const standardStr = dateStr.replace(/-/g, '/')
    const time = new Date(standardStr).getTime()
    // 兜底：解析失败返回0，避免NaN
    return isNaN(time) ? 0 : time
  } catch {
    return 0
  }
}

const props = defineProps({
  systemUser: { type: Object, required: true },
  messageUnreadCount: { type: Number, default: 0 },
})
const emit = defineEmits([
  'update:currentUser',
  'allot-success',
  'open-messages',
  'open-purchase',
  'open-credential-settings',
])

// 响应式数据
const showUserDropdown = ref(false)
const currentUserValue = ref(props.systemUser?.currentUser?.id || null)
const vipStatusDisplay = ref('')
const showTimeAllocationPopup = ref(false)
const allocationPauseDays = ref(1)
const allocationSubmitting = ref(false)
const allocationTimeType = ref('SUBSCRIPTION')
const allocationView = ref('allocation')
const temporaryUserId = ref('')
const showTemporaryUserPicker = ref(false)
const ipAutoRenew = ref(false)
const subscriptionAutoRenew = ref(false)
const renewalSaving = ref({ ip: false, subscription: false })
// 🔥 修复：响应式当前时间（解决倒计时不更新问题）
const now = ref(Date.now())
let countdownTimer = null

// 计算属性：获取系统用户ID
const systemUserId = computed(() => props.systemUser?.id)

// 计算属性：检查权限
const showPermissionWarning = computed(() => {
  if (isVipExpired.value) return false
  const subscribe = allocationSelectedUser.value?.subscribe
  if (!subscribe || typeof subscribe.allotSystemUserId === 'undefined') return false
  const allotSystemUserId = subscribe.allotSystemUserId
  const currentSystemUserId = systemUserId.value
  return (
    allotSystemUserId != 0 &&
    allotSystemUserId !== currentSystemUserId &&
    currentUserRemainDays.value >= 1
  )
})

// 真实原始库存（不扣减预览）
const realAvailableTimes = computed(() => {
  let nonPauseable = 0,
    pauseable = 0
  if (props.systemUser?.times && Array.isArray(props.systemUser.times)) {
    props.systemUser.times.forEach((t) => {
      if (t.timeType === 'IP') return
      if (t.pauseEnable === 0) nonPauseable += t.hours
      else if (t.pauseEnable === 1) pauseable += t.hours
    })
  }
  return {
    nonPauseable,
    pauseable,
    nonPauseableDays: Math.floor(nonPauseable / 24),
    pauseableDays: Math.floor(pauseable / 24),
  }
})
const realIpHours = computed(() => (props.systemUser?.times || [])
  .filter((time) => time.timeType === 'IP')
  .reduce((total, time) => total + (Number(time.hours) || 0), 0))
const ipInventoryDays = computed(() => Math.floor(realIpHours.value / 24))
const ipRemainingDays = computed(() => {
  const validUtil = safeParseDate(allocationSelectedUser.value?.subscribe?.ipValidUtil)
  return Math.floor(Math.max(0, validUtil - Date.now()) / 86400000)
})
const allocationInventoryDays = computed(() => {
  if (allocationTimeType.value === 'IP') return ipInventoryDays.value
  if (isVipExpired.value) {
    return autoAllocationType.value === 'pauseable'
      ? realAvailableTimes.value.pauseableDays
      : realAvailableTimes.value.nonPauseableDays
  }
  return currentSubscribeType.value === '可暂停'
    ? realAvailableTimes.value.pauseableDays
    : realAvailableTimes.value.nonPauseableDays
})
const allocationRemainingDays = computed(() =>
  allocationTimeType.value === 'IP' ? ipRemainingDays.value : currentUserRemainDays.value,
)
const canRecycleAllocation = computed(() =>
  allocationTimeType.value === 'IP'
    ? ipRemainingDays.value > 0
    : !isVipExpired.value && currentSubscribeType.value === '可暂停',
)

const defaultAllocationDays = (type) =>
  type === 'IP' ? Math.min(1, ipInventoryDays.value) : 1

// 只有没有可暂停时长且没有调整动作时才引导开卡；负数必须保留回收入口。
const shouldOpenPurchase = computed(
  () => allocationTimeType.value === 'SUBSCRIPTION' && allocationPauseDays.value === 0 && realAvailableTimes.value.pauseableDays === 0,
)

// 显示用库存（分配时实时扣减）
const availableTimes = computed(() => {
  if (allocationTimeType.value === 'IP') {
    const addHours = allocationPauseDays.value > 0 ? allocationPauseDays.value * 24 : 0
    return { ipDays: Math.floor(Math.max(0, realIpHours.value - addHours) / 24), nonPauseableDays: 0, pauseableDays: 0 }
  }
  let np = realAvailableTimes.value.nonPauseable
  let p = realAvailableTimes.value.pauseable

  const addDays = allocationPauseDays.value > 0 ? allocationPauseDays.value : 0
  const addHours = addDays * 24

  if (isVipExpired.value) {
    if (autoAllocationType.value === 'pauseable') {
      p = Math.max(0, p - addHours)
    } else {
      np = Math.max(0, np - addHours)
    }
  } else {
    if (currentSubscribeType.value === '可暂停') {
      p = Math.max(0, p - addHours)
    } else {
      np = Math.max(0, np - addHours)
    }
  }

  return {
    nonPauseable: np,
    pauseable: p,
    nonPauseableDays: Math.floor(np / 24),
    pauseableDays: Math.floor(p / 24),
  }
})

// 库存颜色
const realNonPauseableDaysClass = computed(() => {
  const show = availableTimes.value.nonPauseableDays
  const real = realAvailableTimes.value.nonPauseableDays
  if (show < real) return 'red'
  if (show > real) return 'green'
  return ''
})
const realPauseableDaysClass = computed(() => {
  const show = availableTimes.value.pauseableDays
  const real = realAvailableTimes.value.pauseableDays
  if (show < real) return 'red'
  if (show > real) return 'green'
  return ''
})

const currentSelectedUser = computed(() => {
  if (props.systemUser?.currentUser) return props.systemUser.currentUser
  if (props.systemUser?.otherUsers && currentUserValue.value) {
    return (
      props.systemUser.otherUsers.find((u) => u.id === currentUserValue.value) ||
      props.systemUser.otherUsers[0]
    )
  }
  return null
})

const otherUsers = computed(() => props.systemUser?.otherUsers || [])
const allocationSelectedUser = computed(() => {
  if (!temporaryUserId.value) return currentSelectedUser.value
  return otherUsers.value.find((user) => String(user.id) === String(temporaryUserId.value)) || currentSelectedUser.value
})

const gameLabels = Object.freeze({
  1: '秘密花园',
  2: '深海花园',
  3: '我的花园世界',
  4: '奇幻果园',
})

const USER_GROUP_ORDER_KEY = 'garden-helper-user-group-order'
const USER_ACCOUNT_ORDER_KEY = 'garden-helper-user-account-order'
const USER_HIDDEN_GROUPS_KEY = 'garden-helper-user-hidden-groups'
const readStoredJson = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null')
    return value ?? fallback
  } catch {
    return fallback
  }
}
const storedGroupOrder = ref(readStoredJson(USER_GROUP_ORDER_KEY, []))
const storedAccountOrder = ref(readStoredJson(USER_ACCOUNT_ORDER_KEY, {}))
const hiddenGameGroups = ref(new Set(readStoredJson(USER_HIDDEN_GROUPS_KEY, [])))
const draggedUser = ref(null)
const dragOverUser = ref(null)
const sortMode = ref(false)
const dragStartY = ref(0)
const dragOffsetY = ref(0)

const persistUserPreferences = () => {
  localStorage.setItem(USER_GROUP_ORDER_KEY, JSON.stringify(storedGroupOrder.value))
  localStorage.setItem(USER_ACCOUNT_ORDER_KEY, JSON.stringify(storedAccountOrder.value))
  localStorage.setItem(USER_HIDDEN_GROUPS_KEY, JSON.stringify([...hiddenGameGroups.value]))
}

const toggleSortMode = () => {
  sortMode.value = !sortMode.value
  if (!sortMode.value) endUserDrag()
}

const groupedOtherUsers = computed(() => {
  const byGame = new Map()
  otherUsers.value.forEach((user) => {
    const gameId = Number(user?.gameId) || 0
    let group = byGame.get(gameId)
    if (!group) {
      group = { gameId, label: gameLabels[gameId] || '其他游戏', users: [], hidden: hiddenGameGroups.value.has(gameId) }
      byGame.set(gameId, group)
    }
    group.users.push(user)
  })
  const knownGameIds = [...byGame.keys()]
  const canonicalGameOrder = [1, 2, 3, 4]
  const order = [...canonicalGameOrder, ...storedGroupOrder.value, ...knownGameIds]
    .map(Number)
    .filter((gameId, index, values) => knownGameIds.includes(gameId) && values.indexOf(gameId) === index)
  storedGroupOrder.value = order
  const groups = order.map((gameId) => byGame.get(gameId)).filter(Boolean)
  groups.forEach((group) => {
    const preferred = (storedAccountOrder.value[group.gameId] || []).map(String)
    const rank = new Map(preferred.map((id, index) => [id, index]))
    group.users.sort((left, right) => {
      const leftRank = rank.has(String(left.id)) ? rank.get(String(left.id)) : Number.MAX_SAFE_INTEGER
      const rightRank = rank.has(String(right.id)) ? rank.get(String(right.id)) : Number.MAX_SAFE_INTEGER
      return leftRank - rightRank
    })
  })
  return groups
})

const toggleGameGroup = (gameId) => {
  const next = new Set(hiddenGameGroups.value)
  if (next.has(gameId)) next.delete(gameId)
  else next.add(gameId)
  hiddenGameGroups.value = next
  persistUserPreferences()
}

const startUserDrag = (user, gameId, event) => {
  if (!sortMode.value) return
  draggedUser.value = { id: String(user.id), gameId }
  event.dataTransfer?.setData('text/plain', String(user.id))
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

const startUserPointerDrag = (user, gameId, event) => {
  if (!sortMode.value || event.pointerType !== 'touch') return
  event.preventDefault()
  event.stopPropagation()
  draggedUser.value = { id: String(user.id), gameId }
  dragOverUser.value = { id: String(user.id), gameId }
  dragStartY.value = event.clientY
  dragOffsetY.value = 0
  event.currentTarget?.setPointerCapture?.(event.pointerId)
}

const handleUserListPointerMove = (event) => {
  if (!sortMode.value || event.pointerType !== 'touch' || !draggedUser.value) return
  event.preventDefault()
  event.stopPropagation()
  dragOffsetY.value = event.clientY - dragStartY.value
  const gameId = draggedUser.value.gameId
  const rows = [...document.querySelectorAll('.user-item')]
    .filter((row) => Number(row.dataset.gameId) === gameId && row.dataset.userId !== draggedUser.value.id)
  if (!rows.length) return
  const target = rows.reduce((closest, row) => {
    const rect = row.getBoundingClientRect()
    const distance = event.clientY < rect.top
      ? rect.top - event.clientY
      : event.clientY > rect.bottom
        ? event.clientY - rect.bottom
        : 0
    if (!closest || distance < closest.distance) return { row, distance }
    return closest
  }, null)?.row
  const targetId = target?.dataset?.userId
  if (targetId) dragOverUser.value = { id: String(targetId), gameId }
}

const endUserPointerDrag = (event) => {
  if (event.pointerType !== 'touch' || !draggedUser.value) return
  event.preventDefault()
  event.stopPropagation()
  if (dragOverUser.value) {
    dropUser(dragOverUser.value.gameId, dragOverUser.value.id, event)
  }
  endUserDrag()
}

const dropUser = (gameId, targetId, event) => {
  event.preventDefault()
  const source = draggedUser.value
  if (!source || source.gameId !== gameId || source.id === String(targetId)) return
  const group = groupedOtherUsers.value.find((item) => item.gameId === gameId)
  if (!group) return
  const ids = group.users.map((user) => String(user.id))
  const fromIndex = ids.indexOf(source.id)
  const toIndex = ids.indexOf(String(targetId))
  if (fromIndex < 0 || toIndex < 0) return
  ids.splice(fromIndex, 1)
  ids.splice(toIndex, 0, source.id)
  storedAccountOrder.value = { ...storedAccountOrder.value, [gameId]: ids }
  persistUserPreferences()
}

const endUserDrag = () => {
  draggedUser.value = null
  dragOverUser.value = null
  dragStartY.value = 0
  dragOffsetY.value = 0
}

const isFreeRunning = computed(() => {
  const sub = allocationSelectedUser.value?.subscribe
  return sub?.usageMode === 'FREE' || sub?.timeConsumptionReason === 'GAME_FREE_POLICY'
})

const isTimeConsuming = computed(() => {
  const sub = allocationSelectedUser.value?.subscribe
  return sub?.timeConsumptionState === 'CONSUMING'
})

const isBillingTransitionPending = computed(() => {
  const sub = allocationSelectedUser.value?.subscribe
  return sub?.timeConsumptionReason === 'BILLING_TRANSITION_PENDING'
})

const isBillingFrozen = computed(() => {
  const sub = currentSelectedUser.value?.subscribe
  return (
    sub?.pauseEnable === 1 &&
    sub?.timeConsumptionState === 'FROZEN' &&
    !isFreeRunning.value &&
    !isBillingTransitionPending.value
  )
})

const isStopping = computed(() => allocationSelectedUser.value?.sessionState?.displayPhase === 'STOPPING')

const shouldRunCountdown = computed(() =>
  !isBillingFrozen.value && (isTimeConsuming.value || isStopping.value),
)

const vipStatusHint = computed(() => {
  if (isFreeRunning.value) return '免费中 · 不计时'
  if (isBillingFrozen.value) return '当前未计时'
  return ''
})

// 🔥 终极修复：剩余时间计算，彻底杜绝跳变
const vipRemainingTime = computed(() => {
  const sub = allocationSelectedUser.value?.subscribe
  if (!sub || !(Number(sub.subscribeId) > 0) || !sub.validUtil) return 0

  if (
    sub.effectiveRemainingMs !== null &&
    sub.effectiveRemainingMs !== undefined &&
    sub.timeConsumptionState !== 'CONSUMING'
  ) {
    return Math.max(0, Number(sub.effectiveRemainingMs) || 0)
  }

  const validUtilTime = safeParseDate(sub.validUtil)
  // 已暂停 → 固定服务器时间，不参与任何本地计算（绝对不跳）
  if (sub.pauseEnable === 1 && sub.pauseTime > 0) {
    const fixedTime = validUtilTime - Number(sub.pauseTime)
    return Math.max(0, fixedTime)
  }
  // 未暂停 → 正常计算，但强制兜底不出现负数
  return Math.max(0, validUtilTime - now.value)
})

// 🔥 修复：正确的VIP过期判断
const isVipExpired = computed(() => {
  const sub = allocationSelectedUser.value?.subscribe
  if (!sub || !(Number(sub.subscribeId) > 0)) return true
  if (!sub.validUtil) return false
  return vipRemainingTime.value <= 0
})

// 自动选择分配类型
const autoAllocationType = computed(() => {
  if (!isVipExpired.value) return 'nonPauseable'
  if (realAvailableTimes.value.nonPauseableDays > 0) {
    return 'nonPauseable'
  } else if (realAvailableTimes.value.pauseableDays > 0) {
    return 'pauseable'
  }
  return 'nonPauseable'
})

// 当前用户真实剩余天数
const currentUserRemainDays = computed(() => {
  if (isVipExpired.value) return 0
  return Math.max(0, Math.floor(vipRemainingTime.value / (1000 * 60 * 60 * 24)))
})

// 预览天数颜色
const timePartClass = computed(() => {
  if (isVipExpired.value) return allocationPauseDays.value > 0 ? 'green' : ''
  const real = currentUserRemainDays.value
  const preview = real + allocationPauseDays.value
  if (preview > real) return 'green'
  if (preview < real) return 'red'
  return ''
})

const showRecycleAdd = computed(() => {
  return (
    !isVipExpired.value && currentSubscribeType.value === '可暂停' && allocationPauseDays.value < 0
  )
})

const currentSubscribeType = computed(() => {
  const sub = allocationSelectedUser.value?.subscribe
  return sub?.pauseEnable === 1 ? '可暂停' : '不可暂停'
})

// + 号限制
const canIncreaseDays = computed(() => {
  if (showPermissionWarning.value) return false
  return allocationPauseDays.value + 1 <= allocationInventoryDays.value
})

// - 号限制
const canDecreaseDays = computed(() => {
  if (showPermissionWarning.value) return false
  if (allocationPauseDays.value > 0) return true
  return canRecycleAllocation.value
    && allocationRemainingDays.value + allocationPauseDays.value - 1 >= 0
})

// 确认按钮
const canConfirmAllocation = computed(() => {
  if (showPermissionWarning.value) return false
  if (allocationPauseDays.value > 0) {
    return allocationPauseDays.value <= allocationInventoryDays.value
  }
  if (allocationPauseDays.value < 0) {
    return canRecycleAllocation.value
      && allocationRemainingDays.value + allocationPauseDays.value >= 0
  }
  return false
})

// 预览时间
const previewVipTimeRemaining = computed(() => {
  if (allocationTimeType.value === 'IP') return previewIpValidUtil.value
  const sub = allocationSelectedUser.value?.subscribe
  if (!sub || !(Number(sub.subscribeId) > 0)) {
    return allocationPauseDays.value > 0
      ? `${Math.abs(allocationPauseDays.value)}天后到期`
      : '无VIP'
  }

  // ✅ 统一使用安全解析函数
  const validUtil = safeParseDate(sub.validUtil)
  const addTime = allocationPauseDays.value * 86400000

  if (!sub.validUtil) return '永久有效'
  if (validUtil === 0) return '时间异常'

  if (isVipExpired.value) {
    const d = new Date(Date.now() + Math.abs(addTime))
    return d.toLocaleDateString()
  }

  const final = Math.max(0, vipRemainingTime.value + addTime)
  if (final <= 0) return '已过期'

  const days = Math.floor(final / 86400000)
  const hours = Math.floor((final % 86400000) / 3600000)
  const mins = Math.floor((final % 3600000) / 60000)
  const secs = Math.floor((final % 60000) / 1000)

  return `${days}天${hours}小时${mins}分钟${secs}秒后到期`
})
const previewIpValidUtil = computed(() => {
  const current = safeParseDate(allocationSelectedUser.value?.subscribe?.ipValidUtil)
  const base = current && current > Date.now() ? current : Date.now()
  return new Date(base + allocationPauseDays.value * 86400000).toLocaleString()
})
const realIpDaysClass = computed(() => {
  const show = availableTimes.value.ipDays
  const real = ipInventoryDays.value
  if (show < real) return 'red'
  if (show > real) return 'green'
  return ''
})

watch(
  [allocationTimeType, ipInventoryDays],
  ([type, inventoryDays]) => {
    if (type === 'IP' && allocationPauseDays.value > inventoryDays) {
      allocationPauseDays.value = inventoryDays
    }
  },
)

// 运行状态图标映射（适配 cute-icon）
const runningStatusIconMap = {
  loading: 'loading',
  refreshNeed: 'login',
  stopped: 'pause',
  running: 'play',
  waiting: 'calendar-clock',
  unknown: 'question-o',
}
const statusVantIcons = ['question-o', 'replay']

const displayRunStatus = (status) => {
  return status
}

// 运行状态
const runningStatusDesc = computed(() => {
  const u = currentSelectedUser.value
  if (!u)
    return {
      icon: runningStatusIconMap.loading,
      text: '加载中',
      color: '#8c8c8c',
      bgColor: 'rgba(140,140,140,0.1)',
      borderColor: 'rgba(140,140,140,0.2)',
    }
  if (u.refreshNeed === 1)
    return {
      icon: runningStatusIconMap.refreshNeed,
      text: '需重新登录',
      color: '#ff4d4f',
      bgColor: 'rgba(255,77,79,0.1)',
      borderColor: 'rgba(255,77,79,0.2)',
    }
  if (u.sessionState?.displayState === 'WAITING_RELOGIN')
    return {
      icon: runningStatusIconMap.waiting,
      text: '等待中',
      color: '#ff9500',
      bgColor: 'rgba(255,149,0,0.1)',
      borderColor: 'rgba(255,149,0,0.2)',
    }
  const status = displayRunStatus(u.runStatus)
  if (status === 0)
    return {
      icon: runningStatusIconMap.stopped,
      text: '已暂停',
      color: '#8c8c8c',
      bgColor: 'rgba(140,140,140,0.1)',
      borderColor: 'rgba(140,140,140,0.2)',
    }
  if (status === 1)
    return {
      icon: runningStatusIconMap.running,
      text: '已启用',
      color: '#52c41a',
      bgColor: 'rgba(82,196,26,0.1)',
      borderColor: 'rgba(82,196,26,0.2)',
    }
  if (status === 2)
    return {
      icon: runningStatusIconMap.waiting,
      text: '启动中',
      color: '#ff9500',
      bgColor: 'rgba(255,149,0,0.1)',
      borderColor: 'rgba(255,149,0,0.2)',
    }
  if (status === 3)
    return {
      icon: runningStatusIconMap.stopped,
      text: '停止中',
      color: '#ff6767',
      bgColor: 'rgba(255,103,103,0.1)',
      borderColor: 'rgba(255,103,103,0.18)',
    }
  return {
    icon: runningStatusIconMap.unknown,
    text: '未知状态',
    color: '#8c8c8c',
    bgColor: 'rgba(140,140,140,0.1)',
    borderColor: 'rgba(140,140,140,0.2)',
  }
})

const getUserStatusText = (u) => {
  if (!u) return ''
  if (u.refreshNeed === 1) return '需登录'
  if (u.sessionState?.displayState === 'WAITING_RELOGIN') return '等待中'
  const status = displayRunStatus(u.runStatus)
  if (status === 0) return '已暂停'
  if (status === 1) return '已启用'
  if (status === 2) return '启动中'
  if (status === 3) return '停止中'
  return '未知'
}
const getUserStatusClass = (u) => {
  if (!u) return ''
  if (u.refreshNeed === 1) return 'status-need-login'
  if (u.sessionState?.displayState === 'WAITING_RELOGIN') return 'status-waiting'
  const status = displayRunStatus(u.runStatus)
  if (status === 0) return 'status-stopped'
  if (status === 1) return 'status-running'
  if (status === 2) return 'status-starting'
  if (status === 3) return 'status-stopping'
  return 'status-unknown'
}

const formatActionTime = (value) => {
  const timestamp = Number(value)
  if (!Number.isFinite(timestamp) || timestamp <= 0) return ''
  return new Date(timestamp).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

const legacyDisplayPhase = (u) => {
  if (u?.refreshNeed === 1) return 'ACTION_REQUIRED'
  if (u?.sessionState?.displayState === 'WAITING_RELOGIN') return 'WAITING'
  const status = displayRunStatus(u?.runStatus)
  if (status === 1) return 'RUNNING'
  if (status === 2) return 'STARTING'
  if (status === 3) return 'STOPPING'
  return 'PAUSED'
}

const runtimePresentation = (u) => {
  const state = u?.sessionState || {}
  const phase = state.displayPhase || legacyDisplayPhase(u)
  const reason =
    state.displayReason ||
    (state.displayState === 'WAITING_RELOGIN'
      ? 'FORCE_OUT_RELOGIN'
      : u?.refreshNeed === 1
        ? 'LOGIN_REQUIRED'
        : 'MANUAL')
  const actionTime = formatActionTime(state.nextActionAt || state.plannedAt || state.retryAt)
  const definitions = {
    RUNNING: { icon: 'play', text: '运行中', tone: 'running', detail: '小助手服务正常' },
    PAUSED: { icon: 'pause', text: '已暂停', tone: 'paused', detail: '' },
    STARTING: {
      icon: 'calendar-clock',
      text: '启动中',
      tone: 'waiting',
      detail: '等待节点确认运行',
    },
    STOPPING: { icon: 'pause', text: '停止中', tone: 'stopping', detail: '等待当前任务安全退出' },
    WAITING: { icon: 'calendar-clock', text: '等待中', tone: 'waiting', detail: '' },
    RECOVERING: { icon: 'replay', text: '恢复中', tone: 'recovering', detail: '' },
    ACTION_REQUIRED: { icon: 'login', text: '需要处理', tone: 'action', detail: '' },
  }
  const result = { ...(definitions[phase] || definitions.PAUSED) }
  if (reason === 'FORCE_OUT_RELOGIN') {
    result.text = '等待重新登录'
    result.detail = actionTime ? `${actionTime} 自动启动` : '到达计划时间后自动启动'
  } else if (reason === 'NO_ELIGIBLE_NODE') {
    result.text = '等待节点分配'
    result.detail = state.retryAt && actionTime ? `${actionTime} 自动重试` : '有可用节点后自动分配'
  } else if (reason === 'NO_AVAILABLE_IP') {
    result.text = '等待可用代理 IP'
    result.detail = state.retryAt && actionTime ? `${actionTime} 自动重试` : '代理 IP 恢复后自动启动'
  } else if (reason === 'START_RETRY') {
    result.text = '启动重试中'
    result.detail = actionTime ? `${actionTime} 再次尝试` : '系统将自动重试'
  } else if (reason === 'STOPPING_NODE') {
    result.text = '停止中'
    result.detail = '正在停止节点'
  } else if (reason === 'LEASE_RELEASING') {
    result.text = '停止中'
    result.detail = '正在释放运行占用'
  } else if (reason === 'NODE_LOST') {
    result.text = '节点恢复中'
    result.detail = '正在确认原节点状态'
  } else if (reason === 'NODE_MIGRATION') {
    result.text = '切换节点中'
    result.detail = '正在安全迁移运行环境'
  } else if (reason === 'WORKER_UPDATE') {
    result.text = '节点更新中'
    result.detail = '正在原节点更新 Worker，账号归属保持不变'
  } else if (reason === 'OUTSIDE_SCHEDULE') {
    result.text = '等待定时启动'
    result.detail = actionTime ? `${actionTime} 自动启动` : '等待下一个定时时段'
  } else if (reason === 'LOOP_RESTING') {
    result.text = '循环休息中'
    result.detail = actionTime ? `${actionTime} 再次启动` : '休息结束后自动启动'
  } else if (reason === 'LOGIN_REQUIRED') {
    result.icon = 'login'
    result.text = '需要重新登录'
    result.detail = '登录后才能继续运行'
  } else if (reason === 'CREDENTIAL_INVALID') {
    result.icon = 'login'
    result.text = '游戏密码已失效'
    result.detail = '请更新游戏账号密码后再启动'
  } else if (reason === 'SUBSCRIPTION_EXPIRED') {
    result.icon = 'vip'
    result.text = phase === 'STOPPING' ? '停止中' : '套餐已到期'
    result.detail = phase === 'STOPPING' ? '到期后正在安全停止' : '续费后可重新启用'
  }
  const tones = {
    running: ['#34a853', 'rgba(52,168,83,0.1)', 'rgba(52,168,83,0.18)'],
    paused: ['#6b7280', 'rgba(107,114,128,0.08)', 'rgba(107,114,128,0.14)'],
    waiting: ['#d97706', 'rgba(245,158,11,0.1)', 'rgba(245,158,11,0.18)'],
    stopping: ['#e05252', 'rgba(224,82,82,0.09)', 'rgba(224,82,82,0.16)'],
    recovering: ['#2878b5', 'rgba(40,120,181,0.09)', 'rgba(40,120,181,0.16)'],
    action: ['#d14343', 'rgba(209,67,67,0.09)', 'rgba(209,67,67,0.16)'],
  }
  const tone = tones[result.tone] || tones.paused
  return { ...result, color: tone[0], bgColor: tone[1], borderColor: tone[2] }
}

const projectedRunningStatusDesc = computed(() => {
  if (!currentSelectedUser.value) return { ...runningStatusDesc.value, detail: '' }
  return runtimePresentation(currentSelectedUser.value)
})

const needsCredentialUpdate = computed(() => {
  const user = currentSelectedUser.value
  const text = projectedRunningStatusDesc.value?.text
  return user?.refreshNeed === 1 || text === '游戏密码已失效' || text === '需要重新登录'
})

const openCredentialSettings = () => {
  if (!needsCredentialUpdate.value || !currentSelectedUser.value?.id) return
  emit('open-credential-settings', currentSelectedUser.value.id)
}

const getProjectedUserStatusText = (u) => (u ? runtimePresentation(u).text : getUserStatusText(u))
const getProjectedUserStatusClass = (u) => {
  if (!u?.sessionState?.displayPhase) return getUserStatusClass(u)
  return `status-${String(u.sessionState.displayPhase).toLowerCase().replace('_', '-')}`
}

// 状态图标大小（移动端适配）
const statusIconSize = computed(() => {
  // 窗口宽度 <= 575px 时缩小图标
  if (typeof window !== 'undefined' && window.innerWidth <= 575) {
    return '20'
  }
  return '28'
})

const statusIconSizeFor = (icon) => {
  if (icon !== 'replay') return statusIconSize.value
  if (typeof window !== 'undefined' && window.innerWidth <= 575) return '17'
  return '20'
}

// VIP样式
const vipStatusStyle = computed(() => {
  const sub = currentSelectedUser.value?.subscribe
  if (!sub || !(Number(sub.subscribeId) > 0)) return { color: '#8c8c8c', bgColor: 'rgba(140,140,140,0.1)' }
  if (!sub.validUtil) return { color: '#722ed1', bgColor: 'rgba(114,46,209,0.1)' }
  if (isVipExpired.value) {
    return { color: '#ff4d4f', bgColor: 'rgba(255,77,79,0.1)' }
  }
  if (isFreeRunning.value) {
    return { color: '#16865c', bgColor: 'rgba(22,134,92,0.12)' }
  }
  if (isBillingFrozen.value) {
    return { color: '#626a78', bgColor: 'rgba(98,106,120,0.1)' }
  }
  return { color: '#1890ff', bgColor: 'rgba(24,144,255,0.1)' }
})

const formatRemainingCountdown = (remain) => {
  const safeRemain = Math.max(0, Number(remain) || 0)
  const d = Math.floor(safeRemain / 86400000)
  const h = Math.floor((safeRemain % 86400000) / 3600000)
  const m = Math.floor((safeRemain % 3600000) / 60000)
  const s = Math.floor((safeRemain % 60000) / 1000)
  return `${d}天${h}小时${m}分钟${s}秒后到期`
}

// 🔥 终极修复：暂停状态固定显示，绝不跳动
const updateVipStatus = () => {
  const sub = currentSelectedUser.value?.subscribe
  if (!sub || !(Number(sub.subscribeId) > 0)) {
    vipStatusDisplay.value = '暂无VIP'
    return
  }
  // 🔥 全局强制转数字（唯一改动）
  const pauseTime = Number(sub.pauseTime) || 0

  if (!sub.validUtil) {
    vipStatusDisplay.value = '永久有效'
    return
  }

  const validUtilTime = safeParseDate(sub.validUtil)
  if (validUtilTime === 0) {
    vipStatusDisplay.value = '时间异常'
    return
  }

  if (isVipExpired.value) {
    const expiredDate = new Date(validUtilTime).toLocaleDateString()
    vipStatusDisplay.value = `${expiredDate} 已过期`
    return
  }

  // 不可暂停 VIP：固定日期
  if (sub.pauseEnable === 0) {
    if (isStopping.value) {
      vipStatusDisplay.value = formatRemainingCountdown(vipRemainingTime.value)
      return
    }
    const expiredDate = new Date(validUtilTime).toLocaleDateString()
    vipStatusDisplay.value = `${expiredDate} 到期`
    return
  }

  if (isStopping.value && pauseTime === 0) {
    vipStatusDisplay.value = formatRemainingCountdown(vipRemainingTime.value)
    return
  }

  if (isBillingTransitionPending.value) {
    vipStatusDisplay.value = '计费状态同步中 · 请稍候'
    return
  }

  if (isFreeRunning.value) {
    vipStatusDisplay.value = formatRemainingCountdown(vipRemainingTime.value)
    return
  }

  // ==============================================
  // 🔥 核心：已暂停 → 锁死服务器时间，本地不做任何倒计时
  // ==============================================
  if (sub.pauseEnable === 1 && pauseTime > 0) {
    vipStatusDisplay.value = formatRemainingCountdown(vipRemainingTime.value)
    return
  }

  // ==============================================
  // 🔥 核心：未暂停 → 正常实时倒计时
  // ==============================================
  if (sub.pauseEnable === 1 && pauseTime == 0) {
    vipStatusDisplay.value = formatRemainingCountdown(vipRemainingTime.value)
  }
}

// 🔥 终极修复：延迟启动倒计时，杜绝恢复瞬间时间跳变
const startCountdown = () => {
  stopCountdown()
  const sub = currentSelectedUser.value?.subscribe
  if (!sub) return
  // 🔥 全局强制转数字（唯一改动）
  const pauseTime = Number(sub.pauseTime) || 0

  // 只有满足条件，才延迟10ms启动（等待数据完全更新）
  if (shouldRunCountdown.value && pauseTime === 0 && !isVipExpired.value) {
    setTimeout(() => {
      now.value = Date.now() // 强制同步最新时间
      updateVipStatus()
      countdownTimer = setInterval(() => {
        now.value = Date.now()
        updateVipStatus()
      }, 1000)
    }, 10)
  }
}
const stopCountdown = () => clearInterval(countdownTimer)

// 操作方法
const increaseDays = () => {
  if (canIncreaseDays.value) allocationPauseDays.value += 1
}
const decreaseDays = () => {
  if (canDecreaseDays.value) allocationPauseDays.value -= 1
}
const closePopup = () => {
  showTimeAllocationPopup.value = false
  showTemporaryUserPicker.value = false
  temporaryUserId.value = ''
}
const temporaryAccountHeaders = () => temporaryUserId.value
  ? { 'X-Game-User-Id': String(temporaryUserId.value) }
  : {}
const syncAutoRenewSettings = (settings) => {
  if (!settings) return
  ipAutoRenew.value = Number(settings.ipAutoRenew) === 1
  subscriptionAutoRenew.value = Number(settings.subscriptionAutoRenew) === 1
}
const loadAutoRenewSettings = async () => {
  try {
    const res = await request({ url: '/subscribe/auto-renew', method: 'GET', headers: temporaryAccountHeaders() })
    if (res.code === 200) syncAutoRenewSettings(res.data)
  } catch (error) {
    showNotify({ type: 'danger', message: error.response?.data?.remark || '自动续期设置加载失败' })
  }
}
const updateAutoRenew = async (type, enabled) => {
  const value = Boolean(enabled)
  const field = type === 'IP' ? 'ipAutoRenew' : 'subscriptionAutoRenew'
  const previous = !value
  const savingKey = type === 'IP' ? 'ip' : 'subscription'
  renewalSaving.value[savingKey] = true
  try {
    const res = await request({
      url: '/subscribe/auto-renew',
      method: 'POST',
      headers: temporaryAccountHeaders(),
      data: { [field]: value ? 1 : 0 },
    })
    if (res.code !== 200) throw new Error(res.remark || '自动续期设置保存失败')
    await loadAutoRenewSettings()
    showNotify({ type: 'success', message: `${type === 'IP' ? '固定 IP' : '订阅'}自动续期已${value ? '开启' : '关闭'}` })
  } catch (error) {
    if (type === 'IP') ipAutoRenew.value = previous
    else subscriptionAutoRenew.value = previous
    showNotify({ type: 'danger', message: error.response?.data?.remark || error.message || '自动续期设置保存失败' })
  } finally {
    renewalSaving.value[savingKey] = false
  }
}
const handleTemporaryUserChange = async () => {
  allocationPauseDays.value = 1
  allocationView.value = 'allocation'
  await loadAutoRenewSettings()
}
const selectTemporaryUser = async (value) => {
  temporaryUserId.value = String(value)
  await handleTemporaryUserChange()
}
const selectAllocationType = (type) => {
  allocationView.value = 'allocation'
  if (allocationTimeType.value === type) return
  allocationTimeType.value = type
  allocationPauseDays.value = defaultAllocationDays(type)
}
const openPurchase = () => {
  closePopup()
  emit('open-purchase')
}
const toggleUserDropdown = () => {
  showUserDropdown.value = !showUserDropdown.value
}

const selectUser = (id) => {
  currentUserValue.value = id
  emit('update:currentUser', id)
  showUserDropdown.value = false
}
const closeDropdownIfClickedOutside = (e) => {
  if (!e.target.closest('.user-card') && !e.target.closest('.user-dropdown')) {
    showUserDropdown.value = false
  }
}

// 确认分配
const confirmAllocation = async () => {
  if (!canConfirmAllocation.value || allocationSubmitting.value) {
    return
  }
  allocationSubmitting.value = true
  let loadingToast = null
  try {
    const isRecycle = allocationPauseDays.value < 0
    const days = Math.abs(allocationPauseDays.value)
    const hours = days * 24

    const pauseEnable = allocationTimeType.value === 'IP' ? 0 : isVipExpired.value
      ? autoAllocationType.value === 'pauseable'
        ? 1
        : 0
      : currentSubscribeType.value === '可暂停'
        ? 1
        : 0
    loadingToast = showLoadingToast({
      message: '分配中...',
      teleport: 'body', // 核心：挂载到body，层级最高
      forbidClick: true, // 禁止点击背景
    })
    const res = await request({
      url: '/subscribe/allot',
      method: 'POST',
      headers: temporaryAccountHeaders(),
      data: {
        hours: isRecycle ? -hours : hours,
        pauseEnable: pauseEnable,
        timeType: allocationTimeType.value,
      },
    })

    if (res.code == 200) {
      emit('allot-success')
      showNotify({
        type: 'success',
        message: '分配时间成功！',
        duration: 2000,
      })
      closePopup()
      allocationPauseDays.value = 0
    } else {
      showNotify({ type: 'danger', message: res.remark || '分配时间失败！' })
    }
  } catch (error) {
    const message = error.response?.data?.remark || error.message || '分配时间失败！'
    showNotify({ type: 'danger', message })
  } finally {
    loadingToast?.close()
    allocationSubmitting.value = false
  }
}

// 监听
watch(
  () => props.systemUser?.currentUser?.id,
  (id) => {
    currentUserValue.value = id
  },
  { immediate: true },
)

watch(
  () => currentSelectedUser.value?.subscribe,
  (sub) => {
    // 🔥 强制重置：清空定时器 + 同步时间
    stopCountdown()
    now.value = Date.now()
    updateVipStatus()

    if (!sub) return
    syncAutoRenewSettings(sub)
    // 🔥 全局强制转数字（唯一改动）
    const pauseTime = Number(sub.pauseTime) || 0
    // 符合条件才启动倒计时
    if (pauseTime === 0 && shouldRunCountdown.value && !isVipExpired.value) {
      startCountdown()
    }

    if (!showTimeAllocationPopup.value) {
      allocationPauseDays.value = 0
    }
  },
  { deep: true, immediate: true },
)

onMounted(async () => {
  document.addEventListener('click', closeDropdownIfClickedOutside)
  await nextTick()
  updateVipStatus()
  startCountdown()
})

onUnmounted(() => {
  document.removeEventListener('click', closeDropdownIfClickedOutside)
  clearInterval(countdownTimer)
  temporaryUserId.value = ''
})

// 供父组件调用的公开方法：打开时长分配弹窗
const openAllocationPopup = () => {
  allocationView.value = 'allocation'
  allocationTimeType.value = 'SUBSCRIPTION'
  allocationPauseDays.value = defaultAllocationDays('SUBSCRIPTION')
  temporaryUserId.value = String(currentSelectedUser.value?.id || '')
  showTimeAllocationPopup.value = true
  loadAutoRenewSettings()
}

const openIpAllocationPopup = () => {
  openAllocationPopup()
  allocationTimeType.value = 'IP'
  allocationPauseDays.value = defaultAllocationDays('IP')
}

defineExpose({
  openAllocationPopup,
  openIpAllocationPopup,
})
</script>

<style scoped>
/* 🔥 白色磨砂容器，与背景区分 */
.status-section {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-radius: 16px;
  padding: 10px 12px;
  margin-bottom: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.5);
}

/* 🔥 超窄版顶部标题（移动端极致省空间） */
.top-title-bar {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
  text-align: center;
  background: transparent;
  border-bottom: none;
  margin: 0 0 6px 0;
}

.message-center-button {
  position: absolute;
  top: 50%;
  right: 0;
  display: inline-flex;
  width: 34px;
  height: 34px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 11px;
  color: #2a3554;
  background: transparent;
  cursor: pointer;
  transform: translateY(-50%);
  transition:
    background-color 140ms ease,
    transform 100ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.message-center-button:active {
  background: rgba(118, 118, 128, 0.1);
  transform: translateY(-50%) scale(0.94);
}

.message-unread-badge {
  position: absolute;
  top: 1px;
  right: 0;
  display: inline-flex;
  min-width: 16px;
  height: 16px;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  border: 2px solid rgba(255, 255, 255, 0.95);
  border-radius: 999px;
  color: #fff;
  background: #ff3b30;
  box-sizing: border-box;
  font-size: 9px;
  font-weight: 700;
  line-height: 1;
}

.app-title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  color: #2a3554;
  letter-spacing: 0.6px;
}

.version-number {
  font-size: 11px;
  color: #8c93a5;
  font-weight: 500;
  align-self: flex-end;
  padding-bottom: 1px;
}

.status-grid {
  display: grid;
  gap: 6px;
}
.status-grid:not(.has-user-card) {
  grid-template-columns: repeat(2, 1fr);
}
.status-grid.has-user-card {
  grid-template-columns: repeat(2, 1fr);
}
.status-card {
  max-height: 56px;
  padding: 10px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}
.status-card:active {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
}
.status-text {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
}
.vip-status-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.vip-status-text,
.vip-status-hint {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.vip-status-hint {
  color: currentColor;
  font-size: 10px;
  font-weight: 400;
  line-height: 1.2;
  opacity: 0.68;
}
.runtime-status-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.runtime-state-icon {
  flex: 0 0 auto;
}

.runtime-status-detail {
  max-width: 100%;
  overflow: hidden;
  color: currentColor;
  font-size: 10px;
  line-height: 1.25;
  opacity: 0.72;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-card {
  position: relative;
  --user-switch-surface:
    linear-gradient(135deg, rgba(255, 255, 255, 0.92), rgba(255, 250, 252, 0.88)),
    rgba(255, 255, 255, 0.9);
  --user-switch-border: rgba(255, 255, 255, 0.72);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  border-color: rgba(24, 144, 255, 0.15);
  transition:
    border-radius 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    border-color 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    background 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.user-card.is-open {
  z-index: 10010;
  background: var(--user-switch-surface);
  border-color: var(--user-switch-border);
  border-radius: 14px 14px 6px 6px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.78);
}
.username-text {
  color: #ff6767;
  font-weight: 600;
}
.user-selector {
  flex: 1;
  margin-left: 4px;
  position: relative;
  /* ✅ 新增：允许子元素溢出显示 */
  overflow: visible !important;
}
.selected-user {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  cursor: pointer;
  padding: 4px 0;
}
.user-name {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100px;
  flex: 1;
}
.dropdown-arrow {
  margin-left: 8px;
  transition: transform 0.3s;
}
.user-dropdown {
  position: absolute;
  top: calc(100% - 1px);
  left: -1px;
  right: -1px;
  z-index: 10020;
  padding: 6px;
  border-radius: 0 0 16px 16px;
  background: var(--user-switch-surface);
  border: 1px solid var(--user-switch-border);
  border-top: 0;
  box-shadow:
    0 22px 36px -10px rgba(98, 70, 82, 0.22),
    0 12px 18px -12px rgba(236, 72, 153, 0.12),
    inset 0 -1px 0 rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(14px) saturate(1.14);
  -webkit-backdrop-filter: blur(14px) saturate(1.14);
  overflow: hidden;
  transform: translateZ(0);
  pointer-events: auto;
}

.user-dropdown::before {
  content: '';
  position: absolute;
  top: 0;
  left: 10px;
  right: 10px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.32), transparent);
  pointer-events: none;
}

.user-list {
  max-height: 260px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  border-radius: 12px;
}
.user-list-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 30px;
  padding: 2px 10px 3px;
}
.user-sort-toggle {
  display: inline-flex;
  align-items: center;
  width: 24px;
  height: 24px;
  justify-content: center;
  padding: 0;
  color: #4b5563;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  position: relative;
  z-index: 2;
  pointer-events: auto;
}
.user-sort-toggle :deep(> div) {
  width: 14px !important;
  height: 14px !important;
}
.user-sort-toggle :deep(svg) {
  width: 14px !important;
  height: 14px !important;
}
.user-sort-toggle:hover {
  color: #1f2937;
  background: transparent;
}
.user-sort-toggle.active {
  color: #1677ff;
  background: transparent;
}
.user-game-divider {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 26px;
  padding: 6px 10px 3px;
  color: #8c8c93;
  font-size: 11px;
  font-weight: 600;
}
.user-game-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(142, 142, 147, 0.2);
}
.user-game-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 22px;
  padding: 0;
  color: #8c8c93;
  border: 0;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  line-height: 1;
  transform: translateY(-1px);
}
.user-game-toggle:hover {
  background: rgba(142, 142, 147, 0.12);
}
.user-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 48px;
  padding: 9px 10px;
  border-radius: 11px;
  cursor: pointer;
  transition:
    background 0.18s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  border-bottom: 1px solid rgba(60, 60, 67, 0.07);
  -webkit-tap-highlight-color: transparent;
}
.user-item[draggable='true'] {
  cursor: grab;
  touch-action: none;
  position: relative;
  transition:
    transform 0.18s ease,
    background 0.18s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
.user-item[draggable='true']:active {
  cursor: grabbing;
}
.user-item.dragging {
  z-index: 2;
  transform: translate3d(0, calc(var(--drag-offset-y, 0px) - 2px), 0) scale(1.025);
  transition: none !important;
  background: rgba(255, 255, 255, 0.96);
  border: 1px dashed rgba(255, 103, 103, 0.72);
  box-shadow: 0 9px 18px rgba(98, 70, 82, 0.2);
}
.user-item.drag-over:not(.dragging) {
  transform: translateY(4px);
  box-shadow: inset 0 2px 0 rgba(255, 103, 103, 0.62);
}
.user-item:last-child {
  border-bottom: none;
}
.user-item:hover {
  background: rgba(255, 247, 250, 0.72);
}
.user-item.selected {
  background: rgba(255, 103, 103, 0.1);
  box-shadow: inset 0 0 0 1px rgba(255, 103, 103, 0.12);
}
.user-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
  gap: 0;
}
.user-openid {
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.user-status {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: 10px;
  flex: 0 0 auto;
}
.user-status-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0;
  min-width: 0;
}
.user-status-badge {
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  padding: 3px 7px;
  border-radius: 999px;
  white-space: nowrap;
}
.user-status-badge.status-running {
  background: rgba(52, 199, 89, 0.1);
  color: #248a3d;
  border: 1px solid rgba(52, 199, 89, 0.18);
}

.user-status-badge.status-waiting {
  background: rgba(250, 173, 20, 0.12);
  color: #b7791f;
  border: 1px solid rgba(250, 173, 20, 0.18);
}
.user-status-badge.status-starting {
  background: rgba(250, 173, 20, 0.12);
  color: #b7791f;
  border: 1px solid rgba(250, 173, 20, 0.18);
}
.user-status-badge.status-stopping {
  background: rgba(255, 103, 103, 0.1);
  color: #d14343;
  border: 1px solid rgba(255, 103, 103, 0.18);
}
.user-status-badge.status-stopped,
.user-status-badge.status-paused {
  background: rgba(142, 142, 147, 0.1);
  color: #6b6b70;
  border: 1px solid rgba(142, 142, 147, 0.14);
}
.user-status-badge.status-need-login,
.user-status-badge.status-action-required {
  background: rgba(255, 103, 103, 0.1);
  color: #d14343;
  border: 1px solid rgba(255, 103, 103, 0.18);
}
.user-status-badge.status-recovering {
  background: rgba(40, 120, 181, 0.1);
  color: #2878b5;
  border: 1px solid rgba(40, 120, 181, 0.17);
}
.user-status-badge.status-unknown {
  background: rgba(142, 142, 147, 0.08);
  color: #8c8c8c;
  border: 1px solid rgba(142, 142, 147, 0.12);
}
.user-selected-check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(255, 103, 103, 0.1);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.dropdown-enter-active,
.dropdown-leave-active {
  transition:
    opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  transform-origin: top center;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.985);
}

/* ============================================================
   ⬆️ iOS 17 底部 Sheet — 纯色大标题 + 胶囊标签 + 轻拟态
   ============================================================ */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  justify-content: center;
  align-items: flex-end;
  z-index: var(--overlay-sheet);
  padding: 0;
  margin: 0;
  animation: overlayIn 0.25s ease;
}

@keyframes overlayIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.modal-content {
  background: #f2f2f6;
  border-radius: 28px 28px 0 0;
  width: 100%;
  max-height: 78vh;
  overflow-y: auto;
  position: relative;
  animation: sheetUp 0.45s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes sheetUp {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}

/* 把手 */
.modal-handle {
  width: 36px;
  height: 5px;
  background: #c7c7cc;
  border-radius: 2.5px;
  margin: 10px auto 6px;
}

/* 大标题区 */
.modal-title-block {
  position: relative;
  padding: 4px 20px 0;
}
.modal-title-copy { min-width: 0; }
.modal-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.allocation-account-trigger {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 150px;
  padding: 3px 5px;
  border: 0;
  background: transparent;
  color: #6b6b70;
  font-size: 12px;
  outline: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.modal-subtitle {
  font-size: 11px;
  font-weight: 500;
  color: #8e8e93;
  margin: 0 0 1px;
  letter-spacing: 0.3px;
  text-transform: uppercase;
}
.modal-title {
  font-size: 22px;
  font-weight: 700;
  color: #1d1d1f;
  margin: 0;
  letter-spacing: -0.3px;
}

.modal-body {
  padding: 12px 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.allocation-mode-tabs {
  position: absolute;
  right: 20px;
  bottom: -14px;
  z-index: 2;
  box-sizing: border-box;
  width: auto;
  flex: 0 1 auto;
  margin: 0;
  padding: 0;
  gap: 3px;
  border: 0;
  border-radius: 0;
  background: transparent;
}
.allocation-mode-tabs .apple-segment-btn {
  flex: 0 0 auto;
  min-height: 32px;
  padding: 0 11px;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-bottom: 0;
  border-radius: 8px 8px 0 0;
  color: #6b6b70;
  font-size: 12px;
  white-space: nowrap;
}
.allocation-mode-tabs .apple-segment-btn.active {
  position: relative;
  z-index: 1;
  background: #fff;
  color: #1d1d1f;
  border-color: rgba(60, 60, 67, 0.12);
  border-bottom-color: #fff;
  box-shadow: none;
}
.allocation-mode-tabs .apple-segment-btn:first-child {
  border-right: 0;
  border-top-right-radius: 0;
}
.allocation-mode-tabs .apple-segment-btn:not(:first-child) {
  border-left: 0;
  border-top-left-radius: 0;
}
.allocation-mode-tabs .apple-segment-btn:not(:last-child) { border-right: 0; border-top-right-radius: 0; }
.allocation-mode-tabs .apple-segment-btn:last-child { border-top-left-radius: 0; }
.allocation-mode-tabs .apple-segment-btn.active::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: #fff;
  content: '';
}
.allocation-content-panel {
  display: flex;
  box-sizing: border-box;
  min-height: 330px;
  border: 1px solid rgba(60, 60, 67, 0.12);
  border-radius: 14px;
  border-top-right-radius: 0;
  background: #fff;
  box-shadow: 0 2px 8px rgba(60, 60, 67, 0.04);
}
.allocation-mode-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 0 14px 12px;
}
.allocation-top-spacer { min-height: 24px; }
.allocation-mode-content .modal-alert { margin: 0; }
.auto-renew-row { min-height: 52px; padding: 8px 0; }
.auto-renew-row::after { display: none; }
.renewal-settings-content { display: flex; flex-direction: column; gap: 14px; box-sizing: border-box; width: 100%; min-width: 0; padding: 14px; }
.renewal-intro { display: flex; align-items: center; gap: 12px; padding: 2px 4px 4px; }
.renewal-intro-icon { display: grid; place-items: center; width: 38px; height: 38px; flex: 0 0 auto; border-radius: 12px; background: rgba(0, 122, 255, 0.1); color: #007aff; font-size: 23px; line-height: 1; }
.renewal-intro strong { display: block; color: #1d1d1f; font-size: 15px; font-weight: 600; }
.renewal-intro p { margin: 3px 0 0; color: #8e8e93; font-size: 12px; line-height: 1.4; }
.renewal-settings-group { overflow: hidden; }
.renewal-setting-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 66px; padding: 11px 14px; }
.renewal-setting-row + .renewal-setting-row { border-top: 1px solid rgba(60, 60, 67, 0.1); }
.renewal-setting-row > div { min-width: 0; }
.renewal-setting-row strong, .renewal-setting-row span { display: block; }
.renewal-setting-row strong { color: #1d1d1f; font-size: 14px; font-weight: 500; }
.renewal-setting-row span { margin-top: 3px; color: #8e8e93; font-size: 12px; line-height: 1.35; }
.renewal-note { margin: -4px 4px 0; color: #8e8e93; font-size: 11px; line-height: 1.4; }

/* 警告 */
.modal-alert {
  font-size: 13px;
  color: #d97706;
  background: #fffbeb;
  padding: 10px 16px;
  border-radius: 12px;
  border: 1px solid #fde68a;
  text-align: center;
}

/* 胶囊库存条 */
.stock-row {
  display: flex;
  gap: 8px;
}
.stock-pill {
  flex: 1;
  background: #f7f7fa;
  border-radius: 10px;
  padding: 9px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.stock-pill-primary { background: rgba(0, 122, 255, 0.08); }
.stock-date { color: #1d1d1f; font-size: 13px; font-weight: 600; text-align: center; line-height: 1.25; }
.stock-label {
  font-size: 11px;
  font-weight: 500;
  color: #8e8e93;
}
.stock-value {
  font-size: 20px;
  font-weight: 700;
  color: #1d1d1f;
  letter-spacing: -0.5px;
  line-height: 1.1;
}
.stock-value.red {
  color: #ff3b30;
}
.stock-value.green {
  color: #34c759;
}
.stock-unit {
  font-size: 10px;
  color: #8e8e93;
  font-weight: 500;
}

/* 调整区 */
.adjust-block {
  background: #f7f7fa;
  border-radius: 10px;
  padding: 9px 12px;
}
.adjust-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #8e8e93;
  margin-bottom: 6px;
}
.adjust-to {
  font-size: 11px;
  font-weight: 600;
  color: #007aff;
  text-align: right;
  max-width: 55%;
  line-height: 1.2;
}
.adjust-to.red {
  color: #ff3b30;
}
.adjust-to.green {
  color: #34c759;
}

.adjust-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.adjust-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: none;
  background: #f0f0f5;
  color: #007aff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background 0.15s,
    transform 0.12s;
  -webkit-tap-highlight-color: transparent;
}
.adjust-btn svg {
  width: 16px;
  height: 16px;
}
.adjust-btn:active:not(:disabled) {
  background: #e0e0e8;
  transform: scale(0.92);
}
.adjust-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}
.adjust-display {
  display: flex;
  align-items: baseline;
  gap: 2px;
  min-width: 48px;
  justify-content: center;
}
.adjust-number {
  font-size: 22px;
  font-weight: 700;
  color: #1d1d1f;
  letter-spacing: -0.5px;
  line-height: 1;
}
.adjust-unit {
  font-size: 12px;
  color: #8e8e93;
  font-weight: 500;
}

/* 主按钮 */
.modal-primary {
  width: 100%;
  height: 40px;
  border: none;
  border-radius: 12px;
  background: #007aff;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.12s,
    opacity 0.2s;
  -webkit-tap-highlight-color: transparent;
}
.modal-primary:active:not(:disabled) {
  transform: scale(0.97);
}
.modal-primary:disabled {
  background: #e0e0e0;
  color: #fff;
  cursor: not-allowed;
  transform: none;
}
.allocation-empty-hint {
  margin: 10px 4px 2px;
  color: #8c8c8c;
  font-size: 12px;
  line-height: 1.45;
  text-align: center;
}

/* 取消 */
.modal-dismiss {
  width: 100%;
  height: 40px;
  border: none;
  border-radius: 12px;
  background: transparent;
  color: #007aff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s;
  -webkit-tap-highlight-color: transparent;
}
.modal-dismiss:active {
  opacity: 0.5;
}

@media (prefers-color-scheme: dark) {
  .modal-content {
    background: #1c1c1e;
  }
  .modal-title {
    color: #f2f2f7;
  }
  .stock-pill {
    background: #2c2c2e;
  }
  .stock-value {
    color: #f2f2f7;
  }
  .adjust-block {
    background: #2c2c2e;
  }
  .adjust-number {
    color: #f2f2f7;
  }
  .adjust-btn {
    background: #3a3a3c;
    color: #0a84ff;
  }
  .adjust-btn:active:not(:disabled) {
    background: #48484a;
  }
  .modal-primary {
    background: #0a84ff;
  }
  .modal-primary:disabled {
    background: #48484a;
    color: #8e8e93;
  }
  .modal-dismiss {
    color: #0a84ff;
  }
  .modal-alert {
    background: #2c2c1e;
    border-color: #5c4c1e;
    color: #fbbf24;
  }
}

/* 响应式 */
@media (max-width: 575px) {
  .status-grid {
    grid-template-columns: 1fr;
  }
  .mobile-full-width {
    grid-column: 1/-1;
  }
  .modal-content {
    border-radius: 28px 28px 0 0;
  }
  .modal-title-block { padding-inline: 16px; }
  .allocation-mode-tabs { right: 16px; }
  .allocation-mode-tabs .apple-segment-btn { padding-inline: 8px; font-size: 11px; }
  .renewal-setting-row { min-height: 62px; padding-inline: 12px; }
}
@media (min-width: 768px) {
  .user-info {
    flex-direction: column;
  }
  .status-grid:not(.has-user-card) {
    grid-template-columns: repeat(3, 1fr);
  }
  .status-grid.has-user-card {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 575px) {
  .vip-status-text {
    font-size: 12px; /* 移动端缩小字体 */
    white-space: nowrap; /* 强制不换行 */
    overflow: hidden; /* 隐藏溢出文字 */
    text-overflow: ellipsis; /* 溢出显示省略号，更美观 */
  }

  /* 极小屏进一步紧凑化状态卡片和时间分配弹窗 */
  .status-card :deep(.cute-icon),
  .status-card :deep(svg),
  .status-card :deep(img) {
    width: 20px;
    height: 20px;
  }
  .status-card {
    min-height: 48px;
    padding: 8px 10px;
    gap: 8px;
    border-radius: 12px;
  }
  .status-text {
    font-size: 11px;
  }
  .status-grid {
    gap: 5px;
  }
  .top-title-bar {
    margin: 0 0 4px 0;
    gap: 3px;
  }
  .app-title {
    font-size: 15px;
  }
  .version-number {
    font-size: 10px;
  }
  .username-text {
    font-size: 12px;
  }
  .selected-user .user-name {
    font-size: 12px;
    max-width: 80px;
  }
  .user-dropdown {
    top: calc(100% - 1px);
    left: -1px;
    right: -1px;
    padding: 0 10px 10px;
    border-radius: 0 0 14px 14px;
  }
  .user-item {
    min-height: 46px;
    padding: 8px 9px;
    gap: 8px;
  }
  .user-status {
    margin-left: 6px;
    gap: 5px;
  }
  .user-status-badge {
    padding: 3px 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .message-center-button {
    transition-duration: 0.01ms;
  }
}
</style>

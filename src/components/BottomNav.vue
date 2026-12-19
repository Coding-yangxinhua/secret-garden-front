<template>
  <Teleport to="body">
    <div class="bottom-nav">
      <div class="nav-container">
        <!-- 保存配置 -->
        <div class="nav-item save-nav-item" @click="emit('saveConfig')">
          <div class="save-icon-wrap">
            <cute-icon name="save"></cute-icon>
            <button
              v-if="configChanges.length"
              type="button"
              class="config-change-badge"
              :aria-label="`查看 ${configChanges.length} 项未保存配置`"
              @click.stop="showConfigChanges = true"
            >
              {{ configChanges.length > 99 ? '99+' : configChanges.length }}
            </button>
          </div>
          <span>保存配置</span>
        </div>

        <!-- 日志 -->
        <div class="nav-item" @click="emit('toLog')">
          <cute-icon name="log" />
          <span>日志</span>
        </div>

        <!-- 占位 -->
        <div class="nav-item">
          <span></span>
        </div>

        <!-- 中心大按钮 -->
        <div
          class="nav-center-item"
          :class="{ disabled: actionPending }"
          @click="handleTriggerRobot"
        >
          <van-loading
            v-if="showActionLoading"
            class="nav-action-state-icon"
            type="spinner"
            size="18"
            :color="actionColor"
          />
          <app-icon
            v-else-if="actionIcon === 'warning-o'"
            class="nav-action-state-icon"
            :name="actionIcon"
            :color="actionColor"
            size="24"
          />
          <cute-icon v-else :name="actionIcon" :color="actionColor" size="24" />
          <span>{{ actionLabel }}</span>
        </div>

        <div
          class="nav-mode-tether"
          :class="{
            active: isBatchOperate,
            dragging: actionDragging,
            armed: actionPullArmed,
            disabled: actionPending,
          }"
          :style="actionDragStyle"
        >
          <div class="nav-mode-tether-arm">
            <span class="nav-mode-tether-line" aria-hidden="true"></span>
            <button
              type="button"
              class="nav-mode-pull-ring"
              :aria-label="
                isBatchOperate
                  ? '当前为批量操作，移动端按住圆环向右上拉，电脑双击圆环切换为单个账号'
                  : '当前为单个操作，移动端按住圆环向右上拉，电脑双击圆环切换为批量账号'
              "
              @click.stop="handleModeClick"
              @dblclick.stop="handleModeDoubleClick"
              @pointerdown="onActionPointerDown"
              @pointermove="onActionPointerMove"
              @pointerup="onActionPointerUp"
              @pointercancel="onActionPointerCancel"
              @lostpointercapture="onActionPointerLostCapture"
            >
              <span class="nav-mode-pull-ring-shape" aria-hidden="true"></span>
            </button>
          </div>
        </div>

        <!-- 更多 -->
        <div class="nav-item" data-guide="more-entry" @click.stop="showMoreMenu = !showMoreMenu">
          <cute-icon name="more" />
          <span>更多</span>
        </div>

        <!-- 用户 -->
        <div class="nav-item user-nav-item" data-guide="login-entry" @click="handleUserAction">
          <cute-icon :name="systemUser ? 'user' : 'login'" />
          <span class="user-status-text">{{ systemUser ? '个人中心' : '登录' }}</span>
        </div>
      </div>

      <!-- 🍎 更多菜单 – iOS 17 Sheet -->
      <ModernSheet v-model="showMoreMenu" title="更多功能">
        <div class="more-sheet-content">
          <section class="more-menu-section" aria-labelledby="more-account-title">
            <h3 id="more-account-title" class="more-menu-section-title">账号与授权</h3>
            <div class="more-menu-items">
              <div class="more-menu-item" @click="openAccountModal">
                <div class="more-menu-item-icon">
                  <cute-icon name="user-link" size="20" />
                </div>
                <span class="more-menu-item-text">账号绑定</span>
              </div>
              <div v-if="showTimeTransfer" class="more-menu-item" @click="openTimeTransfer">
                <div class="more-menu-item-icon">
                  <cute-icon name="clock-three" size="20" />
                </div>
                <span class="more-menu-item-text">时长转移</span>
              </div>
              <div v-if="showTradeAuthorizationEntry" class="more-menu-item" @click="openTradeAuthorization">
                <div class="more-menu-item-icon">
                  <cute-icon name="refer" size="20" />
                </div>
                <span class="more-menu-item-text">交易授权</span>
              </div>
            </div>
          </section>

          <section class="more-menu-section" aria-labelledby="more-benefit-title">
            <h3 id="more-benefit-title" class="more-menu-section-title">权益与福利</h3>
            <div class="more-menu-items">
              <div class="more-menu-item" @click="openGroupBindPanel">
                <div class="more-menu-item-icon">
                  <cute-icon name="vip" size="20" />
                </div>
                <span class="more-menu-item-text">开卡购买</span>
                <span v-if="groupBindUnreadBadge" class="menu-badge-sheet">{{
                  groupBindUnreadBadge
                }}</span>
              </div>
              <div class="more-menu-item" @click="openExchangeModal">
                <div class="more-menu-item-icon">
                  <cute-icon name="gift-voucher" size="20" />
                </div>
                <span class="more-menu-item-text">兑换码兑换</span>
              </div>
              <div class="more-menu-item" @click="openInvitationPanel">
                <div class="more-menu-item-icon">
                  <cute-icon name="users" size="20" />
                </div>
                <span class="more-menu-item-text">邀请有礼</span>
              </div>
              <div class="more-menu-item" @click="openActivityPanel">
                <div class="more-menu-item-icon">
                  <cute-icon name="gift" size="20" />
                </div>
                <span class="more-menu-item-text">活动</span>
              </div>
            </div>
          </section>

          <section class="more-menu-section" aria-labelledby="more-help-title">
            <h3 id="more-help-title" class="more-menu-section-title">帮助</h3>
            <div class="more-menu-items">
              <div class="more-menu-item" @click="openFeedback">
                <div class="more-menu-item-icon">
                  <cute-icon name="notes" size="20" />
                </div>
                <span class="more-menu-item-text">问题反馈</span>
              </div>
            </div>
          </section>
        </div>

        <div class="modern-sheet-safe-bottom"></div>
      </ModernSheet>

      <ModernSheet v-model="showConfigChanges" title="未保存的配置">
        <div class="config-change-sheet" data-sheet-scroll>
          <div class="config-change-summary" role="status">
            <span class="config-change-summary-count">{{ configChanges.length }}</span>
            <div>
              <strong>项配置等待保存</strong>
              <span>确认后将同步到当前游戏账号</span>
            </div>
          </div>
          <ConfigChangeDetails :changes="configChanges" :game-id="gameId" :friends="friends" />
        </div>
        <div class="config-change-actions">
          <button type="button" class="config-change-save" @click="saveFromChangeSheet">
            保存 {{ configChanges.length }} 项修改
          </button>
        </div>
        <div class="modern-sheet-safe-bottom"></div>
      </ModernSheet>

      <!-- 🍎 兑换码兑换 Sheet -->
      <ExchangeSheet
        ref="exchangeSheetRef"
        :default-open-id="exchangeDefaultOpenId"
        @exchange-success="handleExchangeSuccess"
      />

      <!-- 🍎 账号绑定 Sheet -->
      <AccountBindSheet ref="accountBindSheetRef" @account-updated="handleAccountUpdated" />
      <AccountBindSheet v-if="showTimeTransfer" transfer-only ref="timeTransferSheetRef" @account-updated="handleAccountUpdated" />

      <TradeAuthorizationSheet v-if="showTradeAuthorizationEntry" v-model="showTradeAuthorization" />

      <ModernSheet v-model="showInvitationPanel" title="邀请有礼">
        <InvitationPanel />
        <div class="modern-sheet-safe-bottom"></div>
      </ModernSheet>

      <van-popup
        v-model:show="showActivityPanel"
        :teleport="'body'"
        :z-index="OVERLAY_LAYER.POPUP"
        :position="isMobile ? 'bottom' : 'right'"
        :style="
          isMobile
            ? { height: '60%', borderRadius: '20px 20px 0 0' }
            : { width: '420px', height: '100%' }
        "
        round
        closeable
        @close="showActivityPanel = false"
      >
        <div class="activity-panel-wrapper">
          <div class="panel-header">
            <h4>🎁活动</h4>
          </div>
          <ExtraRewardPanel @go-purchase="goToPurchaseFromActivity" />
        </div>
      </van-popup>

      <!-- 🍎 开卡购买 – ModernSheet（iOS 17 风格） -->
      <ModernSheet v-model="showGroupBindPanel" title="开卡购买">
        <div class="group-bind-sheet-content">
          <GroupBindCard
            :default-open-id="exchangeDefaultOpenId"
            @go-exchange="onGroupBindGoExchange"
            @exchange-success="handleExchangeSuccess"
          />
        </div>
        <div class="modern-sheet-safe-bottom"></div>
      </ModernSheet>

      <!-- 🍎 个人中心 – 内嵌编辑功能的子组件 -->
      <UserProfileSheet v-model="showUserMenu" @logout="logout" />
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed, nextTick, onUnmounted } from 'vue'
import { showNotify } from 'vant'
import { OVERLAY_LAYER } from '@/utils/overlayLayers'
import { entryProfile } from '@/config/entryContext'
import router from '@/router'
import { storeToRefs } from 'pinia'
import { useUserStore } from '@/stores/user'
import CuteIcon from './CuteIcon.vue'
import ModernSheet from './ModernSheet.vue'
import UserProfileSheet from './UserProfileSheet.vue'
import AccountBindSheet from './AccountBindSheet.vue'
import ExchangeSheet from './ExchangeSheet.vue'
import ExtraRewardPanel from './ExtraRewardPanel.vue'
import InvitationPanel from './InvitationPanel.vue'
import GroupBindCard from './GroupBindCard.vue'
import TradeAuthorizationSheet from './TradeAuthorizationSheet.vue'
import ConfigChangeDetails from './ConfigChangeDetails.vue'

const userStore = useUserStore()
const systemUser = storeToRefs(userStore).userInfo
const showTimeTransfer = computed(() => !entryProfile.value.hiddenMenuItems.includes('timeTransfer'))
const showTradeAuthorizationEntry = computed(
  () => !entryProfile.value.hiddenMenuItems.includes('tradeAuthorization'),
)

// 子组件 ref
const exchangeSheetRef = ref(null)
const accountBindSheetRef = ref(null)
const timeTransferSheetRef = ref(null)
const showTradeAuthorization = ref(false)
const showConfigChanges = ref(false)

const openTradeAuthorization = () => {
  showMoreMenu.value = false
  showTradeAuthorization.value = true
}

const openTimeTransfer = () => {
  showMoreMenu.value = false
  timeTransferSheetRef.value?.openTransferView()
}

const handleAccountUpdated = (event) => {
  emit('account-updated', event)
}

const handleExchangeSuccess = (event) => {
  emit('account-data-updated', event)
}

// 原有 props 和 emits
const props = defineProps({
  runningStatus: { type: Number, default: 0 },
  sessionState: { type: Object, default: null },
  exchangeDefaultOpenId: { type: String, default: '' },
  configChanges: { type: Array, default: () => [] },
  gameId: { type: [String, Number], default: '' },
  friends: { type: Array, default: () => [] },
})
const emit = defineEmits([
  'saveConfig',
  'toLog',
  'triggerRobot',
  'logout',
  'account-updated',
  'account-data-updated',
])
const saveFromChangeSheet = () => {
  showConfigChanges.value = false
  emit('saveConfig')
}

watch(
  () => props.configChanges.length,
  (count) => {
    if (!count) showConfigChanges.value = false
  },
)
const isBatchOperate = ref(localStorage.getItem('robot_batch_operate') === 'true')
watch(isBatchOperate, (val) => localStorage.setItem('robot_batch_operate', val))
const actionDragging = ref(false)
const actionDragOffset = ref(0)
const actionPullArmed = ref(false)
const suppressNextActionClick = ref(false)
const actionPointer = {
  id: null,
  startX: 0,
  startY: 0,
  moved: false,
  lastDistance: 0,
  lastTime: 0,
  velocity: 0,
}
let pullAnimationFrame = 0
let pullAnimationToken = 0

const actionDragStyle = computed(() => {
  if (!actionDragging.value && actionDragOffset.value === 0) return undefined
  return { '--pull-distance': `${actionDragOffset.value}px` }
})

const resetActionPointer = () => {
  actionPointer.id = null
  actionPointer.startX = 0
  actionPointer.startY = 0
  actionPointer.moved = false
  actionPointer.lastDistance = 0
  actionPointer.lastTime = 0
  actionPointer.velocity = 0
  actionDragging.value = false
  actionPullArmed.value = false
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const cancelPullAnimation = () => {
  pullAnimationToken += 1
  if (pullAnimationFrame) cancelAnimationFrame(pullAnimationFrame)
  pullAnimationFrame = 0
}

const springPullToRest = (initialVelocity = 0) => {
  cancelPullAnimation()
  if (prefersReducedMotion()) {
    actionDragOffset.value = 0
    return
  }
  const token = ++pullAnimationToken
  let position = actionDragOffset.value
  let velocity = Math.max(-180, Math.min(initialVelocity, 420))
  let previousTime = performance.now()
  const stiffness = 360
  const damping = 30

  const tick = (now) => {
    if (token !== pullAnimationToken) return
    const deltaTime = Math.min((now - previousTime) / 1000, 0.032)
    previousTime = now
    const acceleration = -stiffness * position - damping * velocity
    velocity += acceleration * deltaTime
    position += velocity * deltaTime
    if (position < 0) position = 0
    actionDragOffset.value = position

    if ((position < 0.12 && Math.abs(velocity) < 2) || position === 0) {
      actionDragOffset.value = 0
      pullAnimationFrame = 0
      return
    }
    pullAnimationFrame = requestAnimationFrame(tick)
  }
  pullAnimationFrame = requestAnimationFrame(tick)
}

onUnmounted(cancelPullAnimation)

const toggleBatchMode = () => {
  if (actionPending.value) return
  isBatchOperate.value = !isBatchOperate.value
  showNotify({
    type: 'primary',
    message: isBatchOperate.value ? '已切换为批量操作' : '已切换为单个账号操作',
    duration: 1400,
  })
}

const onActionPointerDown = (event) => {
  if (actionPending.value || event.isPrimary === false) return
  if (event.pointerType === 'mouse' && event.button !== 0) return
  cancelPullAnimation()
  actionPointer.id = event.pointerId
  actionPointer.startX = event.clientX
  actionPointer.startY = event.clientY
  actionPointer.moved = false
  actionPointer.lastDistance = 0
  actionPointer.lastTime = performance.now()
  actionPointer.velocity = 0
  event.currentTarget?.setPointerCapture?.(event.pointerId)
}

const onActionPointerMove = (event) => {
  if (actionPointer.id !== event.pointerId) return
  const deltaX = event.clientX - actionPointer.startX
  const deltaY = event.clientY - actionPointer.startY
  const outwardDistance = deltaX * 0.766 - deltaY * 0.643
  if (!actionPointer.moved && Math.abs(outwardDistance) < 8) return
  actionPointer.moved = true
  actionDragging.value = true
  const positiveDistance = Math.max(outwardDistance, 0)
  const resistedDistance =
    positiveDistance <= 26 ? positiveDistance : 26 + (positiveDistance - 26) * 0.34
  actionDragOffset.value = Math.min(resistedDistance, 44)
  actionPullArmed.value = positiveDistance >= 26
  const now = performance.now()
  const elapsed = now - actionPointer.lastTime
  if (elapsed >= 12) {
    const instantVelocity = ((resistedDistance - actionPointer.lastDistance) / elapsed) * 1000
    actionPointer.velocity = actionPointer.velocity * 0.65 + instantVelocity * 0.35
    actionPointer.lastDistance = resistedDistance
    actionPointer.lastTime = now
  }
  if (outwardDistance > 0) event.preventDefault()
}

const onActionPointerUp = (event) => {
  if (actionPointer.id !== event.pointerId) return
  const deltaX = event.clientX - actionPointer.startX
  const deltaY = event.clientY - actionPointer.startY
  const outwardDistance = deltaX * 0.766 - deltaY * 0.643
  const shouldToggle = actionPointer.moved && outwardDistance >= 26
  if (actionPointer.moved) suppressNextActionClick.value = true
  const releaseVelocity = actionPointer.velocity
  const target = event.currentTarget
  resetActionPointer()
  target?.releasePointerCapture?.(event.pointerId)
  if (shouldToggle) toggleBatchMode()
  springPullToRest(releaseVelocity)
}

const onActionPointerCancel = (event) => {
  if (actionPointer.id !== event.pointerId) return
  if (actionPointer.moved) suppressNextActionClick.value = true
  const releaseVelocity = actionPointer.velocity
  const target = event.currentTarget
  resetActionPointer()
  target?.releasePointerCapture?.(event.pointerId)
  springPullToRest(releaseVelocity)
}

const onActionPointerLostCapture = (event) => {
  if (actionPointer.id !== event.pointerId) return
  const shouldToggle = actionPointer.moved && actionPullArmed.value
  const releaseVelocity = actionPointer.velocity
  if (actionPointer.moved) suppressNextActionClick.value = true
  if (shouldToggle) toggleBatchMode()
  resetActionPointer()
  springPullToRest(releaseVelocity)
}

const handleModeClick = (event) => {
  if (suppressNextActionClick.value) {
    suppressNextActionClick.value = false
    return
  }
  // 鼠标单击不切换，键盘 Enter/Space 触发的 click(detail=0)保留可访问性。
  if (event?.detail !== 0) return
  toggleBatchMode()
}

const handleModeDoubleClick = () => {
  toggleBatchMode()
}

const displayRunningStatus = computed(() => {
  if (props.runningStatus === 2) return 1
  return props.runningStatus
})
const sessionAction = computed(() => {
  if (props.sessionState?.displayReason === 'CREDENTIAL_INVALID') {
    return 'UPDATE_CREDENTIALS'
  }
  if (isBatchOperate.value || !props.sessionState?.displayPhase) {
    if (displayRunningStatus.value === -1 || displayRunningStatus.value === 3) return 'DISABLED'
    return displayRunningStatus.value === 0 ? 'START' : 'STOP'
  }

  const { desiredState, displayPhase, canStart, canStop } = props.sessionState
  if (displayPhase === 'STOPPING' || displayPhase === 'ACTION_REQUIRED') return 'DISABLED'
  if (desiredState === 'RUN') return canStop ? 'STOP' : 'DISABLED'
  return canStart ? 'START' : 'DISABLED'
})
const actionPending = computed(() => sessionAction.value === 'DISABLED')
const showActionLoading = computed(
  () => props.sessionState?.displayPhase === 'STOPPING' || displayRunningStatus.value === 3,
)
const actionIcon = computed(() => {
  if (sessionAction.value === 'UPDATE_CREDENTIALS') return 'login'
  if (sessionAction.value === 'START') return 'play'
  if (sessionAction.value === 'DISABLED') return 'warning-o'
  return 'pause'
})
const actionColor = computed(() => {
  if (sessionAction.value === 'UPDATE_CREDENTIALS') return 'var(--theme-action-text)'
  if (sessionAction.value === 'START') return '#52c41a'
  if (props.sessionState?.displayPhase === 'STOPPING' || displayRunningStatus.value === 3)
    return '#e05252'
  if (sessionAction.value === 'DISABLED') return '#d9d9d9'
  return 'var(--theme-action-text)'
})
const actionLabel = computed(() => {
  if (sessionAction.value === 'UPDATE_CREDENTIALS') return '更新游戏密码'
  if (isBatchOperate.value) {
    if (displayRunningStatus.value === -1) return '未就绪'
    if (displayRunningStatus.value === 3) return '停止中'
    return sessionAction.value === 'START' ? '一键启动' : '一键停止'
  }
  if (props.sessionState?.displayPhase === 'STOPPING') return '停止中'
  if (props.sessionState?.displayPhase === 'ACTION_REQUIRED') return '暂不可用'
  if (sessionAction.value === 'DISABLED') return '未就绪'
  if (sessionAction.value === 'START') {
    return props.sessionState?.displayPhase === 'WAITING' ? '立即启动' : '启用'
  }
  if (
    props.sessionState?.displayPhase === 'WAITING' &&
    ['NO_ELIGIBLE_NODE', 'FORCE_OUT_RELOGIN'].includes(props.sessionState?.displayReason)
  ) {
    return '取消等待'
  }
  return '停止'
})

// 在其他状态声明后添加
const showActivityPanel = ref(false)
const showInvitationPanel = ref(false)

const openInvitationPanel = () => {
  if (!systemUser.value) {
    router.push({ name: 'login' })
    return
  }
  showMoreMenu.value = false
  nextTick(() => {
    showInvitationPanel.value = true
  })
}

const openActivityPanel = () => {
  if (!systemUser.value) {
    router.push({ name: 'login' })
    return
  }
  showMoreMenu.value = false
  nextTick(() => {
    showActivityPanel.value = true
  })
}

// 开卡购买
const showGroupBindPanel = ref(false)

// 未绑定时显示角标"1"，已绑定后不显示
const groupBindUnreadBadge = computed(() => {
  if (!systemUser.value) return ''
  return systemUser.value.groupName ? '' : '1'
})

const openGroupBindPanel = () => {
  if (!systemUser.value) {
    router.push({ name: 'login' })
    return
  }
  showMoreMenu.value = false
  showGroupBindPanel.value = true
}

const goToPurchaseFromActivity = () => {
  showActivityPanel.value = false
  nextTick(() => openGroupBindPanel())
}

// 从开卡购买面板跳转到兑换
const onGroupBindGoExchange = () => {
  showGroupBindPanel.value = false
  exchangeSheetRef.value?.openSheet()
}

// 批量操作
const handleTriggerRobot = () => {
  if (props.sessionState?.displayReason === 'CREDENTIAL_INVALID') {
    openAccountBindSheet()
    showNotify({ type: 'warning', message: '请先更新游戏账号密码' })
    return
  }
  if (actionPending.value) return
  const desiredState = sessionAction.value === 'START' ? 'RUN' : 'STOP'
  emit('triggerRobot', isBatchOperate.value, desiredState)
}

// 弹窗状态
const showMoreMenu = ref(false)
const showUserMenu = ref(false)

const handleUserAction = () => {
  systemUser.value ? (showUserMenu.value = true) : router.push({ name: 'login' })
}

// ==================== 退出登录 ====================
const logout = async () => {
  showUserMenu.value = false
  emit('logout')
  showNotify({ type: 'success', message: '已成功退出登录', duration: 2000 })
}

const openExchangeModal = () => {
  showMoreMenu.value = false
  exchangeSheetRef.value?.openSheet()
}
const openAccountModal = () => {
  showMoreMenu.value = false
  openAccountBindSheet()
}

const isMobile = computed(() => window.innerWidth < 768)

const openFeedback = () => {
  if (!systemUser.value) {
    router.push({ name: 'login' })
    return
  }
  showMoreMenu.value = false
  router.push({ name: 'feedback' })
}

const openAccountBindSheet = (gameUserId = null) => {
  if (!systemUser.value) {
    router.push({ name: 'login' })
    return
  }
  accountBindSheetRef.value?.openSheet(gameUserId)
}

defineExpose({
  showMoreMenu,
  showUserMenu,
  openActivityPanel,
  openAccountBindSheet,
  openExchangeModal,
  openGroupBindPanel,
})
</script>

<style scoped>
/* ========== 原有样式 ========== */
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1002;
  display: flex;
  flex-direction: column;
  align-items: center;
  isolation: isolate;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  pointer-events: none;
}
.nav-container {
  display: flex;
  justify-content: space-around;
  align-items: center;
  width: 100%;
  max-width: 780px;
  margin: 0 auto;
  padding: 8px 0 4px;
  background: rgba(255, 255, 255, 0.65);
  backdrop-filter: blur(30px) saturate(1.4);
  -webkit-backdrop-filter: blur(30px) saturate(1.4);
  border-radius: 20px 20px 0 0;
  box-shadow: 0 -2px 20px rgba(0, 0, 0, 0.08);
  position: relative;
  pointer-events: auto;
}
.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  flex: 1;
  max-width: 70px;
}
.nav-item:hover {
  background-color: #f5f7fa;
}
.save-icon-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
}
.config-change-badge {
  position: absolute;
  top: -8px;
  right: -13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border: 2px solid rgba(255, 255, 255, 0.96);
  border-radius: 9px;
  background: #ff3b30;
  color: #fff;
  font:
    700 10px/1 system-ui,
    sans-serif;
  cursor: pointer;
  box-sizing: border-box;
}
.config-change-sheet {
  --config-audit-accent: var(--theme-primary);
  max-height: min(58vh, 540px);
  padding: 2px 16px 18px;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
.config-change-summary {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 0 2px 18px;
  color: #1c1c1e;
}
.config-change-summary-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(var(--theme-primary-rgb), 0.11);
  color: var(--theme-action-text);
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.config-change-summary div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.config-change-summary strong {
  font-size: 14px;
  font-weight: 650;
  line-height: 1.3;
}
.config-change-summary div span {
  color: rgba(60, 60, 67, 0.58);
  font-size: 12px;
  line-height: 1.35;
}
.config-change-actions {
  position: relative;
  padding: 8px 16px 4px;
  background: rgba(250, 249, 251, 0.78);
  backdrop-filter: blur(24px) saturate(1.5);
  -webkit-backdrop-filter: blur(24px) saturate(1.5);
}
.config-change-actions::before {
  content: '';
  position: absolute;
  top: -12px;
  right: 0;
  left: 0;
  height: 12px;
  background: linear-gradient(to bottom, transparent, rgba(250, 249, 251, 0.72));
  pointer-events: none;
}
.config-change-save {
  width: 100%;
  min-height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: 10px;
  background: var(--theme-button-background);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 3px 9px rgba(214, 73, 83, 0.16);
  color: var(--theme-button-text);
  font:
    600 14px/1 system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  letter-spacing: 0;
  cursor: pointer;
  transition:
    transform 0.16s cubic-bezier(0.2, 0, 0, 1),
    filter 0.16s ease,
    box-shadow 0.16s ease;
  -webkit-tap-highlight-color: transparent;
}
.config-change-save:active {
  transform: scale(0.98);
  filter: brightness(0.94);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 1px 5px rgba(214, 73, 83, 0.14);
}
@media (prefers-reduced-motion: reduce) {
  .config-change-save {
    transition: filter 0.12s ease;
  }
  .config-change-save:active {
    transform: none;
  }
}
@media (prefers-reduced-transparency: reduce) {
  .config-change-actions {
    background: #faf9fb;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}
.nav-center-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 68px;
  height: 64px;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(30px) saturate(1.4);
  -webkit-backdrop-filter: blur(30px) saturate(1.4);
  border-radius: 50%;
  box-shadow:
    0 4px 16px rgba(0, 0, 0, 0.1),
    0 0 0 4px rgba(255, 255, 255, 0.45);
  cursor: pointer;
  position: absolute;
  top: -28px;
  left: 50%;
  transform: translateX(-50%);
  transition: all 0.2s ease;
  z-index: 1001;
  touch-action: none;
  user-select: none;
}
.nav-center-item:hover {
  transform: translateX(-50%) scale(1.05);
  box-shadow:
    0 6px 16px rgba(0, 0, 0, 0.2),
    0 0 0 4px #fff;
}
.nav-center-item span {
  margin-top: 2px;
  font-size: 11px;
  font-weight: 500;
}
.nav-action-state-icon {
  flex: 0 0 auto;
}
.nav-item span {
  margin-top: 3px;
  font-size: 11px;
  font-weight: 500;
}
.nav-center-item.disabled {
  cursor: not-allowed;
  pointer-events: none;
}
.nav-mode-tether {
  --pull-distance: 0px;
  position: absolute;
  top: -20px;
  left: calc(50% + 23px);
  z-index: 1002;
  width: calc(22px + var(--pull-distance));
  height: 1px;
  pointer-events: none;
}
.nav-mode-tether-arm {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 1px;
  transform: rotate(-40deg);
  transform-origin: left center;
}
.nav-mode-tether-line {
  position: absolute;
  inset: 0;
  height: 1px;
  border-radius: 999px;
  background: rgba(184, 143, 163, 0.55);
  box-shadow: 0 0.5px 0 rgba(255, 255, 255, 0.65);
  transition: background-color 160ms ease;
}
.nav-mode-pull-ring {
  position: absolute;
  top: 50%;
  right: 0;
  z-index: 1003;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  transform: translate(50%, -50%) rotate(40deg);
  cursor: pointer;
  pointer-events: auto;
  touch-action: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.nav-mode-pull-ring-shape {
  width: 17px;
  height: 17px;
  box-sizing: border-box;
  border: 1.25px solid var(--theme-primary);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.72);
  box-shadow:
    0 2px 7px rgba(138, 92, 115, 0.15),
    inset 0 0 0 2px rgba(255, 255, 255, 0.48);
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    box-shadow 160ms ease,
    transform 180ms cubic-bezier(0.2, 0, 0, 1);
}
.nav-mode-tether.active .nav-mode-tether-line {
  background: rgba(200, 95, 123, 0.72);
}
.nav-mode-tether.active .nav-mode-pull-ring-shape {
  border-color: var(--theme-primary);
  background: rgba(255, 245, 248, 0.86);
  box-shadow:
    0 2px 8px rgba(200, 95, 123, 0.2),
    inset 0 0 0 3px rgba(200, 95, 123, 0.13);
}
.nav-mode-tether.dragging .nav-mode-pull-ring-shape {
  transform: scale(1.06);
}
.nav-mode-tether.armed .nav-mode-tether-line {
  background: rgba(200, 95, 123, 0.82);
}
.nav-mode-tether.armed .nav-mode-pull-ring-shape {
  border-color: var(--theme-primary);
  background: rgba(255, 245, 248, 0.94);
  box-shadow:
    0 3px 10px rgba(200, 95, 123, 0.24),
    inset 0 0 0 3px rgba(200, 95, 123, 0.16);
  transform: scale(1.12);
}
.nav-mode-tether.disabled .nav-mode-pull-ring {
  opacity: 0.45;
  pointer-events: none;
}
.user-nav-item {
  position: relative;
}
.user-status-text {
  display: block;
  font-size: 11px;
  font-weight: 500;
}

/* 菜单内角标 - 适配 Sheet 风格 */
.menu-badge-sheet {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  background: #ff3b30;
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  border-radius: 9px;
  line-height: 1;
  box-sizing: border-box;
}

/* ============================================================
   🍎 更多 Sheet – iOS 17 风格菜单
   ============================================================ */

.more-sheet-content {
  padding: 0 16px 8px;
}

.more-menu-section + .more-menu-section {
  margin-top: 12px;
}

.more-menu-section-title {
  margin: 0 12px 5px;
  color: rgba(60, 60, 67, 0.52);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.2px;
}

.more-menu-items {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.more-menu-item {
  display: flex;
  align-items: center;
  padding: 12px 12px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.15s cubic-bezier(0.25, 0.1, 0.25, 1);
  color: #1d1d1f;
  gap: 12px;
  -webkit-tap-highlight-color: transparent;
}

.more-menu-item:active {
  background: rgba(142, 142, 147, 0.12);
  transform: scale(0.98);
}

.more-menu-item-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  color: var(--theme-link);
}

.more-menu-item-text {
  font-size: 15px;
  font-weight: 400;
  color: #1d1d1f;
  letter-spacing: 0.1px;
  flex: 1;
}

.more-sheet-divider {
  height: 0.5px;
  background: rgba(60, 60, 67, 0.08);
  margin: 6px 12px;
}

.more-menu-checkbox-item {
  cursor: pointer;
}

.more-menu-checkbox-item:active {
  background: rgba(142, 142, 147, 0.12) !important;
  transform: scale(0.98) !important;
}

/* 勾选图标 - 未选中 */
.more-checkbox-icon {
  color: #c7c7cc !important;
  transition: color 0.2s ease;
}

.more-checkbox-icon.checked {
  color: var(--theme-link) !important;
}

@media (prefers-reduced-motion: reduce) {
  .nav-center-item,
  .nav-mode-tether-line,
  .nav-mode-pull-ring-shape {
    transition: none;
  }
}

/* 安全区 */
.activity-panel-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f8f9fb;
}
.activity-panel-wrapper .panel-header {
  padding: 16px;
  background: #fff;
  border-bottom: 1px solid #eee;
}
.activity-panel-wrapper .panel-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

/* 开卡购买 Sheet 内容 */
.group-bind-sheet-content {
  padding: 0 16px 8px;
}

/* 移动端极致紧凑适配 */
@media (max-width: 767px) {
  .nav-container {
    padding: 6px 0 3px;
  }
  .nav-item {
    max-width: 60px;
  }
  .nav-center-item {
    width: 72px;
    height: 68px;
    top: -30px;
    box-shadow:
      0 4px 10px rgba(0, 0, 0, 0.12),
      0 0 0 3px rgba(255, 255, 255, 0.5);
  }
  .nav-center-item :deep(.cute-icon),
  .nav-center-item svg,
  .nav-center-item img {
    width: 24px;
    height: 24px;
  }
  .nav-center-item span {
    font-size: 11px;
    margin-top: 2px;
  }
  .nav-item span {
    font-size: 10px;
    margin-top: 2px;
  }
  .nav-item :deep(.cute-icon),
  .nav-item svg,
  .nav-item img {
    width: 20px;
    height: 20px;
  }
  .user-status-text {
    font-size: 10px;
  }
}
</style>

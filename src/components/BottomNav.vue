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
        <cute-icon
          :name="actionIcon"
          :color="actionColor"
          size="24"
        />
        <span>{{ actionLabel }}</span>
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
          <div class="more-menu-item" @click="openTradeAuthorization">
            <div class="more-menu-item-icon">
              <van-icon name="exchange" size="20" />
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

        <!-- 分割线 -->
        <div class="more-sheet-divider"></div>

        <!-- 批量操作 -->
        <div
          class="more-menu-item more-menu-checkbox-item"
          @click="isBatchOperate = !isBatchOperate"
        >
          <div class="more-menu-item-icon more-checkbox-icon" :class="{ checked: isBatchOperate }">
            <van-icon :name="isBatchOperate ? 'success' : 'circle'" size="20" />
          </div>
          <span class="more-menu-item-text">批量操作</span>
        </div>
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
        <ConfigChangeDetails :changes="configChanges" :game-id="gameId" />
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

    <TradeAuthorizationSheet v-model="showTradeAuthorization" />

    <ModernSheet v-model="showInvitationPanel" title="邀请有礼">
      <InvitationPanel />
      <div class="modern-sheet-safe-bottom"></div>
    </ModernSheet>

    <van-popup
      v-model:show="showActivityPanel"
      :teleport="'body'"
      :z-index="5000"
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
        <ExtraRewardPanel />
      </div>
    </van-popup>

    <!-- 🍎 开卡购买 – ModernSheet（iOS 17 风格） -->
    <ModernSheet v-model="showGroupBindPanel" title="开卡购买">
      <div class="group-bind-sheet-content">
        <GroupBindCard @go-exchange="onGroupBindGoExchange" />
      </div>
      <div class="modern-sheet-safe-bottom"></div>
    </ModernSheet>

    <!-- 🍎 个人中心 – 内嵌编辑功能的子组件 -->
    <UserProfileSheet v-model="showUserMenu" @logout="logout" />
  </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed, nextTick } from 'vue'
import { showNotify } from 'vant'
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

// 子组件 ref
const exchangeSheetRef = ref(null)
const accountBindSheetRef = ref(null)
const showTradeAuthorization = ref(false)
const showConfigChanges = ref(false)

const openTradeAuthorization = () => {
  showMoreMenu.value = false
  showTradeAuthorization.value = true
}

const handleAccountUpdated = () => {
  // 账号列表更新后触发父级刷新（无需额外操作）
}

const handleExchangeSuccess = () => {
  emit('saveConfig')
}

// 原有 props 和 emits
const props = defineProps({
  runningStatus: { type: Number, default: 0 },
  sessionState: { type: Object, default: null },
  exchangeDefaultOpenId: { type: String, default: '' },
  configChanges: { type: Array, default: () => [] },
  gameId: { type: [String, Number], default: '' },
})
const emit = defineEmits(['saveConfig', 'toLog', 'triggerRobot', 'logout'])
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
const actionIcon = computed(() => {
  if (sessionAction.value === 'UPDATE_CREDENTIALS') return 'login'
  if (sessionAction.value === 'START') return 'play'
  if (props.sessionState?.displayPhase === 'STOPPING' || displayRunningStatus.value === 3) return 'grid'
  if (sessionAction.value === 'DISABLED') return 'replay'
  return 'pause'
})
const actionColor = computed(() => {
  if (sessionAction.value === 'UPDATE_CREDENTIALS') return '#ff6767'
  if (sessionAction.value === 'START') return '#52c41a'
  if (props.sessionState?.displayPhase === 'STOPPING' || displayRunningStatus.value === 3) return '#ff9500'
  if (sessionAction.value === 'DISABLED') return '#d9d9d9'
  return '#ff6767'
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

const openAccountBindSheet = () => {
  if (!systemUser.value) {
    router.push({ name: 'login' })
    return
  }
  accountBindSheetRef.value?.openSheet()
}

defineExpose({
  showMoreMenu,
  showUserMenu,
  openActivityPanel,
  openAccountBindSheet,
  openExchangeModal,
})
</script>

<style scoped>
/* ========== 原有样式 ========== */
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1000;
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
  font: 700 10px/1 system-ui, sans-serif;
  cursor: pointer;
  box-sizing: border-box;
}
.config-change-sheet {
  --config-audit-accent: #ff6767;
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
  background: rgba(255, 103, 103, 0.11);
  color: #f4515e;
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
  background: #ff6767;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 3px 9px rgba(214, 73, 83, 0.16);
  color: #fff;
  font: 600 14px/1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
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
  .config-change-save { transition: filter 0.12s ease; }
  .config-change-save:active { transform: none; }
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
.nav-item span {
  margin-top: 3px;
  font-size: 11px;
  font-weight: 500;
}
.nav-center-item.disabled {
  cursor: not-allowed;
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
  color: #007aff;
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
  color: #007aff !important;
}

/* 安全区 */
.modern-sheet-safe-bottom {
  height: env(safe-area-inset-bottom, 12px);
}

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

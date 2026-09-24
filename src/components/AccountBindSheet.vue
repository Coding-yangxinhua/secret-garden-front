<template>
  <!-- 🍎 账号绑定 – iOS 20 原生 Settings 风格 Sheet -->
  <ModernSheet v-model="showSheet" title="账号绑定">
    <!-- ====== 主视图：账号列表 ====== -->
    <template v-if="currentView === 'main'">
      <div class="abs-content">
        <!-- 已绑定列表 -->
        <div class="abs-section" v-if="boundAccounts.length > 0">
          <div class="abs-section-header">
            <span class="abs-section-label">已绑定</span>
            <button class="abs-text-btn" @click="showAccountsList = !showAccountsList">
              {{ showAccountsList ? '收起' : '展开全部' }}
            </button>
          </div>

          <div class="abs-group" :class="{ expanded: showAccountsList }">
            <div class="abs-list" v-show="showAccountsList">
              <div
                class="abs-row"
                v-for="(account, index) in boundAccounts"
                :key="account.id || index"
                @click="editAccount(index)"
              >
                <div class="abs-row-icon">
                  <app-icon name="apps-o" size="18" color="#ff6767" />
                </div>
                <div class="abs-row-body">
                  <span class="abs-row-title">{{ account.nickName || account.userName }}</span>
                  <span class="abs-row-label">登录账号 {{ account.userName }} · {{ gameName(account.gameId) }}</span>
                </div>
                <div class="abs-row-accessory">
                  <app-icon name="arrow" size="14" color="#c7c7cc" />
                </div>
              </div>
            </div>

            <!-- 折叠摘要 -->
            <div class="abs-summary" v-if="!showAccountsList">
              <app-icon name="checkmark-circle" size="16" color="#ff6767" />
              <span>已绑定 {{ boundAccounts.length }} 个账号</span>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div class="abs-empty" v-else>
          <div class="abs-empty-icon">
            <app-icon name="user-o" size="28" color="#ff6767" />
          </div>
          <p class="abs-empty-title">暂无绑定账号</p>
          <p class="abs-empty-desc">点击下方按钮添加游戏账号</p>
        </div>

        <!-- 添加按钮 -->
        <button class="abs-btn abs-btn-primary" @click="switchToBindForm">
          <app-icon name="plus" size="16" />
          添加新账号
        </button>
      </div>
    </template>

    <!-- ====== 表单视图：绑定/编辑 ====== -->
    <template v-else-if="currentView === 'bindForm'">
      <div class="abs-content">
        <!-- 表单分组 (iOS Settings 白底圆角列表) -->
        <div class="abs-group">
          <button class="abs-row abs-choice-row" type="button" @click="showGamePicker = true">
            <span class="abs-row-label-fixed">游戏</span>
            <span class="abs-choice-value">{{ selectedGameName }}</span>
            <app-icon name="arrow" size="14" color="#c7c7cc" />
          </button>
          <template v-if="!isSecretGardenSelected">
          <div class="abs-divider"></div>
          <div class="abs-row">
            <span class="abs-row-label-fixed">账号</span>
            <van-field
              v-model="form.userName"
              placeholder="请输入游戏账号"
              class="abs-field"
              clearable
              :border="false"
            />
          </div>
          <div class="abs-divider"></div>
          <div class="abs-row">
            <span class="abs-row-label-fixed">密码</span>
            <van-field
              v-model="form.password"
              type="password"
              placeholder="请输入游戏密码"
              class="abs-field"
              clearable
              :border="false"
            />
          </div>
          </template>
        </div>

        <div v-if="isSecretGardenSelected && (editingIndex === null || qrSessionId || qrStatus)" class="abs-qr-card">
          <p class="abs-qr-title">微信授权</p>
          <p v-if="qrStatus !== 'QR_READY'" class="abs-qr-status">{{ qrStatus || '需要微信扫码授权' }}</p>
          <div v-if="qrStatus === 'QR_READY' && qrImageUrl" class="abs-qr-frame">
            <img :src="qrImageUrl" alt="秘密花园微信小程序授权二维码" class="abs-qr-image" />
          </div>
          <p v-if="qrStatus === 'QR_READY' && qrImageUrl" class="abs-qr-instruction">扫码授权微信小程序</p>
          <p v-if="qrStatus && qrStatus !== 'QR_READY'" class="abs-empty-desc">{{ qrStatusText }}</p>
          <p v-if="qrExpiresAt" class="abs-qr-expiry">二维码有效期至 {{ qrExpiresAt }}</p>
          <button v-if="!qrSessionId" class="abs-btn abs-btn-primary" :disabled="qrLoading" @click="startQrBinding">
            {{ qrLoading ? '正在准备…' : '扫码授权' }}
          </button>
        </div>

        <!-- 秘密花园编辑：一个主操作，解绑降级为文字操作 -->
        <div v-if="editingIndex !== null && isSecretGardenSelected" class="abs-secret-editor-actions">
          <button class="abs-btn abs-btn-primary" :disabled="refreshing || isSecretGardenOperationActive" @click="refreshCurrentAccount">
            <span v-if="refreshing || isSecretGardenOperationActive" class="abs-spinner abs-spinner-pink"></span>
            <span v-else>刷新登录</span>
          </button>
          <button class="abs-text-action abs-danger-action" @click="unbindCurrentAccount">解绑账号</button>
        </div>

        <!-- 其他游戏编辑：刷新 / 解绑 -->
        <div class="abs-sub-actions" v-else-if="editingIndex !== null">
          <button class="abs-btn abs-btn-outline" :disabled="refreshing" @click="refreshCurrentAccount">
            <span v-if="refreshing" class="abs-spinner abs-spinner-pink"></span>
            <span v-else>刷新账号</span>
          </button>
          <button class="abs-btn abs-btn-danger" @click="unbindCurrentAccount">解绑账号</button>
        </div>

        <!-- 主操作按钮 -->
        <button
          class="abs-btn abs-btn-primary"
          v-if="!isSecretGardenSelected"
          :disabled="!canBind || isBinding"
          @click="handleBind"
        >
          <span v-if="isBinding" class="abs-spinner"></span>
          <span v-else>{{ editingIndex !== null ? '保存修改' : '立即绑定' }}</span>
        </button>
        <button v-if="!isSecretGardenSelected" class="abs-btn abs-btn-ghost" @click="switchToMainView">取消</button>
        <button v-else-if="editingIndex === null" class="abs-text-action" @click="switchToMainView">返回账号列表</button>
      </div>
    </template>

    <div class="modern-sheet-safe-bottom"></div>
  </ModernSheet>

  <SingleSelectSheet
    v-model="showGamePicker"
    title="选择游戏"
    :options="gameOptions"
    :current-value="form.gameId"
    @update:current-value="selectGame"
  />
</template>

<script setup>
import { ref, computed, reactive, watch } from 'vue'
import { showToast, showConfirmDialog, showDialog } from 'vant'
import ModernSheet from './ModernSheet.vue'
import SingleSelectSheet from './SingleSelectSheet.vue'
import request from '@/utils/request'
import { unbindGameAccount } from '@/utils/accountUnbind'
import { OVERLAY_LAYER } from '@/utils/overlayLayers'
import { gameOptions as getGameOptions, gameLabel } from '@/config/gameCatalog'

const emit = defineEmits(['account-updated'])

// ---- 控制 ----
const showSheet = ref(false)
const currentView = ref('main') // 'main' | 'bindForm'
const showAccountsList = ref(true)

// ---- 状态 ----
const isBinding = ref(false)
const refreshing = ref(false)
const editingIndex = ref(null)
const boundAccounts = ref([])
const showGamePicker = ref(false)
const qrSessionId = ref('')
const qrImageUrl = ref('')
const qrExpiresAt = ref('')
const qrStatus = ref('')
const qrStatusMessage = ref('')
const qrLoading = ref(false)
let qrTimer = null

const gameOptions = getGameOptions((game) => [1, 2, 4].includes(game.id))

const showSheetToast = (message) => {
  showToast({
    message,
    zIndex: OVERLAY_LAYER.FEEDBACK,
  })
}

const showSheetDialog = (message, title = '操作失败') => {
  return showDialog({
    title,
    message,
    zIndex: OVERLAY_LAYER.DIALOG,
  })
}

const form = reactive({
  id: null,
  userName: '',
  password: '',
  gameId: 2,
})

const selectedGameName = computed(
  () => gameOptions.find((game) => game.value === Number(form.gameId))?.text || '请选择游戏',
)
const isSecretGardenSelected = computed(() => Number(form.gameId) === 1)
const activeSecretGardenStatuses = [
  'STARTING', 'CHECKING_COOKIE', 'QR_READY', 'AUTHORIZED', 'PREPARING_PROFILE',
  'STOPPING_APPLET', 'WAITING_APPLET_EXIT', 'STARTING_APPLET', 'WAITING_GAME_INIT',
  'WAITING_GAME_TOKEN', 'LAUNCHING_APPLET', 'WAITING_TOKEN', 'TOKEN_READY',
]
const isSecretGardenOperationActive = computed(() =>
  isSecretGardenSelected.value && !!qrSessionId.value && activeSecretGardenStatuses.includes(qrStatus.value),
)
const qrStatusText = computed(() => qrStatusMessage.value || ({
  STARTING: '正在连接手游助手…', CHECKING_COOKIE: '正在检查微信授权状态…',
  QR_READY: '请使用微信扫描二维码并确认授权秘密花园',
  AUTHORIZED: '微信授权成功，正在准备启动小程序…', PREPARING_PROFILE: '正在准备微信账号…',
  STOPPING_APPLET: '正在关闭已有小程序…', WAITING_APPLET_EXIT: '正在等待旧小程序完全退出…',
  STARTING_APPLET: '正在启动秘密花园小程序…', WAITING_GAME_INIT: '小程序已打开，正在等待游戏初始化…',
  WAITING_GAME_TOKEN: '游戏已初始化，正在等待登录请求…',
  LAUNCHING_APPLET: '正在启动秘密花园小程序…', WAITING_TOKEN: '小程序已启动，正在获取游戏 Token…',
  TOKEN_READY: '已获取游戏 Token，正在同步账号…', COMPLETED: '授权完成',
  AUTH_REQUIRED: '微信授权状态需重新确认，请点击刷新继续', EXPIRED: '授权操作已过期，请重新开始',
  FAILED: '授权服务执行失败，请稍后重试',
}[qrStatus.value] || '点击按钮获取授权二维码'))

const gameName = (gameId) =>
  gameLabel(gameId)

const canBind = computed(
  () =>
    Number(form.gameId) === 1 || (
      form.userName.trim() !== '' &&
      Number(form.gameId) > 0 &&
      (editingIndex.value !== null || form.password.trim() !== '')
    ),
)

// ---- API ----
const listAccounts = async () => {
  try {
    const res = await request({ url: '/user/bindAccounts', method: 'GET' })
    if (res.code === 200) {
      boundAccounts.value = (res.data || []).filter((account) =>
        gameOptions.some((game) => game.value === Number(account.gameId)),
      )
    } else showSheetToast(res.remark || '获取账号列表失败')
  } catch {
    showSheetToast('网络异常')
  }
}

// ---- 公开方法 ----
const openSheet = async (gameUserId = null) => {
  showSheet.value = true
  currentView.value = 'main'
  resetForm()
  await listAccounts()
  if (gameUserId != null) {
    const targetIndex = boundAccounts.value.findIndex(
      (account) => String(account.id) === String(gameUserId),
    )
    if (targetIndex >= 0) editAccount(targetIndex)
    else showSheetToast('未找到对应游戏账号，请从列表中选择')
  }
}

// ---- 内部方法 ----
const resetForm = () => {
  form.id = null
  form.userName = ''
  form.password = ''
  form.gameId = 2
  editingIndex.value = null
  qrSessionId.value = ''; qrImageUrl.value = ''; qrExpiresAt.value = ''; qrStatus.value = ''; qrStatusMessage.value = ''
}

const switchToMainView = () => {
  currentView.value = 'main'
  resetForm()
}

const switchToBindForm = () => {
  currentView.value = 'bindForm'
  if (editingIndex.value === null) resetForm()
}

const selectGame = (gameId) => {
  form.gameId = Number(gameId)
}

const stopQrPolling = () => { if (qrTimer) { clearInterval(qrTimer); qrTimer = null } }
const pollQrStatus = async () => {
  if (!qrSessionId.value) return
  try {
    const res = await request({ url: `/user/secret-garden/bind-sessions/${qrSessionId.value}`, method: 'GET' })
    if (res.code !== 200) return
    const data = res.data || {}
    qrStatus.value = data.status || ''
    qrStatusMessage.value = data.statusMessage || ''
    qrImageUrl.value = qrStatus.value === 'QR_READY' ? (data.qrImageUrl || '') : ''
    const qrExpiry = data.qrExpiresAt || data.expiresAt
    qrExpiresAt.value = qrStatus.value === 'QR_READY' && qrExpiry ? new Date(qrExpiry).toLocaleString() : ''
    if (qrStatus.value === 'COMPLETED') { stopQrPolling(); await listAccounts(); showSheetToast('秘密花园绑定成功'); switchToMainView() }
    if (['EXPIRED', 'FAILED'].includes(qrStatus.value)) {
      stopQrPolling()
      qrSessionId.value = ''
    }
  } catch { /* transient polling failure; next tick retries */ }
}
const startQrBinding = async () => {
  try {
    qrLoading.value = true; stopQrPolling()
    const res = await request({ url: '/user/secret-garden/bind-sessions', method: 'POST', data: { targetAccountId: form.id || null } })
    if (res.code !== 200 && res.code !== 202) throw new Error(res.remark || '授权服务不可用')
    const data = res.data || {}; qrSessionId.value = data.sessionId; qrStatus.value = data.status || 'STARTING'
    qrStatusMessage.value = data.statusMessage || ''
    qrImageUrl.value = data.qrImageUrl || ''; const qrExpiry = data.qrExpiresAt || data.expiresAt
    qrExpiresAt.value = qrExpiry ? new Date(qrExpiry).toLocaleString() : ''
    qrTimer = setInterval(pollQrStatus, 1500); await pollQrStatus()
  } catch (error) { showSheetToast(error.message || '授权服务不可用') } finally { qrLoading.value = false }
}

const editAccount = (index) => {
  Object.assign(form, boundAccounts.value[index])
  editingIndex.value = index
  switchToBindForm()
}

const unbindAccount = async (index) => {
  const account = boundAccounts.value[index]
  if (!account) return
  try {
    await showConfirmDialog({
      title: '确认解绑',
      message: '确定要解绑该游戏账号吗？此操作不可恢复。',
      zIndex: OVERLAY_LAYER.DIALOG,
    })
    await unbindGameAccount(account.id)
    boundAccounts.value.splice(index, 1)
    showSheetToast('解绑成功')
    emit('account-updated', { action: 'unbind', userId: account.id })
  } catch (error) {
    if (error !== 'cancel') showSheetToast(error?.message || '解绑失败')
  }
}

const unbindCurrentAccount = async () => {
  if (editingIndex.value === null) return
  await unbindAccount(editingIndex.value)
  switchToMainView()
}

const refreshCurrentAccount = async () => {
  if (editingIndex.value === null || refreshing.value || isSecretGardenOperationActive.value) return
  const account = boundAccounts.value[editingIndex.value]
  try {
    refreshing.value = true
    if (Number(form.gameId) === 1) {
      stopQrPolling()
      const refreshRes = await request({
        url: `/user/secret-garden/bind-sessions/refresh/${account.id}`,
        method: 'POST',
      })
      if (refreshRes.code !== 200 && refreshRes.code !== 202) {
        throw new Error(refreshRes.remark || '刷新失败')
      }
      const data = refreshRes.data || {}
      qrSessionId.value = data.sessionId || ''
      qrStatus.value = data.status || 'STARTING'
      qrStatusMessage.value = data.statusMessage || ''
      qrImageUrl.value = data.qrImageUrl || ''
      const qrExpiry = data.qrExpiresAt || data.expiresAt
      qrExpiresAt.value = qrExpiry ? new Date(qrExpiry).toLocaleString() : ''
      if (qrSessionId.value) {
        qrTimer = setInterval(pollQrStatus, 1500)
        await pollQrStatus()
      }
      showSheetToast('正在刷新账号 Token')
      return
    }
    const res = await request({
      url: '/user/bind',
      method: 'POST',
      data: {
        id: account.id,
        userName: account.userName,
        password: account.password,
        gameId: form.gameId,
      },
    })
    if (res.code === 200) {
      showSheetToast('刷新成功')
      emit('account-updated', { action: 'refresh' })
    } else showSheetToast(res.remark || '刷新失败')
  } catch (error) {
    showSheetToast(error?.message || '网络异常')
  } finally {
    refreshing.value = false
  }
}

const handleBind = async () => {
  if (!canBind.value) {
    showSheetToast('请填写完整信息')
    return
  }
  try {
    isBinding.value = true
    const apiData = { ...form }
    const res = await request({ url: '/user/bind', method: 'POST', data: apiData })
    if (res.code === 200) {
      if (editingIndex.value !== null) {
        Object.assign(boundAccounts.value[editingIndex.value], apiData)
        showSheetToast('修改成功')
      } else {
        boundAccounts.value.push({ ...apiData })
        showSheetToast('绑定成功')
        emit('account-updated', { action: 'update', account: apiData })
      }
      switchToMainView()
    } else {
      await showSheetDialog(res.remark || '操作失败')
    }
  } catch {
    await showSheetDialog('网络异常')
  } finally {
    isBinding.value = false
  }
}

// Sheet 关闭时重置
watch(showSheet, (val) => {
  if (!val) {
    stopQrPolling()
    isBinding.value = false
    refreshing.value = false
    resetForm()
  }
})

defineExpose({ openSheet })
</script>

<style scoped>
/* ============================================================
   🍎 AccountBindSheet — 粉调磨砂玻璃 iOS 20 风格
   参考 apple-card.css 磨砂体系 + GroupBindCard 品牌粉 #ff6767
   ============================================================ */

.abs-content {
  padding: 8px 16px 12px;
}

/* ---- 分区头部（Uppercase 小标题） ---- */
.abs-section {
  margin-bottom: 16px;
}
.abs-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0 8px;
}
.abs-section-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.3px;
  text-transform: uppercase;
  color: #8e8e93;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-text-btn {
  font-size: 14px;
  color: #ff6767;
  background: none;
  border: none;
  padding: 4px 6px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  border-radius: 6px;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
  transition: background 0.15s;
}
.abs-text-btn:active {
  background: rgba(255, 103, 103, 0.08);
}

/* ---- 磨砂玻璃分组卡片 ---- */
.abs-group {
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(24px) saturate(1.4);
  -webkit-backdrop-filter: blur(24px) saturate(1.4);
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 14px;
  overflow: hidden;
  box-shadow:
    0 4px 20px rgba(0, 0, 0, 0.04),
    0 1px 3px rgba(0, 0, 0, 0.02);
  transition: all 0.3s ease;
}
.abs-group.expanded {
  max-height: 340px;
  overflow-y: auto;
}

/* ---- 列表行 ---- */
.abs-row {
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 8px 16px;
  gap: 12px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s;
}
.abs-row:active {
  background: rgba(255, 103, 103, 0.04);
}
.abs-choice-row {
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  font: inherit;
}
.abs-choice-value {
  flex: 1;
  min-width: 0;
  margin-right: 8px;
  overflow: hidden;
  color: #636366;
  font-size: 16px;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-list .abs-row + .abs-row {
  border-top: 0.5px solid rgba(60, 60, 67, 0.06);
}

.abs-row-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: rgba(255, 103, 103, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.abs-row-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.abs-row-title {
  font-size: 16px;
  font-weight: 500;
  color: #1d1d1f;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-row-label {
  font-size: 12px;
  color: #8e8e93;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-row-accessory {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
/* ---- 折叠摘要 ---- */
.abs-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 16px;
  font-size: 14px;
  font-weight: 500;
  color: #1d1d1f;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}

/* ---- 空状态 ---- */
.abs-empty {
  text-align: center;
  padding: 40px 0 24px;
}
.abs-empty-icon {
  width: 56px;
  height: 56px;
  border-radius: 28px;
  background: rgba(255, 103, 103, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
}
.abs-empty-title {
  font-size: 17px;
  font-weight: 590;
  color: #1d1d1f;
  margin: 0 0 4px;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-empty-desc {
  font-size: 13px;
  color: #8e8e93;
  margin: 0;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}

/* ---- 秘密花园微信授权 ---- */
.abs-qr-card {
  margin-top: 16px;
  padding: 18px 16px 16px;
  border: 1px solid rgba(255, 103, 103, 0.12);
  border-radius: 16px;
  background:
    linear-gradient(145deg, rgba(255, 246, 246, 0.96), rgba(255, 255, 255, 0.92));
  box-shadow: 0 8px 26px rgba(255, 103, 103, 0.08);
  text-align: center;
}
.abs-qr-title {
  margin: 0;
  color: #1d1d1f;
  font-size: 18px;
  font-weight: 650;
  line-height: 1.35;
}
.abs-qr-status {
  margin: 8px 0 0;
  color: #8e8e93;
  font-size: 13px;
  line-height: 1.4;
}
.abs-qr-frame {
  display: flex;
  align-items: center;
  justify-content: center;
  width: min(100%, 236px);
  aspect-ratio: 1;
  margin: 0 auto 12px;
  padding: 8px;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}
.abs-qr-image {
  display: block;
  width: 100%;
  max-width: 220px;
  height: auto;
  aspect-ratio: 1;
  object-fit: contain;
  image-rendering: pixelated;
}
.abs-qr-instruction {
  margin: 0 0 8px;
  color: #1d1d1f;
  font-size: 15px;
  font-weight: 600;
}
.abs-qr-expiry {
  margin: 0;
  color: #8e8e93;
  font-size: 12px;
}
.abs-text-action {
  width: auto;
  height: auto;
  min-height: 34px;
  margin: 0;
  padding: 0 4px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #8e8e93;
  font-size: 13px;
  font-weight: 500;
  box-shadow: none;
}
.abs-text-action:active { background: rgba(60, 60, 67, 0.06); }
.abs-danger-action { color: #ff3b30; }
.abs-secret-editor-actions {
  margin-top: 16px;
  text-align: center;
}
.abs-secret-editor-actions .abs-btn-primary {
  margin-top: 0;
}
.abs-secret-editor-actions .abs-text-action {
  margin-top: 8px;
}

/* ---- 表单标签 ---- */
.abs-row-label-fixed {
  font-size: 16px;
  font-weight: 500;
  color: #1d1d1f;
  width: 48px;
  flex-shrink: 0;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-row-value {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  font-size: 16px;
  color: #1d1d1f;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-placeholder {
  color: #c7c7cc;
}

.abs-field {
  --van-field-padding: 4px 0 4px 8px;
  --van-field-input-font-size: 16px;
  --van-field-placeholder-color: #c7c7cc;
  --van-field-input-color: #1d1d1f;
  --van-field-input-text-align: right;
  --van-field-clear-icon-color: #c7c7cc;
  --van-field-clear-icon-size: 14px;
  background: transparent;
  flex: 1;
}

.abs-divider {
  height: 0.5px;
  background: rgba(60, 60, 67, 0.06);
  margin-left: 64px;
}

/* ============================================================
   按钮系统 — 品牌粉 #ff6767 + 磨砂质感
   ============================================================ */
.abs-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 46px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 590;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    opacity 0.2s,
    transform 0.15s,
    box-shadow 0.2s;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
  margin-top: 12px;
}
.abs-btn:active {
  opacity: 0.75;
  transform: scale(0.98);
}
.abs-btn:disabled {
  background: #e0e0e0;
  color: #fff;
  cursor: not-allowed;
  transform: none;
  opacity: 1;
  box-shadow: none;
}

.abs-btn-primary {
  background: linear-gradient(135deg, #ff6767 0%, #ff8a8a 100%);
  color: #fff;
  box-shadow: 0 4px 14px rgba(255, 103, 103, 0.25);
}

.abs-btn-ghost {
  background: transparent;
  color: #ff6767;
  border: 1px solid rgba(255, 103, 103, 0.15);
}
.abs-btn-ghost:active {
  background: rgba(255, 103, 103, 0.04);
}

.abs-btn-outline {
  background: transparent;
  color: #ff6767;
  border: 1px solid rgba(255, 103, 103, 0.15);
  flex: 1;
  margin-top: 0;
}
.abs-btn-outline:active {
  background: rgba(255, 103, 103, 0.04);
}

.abs-btn-danger {
  background: #ff3b30;
  color: #fff;
  flex: 1;
  margin-top: 0;
  box-shadow: 0 2px 8px rgba(255, 59, 48, 0.15);
}

/* ---- 编辑模式副操作 ---- */
.abs-sub-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}
.abs-sub-actions .abs-btn {
  height: 38px;
  font-size: 14px;
  border-radius: 10px;
}

/* ---- 加载圈 ---- */
.abs-spinner {
  display: inline-block;
  width: 20px;
  height: 20px;
  border: 2.5px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: abs-spin 0.6s linear infinite;
}
.abs-spinner-pink {
  border-color: rgba(255, 103, 103, 0.2);
  border-top-color: #ff6767;
}
@keyframes abs-spin {
  to {
    transform: rotate(360deg);
  }
}

.modern-sheet-safe-bottom {
  height: env(safe-area-inset-bottom, 12px);
}

/* ============================================================
   🍎 暗色模式 — 深色磨砂玻璃
   ============================================================ */
@media (prefers-color-scheme: dark) {
  .abs-group {
    background: rgba(30, 30, 35, 0.72);
    backdrop-filter: blur(24px) saturate(1.4);
    -webkit-backdrop-filter: blur(24px) saturate(1.4);
    border-color: rgba(255, 255, 255, 0.08);
  }
  .abs-list .abs-row + .abs-row,
  .abs-divider {
    border-top-color: rgba(255, 255, 255, 0.06);
  }
  .abs-row-title,
  .abs-row-label-fixed,
  .abs-summary,
  .abs-empty-title {
    color: #f2f2f7;
  }
  .abs-choice-value {
    color: #aeaeb2;
  }
  .abs-qr-card {
    border-color: rgba(255, 103, 103, 0.18);
    background: linear-gradient(145deg, rgba(62, 35, 39, 0.88), rgba(30, 30, 35, 0.9));
  }
  .abs-qr-title,
  .abs-qr-instruction {
    color: #f2f2f7;
  }
  .abs-qr-frame {
    border-color: rgba(255, 255, 255, 0.08);
  }
  .abs-field {
    --van-field-input-color: #f2f2f7;
    --van-field-placeholder-color: #636366;
  }
  .abs-btn-primary {
    background: linear-gradient(135deg, #ff6767 0%, #e85a5a 100%);
    box-shadow: 0 4px 14px rgba(255, 103, 103, 0.15);
  }
}
</style>

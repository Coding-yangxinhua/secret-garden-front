<template>
  <!-- 🍎 账号绑定 – iOS 20 原生 Settings 风格 Sheet -->
  <ModernSheet v-model="showSheet" :title="transferOnly ? '时长转移' : '账号绑定'">
    <!-- ====== 主视图：账号列表 ====== -->
    <template v-if="currentView === 'main'">
      <div class="abs-content" data-sheet-scroll>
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
                  <span class="abs-row-label"><span v-if="account.userName">{{ account.userName }} · </span>{{ gameName(account.gameId) }}</span>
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

    <template v-else-if="currentView === 'transfer'">
      <div class="abs-content abs-transfer-content" data-sheet-scroll>
        <div class="abs-section">
          <div class="abs-section-header"><span class="abs-section-label">转入账号</span></div>
          <div class="abs-group abs-transfer-group">
            <button class="abs-transfer-target-trigger" type="button" :disabled="transferLoading || !receivableAccounts.length" @click="transferTargetPickerOpen = !transferTargetPickerOpen">
              <span class="abs-transfer-target-copy">
                <strong>{{ transferTarget ? (transferTarget.nickName || transferTarget.userName) : '选择目标账号' }}</strong>
                <small>{{ transferTarget ? transferTarget.userName : (transferLoading ? '正在获取账号…' : '选择接收转入时长的账号') }}</small>
              </span>
              <app-icon :name="transferTargetPickerOpen ? 'arrow-up' : 'arrow-down'" size="14" color="#8e8e93" />
            </button>
            <div v-if="transferTargetPickerOpen" class="abs-transfer-target-list">
              <button v-for="account in receivableAccounts" :key="account.userId" type="button" class="abs-transfer-target-option" :class="{ 'is-selected': String(account.userId) === String(transferTargetId) }" @click="selectTransferTarget(account)">
                <span>{{ account.nickName || account.userName }}</span>
                <small>{{ account.userName }}</small>
                <app-icon v-if="String(account.userId) === String(transferTargetId)" name="check" size="16" color="#e85d67" />
              </button>
            </div>
            <div v-if="!transferLoading && !receivableAccounts.length" class="abs-transfer-empty">暂无可接收时长的账号</div>
          </div>
        </div>

        <div class="abs-section">
          <div class="abs-section-header">
            <span class="abs-section-label">选择封禁源账号</span>
            <button class="abs-text-btn" type="button" :disabled="!eligibleSourceAccounts.length" @click="toggleAllSources">
              {{ allSourcesSelected ? '取消全选' : '全选' }}
            </button>
          </div>
          <div class="abs-group abs-transfer-group">
            <div v-if="!transferTarget" class="abs-transfer-empty">请先选择目标账号</div>
            <template v-else-if="eligibleSourceAccounts.length">
              <button class="abs-transfer-source-trigger" type="button" @click="transferSourcePickerOpen = !transferSourcePickerOpen">
                <span>{{ transferSourceIds.length ? `已选择 ${transferSourceIds.length} 个账号` : '选择要转移的账号' }}</span>
                <app-icon :name="transferSourcePickerOpen ? 'arrow-up' : 'arrow-down'" size="14" color="#8e8e93" />
              </button>
              <div v-if="transferSourcePickerOpen" class="abs-transfer-source-list">
                <button v-for="account in eligibleSourceAccounts" :key="account.userId" type="button" class="abs-transfer-option" @click="toggleTransferSource(account.userId)">
                  <span class="abs-ios-checkbox" :class="{ checked: isTransferSourceSelected(account.userId) }" aria-hidden="true"></span>
                  <span class="abs-transfer-option-copy">
                    <strong>{{ account.nickName || account.userName }}</strong>
                    <small>{{ account.userName }}</small>
                  </span>
                  <span class="abs-transfer-hours">{{ account.transferableHours }} 小时</span>
                </button>
              </div>
            </template>
            <div v-else-if="!transferLoading" class="abs-transfer-empty">没有类型匹配且剩余不少于一小时的账号</div>
            <div v-else class="abs-transfer-empty">正在获取可转移账号…</div>
          </div>
          <p class="abs-transfer-note">仅确认封禁且满一小时的账号可转移，分钟余数舍弃。</p>
        </div>

        <button class="abs-btn abs-btn-primary" :disabled="transferSubmitting || !canSubmitTransfer" @click="submitTransfer">
          <span v-if="transferSubmitting" class="abs-spinner"></span>
          <span v-else>确认转移</span>
        </button>
        <button class="abs-btn abs-btn-ghost" :disabled="transferSubmitting" @click="closeTransferView">{{ transferOnly ? '关闭' : '返回账号绑定' }}</button>
      </div>
    </template>

    <!-- ====== 表单视图：绑定/编辑 ====== -->
    <template v-else-if="currentView === 'bindForm'">
      <div class="abs-content" data-sheet-scroll>
        <!-- 表单分组 (iOS Settings 白底圆角列表) -->
        <p v-if="!authTypeOptions.length" class="abs-server-hint">暂未获取到可用认证方式，请关闭后重试。</p>
        <p v-else-if="!authTypeOptions.some((option) => option.value === form.authType)" class="abs-server-hint">当前认证方式已停用，请选择可用方式重新授权。</p>
        <div v-if="authTypeOptions.length > 1 || (authTypeOptions.length === 1 && authTypeOptions[0].value !== form.authType)" class="apple-segment" aria-label="绑定方式">
          <button v-for="option in authTypeOptions" :key="option.value" type="button" class="apple-segment-btn"
            :class="{ active: form.authType === option.value }" :disabled="isBinding || phoneSending"
            @click="selectAuthType(option.value)">{{ option.text }}</button>
        </div>
        <div class="abs-group">
          <button class="abs-row abs-choice-row" type="button" @click="showGamePicker = true">
            <span class="abs-row-label-fixed">游戏</span>
            <span class="abs-choice-value">{{ selectedGameName }}</span>
            <app-icon name="arrow" size="14" color="#c7c7cc" />
          </button>
          <div v-if="editingIndex !== null && currentAccountLabel" class="abs-current-account">
            <span class="abs-current-account-label">账号</span>
            <span class="abs-current-account-name">{{ currentAccountLabel }}</span>
          </div>
          <template v-if="isPhoneBindingSelected">
            <div class="abs-divider"></div>
            <div class="abs-row">
              <span class="abs-row-label-fixed">手机号</span>
              <van-field v-model="phone.mobile" type="tel" maxlength="11" placeholder="请输入手机号"
                class="abs-field" :border="false" :disabled="phoneSending || isBinding" clearable />
            </div>
            <div class="abs-divider"></div>
            <div class="abs-row">
              <span class="abs-row-label-fixed">验证码</span>
              <van-field v-model="phone.code" type="digit" maxlength="8" placeholder="请输入验证码"
                class="abs-field" :border="false" :disabled="isBinding || !!phone.accounts.length">
                <template #button>
                  <van-button size="small" plain type="primary" :disabled="!canSendPhone || isBinding" :loading="phoneSending"
                    @click="sendPhoneCode">{{ phoneCooldown ? `${phoneCooldown} 秒后重发` : '发送验证码' }}</van-button>
                </template>
              </van-field>
            </div>
            <button v-if="phone.accounts.length" type="button" class="abs-row abs-choice-row" @click="showPhoneAccountPicker = true">
              <span class="abs-row-label-fixed">账号</span>
              <span class="abs-choice-value">{{ selectedPhoneAccountName }}</span>
              <app-icon name="arrow" size="14" />
            </button>
          </template>
          <template v-else-if="form.authType === 'ACCOUNT_PASSWORD'">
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
          <div v-if="serverOptions.length" class="abs-divider"></div>
          <button v-if="serverOptions.length" class="abs-row abs-choice-row" type="button" @click="showServerPicker = true">
            <span class="abs-row-label-fixed">区服</span>
            <span class="abs-choice-value">{{ selectedServerName }}</span>
            <app-icon name="arrow" size="14" color="#c7c7cc" />
          </button>
          <p v-if="serverOptions.length" class="abs-server-hint">检测到多个历史区服，请手动选择区服信息</p>
        </div>

        <div v-if="isQrBindingSelected" class="abs-qr-card">
          <p v-if="qrStatus !== 'QR_READY'" class="abs-qr-status">{{ qrStatus || '需要微信扫码授权小程序' }}</p>
          <div v-if="qrStatus === 'QR_READY' && qrImageUrl" class="abs-qr-frame">
            <img :src="qrImageUrl" alt="秘密花园微信小程序授权二维码" class="abs-qr-image" />
          </div>
          <p v-if="qrStatus === 'QR_READY' && qrImageUrl" class="abs-qr-instruction">需要微信扫码授权小程序</p>
          <p v-if="qrStatusMessage || (qrStatus && qrStatus !== 'QR_READY')" class="abs-empty-desc">{{ qrStatusMessage || qrStatusText }}</p>
          <p v-if="qrExpiresAt" class="abs-qr-expiry">二维码有效期至 {{ qrExpiresAt }}</p>
        </div>

        <div v-if="isQrBindingSelected" class="abs-sub-actions abs-bind-navigation-actions" :class="{ 'abs-bind-navigation-actions-single': editingIndex === null }">
          <button class="abs-btn abs-btn-ghost" @click="switchToMainView">返回账号列表</button>
          <button v-if="editingIndex !== null" class="abs-btn abs-btn-danger" @click="unbindCurrentAccount">解绑账号</button>
        </div>

        <div v-else-if="editingIndex !== null" class="abs-sub-actions">
          <button v-if="form.authType === 'ACCOUNT_PASSWORD' || isQrBindingSelected" class="abs-btn abs-btn-outline" :disabled="refreshing" @click="refreshCurrentAccount">
            <span v-if="refreshing" class="abs-spinner abs-spinner-pink"></span>
            <span v-else>刷新账号</span>
          </button>
          <button class="abs-btn abs-btn-danger" @click="unbindCurrentAccount">解绑账号</button>
        </div>

        <button
          class="abs-btn abs-btn-primary"
          v-if="!isQrBindingSelected && authTypeOptions.length"
          :disabled="!canBind || isBinding"
          @click="handleBind"
        >
          <span v-if="isBinding" class="abs-spinner"></span>
          <span v-else-if="isPhoneBindingSelected && !phone.accounts.length">验证手机号</span>
          <span v-else>{{ editingIndex !== null ? '保存修改' : '立即绑定' }}</span>
        </button>
        <button
          v-else-if="isQrBindingSelected"
          class="abs-btn abs-btn-primary"
          :disabled="!canBind || qrLoading || refreshing || isSecretGardenOperationActive"
          @click="editingIndex !== null ? refreshCurrentAccount() : startQrBinding()"
        >
          <span v-if="qrLoading || refreshing" class="abs-spinner"></span>
          <span v-else-if="isSecretGardenOperationActive">授权处理中</span>
          <span v-else>{{ editingIndex !== null ? '重新扫码授权' : '扫码授权' }}</span>
        </button>
        <button v-if="!isQrBindingSelected" class="abs-btn abs-btn-ghost" @click="switchToMainView">返回账号列表</button>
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
  <SingleSelectSheet
    v-model="showServerPicker"
    title="选择区服"
    :options="serverPickerOptions"
    :current-value="form.serverId"
    @update:current-value="selectServer"
  />
  <SingleSelectSheet v-model="showPhoneAccountPicker" title="选择要绑定的账号" :options="phoneAccountOptions"
    :current-value="phone.candidateId" @update:current-value="selectPhoneAccount" />

</template>

<script setup>
import { ref, computed, reactive, watch, onUnmounted } from 'vue'
import { showToast, showConfirmDialog, showDialog } from 'vant'
import ModernSheet from './ModernSheet.vue'
import SingleSelectSheet from './SingleSelectSheet.vue'
import request from '@/utils/request'
import { unbindGameAccount } from '@/utils/accountUnbind'
import { OVERLAY_LAYER } from '@/utils/overlayLayers'
import { gameOptions as getGameOptions, gameLabel } from '@/config/gameCatalog'

const props = defineProps({
  transferOnly: { type: Boolean, default: false },
})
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
const showServerPicker = ref(false)
const qrSessionId = ref('')
const qrImageUrl = ref('')
const qrExpiresAt = ref('')
const qrStatus = ref('')
const qrStatusMessage = ref('')
let qrPolling = false
const qrLoading = ref(false)
const transferAccounts = ref([])
const transferTargetId = ref('')
const transferTargetPickerOpen = ref(false)
const transferSourcePickerOpen = ref(false)
const transferLoading = ref(false)
const transferSourceIds = ref([])
const transferSubmitting = ref(false)
let qrTimer = null

const gameOptions = reactive(getGameOptions((game) => [1, 2, 3, 4].includes(game.id))
  .map((game) => ({ ...game, supportedAuthTypes: [], defaultAuthType: null })))
const authTypeLabels = { ACCOUNT_PASSWORD: '账号密码', PHONE: '手机号验证码', QR: '扫码授权' }
const selectedGame = computed(() => gameOptions.find((game) => game.value === Number(form.gameId)))
const authTypeOptions = computed(() => (selectedGame.value?.supportedAuthTypes || [])
  .filter((value) => Object.hasOwn(authTypeLabels, value))
  .map((value) => ({ value, text: authTypeLabels[value] })))
const defaultAuthType = computed(() =>
  authTypeOptions.value.find((option) => option.value === selectedGame.value?.defaultAuthType)?.value
  || authTypeOptions.value[0]?.value || null,
)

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
  gameId: 3,
  serverId: '',
  authType: 'ACCOUNT_PASSWORD',
})
const phone = reactive({ mobile: '', code: '', sessionId: '', candidateId: '', accounts: [] })
const phoneSending = ref(false)
const phoneCooldown = ref(0)
const showPhoneAccountPicker = ref(false)
let phoneCooldownTimer = null
let phoneGeneration = 0
const isPhoneBindingSelected = computed(() => form.authType === 'PHONE')
const canSendPhone = computed(() => /^1[3-9]\d{9}$/.test(phone.mobile) && !phoneSending.value && !phoneCooldown.value)
const phoneAccountOptions = computed(() => phone.accounts.map((account) => ({ value: account.id, text: account.username })))
const selectedPhoneAccountName = computed(() => phoneAccountOptions.value.find((account) => account.value === phone.candidateId)?.text || '请选择账号')
const serverOptions = ref([])

const selectedGameName = computed(
  () => gameOptions.find((game) => game.value === Number(form.gameId))?.text || '请选择游戏',
)
const serverPickerOptions = computed(() => serverOptions.value.map((server) => ({
  value: String(server.id),
  text: String(server.name || server.id),
})))
const selectedServerName = computed(() => {
  const selected = serverPickerOptions.value.find((server) => server.value === String(form.serverId))
  return selected?.text || '请选择区服'
})
const currentAccountLabel = computed(() => form.nickName || form.userName || '')
const isQrBindingSelected = computed(() =>
  form.authType === 'QR',
)
const activeSecretGardenStatuses = [
  'STARTING', 'CHECKING_COOKIE', 'QR_READY', 'AUTHORIZED', 'PREPARING_PROFILE',
  'STOPPING_APPLET', 'WAITING_APPLET_EXIT', 'STARTING_APPLET', 'WAITING_GAME_INIT',
  'WAITING_GAME_TOKEN', 'LAUNCHING_APPLET', 'WAITING_TOKEN', 'TOKEN_READY',
]
const isSecretGardenOperationActive = computed(() =>
  isQrBindingSelected.value && !!qrSessionId.value && activeSecretGardenStatuses.includes(qrStatus.value),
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

const transferTarget = computed(() => transferAccounts.value.find((account) =>
  String(account.userId) === String(transferTargetId.value),
))
const receivableAccounts = computed(() => transferAccounts.value.filter((account) => account.canReceive))
const eligibleSourceAccounts = computed(() => {
  if (!transferTarget.value) return []
  return transferAccounts.value.filter((account) =>
    String(account.userId) !== String(transferTarget.value.userId) &&
    Number(account.transferableHours) >= 1 &&
    account.pauseEnable === transferTarget.value.pauseEnable,
  )
})
const allSourcesSelected = computed(() => eligibleSourceAccounts.value.length > 0 &&
  eligibleSourceAccounts.value.every((account) => transferSourceIds.value.includes(String(account.userId)),
))
const canSubmitTransfer = computed(() => transferTarget.value && transferSourceIds.value.length > 0)

const canBind = computed(
  () =>
    authTypeOptions.value.some((option) => option.value === form.authType) &&
    (isQrBindingSelected.value || (isPhoneBindingSelected.value
      ? !!phone.sessionId && (phone.accounts.length
        ? !!phone.candidateId && (!serverOptions.value.length || !!form.serverId)
        : /^[0-9]{4,8}$/.test(phone.code))
      : (
      form.userName.trim() !== '' &&
      Number(form.gameId) > 0 &&
      (!serverOptions.value.length || !!form.serverId) &&
      (editingIndex.value !== null || form.password.trim() !== '')
    ))),
)

const applyServerSelection = async (response) => {
  const payload = response?.data?.type === 'SERVER_SELECTION_REQUIRED'
    ? response.data
    : response?.data?.data?.type === 'SERVER_SELECTION_REQUIRED'
      ? response.data.data
      : null
  if (!Array.isArray(payload?.servers)) return false
  serverOptions.value = payload.servers
  form.serverId = ''
  await showSheetDialog(response?.remark || '检测到多个历史区服，请选择区服后重新提交', '请选择区服')
  showServerPicker.value = true
  return true
}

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

const loadGameOptions = async () => {
  try {
    const res = await request({ url: '/game/options', method: 'GET' })
    if (res.code !== 200 || !Array.isArray(res.data)) return
    const configured = res.data
      .filter((game) => [1, 2, 3, 4].includes(Number(game.id)))
      .map((game) => ({
        id: Number(game.id),
        name: game.name,
        text: game.name,
        value: Number(game.id),
        supportedAuthTypes: Array.isArray(game.supportedAuthTypes) ? game.supportedAuthTypes : [],
        defaultAuthType: game.defaultAuthType || null,
      }))
    if (configured.length) gameOptions.splice(0, gameOptions.length, ...configured)
  } catch { showSheetToast('获取游戏认证方式失败，请稍后重试') }
}

// ---- 公开方法 ----
const openSheet = async (gameUserId = null) => {
  showSheet.value = true
  currentView.value = 'main'
  resetForm()
  await loadGameOptions()
  await listAccounts()
  if (gameUserId != null) {
    const targetIndex = boundAccounts.value.findIndex(
      (account) => String(account.id) === String(gameUserId),
    )
    if (targetIndex >= 0) await editAccount(targetIndex)
    else showSheetToast('未找到对应游戏账号，请从列表中选择')
  }
}

// ---- 内部方法 ----
const resetForm = () => {
  resetPhone()
  form.id = null
  form.userName = ''
  form.password = ''
  form.gameId = 3
  form.authType = defaultAuthType.value
  form.serverId = ''
  serverOptions.value = []
  editingIndex.value = null
  qrSessionId.value = ''; qrImageUrl.value = ''; qrExpiresAt.value = ''; qrStatus.value = ''; qrStatusMessage.value = ''
}

const switchToMainView = () => {
  stopQrPolling()
  currentView.value = 'main'
  resetForm()
}

const closeTransferView = () => {
  if (props.transferOnly) {
    showSheet.value = false
    return
  }
  switchToMainView()
}

const openTransferView = async () => {
  showSheet.value = true
  currentView.value = 'transfer'
  transferTargetId.value = ''
  transferTargetPickerOpen.value = false
  transferSourcePickerOpen.value = false
  transferSourceIds.value = []
  transferLoading.value = true
  try {
    const res = await request({ url: '/subscribe/transfer/options', method: 'GET' })
    if (res.code !== 200) throw new Error(res.remark || '获取账号时长失败')
    transferAccounts.value = res.data || []
  } catch (error) {
    transferAccounts.value = []
    showSheetToast(error?.message || '获取账号时长失败')
  } finally {
    transferLoading.value = false
  }
}

const selectTransferTarget = (account) => {
  transferTargetId.value = String(account.userId)
  transferTargetPickerOpen.value = false
}

const toggleAllSources = () => {
  transferSourceIds.value = allSourcesSelected.value
    ? []
    : eligibleSourceAccounts.value.map((account) => String(account.userId))
}

const isTransferSourceSelected = (userId) => transferSourceIds.value.includes(String(userId))

const toggleTransferSource = (userId) => {
  const id = String(userId)
  transferSourceIds.value = isTransferSourceSelected(id)
    ? transferSourceIds.value.filter((sourceId) => sourceId !== id)
    : [...transferSourceIds.value, id]
}

const submitTransfer = async () => {
  if (!canSubmitTransfer.value || transferSubmitting.value) return
  try {
    transferSubmitting.value = true
    const res = await request({
      url: '/subscribe/transfer',
      method: 'POST',
      data: {
        sourceUserIds: transferSourceIds.value,
        targetUserId: transferTargetId.value,
      },
    })
    if (res.code !== 200) throw new Error(res.remark || '时长转移失败')
    transferSourceIds.value = []
    try { await openTransferOptionsQuietly() } catch { /* Keep the completed result visible if refresh fails. */ }
    await listAccounts()
    emit('account-updated', { action: 'transfer' })
    showSheetToast(res.data?.totalHours > 0 ? `已转移 ${res.data.totalHours} 小时` : '没有可转移的封禁账号')
  } catch (error) {
    showSheetToast(error?.message || '时长转移失败')
  } finally {
    transferSubmitting.value = false
  }
}

const openTransferOptionsQuietly = async () => {
  const res = await request({ url: '/subscribe/transfer/options', method: 'GET' })
  if (res.code === 200) transferAccounts.value = res.data || []
}

watch(transferTargetId, () => {
  const eligible = new Set(eligibleSourceAccounts.value.map((account) => String(account.userId)))
  transferSourceIds.value = transferSourceIds.value.filter((id) => eligible.has(String(id)))
})

const switchToBindForm = () => {
  currentView.value = 'bindForm'
  if (editingIndex.value === null) resetForm()
}

const selectGame = (gameId) => {
  if (isBinding.value || phoneSending.value) return
  stopQrPolling()
  form.gameId = Number(gameId)
  form.authType = defaultAuthType.value
  resetPhone()
  form.serverId = ''
  serverOptions.value = []
}

const selectServer = (serverId) => {
  form.serverId = String(serverId)
}

const resetPhone = () => {
  phoneGeneration++
  Object.assign(phone, { mobile: '', code: '', sessionId: '', candidateId: '', accounts: [] })
  showPhoneAccountPicker.value = false
}

const selectAuthType = (authType) => {
  if (form.authType === authType || !authTypeOptions.value.some((option) => option.value === authType)) return
  stopQrPolling()
  resetPhone()
  form.authType = authType
  form.password = ''
  form.serverId = ''
  serverOptions.value = []
}

const selectPhoneAccount = (id) => {
  phone.candidateId = id
  form.serverId = ''
  serverOptions.value = []
}

watch(() => phone.mobile, () => {
  phoneGeneration++
  Object.assign(phone, { code: '', sessionId: '', candidateId: '', accounts: [] })
  form.serverId = ''
  serverOptions.value = []
})

const sendPhoneCode = async () => {
  if (!canSendPhone.value) return
  const generation = phoneGeneration
  phoneSending.value = true
  try {
    const res = await request({ url: '/user/phone-sessions', method: 'POST',
      data: { mobile: phone.mobile, accountId: form.id || null, gameId: Number(form.gameId) } })
    if (generation !== phoneGeneration || !showSheet.value) return
    if (res.code !== 200) throw new Error(res.remark || '验证码发送失败')
    phone.sessionId = res.data.sessionId
    phone.code = ''
    phone.accounts = []
    phone.candidateId = ''
    phoneCooldown.value = 60
    if (phoneCooldownTimer) clearInterval(phoneCooldownTimer)
    phoneCooldownTimer = setInterval(() => {
      phoneCooldown.value = Math.max(0, phoneCooldown.value - 1)
      if (!phoneCooldown.value) { clearInterval(phoneCooldownTimer); phoneCooldownTimer = null }
    }, 1000)
    showSheetToast('验证码已发送')
  } catch (error) {
    if (generation === phoneGeneration) showSheetToast(error?.response?.data?.remark || error.message || '验证码发送失败')
  } finally {
    phoneSending.value = false
  }
}

const submitPhoneBinding = async () => {
  const generation = phoneGeneration
  const sessionId = phone.sessionId
  if (!phone.accounts.length) {
    const res = await request({ url: `/user/phone-sessions/${sessionId}/verify`, method: 'POST', data: { code: phone.code } })
    if (generation !== phoneGeneration || !showSheet.value) return
    if (res.code !== 200) throw new Error(res.remark || '验证码校验失败')
    phone.accounts = res.data.accounts || []
    if (!phone.accounts.length) throw new Error('手机号下没有可绑定账号')
    if (phone.accounts.length === 1) phone.candidateId = phone.accounts[0].id
    else showPhoneAccountPicker.value = true
    showSheetToast('验证成功，请选择账号并绑定')
    return
  }
  const res = await request({ url: `/user/phone-sessions/${sessionId}/bind`, method: 'POST', timeout: 35000,
    data: { candidateId: phone.candidateId, serverId: form.serverId ? Number(form.serverId) : null } })
  if (generation !== phoneGeneration || !showSheet.value) return
  if (res.code !== 200) {
    if (await applyServerSelection(res)) return
    throw new Error(res.remark || '账号绑定失败')
  }
  await listAccounts()
  emit('account-updated', { action: 'update' })
  showSheetToast('绑定成功')
  switchToMainView()
}

const stopQrPolling = () => { if (qrTimer) { clearTimeout(qrTimer); qrTimer = null } }
const normalizeQrImageUrl = (value) => {
  if (!value || value.startsWith('data:')) return value || ''
  return `data:image/png;base64,${value}`
}
const pollQrStatus = async () => {
  if (!qrSessionId.value || qrPolling) return
  const sessionId = qrSessionId.value
  let retryDelay = 0
  qrPolling = true
  try {
    // Center forwards this request to YYB's long-poll endpoint. Keep the
    // browser timeout above Center's 30s YYB request timeout.
    const res = await request({ url: `/user/bind-sessions/${sessionId}`, method: 'GET', timeout: 35000 })
    if (!showSheet.value || qrSessionId.value !== sessionId) return
    if (res.code !== 200) {
      qrStatusMessage.value = res.remark || '授权查询暂时不可用，请稍后重试'
      retryDelay = 3000
      return
    }
    const data = res.data || {}
    qrStatus.value = data.status || ''
    qrStatusMessage.value = data.statusMessage || ''
    qrImageUrl.value = qrStatus.value === 'QR_READY' ? normalizeQrImageUrl(data.qrImageUrl) : ''
    const qrExpiry = data.qrExpiresAt || data.expiresAt
    qrExpiresAt.value = qrStatus.value === 'QR_READY' && qrExpiry ? new Date(qrExpiry).toLocaleString() : ''
    if (qrStatus.value === 'COMPLETED') { stopQrPolling(); await listAccounts(); showSheetToast(`${gameName(form.gameId)}绑定成功`); switchToMainView() }
    if (['EXPIRED', 'FAILED'].includes(qrStatus.value)) {
      stopQrPolling()
      qrSessionId.value = ''
      qrImageUrl.value = ''
      qrExpiresAt.value = ''
    }
  } catch {
    retryDelay = 3000
  } finally {
    qrPolling = false
    if (showSheet.value && qrSessionId.value === sessionId && !['COMPLETED', 'EXPIRED', 'FAILED'].includes(qrStatus.value)) {
      qrTimer = setTimeout(() => { qrTimer = null; pollQrStatus() }, retryDelay)
    }
  }
}
const startQrBinding = async () => {
  try {
    qrLoading.value = true; stopQrPolling()
    const res = await request({ url: `/user/bind-sessions?gameId=${Number(form.gameId)}`, method: 'POST', data: { targetAccountId: form.id || null } })
    if (!showSheet.value) return
    if (res.code !== 200 && res.code !== 202) throw new Error(res.remark || '授权服务不可用')
    const data = res.data || {}; qrSessionId.value = data.sessionId; qrStatus.value = data.status || 'STARTING'
    qrStatusMessage.value = data.statusMessage || ''
    qrImageUrl.value = normalizeQrImageUrl(data.qrImageUrl); const qrExpiry = data.qrExpiresAt || data.expiresAt
    qrExpiresAt.value = qrExpiry ? new Date(qrExpiry).toLocaleString() : ''
    void pollQrStatus()
  } catch (error) { showSheetToast(error.message || '授权服务不可用') } finally { qrLoading.value = false }
}

const editAccount = async (index) => {
  resetPhone()
  Object.assign(form, boundAccounts.value[index])
  form.password = ''
  const accountAuthType = boundAccounts.value[index].authType
  form.authType = accountAuthType && accountAuthType !== 'CAPTURE' ? accountAuthType : defaultAuthType.value
  editingIndex.value = index
  switchToBindForm()
  if (accountAuthType === 'QR' && isQrBindingSelected.value && Number(boundAccounts.value[index].refreshNeed) === 1) {
    await refreshCurrentAccount()
  }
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
    if (isQrBindingSelected.value) {
      stopQrPolling()
      const refreshRes = await request({
        url: `/user/bind-sessions/refresh/${account.id}`,
        method: 'POST',
      })
      if (!showSheet.value) return
      if (refreshRes.code !== 200 && refreshRes.code !== 202) {
        throw new Error(refreshRes.remark || '刷新失败')
      }
      const data = refreshRes.data || {}
      qrSessionId.value = data.sessionId || ''
      qrStatus.value = data.status || 'STARTING'
      qrStatusMessage.value = data.statusMessage || ''
      qrImageUrl.value = normalizeQrImageUrl(data.qrImageUrl)
      const qrExpiry = data.qrExpiresAt || data.expiresAt
      qrExpiresAt.value = qrExpiry ? new Date(qrExpiry).toLocaleString() : ''
      if (qrSessionId.value) {
        void pollQrStatus()
      }
      showSheetToast('请扫码完成重新授权')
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
        serverId: account.serverId || null,
        authType: form.authType,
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
  if (isBinding.value) return
  if (!canBind.value) {
    showSheetToast('请填写完整信息')
    return
  }
  try {
    isBinding.value = true
    if (isPhoneBindingSelected.value) {
      await submitPhoneBinding()
      return
    }
    const apiData = { ...form, serverId: form.serverId ? Number(form.serverId) : null }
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
      if (await applyServerSelection(res)) return
      await showSheetDialog(res.remark || '操作失败')
    }
  } catch (error) {
    const payload = error?.response?.data
    if (await applyServerSelection(payload)) return
    await showSheetDialog(payload?.remark || error?.message || '网络异常')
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

onUnmounted(() => {
  stopQrPolling()
  if (phoneCooldownTimer) clearInterval(phoneCooldownTimer)
  phoneGeneration++
})

defineExpose({ openSheet, openTransferView })
</script>

<style scoped>
/* ============================================================
   🍎 AccountBindSheet — 粉调磨砂玻璃 iOS 20 风格
   参考 apple-card.css 磨砂体系 + GroupBindCard 品牌粉 #ff6767
   ============================================================ */

.abs-content {
  padding: 8px 16px 12px;
  max-height: calc(100dvh - 88px);
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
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
.abs-server-hint {
  margin: 6px 16px 12px;
  color: #8e8e93;
  font-size: 13px;
}
.abs-current-account {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 48px;
  padding: 8px 16px;
  border-top: 0.5px solid rgba(60, 60, 67, 0.06);
  gap: 12px;
}
.abs-current-account-label {
  width: 48px;
  color: #1d1d1f;
  font-size: 16px;
  font-weight: 500;
  flex-shrink: 0;
  font-family: -apple-system, 'PingFang SC', 'SF Pro Text', sans-serif;
}
.abs-current-account-name {
  flex: 1;
  min-width: 0;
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
.abs-bind-navigation-actions {
  margin-top: 16px;
}
.abs-bind-navigation-actions .abs-btn {
  flex: 1;
  height: 42px;
  margin-top: 0;
  font-size: 14px;
}
.abs-bind-navigation-actions-single .abs-btn {
  flex: 1 1 100%;
}

.abs-transfer-group {
  overflow: hidden;
}
.abs-transfer-content { padding-top: 12px; }
.abs-transfer-target-trigger {
  display: flex;
  width: 100%;
  min-height: 68px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.abs-transfer-target-trigger:active, .abs-transfer-target-option:active { background: rgba(232, 93, 103, 0.08); }
.abs-transfer-target-copy { display: flex; min-width: 0; flex-direction: column; gap: 4px; }
.abs-transfer-target-copy strong { overflow: hidden; color: #242428; font-size: 15px; font-weight: 550; text-overflow: ellipsis; white-space: nowrap; }
.abs-transfer-target-copy small, .abs-transfer-target-option small { color: #85858c; font-size: 12px; }
.abs-transfer-target-list { max-height: 220px; overflow-y: auto; border-top: 1px solid rgba(60, 60, 67, 0.08); }
.abs-transfer-target-option { display: grid; width: 100%; min-height: 56px; grid-template-columns: minmax(0, 1fr) auto; align-content: center; gap: 3px 12px; padding: 8px 16px; border: 0; border-top: 1px solid rgba(60, 60, 67, 0.05); background: transparent; text-align: left; cursor: pointer; }
.abs-transfer-target-option:first-child { border-top: 0; }
.abs-transfer-target-option > span, .abs-transfer-target-option > small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.abs-transfer-target-option > span { color: #29292e; font-size: 14px; }
.abs-transfer-target-option > small { grid-column: 1; }
.abs-transfer-target-option > :last-child { grid-column: 2; grid-row: 1 / span 2; align-self: center; }
.abs-transfer-target-option.is-selected { background: rgba(232, 93, 103, 0.06); }
.abs-transfer-source-trigger {
  display: flex;
  width: 100%;
  min-height: 56px;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border: 0;
  background: transparent;
  color: #29292e;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.abs-transfer-source-trigger:active { background: rgba(232, 93, 103, 0.08); }
.abs-transfer-source-list { max-height: 260px; overflow-y: auto; border-top: 1px solid rgba(60, 60, 67, 0.08); }
.abs-transfer-heading {
  padding: 12px 16px 8px;
  color: #6f6f75;
  font-size: 13px;
  font-weight: 600;
}
.transfer-dropdown-menu {
  --van-dropdown-menu-background: rgba(255, 255, 255, 0.82);
  --van-dropdown-menu-shadow: none;
  --van-dropdown-menu-title-active-text-color: #e85d67;
  --van-dropdown-menu-option-active-color: #e85d67;
  --van-dropdown-menu-title-font-size: 14px;
  border-top: 1px solid rgba(60, 60, 67, 0.06);
}
.transfer-dropdown-menu :deep(.van-dropdown-menu__bar) {
  height: 48px;
  box-shadow: none;
}
.transfer-dropdown-menu :deep(.van-dropdown-menu__title) {
  display: flex;
  width: 100%;
  justify-content: space-between;
  color: #27272b;
}
.transfer-dropdown-menu :deep(.van-dropdown-item__content) {
  max-height: min(42vh, 320px);
  overflow-y: auto;
  border-radius: 0 0 10px 10px;
  background: #fff;
  box-shadow: 0 12px 28px rgba(25, 25, 28, 0.14);
}
.transfer-dropdown-menu :deep(.van-dropdown-item__option) {
  min-height: 48px;
}
.transfer-dropdown-menu :deep(.van-dropdown-item__option--active) {
  background: rgba(232, 93, 103, 0.07);
}
.abs-transfer-option {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 10px;
  min-height: 58px;
  padding: 8px 16px;
  border-right: 0;
  border-bottom: 0;
  border-top: 0.5px solid rgba(60, 60, 67, 0.06);
  background: transparent;
  text-align: left;
  cursor: pointer;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}
.abs-ios-checkbox {
  display: grid;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  place-items: center;
  border: 1.5px solid #a7a7ad;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.72);
  box-sizing: border-box;
  transition: background-color 140ms ease, border-color 140ms ease, transform 140ms ease;
}
.abs-ios-checkbox.checked {
  border-color: #ff6767;
  background: #ff6767;
  box-shadow: 0 2px 5px rgba(255, 103, 103, 0.24);
}
.abs-ios-checkbox.checked::after {
  width: 9px;
  height: 5px;
  border-bottom: 2px solid #fff;
  border-left: 2px solid #fff;
  content: '';
  transform: translateY(-1px) rotate(-45deg);
}
.abs-transfer-option:active .abs-ios-checkbox {
  transform: scale(0.9);
}
.abs-transfer-option-copy {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 3px;
}
.abs-transfer-option-copy strong,
.abs-transfer-option-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.abs-transfer-option-copy strong { color: #1d1d1f; font-size: 15px; font-weight: 550; }
.abs-transfer-option-copy small { color: #8e8e93; font-size: 12px; }
.abs-transfer-hours { color: #ff6767; font-size: 13px; font-weight: 600; white-space: nowrap; }
.abs-transfer-empty { padding: 22px 16px; color: #8e8e93; text-align: center; font-size: 13px; }
.abs-transfer-note { margin: 8px 4px 0; color: #8e8e93; font-size: 12px; line-height: 1.5; }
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
  .abs-transfer-option-copy strong,
  .abs-transfer-target-copy strong, .abs-transfer-target-option > span { color: #f2f2f7; }
  .abs-transfer-target-list { border-top-color: rgba(255, 255, 255, 0.08); }
  .abs-transfer-target-option { border-top-color: rgba(255, 255, 255, 0.06); }
  .abs-transfer-target-option.is-selected { background: rgba(255, 103, 103, 0.12); }
  .abs-transfer-source-trigger { color: #f2f2f7; }
  .abs-transfer-source-list { border-top-color: rgba(255, 255, 255, 0.08); }
  .abs-transfer-option,
  .abs-qr-card {
    border-color: rgba(255, 103, 103, 0.18);
    background: linear-gradient(145deg, rgba(62, 35, 39, 0.88), rgba(30, 30, 35, 0.9));
  }
  .abs-ios-checkbox { border-color: #636366; background: rgba(58, 58, 60, 0.8); }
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

<template>
  <section class="config-import-card apple-card">
    <div class="apple-card-header">
      <cute-icon name="gears" size="20" color="var(--theme-action-text)" />
      <span class="apple-card-title">配置导入</span>
    </div>
    <div class="apple-card-content">
      <button type="button" class="config-import-action apple-cell" @click="openSheet">
        <span class="config-import-copy">
          <span class="apple-cell-title">从其他账号应用</span>
          <span class="apple-cell-label">读取同游戏账号配置，应用后再保存</span>
        </span>
        <app-icon name="arrow" size="16" color="#a6a6ad" />
      </button>
    </div>

    <ModernSheet v-model="showSheet" title="配置导入" :popup-style="{ maxHeight: '78vh' }">
      <div class="config-import-sheet" data-sheet-scroll>
        <p class="config-import-hint">选择一个同游戏账号，将它的自动化配置应用到当前账号。</p>

        <div v-if="!sameGameAccounts.length" class="config-import-empty">
          暂无可用的其他账号
        </div>

        <button
          v-for="account in sameGameAccounts"
          :key="account.id"
          type="button"
          class="config-import-account"
          :class="{ selected: selectedUserId === String(account.id) }"
          :disabled="loading"
          @click="selectSource(account)"
        >
          <span class="config-import-account-copy">
            <strong>{{ account.nickName || account.userName || account.openId || '未命名账号' }}</strong>
            <small>{{ account.userName || account.openId || `账号 ${account.id}` }}</small>
          </span>
          <van-loading v-if="loading && selectedUserId === String(account.id)" size="18" />
          <app-icon v-else-if="selectedUserId === String(account.id)" name="success" size="18" color="var(--theme-action-text)" />
          <app-icon v-else name="arrow" size="16" color="#b0b0b7" />
        </button>

        <div v-if="sourceConfig" class="config-import-preview">
          <div>
            <span class="config-import-preview-label">已读取配置</span>
            <strong>{{ sourceAccountName }}</strong>
          </div>
          <span>{{ configFieldCount }} 项设置</span>
        </div>

        <button
          type="button"
          class="config-import-apply"
          :disabled="!sourceConfig || loading"
          @click="applyConfig"
        >
          应用到当前账号
        </button>
      </div>
    </ModernSheet>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { showNotify } from 'vant'
import request from '@/utils/request'
import ModernSheet from '@/components/ModernSheet.vue'

const props = defineProps({
  accounts: { type: Array, default: () => [] },
  currentUserId: { type: [String, Number], default: '' },
})

const emit = defineEmits(['apply'])
const showSheet = ref(false)
const loading = ref(false)
const selectedUserId = ref('')
const sourceAccount = ref(null)
const sourceConfig = ref(null)

const sameGameAccounts = computed(() =>
  props.accounts.filter(
    (account) =>
      String(account.id) !== String(props.currentUserId) &&
      Number(account.gameId) === Number(props.accounts.find((item) => String(item.id) === String(props.currentUserId))?.gameId),
  ),
)

const sourceAccountName = computed(
  () => sourceAccount.value?.nickName || sourceAccount.value?.userName || '来源账号',
)
const configFieldCount = computed(() =>
  sourceConfig.value && typeof sourceConfig.value === 'object'
    ? Object.keys(sourceConfig.value).length
    : 0,
)

const openSheet = () => {
  selectedUserId.value = ''
  sourceAccount.value = null
  sourceConfig.value = null
  showSheet.value = true
}

const selectSource = async (account) => {
  selectedUserId.value = String(account.id)
  sourceAccount.value = account
  sourceConfig.value = null
  loading.value = true
  try {
    const { code, data, remark } = await request({
      method: 'get',
      url: '/config/get',
      headers: { 'X-Game-User-Id': String(account.id) },
    })
    if (code !== 200 || !data?.config) throw new Error(remark || '读取来源配置失败')
    sourceConfig.value = data.config
  } catch (error) {
    sourceConfig.value = null
    showNotify({ type: 'danger', message: error?.message || '读取来源配置失败' })
  } finally {
    loading.value = false
  }
}

const applyConfig = () => {
  if (!sourceConfig.value) return
  emit('apply', JSON.parse(JSON.stringify(sourceConfig.value)))
  showSheet.value = false
  showNotify({ type: 'success', message: '配置已应用，请保存后生效' })
}

defineExpose({ openSheet })
</script>

<style scoped>
.config-import-action,
.config-import-account,
.config-import-apply {
  font: inherit;
  border: 0;
  cursor: pointer;
}

.config-import-card {
  overflow: hidden;
  margin-bottom: 16px;
}

.config-import-action {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  background: transparent;
  color: #2d3648;
  text-align: left;
}

.config-import-copy,
.config-import-account-copy {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.config-import-account-copy strong {
  font-size: 14px;
  font-weight: 650;
}

.config-import-copy small,
.config-import-account-copy small,
.config-import-hint,
.config-import-preview,
.config-import-empty {
  color: #7c8493;
  font-size: 12px;
}

.config-import-sheet {
  max-height: calc(78vh - 64px);
  overflow-y: auto;
  padding: 0 18px 20px;
}

.config-import-hint {
  margin: 2px 2px 14px;
  line-height: 1.6;
}

.config-import-empty {
  padding: 30px 0;
  text-align: center;
}

.config-import-account {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 12px;
  margin-bottom: 8px;
  border: 1px solid #ececf1;
  border-radius: 12px;
  background: #fff;
  color: #2d3648;
  text-align: left;
}

.config-import-account.selected {
  border-color: rgba(var(--theme-primary-rgb), 0.45);
  background: rgba(var(--theme-primary-rgb), 0.05);
}

.config-import-account:disabled {
  cursor: wait;
  opacity: 0.7;
}

.config-import-preview {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin: 14px 0;
  border-radius: 10px;
  background: #f8f9fb;
}

.config-import-preview > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.config-import-preview strong {
  color: #313b50;
  font-size: 13px;
}

.config-import-preview-label {
  color: #9097a5;
  font-size: 11px;
}

.config-import-apply {
  width: 100%;
  padding: 12px;
  border-radius: 11px;
  background: var(--theme-button-background);
  color: var(--theme-button-text);
  font-weight: 650;
}

.config-import-apply:disabled {
  background: var(--theme-tint);
  cursor: not-allowed;
}
</style>

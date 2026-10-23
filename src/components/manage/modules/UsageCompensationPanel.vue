<template>
  <section class="manage-module usage-compensation">
    <ManageModuleHeader title="消耗补偿" description="按已结束的计费记录补回订阅时长，并通知每个游戏账号。" />

    <div class="manage-panel">
      <div class="compensation-grid">
        <label class="manage-form-row">
          <span class="manage-label">开始时间</span>
          <input v-model="form.rangeStart" type="datetime-local" class="manage-input" />
        </label>
        <label class="manage-form-row">
          <span class="manage-label">结束时间</span>
          <input v-model="form.rangeEnd" type="datetime-local" class="manage-input" />
        </label>
        <label class="manage-form-row">
          <span class="manage-label">补偿比例</span>
          <select v-model.number="form.ratioPercent" class="manage-select">
            <option :value="50">一半（50%）</option>
            <option :value="100">全额（100%）</option>
          </select>
        </label>
      </div>

      <fieldset class="scope-group">
        <legend>游戏</legend>
        <label v-for="game in games" :key="game.id" class="scope-option">
          <input v-model="form.gameIds" type="checkbox" :value="game.id" />
          <span>{{ game.name }}</span>
        </label>
      </fieldset>

      <fieldset class="scope-group">
        <legend>节点 <small>不选择节点表示全部节点</small></legend>
        <div v-if="nodes.length" class="scope-options">
          <label v-for="node in nodes" :key="node.id" class="scope-option">
            <input v-model="form.nodeIds" type="checkbox" :value="node.id" />
            <span>{{ node.name }}</span>
          </label>
        </div>
        <span v-else class="muted">暂无节点记录</span>
      </fieldset>

      <div class="manage-toolbar action-row">
        <button type="button" class="manage-btn manage-btn-ghost" :disabled="loading || executing" @click="preview">
          {{ loading ? '查询中...' : '预览汇总' }}
        </button>
        <button type="button" class="manage-btn manage-btn-primary" :disabled="loading || executing || !summary || (summary.status === 'PREVIEW' ? !summary.matchedUsers : !previewMatchedUsers)" @click="execute">
          {{ executing ? '补偿中...' : '确认补偿并发送站内信' }}
        </button>
      </div>
    </div>

    <div v-if="summary" class="manage-panel summary-panel" aria-live="polite">
      <div class="summary-heading">
        <h3>{{ summary.status === 'DONE' ? '执行结果' : summary.status === 'RUNNING' ? '执行进度' : summary.status === 'PARTIAL' ? '部分执行结果' : '预览汇总' }}</h3>
        <span>每个游戏账号单独补偿、单独通知</span>
      </div>
      <div class="summary-grid">
        <div class="summary-item"><span>可补偿账号</span><strong>{{ summary.matchedUsers }}</strong></div>
        <div class="summary-item"><span>筛选范围计费消耗</span><strong>{{ formatDuration(summary.usageSeconds) }}</strong></div>
        <div class="summary-item"><span>可补偿账号消耗</span><strong>{{ formatDuration(summary.eligibleUsageSeconds) }}</strong></div>
        <div class="summary-item emphasis"><span>预计补偿</span><strong>{{ formatDuration(summary.compensationSeconds) }}</strong></div>
        <div class="summary-item"><span>永久订阅不补</span><strong>{{ summary.permanentSubscriptions }}</strong></div>
        <div class="summary-item"><span>无启用订阅/账号异常</span><strong>{{ summary.excludedUsers }}</strong></div>
        <div v-if="summary.status === 'DONE'" class="summary-item"><span>已完成 / 已跳过 / 失败</span><strong>{{ summary.processedUsers }} / {{ summary.alreadyProcessedUsers }} / {{ summary.failedUsers }}</strong></div>
        <div v-if="summary.status === 'RUNNING' || summary.status === 'PARTIAL' || summary.status === 'DONE'" class="summary-item"><span>批次 / 已扫描账号</span><strong>{{ summary.batchesCompleted }} / {{ summary.batchUsers }}</strong></div>
      </div>
      <p class="summary-note">仅统计选定时段内已结束且按 BILLED 计费的消耗。过期启用订阅可补；永久订阅不补。每批最多处理 500 个账号；相同筛选重试会跳过已处理账号。</p>
      <p v-if="errorMessage" class="error-note">{{ errorMessage }}</p>
    </div>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { showNotify, showConfirmDialog } from 'vant'
import request from '@/utils/request'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'

const toLocalInput = (date) => {
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}
const now = new Date()
const start = new Date(now.getTime() - 24 * 60 * 60 * 1000)
const form = reactive({
  rangeStart: toLocalInput(start),
  rangeEnd: toLocalInput(now),
  ratioPercent: 50,
  gameIds: [4],
  nodeIds: [],
})
const games = ref([])
const nodes = ref([])
const summary = ref(null)
const previewMatchedUsers = ref(0)
const errorMessage = ref('')
const loading = ref(false)
const executing = ref(false)
watch(form, () => {
  summary.value = null
  previewMatchedUsers.value = 0
}, { deep: true })

const payload = () => ({
  rangeStart: form.rangeStart,
  rangeEnd: form.rangeEnd,
  gameIds: form.gameIds,
  nodeIds: form.nodeIds,
  ratioPercent: form.ratioPercent,
})

const loadOptions = async () => {
  try {
    const res = await request({ url: '/manage/time/compensation/options', method: 'GET' })
    if (res.code === 200) {
      games.value = res.data?.games || []
      nodes.value = res.data?.nodes || []
    } else showNotify({ type: 'danger', message: res.remark || '读取筛选项失败' })
  } catch (error) {
    showNotify({ type: 'danger', message: '读取筛选项失败' })
  }
}

const preview = async () => {
  if (!form.rangeStart || !form.rangeEnd || !form.gameIds.length) {
    showNotify({ type: 'warning', message: '请填写时间范围并至少选择一个游戏' })
    return
  }
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await request({ url: '/manage/time/compensation/preview', method: 'POST', data: payload() })
    if (res.code === 200) {
      summary.value = { ...res.data, status: 'PREVIEW' }
      previewMatchedUsers.value = Number(res.data?.matchedUsers) || 0
    }
    else showNotify({ type: 'danger', message: res.remark || '预览失败' })
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '预览失败' })
  } finally {
    loading.value = false
  }
}

const execute = async () => {
  try {
    await showConfirmDialog({
      title: '确认补偿',
      message: `将为 ${summary.value.matchedUsers} 个游戏账号补偿 ${formatDuration(summary.value.compensationSeconds)}，并逐账号发送站内信。`,
      confirmButtonText: '确认执行',
      cancelButtonText: '再检查一下',
    })
  } catch {
    return
  }
  executing.value = true
  errorMessage.value = ''
  const totals = {
    matchedUsers: 0,
    excludedUsers: 0,
    permanentSubscriptions: 0,
    alreadyProcessedUsers: 0,
    usageSeconds: 0,
    eligibleUsageSeconds: 0,
    compensationSeconds: 0,
    processedUsers: 0,
    failedUsers: 0,
    batchUsers: 0,
    batchesCompleted: 0,
  }
  const sumFields = [
    'matchedUsers', 'excludedUsers', 'permanentSubscriptions', 'alreadyProcessedUsers',
    'usageSeconds', 'eligibleUsageSeconds', 'compensationSeconds', 'processedUsers', 'failedUsers', 'batchUsers',
  ]
  let cursorUserId = null
  try {
    while (true) {
      const res = await request({
        url: '/manage/time/compensation/execute',
        method: 'POST',
        data: { ...payload(), cursorUserId },
      })
      if (res.code !== 200) throw new Error(res.remark || '补偿失败')
      const batch = res.data || {}
      for (const key of sumFields) totals[key] += Number(batch[key]) || 0
      totals.batchesCompleted += 1
      summary.value = { ...totals, status: 'RUNNING' }
      if (!batch.hasMore) break

      const nextCursor = String(batch.nextCursorUserId || '')
      if (!/^\d+$/.test(nextCursor) || (cursorUserId && BigInt(nextCursor) <= BigInt(cursorUserId))) {
        throw new Error('补偿批次游标无效，请使用相同筛选重新执行')
      }
      cursorUserId = nextCursor
    }
    summary.value = { ...totals, status: 'DONE' }
    showNotify({ type: totals.failedUsers ? 'warning' : 'success', message: '补偿处理完成' })
  } catch (error) {
    errorMessage.value = error.message || '补偿请求失败'
    if (totals.batchesCompleted) summary.value = { ...totals, status: 'PARTIAL' }
    showNotify({ type: 'danger', message: errorMessage.value })
  } finally {
    executing.value = false
  }
}

const formatDuration = (value = 0) => {
  const seconds = Math.max(0, Number(value) || 0)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60
  return `${hours}小时${minutes}分${remainder}秒`
}

onMounted(loadOptions)
</script>

<style scoped>
.compensation-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(180px, 1fr));
  gap: 14px;
}
.scope-group {
  display: flex;
  flex-wrap: wrap;
  gap: 9px 18px;
  margin: 22px 0 0;
  padding: 12px 0 0;
  border: 0;
  border-top: 1px solid var(--manage-border);
}
.scope-group legend {
  padding-right: 10px;
  color: var(--manage-text);
  font-size: 13px;
  font-weight: 700;
}
.scope-group legend small { color: var(--manage-muted); font-weight: 400; }
.scope-options { display: flex; flex-wrap: wrap; gap: 9px 18px; }
.scope-option { display: inline-flex; align-items: center; gap: 7px; color: var(--manage-text); font-size: 13px; }
.scope-option input { accent-color: var(--manage-accent, #16856b); }
.muted, .summary-heading span { color: var(--manage-muted); font-size: 12px; }
.action-row { justify-content: flex-end; gap: 10px; margin-top: 22px; }
.summary-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.summary-heading h3 { margin: 0; font-size: 16px; color: var(--manage-text); }
.summary-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--manage-border); margin-top: 14px; }
.summary-item { display: grid; gap: 6px; padding: 15px 10px 13px 0; border-bottom: 1px solid var(--manage-border); }
.summary-item span { color: var(--manage-muted); font-size: 12px; }
.summary-item strong { color: var(--manage-text); font-size: 18px; font-weight: 650; overflow-wrap: anywhere; }
.summary-item.emphasis strong { color: var(--manage-accent, #087d65); }
.summary-note, .error-note { margin: 13px 0 0; color: var(--manage-muted); font-size: 12px; line-height: 1.6; }
.error-note { color: #b42318; }
@media (max-width: 720px) {
  .compensation-grid { grid-template-columns: 1fr; }
  .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .action-row { align-items: stretch; flex-direction: column; }
}
</style>

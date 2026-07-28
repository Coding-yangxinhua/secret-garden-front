<template>
  <section class="manage-module">
    <ManageModuleHeader title="节点管理" description="配置节点能力，管理 Agent 与 Worker 生命周期。" />

    <div class="node-summary-grid">
      <div class="node-stat-tile"><span>节点</span><strong>{{ stats.total }}</strong></div>
      <div class="node-stat-tile"><span>Agent 在线</span><strong>{{ stats.online }}</strong></div>
      <div class="node-stat-tile"><span>Worker 运行</span><strong>{{ stats.running }}</strong></div>
      <div class="node-stat-tile"><span>未配置</span><strong>{{ stats.unconfigured }}</strong></div>
      <div class="node-stat-tile"><span>运行账号</span><strong>{{ stats.users }}</strong></div>
      <div class="node-stat-tile"><span>CPU</span><strong>{{ stats.cpu }}</strong></div>
    </div>

    <WorkerArtifactPanel :nodes="nodeList" :games="games" @published="refresh" />

    <div class="manage-panel">
      <div class="manage-toolbar">
        <button type="button" class="manage-btn manage-btn-ghost" @click="refresh">刷新</button>
      </div>

      <div v-if="nodeList.length" class="node-card-grid">
        <article v-for="node in nodeList" :key="node.nodeId" class="node-card">
          <div class="node-card-head">
            <div class="node-title-wrap">
              <div class="node-title">{{ node.displayName || '未命名节点' }}</div>
              <div class="node-host" :title="node.nodeId">{{ node.nodeId }}</div>
            </div>
            <span class="manage-badge" :class="healthClass(node.healthState)">
              {{ healthLabel(node.healthState) }}
            </span>
          </div>

          <div class="node-state-row">
            <span class="manage-badge" :class="node.routingRole === 'TEST' ? 'warning' : ''">
              {{ node.routingRole === 'TEST' ? '测试节点' : '正式节点' }}
            </span>
            <span class="manage-badge">{{ lifecycleLabel(node.lifecycleState) }}</span>
            <span class="manage-badge" :class="node.workerState === 'WORKER_RUNNING' ? 'success' : ''">
              {{ workerLabel(node.workerState) }}
            </span>
            <span class="manage-badge" :class="configClass(node.configApplyStatus)">
              配置 {{ configLabel(node.configApplyStatus) }}
            </span>
            <span class="manage-badge" :class="artifactClass(node.artifactApplyStatus)">
              制品 {{ artifactLabel(node.artifactApplyStatus) }}
            </span>
            <span v-if="node.capacityWarning" class="manage-badge warning">
              容量已达提醒阈值
            </span>
          </div>

          <div class="node-metric-grid">
            <div class="node-metric">
              <span>分配账号 / 提醒阈值</span>
              <strong>{{ node.assignedCount }} / {{ node.softCapacity || '-' }}</strong>
            </div>
            <div class="node-metric"><span>CPU</span><strong>{{ node.cpuCores || 0 }}</strong></div>
            <div class="node-metric"><span>制品版本</span><strong>{{ node.appliedArtifactVersion || 0 }}/{{ node.desiredArtifactVersion || 0 }}</strong></div>
          </div>

          <div class="node-card-meta">
            <span>{{ node.hostName || '-' }} · {{ node.hostAddress || '-' }}</span>
            <span>Worker {{ node.workerVersion || '-' }} · {{ node.workerManaged ? 'Agent 管理' : '外部运行' }}</span>
            <span>配置 {{ node.appliedConfigVersion || 0 }}/{{ node.desiredConfigVersion || 0 }}</span>
            <span>最后在线 {{ formatTime(node.lastSeenAt) }}</span>
          </div>

          <div v-if="node.configApplyError" class="node-error">{{ node.configApplyError }}</div>
          <div v-if="node.artifactApplyError" class="node-error">{{ node.artifactApplyError }}</div>

          <div class="node-card-actions">
            <button type="button" class="manage-btn manage-btn-ghost" @click="changeRoutingRole(node)">
              {{ node.routingRole === 'TEST' ? '转为正式节点' : '设为测试节点' }}
            </button>
            <button type="button" class="manage-btn manage-btn-ghost" :disabled="!canConfigure(node)" @click="openConfig(node)">
              配置
            </button>
            <button v-if="canActivate(node)" type="button" class="manage-btn manage-btn-primary" @click="changeLifecycle(node, 'ACTIVE')">
              启用
            </button>
            <button v-if="node.lifecycleState === 'ACTIVE'" type="button" class="manage-btn manage-btn-ghost" @click="changeLifecycle(node, 'DRAINING')">
              排空
            </button>
            <button v-if="canDisable(node)" type="button" class="manage-btn manage-btn-ghost" @click="changeLifecycle(node, 'DISABLED')">
              停用
            </button>
            <button v-if="node.lifecycleState === 'DISABLED'" type="button" class="manage-btn manage-btn-ghost" @click="changeLifecycle(node, 'MAINTENANCE')">
              维护
            </button>
          </div>
        </article>
      </div>

      <ManageEmptyState v-else title="暂无节点" description="Agent 连接后会自动注册并显示在这里。" />
    </div>

    <ModernSheet v-model="showConfig" title="节点配置">
      <form class="node-config-form" data-sheet-scroll @submit.prevent="saveConfig">
        <label>节点名称<input v-model.trim="form.displayName" required /></label>
        <fieldset>
          <legend>支持游戏</legend>
          <label v-for="game in games" :key="game.id" class="check-row">
            <input v-model="form.supportedGameIds" type="checkbox" :value="game.id" />{{ game.name }}
          </label>
        </fieldset>
        <label>容量提醒阈值<input v-model.number="form.maxSessions" type="number" min="1" required /></label>
        <label>每秒启动速率<input v-model.number="form.maxStartsPerSecond" type="number" min="0.1" step="0.1" required /></label>
        <label>Worker 控制端口<input v-model.number="form.workerControlPort" type="number" min="1" max="65535" required /></label>
        <label>JVM 参数<input v-model="form.workerJvmArgs" placeholder="-Xms512m -Xmx2g" /></label>
        <div class="node-config-actions">
          <button type="submit" class="manage-btn manage-btn-primary" :disabled="savingConfig">
            保存配置
          </button>
        </div>
      </form>
    </ModernSheet>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { showConfirmDialog, showNotify } from 'vant'
import request from '@/utils/request'
import ModernSheet from '@/components/ModernSheet.vue'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'
import WorkerArtifactPanel from '@/components/manage/modules/WorkerArtifactPanel.vue'

const games = [
  { id: 1, name: '秘密花园' },
  { id: 2, name: '深海花园' },
  { id: 3, name: '我的花园世界' },
]
const nodeList = ref([])
const showConfig = ref(false)
const savingConfig = ref(false)
const editingNodeId = ref('')
const form = reactive({
  displayName: '', supportedGameIds: [], maxSessions: 60, maxStartsPerSecond: 15,
  nodeGroup: '', proxyPolicy: '', workerJvmArgs: '', workerControlPort: 4888,
})

const stats = computed(() => ({
  total: nodeList.value.length,
  online: nodeList.value.filter((node) => node.healthState === 'ONLINE').length,
  running: nodeList.value.filter((node) => node.workerState === 'WORKER_RUNNING').length,
  unconfigured: nodeList.value.filter((node) => node.lifecycleState === 'UNCONFIGURED').length,
  users: nodeList.value.reduce((sum, node) => sum + node.userIds.length, 0),
  cpu: nodeList.value.reduce((sum, node) => sum + (node.cpuCores || 0), 0),
}))

const parseJsonArray = (value) => {
  if (!value) return []
  try { return Array.isArray(value) ? value : JSON.parse(value) } catch { return [] }
}
const parseConfig = (node) => {
  if (!node.desiredConfigJson) return {}
  try { return JSON.parse(node.desiredConfigJson) } catch { return {} }
}
const processNodeData = (data) => (Array.isArray(data) ? data : []).map((node) => {
  const userIds = parseJsonArray(node.observedUserIds)
  const config = parseConfig(node)
  const assignedCount = Number(node.assignedSessionCount ?? userIds.length)
  const softCapacity = Number(config.maxSessions || 0)
  return {
    ...node,
    userIds,
    assignedCount,
    softCapacity,
    capacityWarning: softCapacity > 0 && assignedCount >= softCapacity,
  }
}).sort((a, b) => (a.displayName || a.nodeId).localeCompare(b.displayName || b.nodeId))

const refresh = async () => {
  try {
    const res = await request({ url: '/manage/status', method: 'GET' })
    if (res.code === 200) nodeList.value = processNodeData(res.data)
  } catch (error) {
    showNotify({ type: 'danger', message: '节点数据请求失败: ' + (error.message || error) })
  }
}

const openConfig = (node) => {
  const config = parseConfig(node)
  editingNodeId.value = node.nodeId
  Object.assign(form, {
    displayName: config.displayName || node.displayName || '',
    supportedGameIds: [...(config.supportedGameIds || [])],
    maxSessions: config.maxSessions || 60,
    maxStartsPerSecond: config.maxStartsPerSecond || 15,
    workerControlPort: config.workerControlPort || 4888,
    nodeGroup: config.nodeGroup || '',
    proxyPolicy: config.proxyPolicy || '',
    workerJvmArgs: config.workerJvmArgs || '',
  })
  showConfig.value = true
}

const saveConfig = async () => {
  if (!form.supportedGameIds.length) {
    showNotify({ type: 'warning', message: '至少选择一个支持游戏' })
    return
  }
  savingConfig.value = true
  try {
    const res = await request({
      url: `/manage/node/${encodeURIComponent(editingNodeId.value)}/config`, method: 'PUT',
      data: { ...form, supportedGameIds: [...form.supportedGameIds] },
    })
    if (res.code !== 200) throw new Error(res.remark || '配置保存失败')
    showConfig.value = false
    showNotify({ type: 'success', message: '配置已下发，等待 Agent 应用' })
    await refresh()
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '配置保存失败' })
  } finally { savingConfig.value = false }
}

const changeLifecycle = async (node, target) => {
  try {
    const res = await request({
      url: `/manage/node/${encodeURIComponent(node.nodeId)}/lifecycle`, method: 'POST', params: { target },
    })
    if (res.code !== 200) throw new Error(res.remark || '节点操作失败')
    showNotify({ type: 'success', message: `节点状态已变更为 ${lifecycleLabel(target)}` })
    await refresh()
  } catch (error) { showNotify({ type: 'danger', message: error.message || '节点操作失败' }) }
}

const changeRoutingRole = async (node) => {
  const target = node.routingRole === 'TEST' ? 'NORMAL' : 'TEST'
  const targetLabel = target === 'TEST' ? '测试节点' : '正式节点'
  try {
    await showConfirmDialog({
      title: `设为${targetLabel}`,
      message: node.assignedCount > 0
        ? `该节点当前分配了 ${node.assignedCount} 个账号。用途变化后，不匹配的账号会通过安全迁移流程重新分配。`
        : `确认将“${node.displayName || node.nodeId}”设为${targetLabel}？`,
      confirmButtonText: '确认切换',
    })
    const res = await request({
      url: `/manage/node/${encodeURIComponent(node.nodeId)}/routing-role`,
      method: 'PUT',
      params: { routingRole: target },
    })
    if (res.code !== 200) throw new Error(res.remark || '节点用途切换失败')
    showNotify({ type: 'success', message: `已设为${targetLabel}` })
    await refresh()
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    showNotify({ type: 'danger', message: error.message || '节点用途切换失败' })
  }
}

const canConfigure = (node) => ['UNCONFIGURED', 'DISABLED', 'MAINTENANCE'].includes(node.lifecycleState)
const canActivate = (node) => ['DISABLED', 'MAINTENANCE'].includes(node.lifecycleState)
  && node.healthState === 'ONLINE' && node.configApplyStatus === 'APPLIED'
  && node.desiredConfigVersion === node.appliedConfigVersion
const canDisable = (node) => ['DRAINING', 'MAINTENANCE'].includes(node.lifecycleState)
const healthClass = (state) => state === 'ONLINE' ? 'success' : state === 'SUSPECT' ? 'warning' : 'danger'
const configClass = (state) => state === 'APPLIED' ? 'success' : state === 'REJECTED' ? 'danger' : 'warning'
const artifactClass = (state) => state === 'APPLIED' ? 'success' : ['FAILED', 'ROLLED_BACK'].includes(state) ? 'danger' : 'warning'
const healthLabel = (state) => ({ ONLINE: '在线', SUSPECT: '连接中断', OFFLINE: '离线', UNKNOWN: '未知' })[state] || state
const lifecycleLabel = (state) => ({ UNCONFIGURED: '未配置', ACTIVE: '已启用', DRAINING: '排空中', DISABLED: '已停用', MAINTENANCE: '维护中', RETIRED: '已退役' })[state] || state
const workerLabel = (state) => ({ WORKER_RUNNING: 'Worker 运行中', WORKER_STOPPED: 'Worker 已停止', WORKER_STARTING: 'Worker 启动中', WORKER_STOPPING: 'Worker 停止中', WORKER_RESTARTING: 'Worker 重启中', WORKER_FAILED: 'Worker 异常' })[state] || 'Worker 未知'
const configLabel = (state) => ({ NOT_CONFIGURED: '未配置', PENDING: '待应用', APPLYING: '应用中', APPLIED: '已应用', REJECTED: '被拒绝' })[state] || state
const artifactLabel = (state) => ({ NOT_CONFIGURED: '未配置', PENDING: '等待排空', DOWNLOADING: '更新中', APPLIED: '已应用', FAILED: '失败', ROLLED_BACK: '已回滚' })[state] || state
const formatTime = (value) => value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '-'

onMounted(refresh)
defineExpose({ refresh })
</script>

<style scoped>
.node-summary-grid { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:8px; margin-bottom:10px; }
.node-stat-tile { min-height:54px; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:9px 10px; border:1px solid var(--manage-border); border-radius:8px; background:#fff; }
.node-stat-tile span,.node-metric span { color:var(--manage-muted); font-size:12px; }
.node-stat-tile strong { font-size:18px; font-variant-numeric:tabular-nums; }
.manage-toolbar { display:flex; justify-content:flex-end; margin-bottom:10px; }
.node-card-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:10px; }
.node-card { min-width:0; padding:12px; border:1px solid var(--manage-border); border-radius:8px; background:#fff; }
.node-card-head { display:flex; align-items:flex-start; justify-content:space-between; gap:8px; }
.node-title-wrap { min-width:0; }
.node-title { font-size:14px; font-weight:800; }
.node-host { margin-top:3px; overflow:hidden; color:var(--manage-muted); font-size:11px; text-overflow:ellipsis; white-space:nowrap; }
.node-state-row { display:flex; flex-wrap:wrap; gap:5px; margin-top:10px; }
.node-metric-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin-top:10px; }
.node-metric { padding:7px 8px; border-radius:7px; background:#f7faff; }
.node-metric strong { display:block; margin-top:3px; font-size:14px; overflow-wrap:anywhere; }
.node-card-meta { display:grid; gap:4px; margin-top:9px; color:#435369; font-size:11px; }
.node-error { margin-top:8px; padding:7px; border-radius:6px; background:#fff1f0; color:#b42318; font-size:11px; overflow-wrap:anywhere; }
.node-card-actions { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.node-config-form { max-height:70vh; overflow:auto; padding:4px 16px 20px; }
.node-config-form > label { display:grid; gap:5px; margin-top:12px; color:var(--manage-text); font-size:13px; }
.node-config-form input { width:100%; min-height:38px; box-sizing:border-box; padding:7px 9px; border:1px solid var(--manage-border); border-radius:7px; font:inherit; }
.node-config-form fieldset { margin:12px 0 0; padding:8px 10px; border:1px solid var(--manage-border); border-radius:7px; }
.node-config-form legend { padding:0 4px; font-size:13px; }
.node-config-form .check-row { display:flex; align-items:center; gap:7px; min-height:30px; font-size:13px; }
.node-config-form .check-row input { width:16px; min-height:16px; }
.node-config-actions { display:flex; justify-content:flex-end; margin-top:16px; }
@media (max-width:768px) { .node-summary-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; } .node-stat-tile { min-height:44px; padding:6px 7px; flex-direction:column; align-items:flex-start; } .node-card-grid { grid-template-columns:1fr; } }
</style>

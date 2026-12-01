<template>
  <section class="manage-module">
    <ManageModuleHeader
      title="节点管理"
      description="配置节点能力，管理 Agent 与 Worker 生命周期。"
    />

    <div class="node-summary-grid">
      <div class="node-stat-tile">
        <span>节点</span><strong>{{ stats.total }}</strong>
      </div>
      <div class="node-stat-tile">
        <span>Agent 在线</span><strong>{{ stats.online }}</strong>
      </div>
      <div class="node-stat-tile">
        <span>Worker 运行</span><strong>{{ stats.running }}</strong>
      </div>
      <div class="node-stat-tile">
        <span>未配置</span><strong>{{ stats.unconfigured }}</strong>
      </div>
      <div class="node-stat-tile">
        <span>运行账号</span><strong>{{ stats.users }}</strong>
      </div>
      <div class="node-stat-tile">
        <span>Worker 异常</span><strong>{{ stats.runtimeProblems }}</strong>
      </div>
    </div>

    <div class="manage-panel">
      <div class="manage-toolbar">
        <div class="manage-log-links" aria-label="服务日志">
          <button
            type="button"
            class="manage-btn manage-btn-ghost node-log-btn"
            title="查看全部 Center 日志"
            @click="openServiceLogs('center')"
          >
            Center 日志
          </button>
          <button
            type="button"
            class="manage-btn manage-btn-ghost node-log-btn"
            title="查看全部 Agent 日志"
            @click="openServiceLogs('agent')"
          >
            Agent 日志
          </button>
          <button
            type="button"
            class="manage-btn manage-btn-ghost node-log-btn"
            title="查看全部 Worker 日志"
            @click="openServiceLogs('worker')"
          >
            Worker 日志
          </button>
        </div>
        <button type="button" class="manage-btn manage-btn-ghost" @click="refresh">刷新</button>
      </div>

      <div v-if="nodeList.length" class="node-card-grid">
        <article
          v-for="node in nodeList"
          :key="node.nodeId"
          class="node-card"
          :class="{ expanded: isNodeExpanded(node.nodeId) }"
          role="button"
          tabindex="0"
          :aria-expanded="isNodeExpanded(node.nodeId)"
          @click="toggleNode(node.nodeId)"
          @keydown.enter.prevent="toggleNode(node.nodeId)"
          @keydown.space.prevent="toggleNode(node.nodeId)"
        >
          <div class="node-card-head">
            <div class="node-title-wrap">
              <div class="node-title-line">
                <div class="node-title">{{ node.displayName || '未命名节点' }}</div>
              </div>
            </div>
            <span class="node-overall-state" :class="node.presentation.tone">
              <i aria-hidden="true"></i>{{ node.presentation.label }}
            </span>
          </div>

          <div v-if="isNodeExpanded(node.nodeId)" class="node-expanded-content" @click.stop>
            <div class="node-expanded-identity">
              <span class="node-role" :class="{ test: node.routingRole === 'TEST' }">{{
                node.routingRole === 'TEST' ? '测试节点' : '正式节点'
              }}</span
              ><span class="node-host" :title="node.nodeId">{{ node.nodeId }}</span>
            </div>
            <p class="node-state-description">{{ node.presentation.description }}</p>

            <div v-if="node.capacityWarning" class="node-notice">
              账号数已达到提醒阈值；仍会继续分配，请关注节点负载。
            </div>

            <div class="node-metric-grid">
              <div class="node-metric">
                <span>已分配账号</span>
                <strong>{{ node.assignedCount }}</strong>
                <small>提醒阈值 {{ node.softCapacity || '未设置' }}</small>
              </div>
              <div class="node-metric node-metric--games">
                <span>支持游戏</span>
                <strong>{{ node.supportedGameLabel }}</strong>
              </div>
              <div class="node-metric">
                <span>计算资源</span>
                <strong>{{ node.cpuCores || 0 }} 核</strong>
                <small>{{ formatBytes(node.memoryBytes) }} 内存</small>
              </div>
            </div>

            <details class="node-runtime-details" :open="node.runtimeHealth.tone === 'danger'">
              <summary>
                <span>Worker 运行负载</span>
                <span class="runtime-health" :class="node.runtimeHealth.tone">{{
                  node.runtimeHealth.label
                }}</span>
              </summary>
              <div v-if="node.workerRuntimeMetrics" class="pool-health-grid">
                <p class="runtime-summary">
                  {{ node.workerRuntimeMetrics.summary || node.runtimeHealth.label }}
                </p>
                <div class="runtime-kpi-grid">
                  <div>
                    <span>Robot</span><strong>{{ runtimeValue(node, 'robots', 'running') }}</strong
                    ><small>运行中</small>
                  </div>
                  <div>
                    <span>公平队列</span><strong>{{ runtimeValue(node, 'robots', 'ready') }}</strong
                    ><small>等待执行</small>
                  </div>
                  <div :class="{ danger: runtimeValue(node, 'robots', 'starved') > 0 }">
                    <span>饥饿</span><strong>{{ runtimeValue(node, 'robots', 'starved') }}</strong
                    ><small>等待过久</small>
                  </div>
                  <div>
                    <span>最长等待</span
                    ><strong>{{
                      formatDuration(node.workerRuntimeMetrics.robots?.oldestReadyWaitMillis)
                    }}</strong
                    ><small>action</small>
                  </div>
                  <div
                    :class="{
                      danger: runtimeValue(node, 'robots', 'robotsWithoutProgressInWindow') > 0,
                    }"
                  >
                    <span>无进展</span
                    ><strong>{{
                      runtimeValue(node, 'robots', 'robotsWithoutProgressInWindow')
                    }}</strong
                    ><small>Robot / 60秒</small>
                  </div>
                </div>
                <div class="pool-health-row">
                  <strong>action</strong>
                  <span
                    >活跃 {{ poolValue(node, 'normal', 'active') }}/{{
                      poolValue(node, 'normal', 'maxPoolSize')
                    }}</span
                  >
                  <span>HTTP 等待 {{ runtimeValue(node, 'robots', 'parkedHttpWaits') }}</span>
                  <span>公平队列 {{ runtimeValue(node, 'robots', 'ready') }} 个 Robot</span>
                  <span>已完成 {{ poolValue(node, 'normal', 'completedTaskCount') }}</span>
                  <span
                    >窗口完成 {{ poolValue(node, 'normal', 'completedTaskCountInWindow') }} · 拒绝
                    {{ poolValue(node, 'normal', 'rejectedTaskCountInWindow') }}</span
                  >
                </div>
                <div class="pool-health-row">
                  <strong>actor</strong>
                  <span
                    >活跃 {{ runtimeValue(node, 'actor', 'active') }}/{{
                      runtimeValue(node, 'actor', 'maxPoolSize')
                    }}</span
                  >
                  <span
                    >队列 {{ runtimeValue(node, 'actor', 'queueSize') }} · mailbox
                    {{ runtimeValue(node, 'actor', 'mailboxDepth') }}</span
                  >
                  <span>已处理 {{ runtimeValue(node, 'actor', 'processedEvents') }}</span>
                </div>
                <div class="pool-health-row">
                  <strong>request</strong>
                  <span>跟踪 {{ runtimeValue(node, 'requests', 'tracked') }}</span>
                  <span>待重投 {{ runtimeValue(node, 'requests', 'undelivered') }}</span>
                  <span
                    >最老未确认
                    {{
                      formatDuration(node.workerRuntimeMetrics.requests?.oldestUnacknowledgedMillis)
                    }}</span
                  >
                  <span
                    >准入等待 {{ runtimeValue(node, 'requests', 'admissionWaits') }} /
                    {{
                      formatDuration(node.workerRuntimeMetrics.requests?.oldestAdmissionWaitMillis)
                    }}</span
                  >
                  <span
                    >提交排队 {{ runtimeValue(node, 'requests', 'submitQueued') }} /
                    {{
                      formatDuration(node.workerRuntimeMetrics.requests?.oldestSubmitQueuedMillis)
                    }}</span
                  >
                  <span
                    >提交执行 {{ runtimeValue(node, 'requests', 'transportExecuting') }} /
                    {{
                      formatDuration(
                        node.workerRuntimeMetrics.requests?.oldestTransportExecutingMillis,
                      )
                    }}</span
                  >
                  <span
                    >回调等待 {{ runtimeValue(node, 'requests', 'waitingCallbacks') }} /
                    {{
                      formatDuration(node.workerRuntimeMetrics.requests?.oldestCallbackWaitMillis)
                    }}</span
                  >
                </div>
                <div v-if="node.workerRuntimeMetrics.resources" class="pool-health-row">
                  <strong>资源</strong>
                  <span
                    >Heap
                    {{
                      (Number(node.workerRuntimeMetrics.resources.heapUsedRate || 0) * 100).toFixed(
                        1,
                      )
                    }}%</span
                  >
                  <span>线程 {{ runtimeValue(node, 'resources', 'threadCount') }}</span>
                  <span
                    >GC
                    {{
                      formatDuration(node.workerRuntimeMetrics.resources.gcCollectionTimeMillis)
                    }}</span
                  >
                </div>
                <div v-if="node.workerRuntimeMetrics.proxyAdmission" class="pool-health-row">
                  <strong>proxy</strong>
                  <span
                    >可用 {{ runtimeValue(node, 'proxyAdmission', 'locallyAvailableRoutes') }}/{{
                      runtimeValue(node, 'proxyAdmission', 'configuredRoutes')
                    }}</span
                  >
                  <span
                    >占用 {{ runtimeValue(node, 'proxyAdmission', 'localReservations') }} · 获准
                    {{ runtimeValue(node, 'proxyAdmission', 'granted') }}</span
                  >
                  <span
                    >轮次等待 {{ runtimeValue(node, 'proxyAdmission', 'workerTurnDenied') }} ·
                    本地容量拒绝 {{ runtimeValue(node, 'proxyAdmission', 'capacityDenied') }}</span
                  >
                  <span
                    >限流空结果 {{ runtimeValue(node, 'proxyAdmission', 'limitedEmpty') }} ·
                    全池冷却 {{ runtimeValue(node, 'proxyAdmission', 'allRoutesCooling') }} · Redis
                    异常 {{ runtimeValue(node, 'proxyAdmission', 'redisUnavailable') }}</span
                  >
                </div>
                <div v-if="node.workerRuntimeMetrics.refresh" class="pool-health-row">
                  <strong>刷新</strong>
                  <span>冷却跳过 {{ runtimeValue(node, 'refresh', 'cooldownWaits') }}</span>
                  <span>代理等待 {{ runtimeValue(node, 'refresh', 'proxyWaits') }}</span>
                  <span>实际提交 {{ runtimeValue(node, 'refresh', 'submitted') }}</span>
                  <span>有效响应 {{ runtimeValue(node, 'refresh', 'validResponses') }}</span>
                  <span>限流空结果 {{ runtimeValue(node, 'refresh', 'limitedEmpty') }}</span>
                  <span>传输失败 {{ runtimeValue(node, 'refresh', 'transportFailures') }}</span>
                </div>
                <div v-if="node.workerRuntimeMetrics.reasonCodes?.length" class="runtime-reasons">
                  {{ node.workerRuntimeMetrics.reasonCodes.map(reasonLabel).join(' · ') }}
                </div>
                <small
                  >采集于
                  {{ formatEpochTime(node.workerRuntimeMetrics.collectedAtEpochMs) }}；运行健康与
                  Agent 连接状态独立。</small
                >
              </div>
              <p v-else>Worker 尚未上报结构化线程池信息，可能需要更新 Worker 与 Agent 程序。</p>
            </details>

            <details class="node-technical-details" :open="node.presentation.tone === 'danger'">
              <summary>
                <span>技术信息</span>
                <span>{{ versionSummary(node) }}</span>
              </summary>
              <dl>
                <div>
                  <dt>主机</dt>
                  <dd>{{ node.hostName || '-' }} · {{ node.hostAddress || '-' }}</dd>
                </div>
                <div>
                  <dt>Agent</dt>
                  <dd>{{ healthLabel(node.healthState) }} · v{{ node.agentVersion || '-' }}</dd>
                </div>
                <div>
                  <dt>Worker</dt>
                  <dd>
                    {{ workerLabel(node.workerState) }} · v{{ node.workerVersion || '-' }} ·
                    {{ node.workerManaged ? 'Agent 管理' : '外部运行' }}
                  </dd>
                </div>
                <div>
                  <dt>配置</dt>
                  <dd>
                    {{ configLabel(node.configApplyStatus) }} ·
                    {{ versionProgress(node.appliedConfigVersion, node.desiredConfigVersion) }}
                  </dd>
                </div>
                <div>
                  <dt>程序包</dt>
                  <dd>
                    {{ artifactLabel(node.artifactApplyStatus) }} ·
                    {{ versionProgress(node.appliedArtifactVersion, node.desiredArtifactVersion) }}
                  </dd>
                </div>
                <div>
                  <dt>最近上报</dt>
                  <dd :title="formatTime(node.lastSeenAt)">
                    {{ formatRelativeTime(node.lastSeenAt) }}
                  </dd>
                </div>
              </dl>
            </details>

            <div v-if="node.configApplyError" class="node-error">{{ node.configApplyError }}</div>
            <div v-if="node.artifactApplyError" class="node-error">
              {{ node.artifactApplyError }}
            </div>

            <div class="node-card-actions">
              <button
                type="button"
                class="manage-btn manage-btn-ghost node-log-btn"
                title="查看 Worker 日志"
                @click="openServiceLogs('worker', node)"
              >
                Worker 日志
              </button>
              <button
                type="button"
                class="manage-btn manage-btn-ghost"
                @click="changeRoutingRole(node)"
              >
                {{ node.routingRole === 'TEST' ? '转为正式节点' : '设为测试节点' }}
              </button>
              <button
                type="button"
                class="manage-btn manage-btn-ghost"
                :disabled="!canConfigure(node)"
                :title="configureHint(node)"
                @click="openConfig(node)"
              >
                配置
              </button>
              <button
                v-if="canActivate(node)"
                type="button"
                class="manage-btn manage-btn-primary"
                @click="changeLifecycle(node, 'ACTIVE')"
              >
                启用节点
              </button>
              <button
                v-if="canRequestDisable(node)"
                type="button"
                class="manage-btn manage-btn-ghost"
                @click="changeLifecycle(node, 'DISABLED')"
              >
                {{ isWorkerStarting(node) ? '停止启动' : '停用节点' }}
              </button>
              <button
                v-else-if="isDisabling(node)"
                type="button"
                class="manage-btn manage-btn-ghost"
                disabled
              >
                停用中…
              </button>
              <button
                v-if="node.lifecycleState === 'DISABLED'"
                type="button"
                class="manage-btn manage-btn-ghost"
                @click="changeLifecycle(node, 'MAINTENANCE')"
              >
                维护
              </button>
              <button
                v-if="canRetire(node)"
                type="button"
                class="manage-btn manage-btn-danger"
                @click="retireOfflineNode(node)"
              >
                退役节点
              </button>
            </div>
          </div>
        </article>
      </div>

      <ManageEmptyState
        v-else
        title="暂无节点"
        description="Agent 连接后会自动注册并显示在这里。"
      />
    </div>

    <div class="manage-panel test-routing-panel">
      <div class="test-routing-heading">
        <div>
          <h3>测试分流</h3>
          <p>将指定游戏账号固定运行在测试节点，便于实际使用验证。</p>
        </div>
      </div>
      <TestNodeConfig />
    </div>

    <ModernSheet v-model="showConfig" title="节点配置">
      <form class="node-config-form" data-sheet-scroll @submit.prevent="saveConfig">
        <label>节点名称<input v-model.trim="form.displayName" required /></label>
        <fieldset>
          <legend>支持游戏</legend>
          <label v-for="game in games" :key="game.id" class="check-row">
            <input v-model="form.supportedGameIds" type="checkbox" :value="game.id" />{{
              game.name
            }}
          </label>
        </fieldset>
        <label
          >容量提醒阈值<input v-model.number="form.maxSessions" type="number" min="1" required
        /></label>
        <label
          >每秒启动速率<input
            v-model.number="form.maxStartsPerSecond"
            type="number"
            min="0.1"
            step="0.1"
            required
        /></label>
        <label
          >Worker 控制端口<input
            v-model.number="form.workerControlPort"
            type="number"
            min="1"
            max="65535"
            required
        /></label>
        <label
          >JVM 参数<input v-model="form.workerJvmArgs" :placeholder="DEFAULT_WORKER_JVM_ARGS"
        /></label>
        <div v-if="liveChangedFields.length" class="node-config-impact">
          <strong>保存后立即影响后续调度</strong>
          <span>{{ liveChangedFields.join('、') }}可以在线修改；不会自动停止或迁移当前运行账号。</span>
        </div>
        <div v-if="restartChangedFields.length" class="node-config-impact">
          <strong>保存后将在 Worker 下次启动时生效</strong>
          <span>{{ restartChangedFields.join('、') }}属于进程启动参数，当前 Worker 运行中不会直接覆盖。</span>
        </div>
        <div v-if="!liveChangedFields.length && !restartChangedFields.length" class="node-config-impact">
          <strong>没有待保存的修改</strong>
          <span>修改配置后，系统会在保存时提示具体的生效时机。</span>
        </div>
        <div class="node-config-actions">
          <button
            type="submit"
            class="manage-btn manage-btn-primary"
            :disabled="savingConfig"
          >
            保存配置
          </button>
        </div>
      </form>
    </ModernSheet>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { showConfirmDialog, showNotify } from 'vant'
import request from '@/utils/request'
import ModernSheet from '@/components/ModernSheet.vue'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'
import TestNodeConfig from '@/components/TestNodeConfig.vue'

const games = [
  { id: 1, name: '秘密花园' },
  { id: 2, name: '深海花园' },
  { id: 3, name: '我的花园世界' },
  { id: 4, name: '奇幻果园' },
]
const nodeList = ref([])
const expandedNodeIds = ref(new Set())
const isNodeExpanded = (nodeId) => expandedNodeIds.value.has(nodeId)
const toggleNode = (nodeId) => {
  const next = new Set(expandedNodeIds.value)
  next.has(nodeId) ? next.delete(nodeId) : next.add(nodeId)
  expandedNodeIds.value = next
}
const showConfig = ref(false)
const savingConfig = ref(false)
const editingNodeId = ref('')
const originalConfig = ref({})
const DEFAULT_WORKER_JVM_ARGS = '-Xms256m -Xmx768m -XX:+ExitOnOutOfMemoryError -Dspring.profiles.active=prod'
const form = reactive({
  displayName: '',
  supportedGameIds: [],
  maxSessions: 100,
  maxStartsPerSecond: 10,
  nodeGroup: '',
  proxyPolicy: '',
  workerJvmArgs: DEFAULT_WORKER_JVM_ARGS,
  workerControlPort: 4888,
})

const stats = computed(() => ({
  total: nodeList.value.length,
  online: nodeList.value.filter((node) => node.healthState === 'ONLINE').length,
  running: nodeList.value.filter((node) => node.workerState === 'WORKER_RUNNING').length,
  unconfigured: nodeList.value.filter((node) => node.lifecycleState === 'UNCONFIGURED').length,
  users: nodeList.value.reduce((sum, node) => sum + node.userIds.length, 0),
  runtimeProblems: nodeList.value.filter((node) =>
    ['DEGRADED', 'STALLED'].includes(node.workerRuntimeMetrics?.overallStatus),
  ).length,
}))

const parseJsonArray = (value) => {
  if (!value) return []
  try {
    return Array.isArray(value) ? value : JSON.parse(value)
  } catch {
    return []
  }
}
const parseConfig = (node) => {
  if (!node.desiredConfigJson) return {}
  try {
    return JSON.parse(node.desiredConfigJson)
  } catch {
    return {}
  }
}
const processNodeData = (data) =>
  (Array.isArray(data) ? data : [])
    .filter((node) => node.lifecycleState !== 'RETIRED')
    .map((node) => {
      const userIds = parseJsonArray(node.observedUserIds)
      const config = parseConfig(node)
      const assignedCount = Number(node.assignedSessionCount ?? userIds.length)
      const softCapacity = Number(config.maxSessions || 0)
      const normalized = {
        ...node,
        userIds,
        assignedCount,
        softCapacity,
        capacityWarning: softCapacity > 0 && assignedCount >= softCapacity,
        supportedGameLabel: supportedGameLabel(config.supportedGameIds),
      }
      normalized.runtimeHealth = runtimeHealthPresentation(normalized.workerRuntimeMetrics)
      normalized.presentation = nodePresentation(normalized)
      return normalized
    })
    .sort((a, b) => (a.displayName || a.nodeId).localeCompare(b.displayName || b.nodeId))

const loadNodes = async (notifyFailure) => {
  try {
    const res = await request({ url: '/manage/status', method: 'GET' })
    if (res.code === 200) nodeList.value = processNodeData(res.data)
  } catch (error) {
    if (notifyFailure)
      showNotify({ type: 'danger', message: '节点数据请求失败: ' + (error.message || error) })
  }
}
const refresh = () => loadNodes(true)

const openConfig = (node) => {
  const config = parseConfig(node)
  editingNodeId.value = node.nodeId
  const editable = {
    displayName: node.displayName || config.displayName || '',
    supportedGameIds: [...(config.supportedGameIds || [])],
    maxSessions: config.maxSessions || 60,
    maxStartsPerSecond: config.maxStartsPerSecond || 15,
    workerControlPort: config.workerControlPort || 4888,
    nodeGroup: config.nodeGroup || '',
    proxyPolicy: config.proxyPolicy || '',
    workerJvmArgs: config.workerJvmArgs ?? DEFAULT_WORKER_JVM_ARGS,
  }
  Object.assign(form, editable)
  originalConfig.value = JSON.parse(JSON.stringify(editable))
  showConfig.value = true
}

const normalizedIds = (value) =>
  [...(value || [])]
    .map(Number)
    .sort((a, b) => a - b)
    .join(',')
const liveChangedFields = computed(() => {
  const original = originalConfig.value || {}
  const changed = []
  if ((form.displayName || '').trim() !== (original.displayName || '').trim())
    changed.push('节点名称')
  if (normalizedIds(form.supportedGameIds) !== normalizedIds(original.supportedGameIds))
    changed.push('支持游戏')
  if (Number(form.maxSessions || 0) !== Number(original.maxSessions || 0))
    changed.push('容量提醒阈值')
  if (Number(form.maxStartsPerSecond || 0) !== Number(original.maxStartsPerSecond || 0))
    changed.push('启动速率')
  if ((form.nodeGroup || '').trim() !== (original.nodeGroup || '').trim())
    changed.push('节点分组')
  if ((form.proxyPolicy || '').trim() !== (original.proxyPolicy || '').trim())
    changed.push('代理策略')
  return changed
})
const restartChangedFields = computed(() => {
  const original = originalConfig.value || {}
  const changed = []
  if ((form.workerJvmArgs || '').trim() !== (original.workerJvmArgs || '').trim())
    changed.push('JVM 参数')
  if (Number(form.workerControlPort || 0) !== Number(original.workerControlPort || 0))
    changed.push('控制端口')
  return changed
})

const saveConfig = async () => {
  if (!form.supportedGameIds.length) {
    showNotify({ type: 'warning', message: '至少选择一个支持游戏' })
    return
  }
  savingConfig.value = true
  try {
    const res = await request({
      url: `/manage/node/${encodeURIComponent(editingNodeId.value)}/config`,
      method: 'PUT',
      data: { ...form, supportedGameIds: [...form.supportedGameIds] },
    })
    if (res.code !== 200) throw new Error(res.remark || '配置保存失败')
    showConfig.value = false
    const restartNotice = restartChangedFields.value.length
      ? '；端口/JVM 参数将在 Worker 下次启动时生效'
      : ''
    showNotify({ type: 'success', message: `配置已保存并下发${restartNotice}` })
    await refresh()
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '配置保存失败' })
  } finally {
    savingConfig.value = false
  }
}

const changeLifecycle = async (node, target) => {
  try {
    if (target === 'DISABLED') {
      await showConfirmDialog({
        title: '停用节点',
        message:
          node.assignedCount > 0
            ? `系统将立即停用 Worker；当前 ${node.assignedCount} 个账号会在运行状态确认后重新分配。`
            : '系统将停用节点并自动停止 Worker。',
        confirmButtonText: '确认停用',
      })
    }
    const res = await request({
      url: `/manage/node/${encodeURIComponent(node.nodeId)}/lifecycle`,
      method: 'POST',
      params: { target },
    })
    if (res.code !== 200) throw new Error(res.remark || '节点操作失败')
    showNotify({
      type: 'success',
      message: target === 'DISABLED' ? '停用请求已接受，系统会自动完成' : '启用请求已接受',
    })
    await refresh()
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    showNotify({ type: 'danger', message: error.message || '节点操作失败' })
  }
}

const changeRoutingRole = async (node) => {
  const target = node.routingRole === 'TEST' ? 'NORMAL' : 'TEST'
  const targetLabel = target === 'TEST' ? '测试节点' : '正式节点'
  try {
    await showConfirmDialog({
      title: `设为${targetLabel}`,
      message:
        node.assignedCount > 0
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

const openServiceLogs = (service, node) => {
  const nodeId = service === 'center' ? 'control-plane' : node?.nodeId
  const selector = nodeId ? `,node_id=${JSON.stringify(String(nodeId))}` : ''
  const expr = `{service="${service}"${selector}}`
  const left = JSON.stringify(['now-6h', 'now', 'Loki', { expr, refId: 'A' }])
  const url = `/grafana/explore?orgId=1&left=${encodeURIComponent(left)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

const canConfigure = (node) => node.lifecycleState !== 'RETIRED'
const canActivate = (node) =>
  ['DISABLED', 'MAINTENANCE'].includes(node.lifecycleState) &&
  node.healthState === 'ONLINE' &&
  node.configApplyStatus === 'APPLIED' &&
  node.desiredConfigVersion === node.appliedConfigVersion
const isWorkerStarting = (node) =>
  ['WORKER_STARTING', 'WORKER_RESTARTING'].includes(node.workerState) ||
  node.lifecycleState === 'WORKER_UPDATING'
const isDisabling = (node) =>
  node.targetLifecycleState === 'DISABLED' &&
  ['ACTIVE', 'WORKER_STARTING', 'WORKER_RESTARTING', 'WORKER_UPDATING'].includes(node.lifecycleState)
const canRequestDisable = (node) =>
  ['ACTIVE', 'WORKER_STARTING', 'WORKER_RESTARTING', 'WORKER_UPDATING'].includes(node.lifecycleState) &&
  !isDisabling(node)
const canRetire = (node) =>
  node.healthState === 'OFFLINE' &&
  Number(node.assignedCount || 0) === 0 &&
  node.lifecycleState !== 'RETIRED'
const retireOfflineNode = async (node) => {
  try {
    await showConfirmDialog({
      title: '退役离线节点',
      message:
        '该节点 Agent 已离线且没有分配账号。退役后将从节点列表隐藏，但保留历史记录；之后需要人工重新启用。',
      confirmButtonText: '确认退役',
    })
    const res = await request({
      url: `/manage/node/${encodeURIComponent(node.nodeId)}/lifecycle`,
      method: 'POST',
      params: { target: 'RETIRED' },
    })
    if (res.code !== 200) throw new Error(res.remark || '节点退役失败')
    showNotify({ type: 'success', message: '离线节点已退役' })
    await refresh()
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    showNotify({ type: 'danger', message: error.message || '节点退役失败' })
  }
}
const healthLabel = (state) =>
  ({ ONLINE: '在线', SUSPECT: '连接中断', OFFLINE: '离线', UNKNOWN: '未知' })[state] || state
const workerLabel = (state) =>
  ({
    WORKER_RUNNING: 'Worker 运行中',
    WORKER_STOPPED: 'Worker 已停止',
    WORKER_STARTING: 'Worker 启动中',
    WORKER_STOPPING: 'Worker 停止中',
    WORKER_RESTARTING: 'Worker 重启中',
    WORKER_FAILED: 'Worker 异常',
  })[state] || 'Worker 未知'
const configLabel = (state) =>
  ({
    NOT_CONFIGURED: '未配置',
    PENDING: '待应用',
    APPLYING: '应用中',
    APPLIED: '已应用',
    REJECTED: '被拒绝',
  })[state] || state
const artifactLabel = (state) =>
  ({
    NOT_CONFIGURED: '未配置',
    PENDING: '等待更新',
    DOWNLOADING: '更新中',
    APPLIED: '已应用',
    FAILED: '失败',
    ROLLED_BACK: '已回滚',
  })[state] || state
const formatTime = (value) =>
  value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '-'
const formatEpochTime = (value) => {
  const timestamp = Number(value)
  return timestamp > 0 ? new Date(timestamp).toLocaleString('zh-CN', { hour12: false }) : '-'
}
const formatRelativeTime = (value) => {
  if (!value) return '从未上报'
  const timestamp = new Date(value).getTime()
  if (Number.isNaN(timestamp)) return '-'
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (seconds < 60) return '刚刚'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`
  return formatTime(value)
}
const formatBytes = (value) => {
  const bytes = Number(value || 0)
  if (!bytes) return '未知'
  const gib = bytes / 1024 / 1024 / 1024
  return gib >= 10 ? `${Math.round(gib)} GB` : `${gib.toFixed(1)} GB`
}
const supportedGameLabel = (ids) => {
  const selected = Array.isArray(ids) ? ids : []
  if (!selected.length) return '未配置'
  return selected
    .map((id) => games.find((game) => game.id === Number(id))?.name || `游戏 ${id}`)
    .join('、')
}
const versionsMatch = (applied, desired) => Number(applied || 0) === Number(desired || 0)
const versionProgress = (applied, desired) =>
  versionsMatch(applied, desired) ? `v${desired || 0}` : `v${applied || 0} → v${desired || 0}`
const versionSummary = (node) =>
  `配置 ${versionProgress(node.appliedConfigVersion, node.desiredConfigVersion)} · 程序 ${versionProgress(node.appliedArtifactVersion, node.desiredArtifactVersion)}`
const configureHint = (node) =>
  canConfigure(node) ? '修改节点配置；启动参数将在 Worker 下次启动时生效' : '已退役节点不可修改'
const poolValue = (node, pool, field) =>
  Number(node.workerRuntimeMetrics?.[pool]?.[field] || 0).toLocaleString('zh-CN')
const runtimeValue = (node, group, field) =>
  Number(node.workerRuntimeMetrics?.[group]?.[field] || 0)
const formatDuration = (value) => {
  const millis = Number(value || 0)
  if (millis < 1000) return `${millis} ms`
  if (millis < 60000) return `${(millis / 1000).toFixed(millis < 10000 ? 1 : 0)} 秒`
  return `${Math.floor(millis / 60000)}分 ${Math.floor((millis % 60000) / 1000)}秒`
}
const reasonLabel = (code) =>
  ({
    ACTION_NO_PROGRESS: 'action 无进展',
    ACTOR_NO_PROGRESS: 'Actor 无进展',
    TERMINAL_DELIVERY_STALLED: '请求完成未确认',
    ROBOT_STARVATION: 'Robot 等待过久',
    TERMINAL_DELIVERY_RETRYING: '请求完成正在重投',
    ACTION_BACKLOG: 'action 排队较长',
    ACTOR_BACKLOG: 'Actor 排队较长',
    FAIR_QUEUE_ACTIVE: '公平队列正在工作',
    ROBOT_NO_PROGRESS: 'Robot 最近无进展',
    ROBOT_PROGRESS_STALLED: 'Robot 长时间无进展',
    HTTP_ADMISSION_WAIT: 'HTTP 等待准入',
    HTTP_TRANSPORT_SUBMIT_STALLED: 'HTTP 提交卡住',
    HTTP_CALLBACK_WAIT: 'HTTP 等待回调',
    UPSTREAM_TIMEOUTS: '上游请求超时',
    UPSTREAM_TRANSPORT_FAILURES: '上游传输失败',
    MEMORY_PRESSURE: '内存压力',
  })[code] || code
const runtimeHealthPresentation = (metrics) => {
  if (!metrics || metrics.stale || metrics.overallStatus === 'UNKNOWN')
    return { tone: 'neutral', label: '暂无数据' }
  return (
    {
      HEALTHY: { tone: 'success', label: '健康' },
      BUSY: { tone: 'warning', label: '繁忙' },
      BACKLOGGED: { tone: 'warning', label: '队列积压' },
      DEGRADED: { tone: 'danger', label: '局部退化' },
      STALLED: { tone: 'danger', label: '疑似卡住' },
    }[metrics.overallStatus] || { tone: 'neutral', label: '未知' }
  )
}
const nodePresentation = (node) => {
  if (node.healthState === 'OFFLINE')
    return { tone: 'danger', label: '离线', description: 'Agent 未连接，节点当前不可调度。' }
  if (node.healthState === 'SUSPECT')
    return { tone: 'warning', label: '连接异常', description: 'Agent 上报中断，正在等待连接恢复。' }
  if (node.lifecycleState === 'UNCONFIGURED')
    return {
      tone: 'warning',
      label: '待配置',
      description: 'Agent 已连接，完成节点配置后才能启用。',
    }
  if (node.lifecycleState === 'WORKER_UPDATING')
    return node.targetLifecycleState === 'DISABLED'
      ? {
          tone: 'warning',
          label: '更新后停用中',
          description: 'Worker 更新已完成，正在按停用目标收敛节点状态。',
        }
      : {
          tone: 'warning',
          label: 'Worker 更新中',
          description: 'Worker 正在更新，完成后会按目标状态自动恢复。',
        }
  if (node.lifecycleState === 'DISABLED' && node.workerState !== 'WORKER_STOPPED')
    return {
      tone: 'warning',
      label: '正在停用',
      description: '停用状态已保存，Agent 正在停止 Worker。',
    }
  if (node.lifecycleState === 'DISABLED')
    return {
      tone: 'neutral',
      label: '已停用',
      description: 'Worker 已停止，节点不会接收游戏账号。',
    }
  if (node.lifecycleState === 'MAINTENANCE')
    return { tone: 'neutral', label: '维护中', description: '节点处于维护模式，不参与账号分配。' }
  if (node.lifecycleState === 'RETIRED')
    return { tone: 'neutral', label: '已退役', description: '节点已退出平台，不再参与运行。' }
  if (node.workerState === 'WORKER_FAILED')
    return {
      tone: 'danger',
      label: 'Worker 异常',
      description: 'Agent 在线，但 Worker 启动或运行失败，需要处理。',
    }
  if (['WORKER_STARTING', 'WORKER_RESTARTING'].includes(node.workerState))
    return { tone: 'warning', label: '正在启动', description: 'Agent 正在启动 Worker，请稍候。' }
  if (node.workerState === 'WORKER_STOPPING')
    return {
      tone: 'warning',
      label: '正在停止',
      description: 'Worker 正在停止，节点暂不接收新账号。',
    }
  if (node.workerState !== 'WORKER_RUNNING')
    return {
      tone: 'danger',
      label: 'Worker 未运行',
      description: '节点已启用，但 Worker 当前没有运行。',
    }
  if (
    node.configApplyStatus !== 'APPLIED' ||
    !versionsMatch(node.appliedConfigVersion, node.desiredConfigVersion)
  ) {
    return {
      tone: node.configApplyStatus === 'REJECTED' ? 'danger' : 'warning',
      label: '配置未就绪',
      description: `节点配置${configLabel(node.configApplyStatus)}，等待与目标版本一致。`,
    }
  }
  if (
    node.artifactApplyStatus !== 'APPLIED' ||
    !versionsMatch(node.appliedArtifactVersion, node.desiredArtifactVersion)
  ) {
    return {
      tone: ['FAILED', 'ROLLED_BACK'].includes(node.artifactApplyStatus) ? 'danger' : 'warning',
      label: '程序未就绪',
      description: `Worker 程序包${artifactLabel(node.artifactApplyStatus)}，等待与目标版本一致。`,
    }
  }
  if (node.runtimeHealth.tone === 'danger') {
    return {
      tone: 'danger',
      label: node.runtimeHealth.label,
      description:
        node.workerRuntimeMetrics?.summary || 'Worker 运行出现异常，需要检查调度与请求状态。',
    }
  }
  if (['BUSY', 'BACKLOGGED'].includes(node.workerRuntimeMetrics?.overallStatus)) {
    return {
      tone: 'warning',
      label: node.runtimeHealth.label,
      description: node.workerRuntimeMetrics?.summary || 'Worker 正在高负载下运行。',
    }
  }
  return {
    tone: 'success',
    label: '运行正常',
    description: `${node.routingRole === 'TEST' ? '测试账号' : '正式账号'}可以分配到此节点，当前运行状态正常。`,
  }
}

let refreshTimer = null
onMounted(() => {
  refresh()
  refreshTimer = window.setInterval(() => loadNodes(false), 5000)
})
onBeforeUnmount(() => {
  if (refreshTimer) window.clearInterval(refreshTimer)
})
defineExpose({ refresh })
</script>

<style scoped>
.node-summary-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 10px;
}
.node-stat-tile {
  min-height: 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid var(--manage-border);
  border-radius: 8px;
  background: #fff;
}
.node-stat-tile span,
.node-metric span {
  color: var(--manage-muted);
  font-size: 12px;
}
.node-stat-tile strong {
  font-size: 18px;
  font-variant-numeric: tabular-nums;
}
.manage-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}
.manage-log-links {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.node-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 10px;
}
.node-card {
  min-width: 0;
  padding: 14px;
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.03),
    0 8px 24px rgba(15, 23, 42, 0.04);
}
.node-card:not(.expanded) {
  cursor: pointer;
  transition:
    box-shadow 160ms ease-out,
    border-color 160ms ease-out;
}
.node-card:not(.expanded):hover {
  border-color: rgba(49, 91, 125, 0.22);
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.08);
}
.node-card-head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-right: 16px;
}
.node-card-head::after {
  position: absolute;
  top: 7px;
  right: 2px;
  width: 7px;
  height: 7px;
  border-right: 1.5px solid #98a2b3;
  border-bottom: 1.5px solid #98a2b3;
  transform: rotate(45deg);
  transition: transform 180ms ease-out;
  content: '';
}
.node-card.expanded .node-card-head::after {
  top: 10px;
  transform: rotate(225deg);
}
.node-title-wrap {
  min-width: 0;
}
.node-title-line {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.node-title {
  overflow: hidden;
  color: #172033;
  font-size: 15px;
  font-weight: 750;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.node-role {
  flex: none;
  padding: 3px 7px;
  border-radius: 999px;
  background: #eef2f7;
  color: #667085;
  font-size: 10px;
  font-weight: 650;
}
.node-role.test {
  background: #fff3dc;
  color: #a85c00;
}
.node-host {
  margin-top: 4px;
  overflow: hidden;
  color: #8a94a6;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.node-expanded-identity {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  margin-top: 10px;
}
.node-expanded-identity .node-host {
  min-width: 0;
  margin-top: 0;
}
.node-overall-state {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 5px;
  min-height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  background: #f2f4f7;
  color: #667085;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.node-overall-state i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 3px rgba(102, 112, 133, 0.1);
}
.node-overall-state.success {
  background: #eaf8ef;
  color: #18864b;
}
.node-overall-state.warning {
  background: #fff5df;
  color: #a15c00;
}
.node-overall-state.danger {
  background: #fff0ef;
  color: #c33b32;
}
.node-state-description {
  margin: 10px 0 0;
  color: #5f6b7c;
  font-size: 12px;
  line-height: 1.55;
}
.node-notice {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 9px;
  background: #fff7e8;
  color: #925400;
  font-size: 11px;
  line-height: 1.45;
}
.node-metric-grid {
  display: grid;
  grid-template-columns: 0.85fr 1.35fr 1fr;
  gap: 7px;
  margin-top: 12px;
}
.node-metric {
  min-width: 0;
  padding: 9px 10px;
  border-radius: 10px;
  background: #f6f8fb;
}
.node-metric strong {
  display: block;
  margin-top: 4px;
  overflow: hidden;
  color: #263248;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.node-metric--games strong {
  font-size: 13px;
}
.node-metric small {
  display: block;
  margin-top: 3px;
  overflow: hidden;
  color: #8a94a6;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.node-technical-details {
  margin-top: 11px;
  border-top: 1px solid rgba(15, 23, 42, 0.07);
}
.node-runtime-details {
  margin-top: 11px;
  padding: 0 10px;
  border-radius: 10px;
  background: #f7f9fc;
}
.node-runtime-details summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 38px;
  color: #536176;
  cursor: pointer;
  font-size: 11px;
  list-style: none;
}
.node-runtime-details summary::-webkit-details-marker {
  display: none;
}
.runtime-health {
  padding: 3px 7px;
  border-radius: 999px;
  background: #eef1f5;
  color: #667085;
  font-weight: 700;
}
.runtime-health.success {
  background: #eaf8ef;
  color: #18864b;
}
.runtime-health.warning {
  background: #fff5df;
  color: #a15c00;
}
.runtime-health.danger {
  background: #fff0ef;
  color: #c33b32;
}
.pool-health-grid {
  display: grid;
  gap: 7px;
  padding: 0 0 10px;
}
.runtime-summary {
  margin: 0;
  color: #344054;
  font-size: 12px;
  font-weight: 650;
}
.runtime-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.runtime-kpi-grid > div {
  min-width: 0;
  padding: 8px;
  border-radius: 7px;
  background: #fff;
}
.runtime-kpi-grid span,
.runtime-kpi-grid small {
  display: block;
  color: #8a94a6;
  font-size: 9px;
}
.runtime-kpi-grid strong {
  display: block;
  margin: 3px 0;
  color: #344054;
  font-size: 14px;
}
.runtime-kpi-grid .danger strong {
  color: #c33b32;
}
.runtime-reasons {
  padding: 7px 8px;
  border-radius: 7px;
  background: #fff5df;
  color: #8a5200;
  font-size: 10px;
  line-height: 1.45;
}
.pool-health-row {
  display: grid;
  grid-template-columns: 54px repeat(3, minmax(0, 1fr));
  gap: 7px;
  padding: 8px;
  border-radius: 8px;
  background: #fff;
  color: #667085;
  font-size: 10px;
}
.pool-health-row strong {
  color: #344054;
}
.pool-health-grid small,
.node-runtime-details p {
  margin: 0 0 9px;
  color: #8a94a6;
  font-size: 10px;
  line-height: 1.45;
}
.node-technical-details summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 1px 2px;
  color: #667085;
  cursor: pointer;
  font-size: 11px;
  list-style: none;
}
.node-technical-details summary::-webkit-details-marker {
  display: none;
}
.node-technical-details summary::before {
  content: '›';
  order: 3;
  color: #98a2b3;
  font-size: 16px;
  line-height: 1;
  transform: rotate(90deg);
  transition: transform 0.2s ease;
}
.node-technical-details[open] summary::before {
  transform: rotate(270deg);
}
.node-technical-details dl {
  display: grid;
  gap: 6px;
  margin: 9px 0 2px;
  padding: 10px;
  border-radius: 10px;
  background: #f8fafc;
}
.node-technical-details dl div {
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr);
  gap: 8px;
  font-size: 11px;
  line-height: 1.45;
}
.node-technical-details dt {
  color: #8a94a6;
}
.node-technical-details dd {
  min-width: 0;
  margin: 0;
  color: #435369;
  overflow-wrap: anywhere;
}
.node-error {
  margin-top: 8px;
  padding: 7px;
  border-radius: 6px;
  background: #fff1f0;
  color: #b42318;
  font-size: 11px;
  overflow-wrap: anywhere;
}
.node-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 12px;
}
.node-log-btn {
  color: #315b7d;
  background: #f1f7fc;
  border-color: #d7e7f3;
}
.node-config-form {
  max-height: 70vh;
  overflow: auto;
  padding: 4px 16px 20px;
}
.test-routing-panel {
  margin-top: 12px;
}
.test-routing-heading {
  margin-bottom: 10px;
}
.test-routing-heading h3 {
  margin: 0;
  color: var(--manage-text);
  font-size: 15px;
}
.test-routing-heading p {
  margin: 4px 0 0;
  color: var(--manage-muted);
  font-size: 12px;
}
.node-config-form > label {
  display: grid;
  gap: 5px;
  margin-top: 12px;
  color: var(--manage-text);
  font-size: 13px;
}
.node-config-form input {
  width: 100%;
  min-height: 38px;
  box-sizing: border-box;
  padding: 7px 9px;
  border: 1px solid var(--manage-border);
  border-radius: 7px;
  font: inherit;
}
.node-config-form fieldset {
  margin: 12px 0 0;
  padding: 8px 10px;
  border: 1px solid var(--manage-border);
  border-radius: 7px;
}
.node-config-form legend {
  padding: 0 4px;
  font-size: 13px;
}
.node-config-form .check-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 30px;
  font-size: 13px;
}
.node-config-form .check-row input {
  width: 16px;
  min-height: 16px;
}
.node-config-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
.node-config-impact {
  display: grid;
  gap: 3px;
  margin-top: 12px;
  padding: 10px 11px;
  border-radius: 10px;
  background: #eef7ff;
  color: #315b7d;
  font-size: 12px;
  line-height: 1.45;
}
.node-config-impact.blocked {
  background: #fff5df;
  color: #8a5200;
}
.node-config-impact strong {
  font-size: 12px;
}
@media (max-width: 768px) {
  .node-summary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
  }
  .node-stat-tile {
    min-height: 44px;
    padding: 6px 7px;
    flex-direction: column;
    align-items: flex-start;
  }
  .node-card-grid {
    grid-template-columns: 1fr;
  }
  .node-card {
    padding: 13px;
    border-radius: 13px;
  }
  .node-metric-grid {
    grid-template-columns: 1fr 1.35fr 1fr;
  }
  .runtime-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .pool-health-row {
    grid-template-columns: 52px 1fr 1fr;
  }
  .pool-health-row span:last-child {
    grid-column: 2 / -1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .node-card:not(.expanded),
  .node-card-head::after,
  .node-technical-details summary::before {
    transition: none;
  }
}
</style>

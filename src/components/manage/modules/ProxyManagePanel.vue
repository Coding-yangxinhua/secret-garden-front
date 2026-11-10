<template>
  <section class="manage-module">
    <ManageModuleHeader title="代理 IP 管理" description="管理代理平台并查看各平台代理。">
      <template #actions>
        <button class="manage-btn manage-btn-primary" :disabled="refreshing" @click="handleRefresh">
          {{ refreshing ? '刷新中...' : '刷新代理池' }}
        </button>
      </template>
    </ManageModuleHeader>

    <div class="manage-kpi-grid proxy-kpis">
      <div class="manage-kpi"><div class="manage-kpi-label">代理数量</div><div class="manage-kpi-value">{{ proxyList.length }}</div></div>
      <div class="manage-kpi wide"><div class="manage-kpi-label">最后刷新</div><div class="manage-kpi-value small">{{ proxyLastUpdate || '-' }}</div></div>
    </div>

    <section class="fixed-game-panel">
          <div class="fixed-game-heading">
            <div><h3>需要固定 IP 的游戏</h3><p>仅勾选的游戏会要求账号绑定固定线路，未勾选的游戏不受固定 IP 时长影响。</p></div>
          <div class="fixed-game-actions">
            <span class="selection-count">{{ fixedGameSelection.includes('-1') ? '全部游戏' : `已选 ${fixedGameSelection.length} 个` }}</span>
            <button type="button" class="manage-btn manage-btn-primary fixed-game-save" :disabled="fixedGameSaving" @click="saveFixedGames">{{ fixedGameSaving ? '保存中...' : fixedGameSaved ? '已保存' : '保存配置' }}</button>
          </div>
        </div>
        <div class="game-choice-grid fixed-game-grid">
          <label class="game-choice"><input v-model="fixedGameSelection" type="checkbox" value="-1" @change="normalizeFixedGames" /><span class="game-choice-mark" aria-hidden="true"></span><span>全部游戏</span></label>
          <label v-for="game in gameOptions" :key="game.id" class="game-choice"><input v-model="fixedGameSelection" type="checkbox" :value="String(game.id)" @change="normalizeFixedGames" /><span class="game-choice-mark" aria-hidden="true"></span><span>{{ game.name }}</span></label>
        </div>
    </section>
    <div class="manage-panel">
      <ManageModuleHeader title="代理来源" description="统一管理平台状态与代理列表；接口协议由平台类型适配。">
        <template #actions><button class="manage-btn" @click="startNewProvider">新增平台</button></template>
      </ManageModuleHeader>
      <div v-if="editing" class="provider-editor">
        <div class="provider-fields">
          <label>平台名称<input v-model.trim="form.name" class="manage-input" placeholder="例如：风讯" /></label>
          <label v-if="form.allocationMode !== 'FIXED'">平台用途<select v-model="form.usageScope" class="manage-input"><option value="NORMAL">普通游戏请求</option><option value="SPECIAL">特殊请求 / 竞赛</option><option value="EMERGENCY">应急普通请求</option><option value="EXCHANGE_CODE">兑换码</option></select></label>
          <label>分配策略<select v-model="form.allocationMode" class="manage-input" @change="handleAllocationModeChange"><option value="PREFERENCE">偏好分配</option><option value="FIXED">固定分配</option></select></label>
          <fieldset class="game-scope-field">
            <legend>支持游戏</legend>
            <div class="game-choice-grid">
              <label class="game-choice"><input v-model="form.supportedGameIds" type="checkbox" value="-1" @change="normalizeSupportedGames" /><span class="game-choice-mark" aria-hidden="true"></span><span>全部游戏</span></label>
              <label v-for="game in gameOptions" :key="game.id" class="game-choice"><input v-model="form.supportedGameIds" type="checkbox" :value="String(game.id)" @change="normalizeSupportedGames" /><span class="game-choice-mark" aria-hidden="true"></span><span>{{ game.name }}</span></label>
            </div>
          </fieldset>
          <label>单 IP 每游戏人数<input v-model.number="form.capacityPerGame" type="number" class="manage-input" placeholder="-1=不限" /></label>
          <label class="wide-field">GET 地址<input v-model.trim="form.url" class="manage-input" placeholder="https://api.example.com/proxies?..." /></label>
          <label>代理数组路径<input v-model.trim="form.arrayPath" class="manage-input" placeholder="data" /></label>
          <label>IP 字段<input v-model.trim="form.ipField" class="manage-input" placeholder="ip" /></label>
          <label>端口字段<input v-model.trim="form.portField" class="manage-input" placeholder="port" /></label>
          <label>账号字段<input v-model.trim="form.usernameField" class="manage-input" placeholder="user" /></label>
          <label>密码字段<input v-model.trim="form.passwordField" class="manage-input" placeholder="password" /></label>
          <label>到期字段<input v-model.trim="form.endTimeField" class="manage-input" placeholder="stoptime" /></label>
          <label>今日流量字段<input v-model.trim="form.flowUsedTodayField" class="manage-input" placeholder="可留空" /></label>
          <label>流量上限字段<input v-model.trim="form.flowLimitField" class="manage-input" placeholder="可留空" /></label>
        </div>
        <div class="editor-actions">
          <button class="manage-btn" :disabled="testing" @click="testProvider">{{ testing ? '请求中...' : '测试接口' }}</button>
          <button class="manage-btn manage-btn-primary" :disabled="saving" @click="saveProvider">保存平台</button>
          <button class="manage-btn" @click="editing = false">取消</button>
        </div>
        <pre v-if="sample" class="json-sample">{{ sample }}</pre>
      </div>
      <div class="provider-tabs">
        <button v-for="provider in providers" :key="provider.id" :class="{ active: activeTab === provider.id }" @click="selectTab(provider.id)">
          {{ provider.name }}{{ usageScopeLabel(provider.usageScope) }}{{ provider.enabled === false ? '（已停用）' : '' }} ({{ providerCounts[provider.id] || 0 }})
        </button>
      </div>
      <div class="provider-toolbar">
        <input v-model.trim="proxySearchKeyword" type="search" class="manage-input proxy-search" placeholder="搜索 IP / 端口 / 用户名" />
        <select v-model.number="selectedGameId" class="manage-input game-select" @change="loadData">
          <option v-for="game in gameOptions" :key="game.id" :value="game.id">{{ game.name }}</option>
        </select>
        <template v-if="selectedProvider">
          <button class="manage-btn" @click="editProvider(selectedProvider)">编辑</button>
          <button class="manage-btn" @click="toggleProvider(selectedProvider)">{{ selectedProvider.enabled === false ? '启用平台' : '停用平台' }}</button>
          <button class="manage-btn" :disabled="refreshingProviderId === selectedProvider.id" @click="refreshProvider(selectedProvider)">{{ refreshingProviderId === selectedProvider.id ? '刷新中...' : '刷新平台' }}</button>
          <button class="manage-btn danger" @click="removeProvider(selectedProvider)">删除平台</button>
        </template>
      </div>
      <div v-if="filteredProxyList.length" class="manage-table-wrap">
        <table class="manage-table">
          <thead><tr><th>来源</th><th>代理地址</th><th>分配人数</th><th>健康度</th><th>业务准入</th><th>用户名</th><th>到期时间</th><th>今日流量</th><th>总流量</th></tr></thead>
          <tbody><tr v-for="(proxy, index) in filteredProxyList" :key="`${proxy.source}-${proxy.ip}:${proxy.port}-${index}`">
            <td>{{ proxy.source || '-' }}</td><td>{{ proxy.ip }}:{{ proxy.port }}</td>
            <td>{{ proxy.assignmentCount == null ? '-' : proxy.assignmentCount }}</td>
            <td><span :class="['health-value', proxy.healthKnown === false || proxy.healthPercent == null ? 'unknown' : proxy.healthPercent < 50 ? 'bad' : proxy.healthPercent < 90 ? 'warn' : 'good']" :title="healthDetails(proxy)">{{ proxy.healthKnown === false ? '未知' : proxy.healthPercent == null ? '暂无样本' : `${proxy.healthPercent.toFixed(1)}%` }}</span></td>
            <td><span :class="['health-value', admissionClass(proxy)]" :title="admissionDetails(proxy)">{{ admissionLabel(proxy) }}</span></td>
            <td>{{ proxy.username || '-' }}</td>
            <td>{{ formatEndTime(proxy.endTime) }}</td><td>{{ formatBytes(proxy.flowUsedToday) }}</td><td>{{ formatBytes(proxy.flowLimit) }}</td>
          </tr></tbody>
        </table>
      </div>
      <ManageEmptyState v-else title="暂无代理 IP 数据" description="测试并保存平台配置后刷新代理池。" />
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { showNotify, showConfirmDialog } from 'vant'
import request from '@/utils/request'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'

const proxyList = ref([])
const providerCounts = ref({})
const providers = ref([])
const activeTab = ref('all')
const proxySearchKeyword = ref('')
const proxyLastUpdate = ref('')
const selectedGameId = ref(2)
const admissionById = ref(new Map())
const refreshing = ref(false)
const refreshingProviderId = ref('')
const editing = ref(false)
const testing = ref(false)
const saving = ref(false)
const sample = ref('')
const fixedGameIds = ref('')
const fixedGameSelection = ref([])
const fixedGameSaving = ref(false)
const fixedGameSaved = ref(false)
const gameOptions = ref([])
const form = ref({})
const selectedProvider = computed(() => providers.value.find((item) => item.id === activeTab.value))
const visibleProxies = computed(() => proxyList.value.filter((item) => item.sourceId === selectedProvider.value?.id))
const filteredProxyList = computed(() => {
  const q = proxySearchKeyword.value.toLowerCase()
  return visibleProxies.value.filter((item) => !q || `${item.ip}:${item.port} ${item.username || ''} ${item.nodeName || ''}`.toLowerCase().includes(q))
})

const blankForm = () => ({ id: '', name: '', url: '', enabled: true, usageScope: 'NORMAL', allocationMode: 'PREFERENCE', supportedGameIds: ['-1'], capacityPerGame: -1, arrayPath: 'data', ipField: 'ip', portField: 'port', usernameField: 'user', passwordField: 'password', endTimeField: 'stoptime', flowUsedTodayField: '', flowLimitField: '' })
const usageScopeLabel = (scope) => ({ NORMAL: '（普通）', SPECIAL: '（特殊）', EMERGENCY: '（应急）', EXCHANGE_CODE: '（兑换码）' }[scope] || '（未配置用途）')
const firstMatchingField = (record, aliases) => Object.keys(record || {}).find((key) => aliases.includes(key.toLowerCase())) || ''
const formatEndTime = (value) => value ? new Date(value * 1000).toLocaleString() : '-'
const formatBytes = (bytes) => {
  if (bytes === null || bytes === undefined) return '-'
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / (1024 ** i)).toFixed(1)} ${units[i]}`
}
const formatHealthWindowStart = (value) => {
  const epochMillis = Number(value)
  if (!Number.isFinite(epochMillis) || epochMillis <= 0) return '-'
  const date = new Date(epochMillis < 1e12 ? epochMillis * 1000 : epochMillis)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString()
}
const healthDetails = (proxy) => {
  if (proxy.healthKnown === false) return 'Redis 健康状态暂时不可用'
  if (proxy.healthPercent == null) return '当前统计窗口内没有代理传输样本'
  const since = formatHealthWindowStart(proxy.healthWindowStart)
  return `成功 ${proxy.healthSuccess || 0} / ${proxy.healthTotal || 0}，窗口起点 ${since}`
}
const admissionStatus = (proxy) => admissionById.value.get(proxy.stableId)
const admissionLabel = (proxy) => {
  const status = admissionStatus(proxy)
  if (!status?.known) return '未知'
  if (!status.observed) return '暂无业务样本'
  if (status.cooldownUntil && status.cooldownUntil > Date.now()) return '冷却中'
  return `${status.ratePerSecond || 0} req/s`
}
const admissionClass = (proxy) => {
  const status = admissionStatus(proxy)
  if (!status?.known || !status.observed) return 'unknown'
  return status.cooldownUntil && status.cooldownUntil > Date.now() ? 'bad' : 'good'
}
const admissionDetails = (proxy) => {
  const status = admissionStatus(proxy)
  if (!status?.known) return 'Redis 业务准入状态暂时不可用'
  if (!status.observed) return '当前游戏在该代理上还没有业务结果样本'
  const cooldown = status.cooldownUntil && status.cooldownUntil > Date.now()
    ? `，冷却至 ${new Date(status.cooldownUntil).toLocaleString()}` : ''
  return `当前速率 ${status.ratePerSecond || 0} req/s，连续限流 ${status.consecutiveLimited || 0} 次，成功恢复计数 ${status.successStreak || 0}${cooldown}`
}
let loadSequence = 0
const loadData = async () => {
  const sequence = ++loadSequence
  const gameId = selectedGameId.value
  const [list, providerRes, runtimeRes, admissionRes, gameRes] = await Promise.all([
    request({ url: '/api/proxy/list', method: 'GET' }),
    request({ url: '/proxy/providers', method: 'GET' }),
    request({ url: '/proxy/runtime-status', method: 'GET', params: { gameId } }),
    request({ url: '/proxy/admission-status', method: 'GET', params: { gameId } }),
    request({ url: '/game/options', method: 'GET' }),
  ])
  const fixedRes = await request({ url: '/proxy/fixed-games', method: 'GET' })
  fixedGameIds.value = fixedRes.data || ''
  gameOptions.value = Array.isArray(gameRes.data) ? gameRes.data : []
  fixedGameSelection.value = fixedGameIds.value.split(',').map((id) => id.trim()).filter(Boolean)
  fixedGameSaved.value = true
  if (sequence !== loadSequence || gameId !== selectedGameId.value) return
  admissionById.value = new Map((Array.isArray(admissionRes.data) ? admissionRes.data : []).map((item) => [item.stableId, item]))
  if (Array.isArray(list.data)) {
    const healthById = new Map((Array.isArray(runtimeRes.data) ? runtimeRes.data : []).map((item) => [item.stableId, item]))
    proxyList.value = list.data.map((item) => {
      const health = healthById.get(item.stableId)
      return {
        ...item,
        healthKnown: health?.known,
        assignmentCount: health?.assignmentCount,
        healthPercent: health?.healthPercent,
        healthTotal: health?.total,
        healthSuccess: health?.success,
        healthWindowStart: health?.windowStart,
      }
    })
  }
  const rawProviders = Array.isArray(providerRes.data) ? providerRes.data : []
  const seenProviderIds = new Set()
  providers.value = [
    ...rawProviders.filter((item) => {
      if (!item?.id || seenProviderIds.has(item.id)) return false
      seenProviderIds.add(item.id)
      return true
    }),
  ]
  if (!providers.value.some((item) => item.id === activeTab.value)) {
    activeTab.value = providers.value.find((item) => item.enabled !== false)?.id
      || providers.value[0]?.id || ''
  }
  providerCounts.value = Object.fromEntries(providers.value.map((item) => [item.id, proxyList.value.filter((proxy) => proxy.sourceId === item.id).length]))
  proxyLastUpdate.value = new Date().toLocaleString()
}
const saveFixedGames = async () => {
  fixedGameSaving.value = true
  fixedGameSaved.value = false
  fixedGameIds.value = fixedGameSelection.value.join(',')
  try {
    const res = await request({ url: '/proxy/fixed-games', method: 'POST', params: { gameIds: fixedGameIds.value } })
    if (res.code !== 200) throw new Error(res.remark || '保存失败')
    fixedGameSaved.value = true
    showNotify({ type: 'success', message: '固定 IP 游戏配置已保存' })
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '固定 IP 游戏配置保存失败' })
  } finally {
    fixedGameSaving.value = false
  }
}
const normalizeSupportedGames = (event) => {
  const value = event.target.value
  if (value === '-1' && form.value.supportedGameIds.includes('-1')) {
    form.value.supportedGameIds = ['-1']
  } else {
    form.value.supportedGameIds = form.value.supportedGameIds.filter((id) => id !== '-1')
  }
}
const normalizeFixedGames = (event) => {
  const value = event.target.value
  if (value === '-1' && fixedGameSelection.value.includes('-1')) {
    fixedGameSelection.value = ['-1']
  } else {
    fixedGameSelection.value = fixedGameSelection.value.filter((id) => id !== '-1')
  }
}
const selectTab = (id) => { activeTab.value = id; proxySearchKeyword.value = '' }
const startNewProvider = () => { form.value = blankForm(); sample.value = ''; editing.value = true }
const editProvider = (item) => {
  form.value = { ...item, supportedGameIds: String(item.supportedGameIds || '-1').split(',').map((id) => id.trim()).filter(Boolean) }
  sample.value = ''
  editing.value = true
}
const testProvider = async () => {
  testing.value = true
  try {
    const payload = {
      ...form.value,
      usageScope: form.value.allocationMode === 'FIXED' ? 'NORMAL' : form.value.usageScope,
      supportedGameIds: form.value.supportedGameIds.includes('-1') ? '-1' : form.value.supportedGameIds.join(','),
    }
    const res = await request({ url: '/proxy/providers/test', method: 'POST', data: payload })
    if (res.data?.sample) {
      const body = JSON.parse(res.data.sample)
      sample.value = JSON.stringify(body, null, 2)
      const rows = form.value.arrayPath.split('.').filter(Boolean).reduce((value, key) => value?.[key], body)
      const record = Array.isArray(rows) ? rows[0] : null
      if (record && typeof record === 'object') {
        form.value.arrayPath = form.value.arrayPath || 'data'
        form.value.ipField = firstMatchingField(record, ['ip', 'host', 'proxyip']) || form.value.ipField
        form.value.portField = firstMatchingField(record, ['port', 'proxyport']) || form.value.portField
        form.value.usernameField = firstMatchingField(record, ['user', 'username', 'account']) || form.value.usernameField
        form.value.passwordField = firstMatchingField(record, ['password', 'pass', 'pwd']) || form.value.passwordField
        form.value.endTimeField = firstMatchingField(record, ['endtime', 'stoptime', 'expiretime', 'expired_at']) || form.value.endTimeField
        form.value.flowUsedTodayField = firstMatchingField(record, ['flowusedtoday', 'flow_used_today', 'usedflow']) || form.value.flowUsedTodayField
        form.value.flowLimitField = firstMatchingField(record, ['flowlimit', 'flow_limit', 'totalflow']) || form.value.flowLimitField
      }
    }
    showNotify({ type: 'success', message: '接口请求成功，请核对字段映射' })
  } catch (error) { showNotify({ type: 'danger', message: error.message || '接口测试失败' }) }
  finally { testing.value = false }
}
const saveProvider = async () => {
  saving.value = true
  try {
    const payload = { ...form.value, supportedGameIds: form.value.supportedGameIds.includes('-1') ? '-1' : form.value.supportedGameIds.join(',') }
    const res = await request({ url: '/proxy/providers', method: 'POST', data: payload })
    if (res.code !== 200) throw new Error(res.remark || '保存失败')
    editing.value = false
    activeTab.value = res.data.id
    await loadData()
    showNotify({ type: 'success', message: '平台已保存' })
  } catch (error) { showNotify({ type: 'danger', message: error.message || '保存失败' }) }
  finally { saving.value = false }
}
const toggleProvider = async (item) => {
  const enabling = item.enabled === false
  try {
    if (!enabling) {
      await showConfirmDialog({ title: '停用平台', message: `停用“${item.name}”后，其代理会立即从合并池移除。` })
    }
    const res = await request({ url: '/proxy/providers', method: 'POST', data: { ...item, enabled: enabling } })
    if (res.code !== 200) throw new Error(res.remark || '操作失败')
    await loadData()
    showNotify({ type: 'success', message: enabling ? '平台已启用' : '平台已停用' })
  } catch (error) { if (error !== 'cancel') showNotify({ type: 'danger', message: error.message || '操作失败' }) }
}
const handleAllocationModeChange = () => {
  if (form.value.allocationMode === 'FIXED') form.value.usageScope = 'NORMAL'
}
const removeProvider = async (item) => {
  try {
    await showConfirmDialog({ title: '删除平台', message: `删除“${item.name}”并从合并池移除其代理？` })
    await request({ url: `/proxy/providers/${item.id}`, method: 'DELETE' })
    await loadData()
  } catch (error) { if (error !== 'cancel') showNotify({ type: 'danger', message: error.message || '删除失败' }) }
}
const handleRefresh = async () => {
  refreshing.value = true
  try {
    const result = await request({ url: '/proxy/providers/refresh', method: 'POST' })
    if (result.data?.success === false) throw new Error(result.data.message || '部分平台刷新失败')
    await loadData()
    showNotify({ type: 'success', message: `代理池已刷新（${result.data?.proxyCount ?? '-'} 个 IP）` })
  } catch (error) { showNotify({ type: 'danger', message: error.message || '刷新失败' }) }
  finally { refreshing.value = false }
}
const refreshProvider = async (provider) => {
  refreshingProviderId.value = provider.id
  try {
    const result = await request({ url: `/proxy/providers/${provider.id}/refresh`, method: 'POST' })
    if (result.data?.success === false) throw new Error(result.data.message || '平台刷新失败')
    await loadData()
    showNotify({ type: 'success', message: `${provider.name} 已刷新（${result.data?.proxyCount ?? '-'} 个 IP）` })
  } catch (error) { showNotify({ type: 'danger', message: error.message || '平台刷新失败' }) }
  finally { refreshingProviderId.value = '' }
}
onMounted(() => loadData().catch((error) => showNotify({ type: 'danger', message: error.message || '代理数据加载失败' })))
</script>

<style scoped>
.proxy-kpis { grid-template-columns: minmax(160px, 220px) minmax(280px, 420px); }
.game-select { width: auto; min-width: 170px; }
.manage-kpi-value.small { font-size: 15px; }
.provider-editor { display: grid; gap: 12px; padding: 14px 0; border-bottom: 1px solid var(--manage-border); }
.provider-fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.provider-fields label { display: grid; gap: 5px; color: var(--manage-muted); font-size: 12px; }
.game-scope-field { min-width: 0; margin: 0; padding: 0; border: 0; }
.game-scope-field legend { margin-bottom: 5px; color: var(--manage-muted); font-size: 12px; }
.game-choice-grid { display: flex; flex-wrap: wrap; gap: 8px; }
.game-choice { position: relative; display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 12px; border: 1px solid var(--manage-border); border-radius: 8px; background: var(--manage-soft); color: var(--manage-text); font-size: 13px; cursor: pointer; transition: border-color .16s ease, background .16s ease, box-shadow .16s ease; }
.game-choice input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.game-choice-mark { width: 15px; height: 15px; border: 1.5px solid #a9b4c2; border-radius: 4px; background: #fff; box-sizing: border-box; }
.game-choice:has(input:checked) { border-color: var(--manage-primary); background: color-mix(in srgb, var(--manage-primary) 9%, white); box-shadow: 0 0 0 1px color-mix(in srgb, var(--manage-primary) 22%, transparent); }
.game-choice:has(input:checked) .game-choice-mark { border-color: var(--manage-primary); background: var(--manage-primary); box-shadow: inset 0 0 0 3px #fff; }
.fixed-game-panel { margin: 16px 0 4px; padding: 16px; border: 1px solid var(--manage-border); border-radius: 10px; background: linear-gradient(180deg, #fbfdfc, #f6faf8); }
.fixed-game-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.fixed-game-heading h3 { margin: 0; color: var(--manage-text); font-size: 14px; }
.fixed-game-heading p { margin: 5px 0 0; color: var(--manage-muted); font-size: 12px; line-height: 1.5; }
.selection-count { flex: 0 0 auto; color: var(--manage-primary); font-size: 12px; white-space: nowrap; }
.fixed-game-actions { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; }
.fixed-game-save { min-width: 92px; }
.fixed-game-grid .game-choice { background: #fff; }
.provider-fields .wide-field { grid-column: span 2; }
.editor-actions, .provider-toolbar, .provider-tabs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.provider-tabs { overflow-x: auto; padding: 12px 0; border-bottom: 1px solid var(--manage-border); }
.provider-tabs button { border: 0; border-bottom: 2px solid transparent; background: none; padding: 8px 10px; color: var(--manage-muted); white-space: nowrap; cursor: pointer; }
.provider-tabs button.active { border-color: var(--manage-primary); color: var(--manage-text); }
.provider-toolbar { justify-content: flex-end; padding: 12px 0; }
.proxy-search { width: min(280px, 100%); }
.json-sample { max-height: 260px; overflow: auto; margin: 0; padding: 12px; background: var(--manage-soft); color: var(--manage-text); font: 12px/1.5 monospace; }
.danger { color: #b42318; }
.health-value { font-variant-numeric: tabular-nums; white-space: nowrap; }
.health-value.good { color: #067647; }.health-value.warn { color: #b54708; }.health-value.bad { color: #b42318; }.health-value.unknown { color: var(--manage-muted); }
@media (max-width: 768px) { .proxy-kpis, .token-row, .provider-fields { grid-template-columns: 1fr; } .provider-fields .wide-field { grid-column: auto; } .fixed-game-heading { flex-direction: column; gap: 10px; } .fixed-game-actions { width: 100%; justify-content: space-between; } .manage-table-wrap { overflow-x: auto; } }
</style>

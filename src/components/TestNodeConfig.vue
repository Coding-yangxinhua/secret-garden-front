<template>
  <div class="test-routing">
    <div class="routing-summary">
      <div class="summary-item"><span>测试节点</span><strong>{{ nodes.length }}</strong></div>
      <div class="summary-item"><span>可用节点</span><strong>{{ availableNodeCount }}</strong></div>
      <div class="summary-item"><span>测试账号</span><strong>{{ users.length }}</strong></div>
    </div>

    <section class="routing-card">
      <div class="card-head">
        <div>
          <h3>测试节点</h3>
          <p>节点用途在节点管理中设置，这里只展示测试环境。</p>
        </div>
        <button type="button" class="plain-btn" @click="goNodeManage">节点管理</button>
      </div>

      <div v-if="nodes.length" class="node-grid">
        <article v-for="node in nodes" :key="node.nodeId" class="node-item">
          <div class="item-title-row">
            <strong>{{ node.displayName || node.nodeId }}</strong>
            <span class="state-pill" :class="nodeAvailable(node) ? 'success' : 'danger'">
              {{ nodeAvailable(node) ? '可用' : nodeStateLabel(node) }}
            </span>
          </div>
          <div class="node-id">{{ node.nodeId }}</div>
          <div class="node-meta">
            <span>{{ gameListLabel(node.supportedGameIds) }}</span>
            <span>账号 {{ node.assignedCount || 0 }} / {{ node.softCapacity || '-' }}</span>
            <span>Worker {{ node.workerVersion || '-' }}</span>
          </div>
        </article>
      </div>
      <div v-else class="empty-block">
        <app-icon name="cluster-o" size="28" />
        <strong>还没有测试节点</strong>
        <span>请先在节点管理中将一个节点设为“测试节点”。</span>
      </div>
    </section>

    <section class="routing-card">
      <div class="card-head account-head">
        <div>
          <h3>测试账号</h3>
          <p>加入后，该游戏账号只会运行在测试节点，不会静默回到正式节点。</p>
        </div>
        <button type="button" class="plain-btn" :disabled="loading" @click="refresh">
          {{ loading ? '刷新中' : '刷新' }}
        </button>
      </div>

      <div class="search-wrap">
        <app-icon name="search" size="17" color="#8492a6" />
        <input
          v-model.trim="keyword"
          type="search"
          placeholder="搜索游戏昵称或登录账号"
          @input="scheduleSearch"
        />
        <van-loading v-if="searching" size="17" />
        <button v-else-if="keyword" type="button" class="clear-search" @click="clearSearch">清除</button>
      </div>

      <div v-if="keyword && !searching" class="search-result-panel">
        <div v-if="searchResults.length" class="account-list compact">
          <div v-for="user in searchResults" :key="user.userId" class="account-row">
            <div class="account-main">
              <div class="account-name">{{ accountName(user) }}</div>
              <div class="account-meta">{{ gameLabel(user.gameId) }} · {{ user.userName || user.userId }}</div>
            </div>
            <span v-if="user.routingRole === 'TEST'" class="state-pill success">已在测试</span>
            <button
              v-else
              type="button"
              class="primary-btn"
              :disabled="changingUserId === user.userId"
              @click="changeRole(user, 'TEST')"
            >
              {{ changingUserId === user.userId ? '处理中' : '加入测试' }}
            </button>
          </div>
        </div>
        <div v-else class="search-empty">没有找到匹配的游戏账号</div>
      </div>

      <div v-if="users.length" class="account-list test-account-list">
        <div v-for="user in users" :key="user.userId" class="account-row">
          <div class="account-status-dot" :class="statusClass(user)"></div>
          <div class="account-main">
            <div class="account-name">{{ accountName(user) }}</div>
            <div class="account-meta">
              {{ gameLabel(user.gameId) }}
              <template v-if="user.nodeId"> · {{ nodeName(user.nodeId) }}</template>
              <template v-else> · 尚未分配节点</template>
            </div>
          </div>
          <div class="account-state">
            <span class="state-pill" :class="user.routeMatched ? 'success' : 'warning'">
              {{ accountStateLabel(user) }}
            </span>
            <button
              type="button"
              class="danger-link"
              :disabled="changingUserId === user.userId"
              @click="changeRole(user, 'NORMAL')"
            >
              {{ changingUserId === user.userId ? '处理中' : '退出测试' }}
            </button>
          </div>
        </div>
      </div>
      <div v-else-if="!loading" class="empty-block account-empty">
        <app-icon name="friends-o" size="28" />
        <strong>暂无测试账号</strong>
        <span>搜索测试人员的游戏号并加入即可。</span>
      </div>
    </section>
  </div>
</template>

<script setup>
import { gameLabel as catalogGameLabel } from '@/config/gameCatalog'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Loading as VanLoading, showNotify } from 'vant'
import request from '@/utils/request'

const router = useRouter()
const nodes = ref([])
const users = ref([])
const loading = ref(false)
const searching = ref(false)
const keyword = ref('')
const searchResults = ref([])
const changingUserId = ref('')
let searchTimer = null

const availableNodeCount = computed(() => nodes.value.filter(nodeAvailable).length)

const nodeAvailable = (node) => node.healthState === 'ONLINE'
  && node.lifecycleState === 'ACTIVE'
  && node.workerState === 'WORKER_RUNNING'

const hasAvailableNodeForGame = (gameId) => nodes.value.some((node) =>
  nodeAvailable(node) && (node.supportedGameIds || []).includes(gameId),
)

const nodeStateLabel = (node) => {
  if (node.healthState !== 'ONLINE') return '离线'
  if (node.lifecycleState !== 'ACTIVE') return '未启用'
  if (node.workerState !== 'WORKER_RUNNING') return 'Worker 未运行'
  return '不可用'
}

const accountName = (user) => user.nickName || user.userName || user.userId
const gameLabel = (gameId) => catalogGameLabel(gameId, `游戏 ${gameId || '-'}`)
const gameListLabel = (gameIds = []) => (gameIds.length ? gameIds.map(gameLabel).join('、') : '未配置游戏')
const nodeName = (nodeId) => nodes.value.find((node) => node.nodeId === nodeId)?.displayName || nodeId

const statusClass = (user) => {
  if (!user.routeMatched) return 'warning'
  if (user.statusText === 'RUN') return 'success'
  if (['PENDING', 'STOPPING'].includes(user.statusText)) return 'warning'
  return 'muted'
}

const accountStateLabel = (user) => {
  if (!user.routeMatched) return '正在迁移到测试节点'
  if (user.nodeId && user.statusText === 'RUN') return '测试环境运行中'
  if (!user.nodeId && user.statusText === 'PENDING') {
    return hasAvailableNodeForGame(user.gameId) ? '等待测试节点启动' : '测试节点不可用'
  }
  const labels = {
    STOP: '已暂停',
    STOPPING: '停止中',
    PENDING: '等待中',
    WAITING_RELOGIN: '等待重新登录',
  }
  return labels[user.statusText] || user.statusText || '状态未知'
}

const refresh = async () => {
  loading.value = true
  try {
    const res = await request({ url: '/manage/test-routing/overview', method: 'GET' })
    if (res.code !== 200) throw new Error(res.remark || '测试分流加载失败')
    nodes.value = Array.isArray(res.data?.nodes) ? res.data.nodes : []
    users.value = Array.isArray(res.data?.users) ? res.data.users : []
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '测试分流加载失败' })
  } finally {
    loading.value = false
  }
}

const scheduleSearch = () => {
  clearTimeout(searchTimer)
  if (!keyword.value) {
    searchResults.value = []
    searching.value = false
    return
  }
  searching.value = true
  searchTimer = setTimeout(search, 350)
}

const search = async () => {
  const currentKeyword = keyword.value
  try {
    const res = await request({
      url: '/manage/test-routing/users/search',
      method: 'GET',
      params: { keyword: currentKeyword },
    })
    if (currentKeyword !== keyword.value) return
    if (res.code !== 200) throw new Error(res.remark || '账号搜索失败')
    searchResults.value = Array.isArray(res.data) ? res.data : []
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '账号搜索失败' })
  } finally {
    if (currentKeyword === keyword.value) searching.value = false
  }
}

const clearSearch = () => {
  clearTimeout(searchTimer)
  keyword.value = ''
  searchResults.value = []
  searching.value = false
}

const changeRole = async (user, routingRole) => {
  changingUserId.value = user.userId
  try {
    const res = await request({
      url: `/manage/test-routing/users/${encodeURIComponent(user.userId)}/routing-role`,
      method: 'PUT',
      params: { routingRole },
    })
    if (res.code !== 200) throw new Error(res.remark || '测试分流更新失败')
    showNotify({
      type: 'success',
      message: routingRole === 'TEST' ? '已加入测试，系统会安全迁移到测试节点' : '已退出测试，系统会恢复到正式节点',
    })
    await Promise.all([refresh(), keyword.value ? search() : Promise.resolve()])
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '测试分流更新失败' })
  } finally {
    changingUserId.value = ''
  }
}

const goNodeManage = () => router.push({ name: 'manage', query: { tab: 'node' } })

onMounted(refresh)
onBeforeUnmount(() => clearTimeout(searchTimer))
defineExpose({ refresh })
</script>

<style scoped>
.test-routing { display:grid; gap:12px; }
.routing-summary { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.summary-item { display:flex; align-items:center; justify-content:space-between; min-height:50px; padding:8px 12px; border:1px solid var(--manage-border,#e5eaf1); border-radius:9px; background:#fff; }
.summary-item span { color:#718096; font-size:12px; }
.summary-item strong { color:#182230; font-size:19px; font-variant-numeric:tabular-nums; }
.routing-card { padding:14px; border:1px solid var(--manage-border,#e5eaf1); border-radius:10px; background:#fff; }
.card-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:12px; }
.card-head h3 { margin:0; color:#182230; font-size:15px; }
.card-head p { margin:4px 0 0; color:#718096; font-size:12px; line-height:1.55; }
.plain-btn,.primary-btn,.danger-link,.clear-search { border:0; background:none; font:inherit; cursor:pointer; }
.plain-btn { flex:none; padding:6px 9px; border:1px solid #d9e1ec; border-radius:7px; color:#3867d6; font-size:12px; }
.plain-btn:disabled,.primary-btn:disabled,.danger-link:disabled { cursor:not-allowed; opacity:.55; }
.node-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:8px; }
.node-item { min-width:0; padding:11px; border:1px solid #e7ebf1; border-radius:8px; background:#fafcff; }
.item-title-row { display:flex; align-items:center; justify-content:space-between; gap:8px; color:#253044; font-size:13px; }
.node-id { margin-top:3px; overflow:hidden; color:#8a96a8; font-size:10px; text-overflow:ellipsis; white-space:nowrap; }
.node-meta { display:flex; flex-wrap:wrap; gap:5px 10px; margin-top:10px; color:#536174; font-size:11px; }
.state-pill { display:inline-flex; align-items:center; min-height:22px; padding:2px 7px; border-radius:999px; background:#eef2f7; color:#526071; font-size:11px; white-space:nowrap; }
.state-pill.success { background:#eaf8ef; color:#168447; }
.state-pill.warning { background:#fff6df; color:#a56a00; }
.state-pill.danger { background:#fff0ef; color:#c33a32; }
.empty-block { display:flex; flex-direction:column; align-items:center; gap:5px; padding:24px 12px; color:#8a96a8; text-align:center; }
.empty-block strong { color:#536174; font-size:13px; }
.empty-block span { font-size:11px; }
.search-wrap { display:flex; align-items:center; gap:8px; min-height:40px; padding:0 11px; border:1px solid #dfe5ed; border-radius:8px; background:#fbfcfe; }
.search-wrap:focus-within { border-color:#8eb0f7; box-shadow:0 0 0 3px rgba(74,119,222,.09); }
.search-wrap input { min-width:0; flex:1; border:0; outline:0; background:transparent; color:#253044; font:inherit; font-size:13px; }
.clear-search { padding:4px; color:#718096; font-size:11px; }
.search-result-panel { margin-top:7px; padding:5px; border:1px solid #e1e6ee; border-radius:8px; background:#fff; box-shadow:0 8px 20px rgba(40,55,78,.08); }
.search-empty { padding:18px; color:#8a96a8; font-size:12px; text-align:center; }
.account-list { display:grid; }
.test-account-list { margin-top:13px; border-top:1px solid #edf0f4; }
.account-row { display:flex; align-items:center; gap:9px; min-width:0; padding:10px 4px; border-bottom:1px solid #edf0f4; }
.account-row:last-child { border-bottom:0; }
.compact .account-row { padding:8px; }
.account-status-dot { width:8px; height:8px; flex:none; border-radius:50%; background:#aab3c1; }
.account-status-dot.success { background:#22a85a; }
.account-status-dot.warning { background:#e3a008; }
.account-main { min-width:0; flex:1; }
.account-name { overflow:hidden; color:#253044; font-size:13px; font-weight:650; text-overflow:ellipsis; white-space:nowrap; }
.account-meta { margin-top:3px; overflow:hidden; color:#7c899b; font-size:11px; text-overflow:ellipsis; white-space:nowrap; }
.account-state { display:flex; align-items:center; gap:7px; }
.primary-btn { min-height:30px; padding:5px 10px; border-radius:7px; background:#3867d6; color:#fff; font-size:12px; }
.danger-link { padding:4px; color:#c63f39; font-size:11px; }
@media (max-width:600px) {
  .routing-summary { gap:5px; }
  .summary-item { min-height:42px; padding:6px 8px; flex-direction:column; align-items:flex-start; }
  .summary-item strong { font-size:17px; }
  .routing-card { padding:11px; }
  .account-head { display:block; }
  .account-head .plain-btn { margin-top:8px; }
  .account-row { align-items:flex-start; flex-wrap:wrap; }
  .account-main { min-width:calc(100% - 24px); }
  .account-state { width:100%; justify-content:flex-end; padding-left:17px; }
  .compact .account-main { min-width:0; }
  .compact .account-row { align-items:center; flex-wrap:nowrap; }
}
</style>

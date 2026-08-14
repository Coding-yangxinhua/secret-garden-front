<template>
  <section class="manage-module game-user-manage">
    <template v-if="!accountInfo">
      <ManageModuleHeader
        title="账号排查"
        description="按游戏用户名或昵称查询后，直接查看配置或运行日志。"
      />

      <div class="manage-panel">
        <div class="manage-search-row">
          <div class="manage-form-row">
            <label class="manage-label" for="game-user-keyword">游戏账号</label>
            <input
              id="game-user-keyword"
              v-model.trim="keyword"
              type="search"
              class="manage-input"
              placeholder="输入游戏用户名或昵称"
              @keyup.enter="searchUsers"
            />
          </div>
          <button
            type="button"
            class="manage-btn manage-btn-primary"
            :disabled="searching || !keyword"
            @click="searchUsers"
          >
            {{ searching ? '查询中...' : '查询' }}
          </button>
        </div>
      </div>

      <div class="manage-panel">
        <ManageModuleHeader title="查询结果" :description="resultDescription" />

        <div v-if="users.length" class="manage-table-wrap">
          <table class="manage-table desktop-only game-user-table">
            <thead>
              <tr>
                <th>昵称</th>
                <th>用户名</th>
                <th>游戏</th>
                <th>状态</th>
                <th class="game-user-action-column">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in users" :key="user.id">
                <td>{{ user.nickName || '-' }}</td>
                <td>{{ user.userName || '-' }}</td>
                <td>{{ gameLabel(user.gameId) }}</td>
                <td>
                  <span class="manage-badge" :class="statusClass(user)">
                    {{ statusLabel(user) }}
                  </span>
                </td>
                <td>
                  <div class="game-user-row-actions">
                    <button class="manage-btn manage-btn-primary" type="button" @click="loadConfig(user)">
                      查看配置
                    </button>
                    <button class="manage-btn manage-btn-ghost" type="button" @click="viewLogs(user)">
                      查看日志
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <div class="manage-card-list mobile-only">
            <article v-for="user in users" :key="user.id" class="manage-record-card">
              <div class="manage-record-head">
                <div>
                  <div class="manage-record-title">{{ user.nickName || user.userName || '未命名账号' }}</div>
                  <div class="manage-record-meta">{{ user.userName || '-' }} · {{ gameLabel(user.gameId) }}</div>
                </div>
                <span class="manage-badge" :class="statusClass(user)">
                  {{ statusLabel(user) }}
                </span>
              </div>
              <div class="manage-record-actions">
                <button class="manage-btn manage-btn-primary" type="button" @click="loadConfig(user)">
                  查看配置
                </button>
                <button class="manage-btn manage-btn-ghost" type="button" @click="viewLogs(user)">
                  查看日志
                </button>
              </div>
            </article>
          </div>
        </div>

        <ManageEmptyState
          v-else-if="searched && !searching"
          title="没有匹配的游戏账号"
          description="请检查游戏用户名或昵称后重新查询。"
        />
        <ManageEmptyState
          v-else
          title="等待查询"
          description="查询后可直接查看对应账号的配置和运行日志。"
        />
      </div>
    </template>

    <template v-else-if="currentUser">
      <div class="game-user-detail-toolbar">
        <button type="button" class="manage-btn manage-btn-ghost" @click="backToResults">
          <app-icon name="arrow-left" />
          返回查询结果
        </button>
        <div class="game-user-detail-title">
          <strong>{{ currentUser.nickName || currentUser.userName || '未命名账号' }}</strong>
          <span>{{ currentUser.userName || '-' }} · {{ gameLabel(currentUser.gameId) }}</span>
        </div>
        <span class="manage-badge" :class="statusClass(currentUser)">
          {{ statusLabel(currentUser) }}
        </span>
        <div class="game-user-detail-actions">
          <button type="button" class="manage-btn manage-btn-ghost" @click="viewLogs(currentUser)">
            查看日志
          </button>
          <button
            type="button"
            class="manage-btn manage-btn-primary"
            :disabled="operating || !canStart(currentUser)"
            @click="changeRunState('run')"
          >
            启动
          </button>
          <button
            type="button"
            class="manage-btn manage-btn-danger"
            :disabled="operating || !canStop(currentUser)"
            @click="changeRunState('stop')"
          >
            停止
          </button>
          <button
            type="button"
            class="manage-btn manage-btn-primary"
            :disabled="saving || loadingDetail"
            @click="saveConfig"
          >
            {{ saving ? '保存中...' : '保存配置' }}
          </button>
        </div>
      </div>

      <GameConfigEditor
        v-model:account-info="accountInfo"
        :current-user-id="selectedUserId"
        @change="isDirty = true"
        @refresh="loadSelectedConfig"
      />
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showNotify } from 'vant'
import request from '@/utils/request'
import GameConfigEditor from '@/components/GameConfigEditor.vue'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'

const route = useRoute()
const router = useRouter()
const keyword = ref(String(route.query.gameUserKeyword || ''))
const users = ref([])
const searched = ref(false)
const searching = ref(false)
const selectedUserId = ref(null)
const accountInfo = ref(null)
const loadingDetail = ref(false)
const saving = ref(false)
const operating = ref(false)
const isDirty = ref(false)

const isSuccessCode = (code) => code === 0 || code === 200 || code === '0' || code === '200'
const responseMessage = (res, fallback) => res?.remark || res?.message || res?.msg || fallback
const currentUser = computed(() => accountInfo.value?.systemUser?.currentUser || null)
const resultDescription = computed(() => (users.value.length ? `共 ${users.value.length} 个账号` : ''))
const gameLabel = (gameId) =>
  ({ 1: '秘密花园', 2: '深海花园', 3: '我的花园世界' })[Number(gameId)] || `游戏 ${gameId}`
const phaseLabel = (phase) => ({
  RUNNING: '运行中', STARTING: '启动中', RECOVERING: '恢复中', WAITING: '等待中',
  STOPPING: '停止中', ACTION_REQUIRED: '需处理', PAUSED: '已暂停',
})[phase] || '未知'
const statusLabel = (user) => user?.sessionState?.displayPhase
  ? phaseLabel(user.sessionState.displayPhase)
  : ({ 0: '未运行', 1: '运行中', 2: '等待中', 3: '停止中' })[Number(user?.runStatus)] || '未知'
const statusClass = (user) => {
  const phase = user?.sessionState?.displayPhase
  if (phase === 'RUNNING') return 'success'
  if (['STARTING', 'RECOVERING', 'WAITING', 'STOPPING'].includes(phase)) return 'warning'
  if (phase === 'ACTION_REQUIRED') return 'danger'
  return ''
}
const canStart = (user) => user?.sessionState ? Boolean(user.sessionState.canStart) : Number(user?.runStatus) === 0
const canStop = (user) => user?.sessionState ? Boolean(user.sessionState.canStop) : ![0, 3].includes(Number(user?.runStatus))

const searchUsers = async () => {
  const value = keyword.value.trim()
  if (!value) return
  searching.value = true
  searched.value = true
  try {
    const res = await request({
      url: '/manage/game-user/search',
      method: 'GET',
      params: { keyword: value },
    })
    if (!isSuccessCode(res.code)) {
      users.value = []
      showNotify({ type: 'danger', message: responseMessage(res, '查询失败') })
      return
    }
    users.value = Array.isArray(res.data) ? res.data : []
    await router.replace({ query: { ...route.query, gameUserKeyword: value } })
  } catch (error) {
    users.value = []
    showNotify({ type: 'danger', message: `查询失败: ${error.message || error}` })
  } finally {
    searching.value = false
  }
}

const refreshSearchResult = async () => {
  if (keyword.value.trim()) await searchUsers()
}

const loadConfig = async (user) => {
  selectedUserId.value = user.id
  await loadSelectedConfig()
}

const loadSelectedConfig = async () => {
  if (!selectedUserId.value) return
  loadingDetail.value = true
  try {
    const res = await request({
      url: '/config/get',
      method: 'GET',
      params: { userId: selectedUserId.value, manageAccess: true },
    })
    if (isSuccessCode(res.code) && res.data?.config) {
      accountInfo.value = res.data
      const projected = res.data.systemUser?.currentUser
      if (projected) {
        const index = users.value.findIndex((item) => String(item.id) === String(projected.id))
        if (index >= 0) users.value[index] = { ...users.value[index], ...projected }
      }
      isDirty.value = false
    } else {
      showNotify({ type: 'danger', message: responseMessage(res, '读取配置失败') })
    }
  } catch (error) {
    showNotify({ type: 'danger', message: `读取配置失败: ${error.message || error}` })
  } finally {
    loadingDetail.value = false
  }
}

const backToResults = () => {
  accountInfo.value = null
  selectedUserId.value = null
  isDirty.value = false
}

const viewLogs = (user) => {
  router.push({
    name: 'log',
    query: {
      userId: user.id,
      gameId: user.gameId,
      manageAccess: 'true',
      gameUserKeyword: keyword.value || undefined,
      accountName: user.nickName || user.userName || undefined,
    },
  })
}

const saveConfig = async () => {
  if (!accountInfo.value || !selectedUserId.value) return
  saving.value = true
  try {
    const data = {
      config: accountInfo.value.config,
      userAlts: accountInfo.value.userAlts || [],
    }
    const res = await request({
      url: '/config/update',
      method: 'POST',
      params: { userId: selectedUserId.value, manageAccess: true },
      data,
    })
    if (isSuccessCode(res.code)) {
      showNotify({ type: 'success', message: responseMessage(res, '配置已保存') })
      await loadSelectedConfig()
    } else {
      showNotify({ type: 'danger', message: responseMessage(res, '保存失败') })
    }
  } catch (error) {
    showNotify({ type: 'danger', message: `保存失败: ${error.message || error}` })
  } finally {
    saving.value = false
  }
}

const changeRunState = async (action) => {
  const actionLabel = action === 'run' ? '启动' : '停止'
  if (!window.confirm(`确认${actionLabel}“${currentUser.value?.nickName || currentUser.value?.userName}”吗？`)) return
  operating.value = true
  try {
    if (action === 'run' && isDirty.value) await saveConfig()
    const res = await request({
      url: `/config/${action}`,
      method: 'GET',
      params: { userId: selectedUserId.value, manageAccess: true },
    })
    if (isSuccessCode(res.code)) {
      showNotify({ type: 'success', message: `${actionLabel}指令已提交` })
      await loadSelectedConfig()
      await refreshSearchResult()
    } else {
      showNotify({ type: 'danger', message: responseMessage(res, `${actionLabel}失败`) })
    }
  } catch (error) {
    showNotify({ type: 'danger', message: `${actionLabel}失败: ${error.message || error}` })
  } finally {
    operating.value = false
  }
}

onMounted(() => {
  if (keyword.value) searchUsers()
})

defineExpose({ refresh: () => (accountInfo.value ? loadSelectedConfig() : searchUsers()) })
</script>

<style scoped>
.game-user-table {
  min-width: 820px;
}

.game-user-action-column {
  width: 230px;
}

.game-user-row-actions,
.game-user-detail-actions,
.game-user-detail-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.game-user-detail-toolbar {
  position: sticky;
  top: 0;
  z-index: 20;
  flex-wrap: wrap;
  padding: 10px 0 14px;
  background: var(--manage-bg);
  border-bottom: 1px solid var(--manage-border);
  margin-bottom: 14px;
}

.game-user-detail-title {
  display: grid;
  gap: 2px;
  min-width: 160px;
}

.game-user-detail-title strong {
  color: var(--manage-text);
  font-size: 15px;
}

.game-user-detail-title span {
  color: var(--manage-muted);
  font-size: 12px;
}

.game-user-detail-actions {
  margin-left: auto;
}

@media (max-width: 720px) {
  .game-user-detail-actions {
    width: 100%;
    margin-left: 0;
    overflow-x: auto;
  }
}
</style>

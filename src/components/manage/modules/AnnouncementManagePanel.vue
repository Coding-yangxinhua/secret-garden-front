<template>
  <section class="manage-module">
    <ManageModuleHeader
      title="公告发布"
      description="发布面向网页用户的公告，可按游戏投放并选择是否要求刷新页面。"
    />

    <div class="manage-panel announcement-editor">
      <div class="manage-form-grid">
        <div class="manage-form-row full">
          <label class="manage-label" for="announcement-title">标题</label>
          <input
            id="announcement-title"
            v-model.trim="form.title"
            class="manage-input"
            maxlength="128"
            placeholder="输入公告标题"
          />
        </div>
        <div class="manage-form-row">
          <label class="manage-label" for="announcement-game">展示范围</label>
          <select id="announcement-game" v-model="form.gameId" class="manage-input">
            <option :value="null">全部游戏</option>
            <option v-for="game in games" :key="game.id" :value="game.id">{{ game.name }}</option>
          </select>
        </div>
        <label class="announcement-toggle">
          <input v-model="form.forceRefresh" type="checkbox" />
          <span>确认后强制刷新页面</span>
        </label>
        <div class="manage-form-row full">
          <label class="manage-label" for="announcement-content">公告内容</label>
          <textarea
            id="announcement-content"
            v-model="form.content"
            class="manage-textarea announcement-content"
            rows="7"
            placeholder="输入公告正文"
          />
        </div>
      </div>
      <div class="manage-form-actions">
        <button
          type="button"
          class="manage-btn manage-btn-primary"
          :disabled="publishing"
          @click="publishAnnouncement"
        >
          {{ publishing ? '发布中...' : '立即发布' }}
        </button>
      </div>
    </div>

    <div class="manage-panel">
      <ManageModuleHeader title="发布记录" description="已发布和已撤回的公告都会保留记录。" />
      <div v-if="records.length" class="manage-table-wrap">
        <table class="manage-table desktop-only">
          <thead>
            <tr>
              <th>版本</th>
              <th>标题</th>
              <th>范围</th>
              <th>刷新</th>
              <th>状态</th>
              <th>时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in records" :key="record.id">
              <td>V{{ record.version || record.id }}</td>
              <td>{{ record.title }}</td>
              <td>{{ gameLabel(record.gameId) }}</td>
              <td>{{ record.forceRefresh === 1 ? '是' : '否' }}</td>
              <td><span class="manage-badge" :class="record.status === 1 ? 'success' : ''">{{ record.status === 1 ? '已发布' : '已撤回' }}</span></td>
              <td>{{ record.publishedAt || record.gmtCreate || '-' }}</td>
              <td>
                <button v-if="record.status === 1" type="button" class="manage-btn manage-btn-ghost" @click="revoke(record)">撤回</button>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="manage-card-list mobile-only">
          <article v-for="record in records" :key="record.id" class="manage-record-card">
            <div class="manage-record-head">
              <div>
                <div class="manage-record-title">V{{ record.version || record.id }} · {{ record.title }}</div>
                <div class="manage-record-meta">{{ gameLabel(record.gameId) }} · {{ record.publishedAt || record.gmtCreate || '-' }}</div>
              </div>
              <span class="manage-badge" :class="record.status === 1 ? 'success' : ''">{{ record.status === 1 ? '已发布' : '已撤回' }}</span>
            </div>
            <div v-if="record.status === 1" class="manage-record-actions">
              <button type="button" class="manage-btn manage-btn-ghost" @click="revoke(record)">撤回</button>
            </div>
          </article>
        </div>
      </div>
      <ManageEmptyState v-else title="暂无公告记录" description="发布第一条公告后会显示在这里。" />
    </div>
  </section>
</template>

<script setup>
import { GAME_CATALOG as games, gameLabel as catalogGameLabel } from '@/config/gameCatalog'
import { onMounted, ref } from 'vue'
import { showNotify } from 'vant'
import request from '@/utils/request'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'

const form = ref({ title: '', content: '', gameId: null, forceRefresh: false })
const records = ref([])
const publishing = ref(false)

const gameLabel = (gameId) => gameId == null ? '全部游戏' : catalogGameLabel(gameId, `游戏 ${gameId}`)
const messageOf = (res, fallback) => res?.remark || res?.msg || res?.message || fallback

const refresh = async () => {
  const res = await request({ url: '/manage/announcement/list', method: 'GET' })
  if (res.code === 200) records.value = res.data || []
}

const publishAnnouncement = async () => {
  if (!form.value.title || !form.value.content.trim()) {
    showNotify({ type: 'warning', message: '标题和公告内容不能为空' })
    return
  }
  if (!window.confirm('确认立即发布这条公告吗？')) return

  publishing.value = true
  try {
    const res = await request({ url: '/manage/announcement/publish', method: 'POST', data: form.value })
    if (res.code !== 200) throw new Error(messageOf(res, '公告发布失败'))
    showNotify({ type: 'success', message: '公告发布成功' })
    form.value = { title: '', content: '', gameId: null, forceRefresh: false }
    await refresh()
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '公告发布失败' })
  } finally {
    publishing.value = false
  }
}

const revoke = async (record) => {
  if (!window.confirm(`确认撤回公告「${record.title}」吗？`)) return
  try {
    const res = await request({ url: `/manage/announcement/${record.id}/revoke`, method: 'POST' })
    if (res.code !== 200) throw new Error(messageOf(res, '公告撤回失败'))
    showNotify({ type: 'success', message: '公告已撤回' })
    await refresh()
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '公告撤回失败' })
  }
}

onMounted(refresh)
defineExpose({ refresh })
</script>

<style scoped>
.announcement-editor {
  display: grid;
  gap: 16px;
}

.announcement-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  color: var(--manage-text-secondary, #667085);
  font-size: 13px;
}

.announcement-toggle input {
  width: 16px;
  height: 16px;
  accent-color: #ec4899;
}

.announcement-content {
  resize: vertical;
}

.manage-form-actions {
  display: flex;
  justify-content: flex-end;
}
</style>

<template>
  <section class="feedback-reply-shell" aria-label="反馈与回复">
    <div v-if="loading" class="feedback-loading">
      <van-loading size="18" color="#8e8e93" />
      <span>正在加载</span>
    </div>

    <div v-else-if="loadError" class="feedback-state">
      <van-icon name="warning-o" size="25" />
      <h3>暂时无法加载</h3>
      <p>请检查网络后重试</p>
      <button type="button" @click="loadFeedbacks(currentPage || 1)">重新加载</button>
    </div>

    <div v-else-if="feedbacks.length === 0" class="feedback-state">
      <van-icon name="records-o" size="27" />
      <h3>暂无反馈记录</h3>
      <p>提交反馈后，可以在这里查看处理进度与回复</p>
    </div>

    <div v-else class="feedback-scroll" data-sheet-scroll>
      <div class="feedback-list">
        <article
          v-for="item in feedbacks"
          :key="item.id"
          class="feedback-item"
          :class="{ expanded: expandedId === item.id }"
        >
          <button class="feedback-summary" type="button" @click="toggleDetail(item.id)">
            <span class="feedback-meta">
              <span class="type-badge" :class="item.type === 1 ? 'suggestion' : 'bug'">
                {{ item.type === 1 ? '优化' : 'Bug' }}
              </span>
              <span class="status-badge" :class="`status-${item.status}`">
                {{ statusText(item.status) }}
              </span>
              <time>{{ formatTime(item.gmtCreate) }}</time>
            </span>
            <span class="feedback-content">{{ item.content }}</span>
            <span v-if="item.closedReason" class="reply-preview">
              <span class="reply-label">回复</span>
              {{ item.closedReason }}
            </span>
            <van-icon class="feedback-arrow" name="arrow-down" size="13" />
          </button>

          <div v-if="expandedId === item.id" class="feedback-detail">
            <div v-if="item.closedReason" class="detail-block">
              <span>处理说明</span>
              <p>{{ item.closedReason }}</p>
            </div>
            <div v-if="item.closedTime" class="detail-row">
              <span>处理时间</span>
              <strong>{{ formatTime(item.closedTime) }}</strong>
            </div>
            <div v-if="Number(item.compensateHours) > 0" class="detail-row compensation">
              <span>补偿时长</span>
              <strong>{{ item.compensateHours }} 小时</strong>
            </div>
          </div>
        </article>
      </div>

      <div v-if="totalPages > 1" class="feedback-pagination">
        <button type="button" :disabled="currentPage <= 1" @click="loadFeedbacks(currentPage - 1)">
          <van-icon name="arrow-left" size="14" />
        </button>
        <span>{{ currentPage }} / {{ totalPages }}</span>
        <button
          type="button"
          :disabled="currentPage >= totalPages"
          @click="loadFeedbacks(currentPage + 1)"
        >
          <van-icon name="arrow" size="14" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'
import request from '@/utils/request'

const emit = defineEmits(['read-all'])

const feedbacks = ref([])
const loading = ref(false)
const loadError = ref(false)
const currentPage = ref(1)
const totalPages = ref(1)
const expandedId = ref(null)
let readAcknowledged = false

const statusText = (status) => {
  if (status === 0) return '待处理'
  if (status === 1) return '已处理'
  return '已忽略'
}

const formatTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const acknowledgeFeedbackReplies = async () => {
  if (readAcknowledged) return
  readAcknowledged = true
  try {
    const res = await request({
      url: '/system/notification/readAll',
      method: 'POST',
      // noticeType 兼容尚未重启的旧 Center；新 Center 优先使用 category。
      params: { category: 'FEEDBACK', noticeType: 'FEEDBACK' },
    })
    if (res.code === 200) emit('read-all')
    else readAcknowledged = false
  } catch {
    readAcknowledged = false
  }
}

const loadFeedbacks = async (page = 1) => {
  loading.value = true
  loadError.value = false
  expandedId.value = null
  try {
    const res = await request({
      url: '/feedback/list',
      method: 'GET',
      params: { page, size: 20 },
    })
    if (res.code !== 200 || !res.data) throw new Error('反馈记录加载失败')
    feedbacks.value = res.data.records || []
    currentPage.value = Number(res.data.current || page)
    totalPages.value = Number(res.data.pages || 1)
    await nextTick()
    await acknowledgeFeedbackReplies()
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

const toggleDetail = (id) => {
  expandedId.value = expandedId.value === id ? null : id
}

onMounted(() => loadFeedbacks())
</script>

<style scoped>
.feedback-reply-shell {
  display: flex;
  flex: 1;
  min-height: 0;
  background: #f7f7f9;
  color: #1d1d1f;
}

.feedback-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.feedback-list {
  margin: 4px 12px 18px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 14px;
}

.feedback-item + .feedback-item {
  border-top: 1px solid rgba(60, 60, 67, 0.09);
}

.feedback-summary {
  position: relative;
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 8px;
  padding: 15px 38px 14px 16px;
  border: 0;
  color: inherit;
  text-align: left;
  background: #fff;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.feedback-summary:active {
  background: rgba(118, 118, 128, 0.08);
}

.feedback-meta {
  display: flex;
  align-items: center;
  gap: 6px;
}

.feedback-meta time {
  margin-left: auto;
  color: rgba(60, 60, 67, 0.46);
  font-size: 11px;
}

.type-badge,
.status-badge,
.reply-label {
  padding: 3px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 650;
}

.type-badge.suggestion { color: #156f3b; background: rgba(52, 199, 89, 0.12); }
.type-badge.bug { color: #b42318; background: rgba(255, 59, 48, 0.1); }
.status-badge { color: #725200; background: rgba(255, 204, 0, 0.14); }
.status-badge.status-1 { color: #156f3b; background: rgba(52, 199, 89, 0.12); }
.status-badge.status-2 { color: #6e6e73; background: rgba(142, 142, 147, 0.12); }

.feedback-content {
  display: -webkit-box;
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.reply-preview {
  display: -webkit-box;
  overflow: hidden;
  color: rgba(60, 60, 67, 0.62);
  font-size: 12px;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.reply-label {
  margin-right: 4px;
  color: #9b3c70;
  background: rgba(236, 72, 153, 0.1);
}

.feedback-arrow {
  position: absolute;
  right: 16px;
  bottom: 17px;
  color: rgba(60, 60, 67, 0.36);
  transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
}

.expanded .feedback-arrow { transform: rotate(180deg); }

.feedback-detail {
  margin: 0 16px 15px;
  padding: 12px;
  border-radius: 11px;
  background: #f7f7f9;
}

.detail-block > span,
.detail-row > span {
  color: rgba(60, 60, 67, 0.55);
  font-size: 11px;
}

.detail-block p {
  margin: 5px 0 0;
  font-size: 13px;
  line-height: 1.55;
  white-space: pre-wrap;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  font-size: 12px;
}

.detail-row strong { font-weight: 600; }
.compensation strong { color: #b7791f; }

.feedback-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 0 0 24px;
  color: #6e6e73;
  font-size: 12px;
}

.feedback-pagination button,
.feedback-state button {
  border: 0;
  color: #ec4899;
  background: transparent;
  font: inherit;
  cursor: pointer;
}

.feedback-pagination button:disabled { opacity: 0.32; cursor: default; }

.feedback-loading,
.feedback-state {
  display: flex;
  flex: 1;
  min-height: 260px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 40px 24px;
  text-align: center;
  color: #8e8e93;
}

.feedback-loading { flex-direction: row; min-height: 160px; font-size: 13px; }
.feedback-state h3 { margin: 8px 0 0; color: #1d1d1f; font-size: 16px; }
.feedback-state p { margin: 0; font-size: 13px; line-height: 1.5; }
.feedback-state button { margin-top: 8px; font-weight: 600; }

@media (max-width: 767px) {
  .feedback-list { margin-right: 10px; margin-left: 10px; }
}

@media (prefers-reduced-motion: reduce) {
  .feedback-arrow { transition-duration: 0.01ms; }
}
</style>

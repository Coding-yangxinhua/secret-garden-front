<template>
  <div class="feedback-page">
    <div class="feedback-header">
      <div class="header-left">
        <button class="back-button" type="button" aria-label="返回" @click="$router.back()">
          <app-icon name="arrow-left" size="20" />
        </button>
        <h3 class="page-title">意见反馈</h3>
      </div>
      <button class="new-feedback-btn" type="button" @click="showSubmitSheet = true">
        <app-icon name="plus" size="15" />
        <span>新建反馈</span>
      </button>
    </div>

    <main class="feedback-history-section">
      <div class="history-heading">
        <div>
          <h4>反馈记录</h4>
          <p>查看处理进度，并与客服继续沟通</p>
        </div>
        <span v-if="totalRecords > 0" class="history-count">{{ totalRecords }}</span>
      </div>

      <div v-if="loading" class="loading-state">
        <van-loading size="18" color="#86868b" /> 加载中...
      </div>
      <template v-else>
        <div v-if="feedbackList.length === 0" class="empty-state">
          <div class="empty-icon">
            <app-icon name="records" size="36" color="#c7c7cc" />
          </div>
          <p class="empty-title">暂无反馈记录</p>
          <p class="empty-desc">遇到问题或有好的建议，都可以告诉我们</p>
          <button class="empty-action" type="button" @click="showSubmitSheet = true">新建反馈</button>
        </div>
        <div v-else class="feedback-list-group">
          <button
            v-for="item in feedbackList"
            :key="item.id"
            class="feedback-row"
            type="button"
            @click="openConversation(item)"
          >
            <span class="feedback-row-main">
              <span class="feedback-row-meta">
                <span class="type-badge" :class="item.type === 1 ? 'badge-suggest' : 'badge-bug'">
                  {{ item.type === 1 ? 'Bug 与优化' : '功能紧急关闭' }}
                </span>
                <span class="status-badge" :class="`state-${presentationState(item).key}`">
                  {{ presentationState(item).text }}
                </span>
              </span>
              <span class="feedback-title">{{ truncate(item.content, 42) }}</span>
              <span class="conversation-preview" :class="{ unread: Number(item.unreadCount) > 0 }">
                {{ conversationPreview(item) }}
              </span>
            </span>
            <span class="feedback-row-trailing">
              <time>{{ formatListTime(item.lastMessageTime || item.gmtCreate) }}</time>
              <span class="trailing-action">
                <span v-if="item.unreadCount > 0" class="conversation-unread">{{ item.unreadCount }}</span>
                <app-icon name="arrow" size="13" color="#c7c7cc" />
              </span>
            </span>
          </button>
        </div>

        <div v-if="totalPages > 1" class="pagination-bar">
          <button class="page-btn" type="button" :disabled="currentPage <= 1" @click="changePage(currentPage - 1)">
            <app-icon name="arrow-left" size="14" color="#86868b" />
          </button>
          <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
          <button class="page-btn" type="button" :disabled="currentPage >= totalPages" @click="changePage(currentPage + 1)">
            <app-icon name="arrow" size="14" color="#86868b" />
          </button>
        </div>
      </template>
    </main>

    <ModernSheet
      v-model="showSubmitSheet"
      title="提交反馈"
      :fill="true"
      :popup-style="{ height: 'min(820px, 92vh)' }"
      popup-class="feedback-submit-popup"
    >
      <div class="submit-sheet-shell">
        <div class="submit-sheet-scroll" data-sheet-scroll>
          <p class="submit-sheet-intro">详细说明情况，我们会在反馈记录中持续回复你。</p>

          <section class="sheet-form-group">
            <div class="segment-title">反馈类型</div>
            <div class="apple-segment">
              <button class="apple-segment-btn" :class="{ active: submitForm.type === 1 }" @click="submitForm.type = 1">
                Bug 与优化
              </button>
              <button v-if="canEmergencyClose" class="apple-segment-btn" :class="{ active: submitForm.type === 2 }" @click="submitForm.type = 2">
                功能紧急关闭
              </button>
            </div>
          </section>

          <section class="sheet-form-group">
            <div class="segment-title">反馈内容</div>
            <div class="textarea-wrapper">
              <textarea
                v-model="submitForm.content"
                :maxlength="500"
                placeholder="请详细描述你的建议或遇到的问题…"
                rows="5"
                class="feedback-textarea"
              ></textarea>
              <div class="textarea-count">{{ submitForm.content.length }}/500</div>
            </div>
          </section>

          <section v-if="submitForm.type === 2 && canEmergencyClose" class="sheet-form-group">
            <div class="segment-title">
              关联功能
              <span class="card-subtitle">选择一个受影响的功能</span>
            </div>
            <div class="feature-warning">
              <app-icon name="info-o" size="14" color="#ff9500" />
              <span>提交后会临时停用所有人的对应功能，问题处理完成后恢复并发放奖励时长。</span>
            </div>

            <div v-if="featureKeysLoading" class="loading-state compact">
              <van-loading size="16" color="#86868b" /> 加载中...
            </div>
            <template v-else>
              <div class="feature-search-box">
                <app-icon name="search" size="15" color="#86868b" />
                <input v-model="featureSearchKeyword" type="text" class="feature-search-input" placeholder="搜索功能名称" />
                <app-icon v-if="featureSearchKeyword" name="close" size="13" color="#86868b" class="search-clear" @click="featureSearchKeyword = ''" />
              </div>
              <div class="feature-group-list">
                <div v-for="(features, groupName) in filteredFeatureKeysMap" :key="groupName" class="feature-group">
                  <div class="feature-group-title">{{ groupName }}</div>
                  <div class="feature-radio-group">
                    <button
                      v-for="feat in features"
                      :key="feat.key"
                      type="button"
                      class="feature-chip"
                      :class="{
                        'feature-chip--selected': submitForm.disabledFeature === feat.key,
                        'feature-chip--disabled': feat.disabled,
                      }"
                      :disabled="feat.disabled"
                      @click="submitForm.disabledFeature = feat.key"
                    >
                      <span class="feature-chip-name">{{ feat.displayName }}</span>
                      <span v-if="feat.disabled" class="feature-chip-badge">已禁用</span>
                    </button>
                  </div>
                </div>
                <div v-if="Object.keys(filteredFeatureKeysMap).length === 0" class="no-match-state">无匹配功能</div>
              </div>
            </template>
          </section>
        </div>

        <div class="submit-sheet-footer">
          <button class="apple-submit-btn" :disabled="!canSubmit || submitting" @click="handleSubmit">
            <van-loading v-if="submitting" size="18" color="#fff" />
            <span>{{ submitting ? '提交中…' : '提交反馈' }}</span>
          </button>
          <div class="modern-sheet-safe-bottom"></div>
        </div>
      </div>
    </ModernSheet>

    <FeedbackConversationSheet
      v-model="showConversation"
      :feedback="selectedFeedback"
      @read="handleConversationRead"
      @updated="handleConversationUpdated"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { showNotify } from 'vant'
import request from '@/utils/request'
import { useUserStore } from '@/stores/user'
import FeedbackConversationSheet from '@/components/FeedbackConversationSheet.vue'
import ModernSheet from '@/components/ModernSheet.vue'

// ================= 状态控制 =================
const route = useRoute()
const { userInfo } = storeToRefs(useUserStore())
const canEmergencyClose = computed(() => Number(userInfo.value?.userType) >= 1)
const showSubmitSheet = ref(false)

// ================= 提交表单 =================
const submitForm = reactive({
  type: 1,
  content: '',
  disabledFeature: '', // 单选：存功能key
})
const submitting = ref(false)

const canSubmit = computed(() => {
  if (!submitForm.content.trim()) return false
  if (submitForm.type === 2 && !canEmergencyClose.value) return false
  if (submitForm.type === 2 && !submitForm.disabledFeature) return false
  return true
})

watch(canEmergencyClose, (allowed) => {
  if (!allowed && submitForm.type === 2) {
    submitForm.type = 1
    submitForm.disabledFeature = ''
  }
})

// ================= 功能标识列表 =================
const featureKeysMap = ref({})
const featureKeysLoading = ref(false)

const fetchFeatureKeys = async () => {
  featureKeysLoading.value = true
  try {
    const res = await request({ url: '/manage/feedback/featureKeys', method: 'GET' })
    if (res.code === 200 && res.data) {
      featureKeysMap.value = res.data
    }
  } catch (err) {
    console.error('获取功能标识列表失败:', err)
  } finally {
    featureKeysLoading.value = false
  }
}

// ================= 功能搜索筛选 =================
const featureSearchKeyword = ref('')

const filteredFeatureKeysMap = computed(() => {
  const keyword = featureSearchKeyword.value.trim().toLowerCase()
  if (!keyword) return featureKeysMap.value

  const result = {}
  for (const [groupName, features] of Object.entries(featureKeysMap.value)) {
    const filtered = features.filter((feat) => feat.displayName.toLowerCase().includes(keyword))
    if (filtered.length > 0) {
      result[groupName] = filtered
    }
  }
  return result
})

// 监听类型切换：切到Bug反馈时加载功能列表
watch(
  () => submitForm.type,
  (newVal) => {
    if (newVal === 2) {
      if (Object.keys(featureKeysMap.value).length === 0) {
        fetchFeatureKeys()
      }
    } else {
      submitForm.disabledFeature = ''
      featureSearchKeyword.value = ''
    }
  },
)

// ================= 提交反馈 =================
const handleSubmit = async () => {
  if (!canSubmit.value) return
  submitting.value = true
  try {
    const payload = {
      type: submitForm.type,
      content: submitForm.content.trim(),
    }
    if (submitForm.type === 2) {
      payload.disabledFeatures = [submitForm.disabledFeature]
    }
    const res = await request({
      url: '/feedback/submit',
      method: 'POST',
      data: payload,
    })
    if (res.code === 200) {
      showNotify({ type: 'success', message: '反馈提交成功！' })
      // 重置表单
      submitForm.content = ''
      submitForm.disabledFeature = ''
      submitForm.type = 1
      featureSearchKeyword.value = ''
      showSubmitSheet.value = false
      await fetchFeedbackList()
    } else {
      showNotify({ type: 'danger', message: res.remark || '提交失败' })
    }
  } catch (err) {
    showNotify({ type: 'danger', message: '提交失败: ' + err.message })
  } finally {
    submitting.value = false
  }
}

// ================= 反馈列表 =================
const feedbackList = ref([])
const loading = ref(false)
const currentPage = ref(1)
const totalPages = ref(1)
const totalRecords = ref(0)
const pageSize = 20
const selectedFeedback = ref(null)
const showConversation = ref(false)

const openConversation = (item) => {
  selectedFeedback.value = item
  showConversation.value = true
}

const handleConversationRead = (id) => {
  const item = feedbackList.value.find((feedback) => feedback.id === id)
  if (item) item.unreadCount = 0
}

const handleConversationUpdated = async () => {
  await fetchFeedbackList(currentPage.value)
  selectedFeedback.value = feedbackList.value.find(
    (feedback) => feedback.id === selectedFeedback.value?.id,
  ) || selectedFeedback.value
}

const fetchFeedbackList = async (page = 1) => {
  loading.value = true
  try {
    const res = await request({
      url: '/feedback/list',
      method: 'GET',
      params: { page, size: pageSize },
    })
    if (res.code === 200 && res.data) {
      feedbackList.value = res.data.records || []
      totalRecords.value = res.data.total || 0
      totalPages.value = res.data.pages || 1
      currentPage.value = res.data.current || 1
    } else {
      feedbackList.value = []
    }
  } catch (err) {
    console.error('获取反馈列表失败:', err)
    feedbackList.value = []
  } finally {
    loading.value = false
  }
}

const changePage = (page) => {
  if (page < 1 || page > totalPages.value) return
  fetchFeedbackList(page)
}

// ================= 工具函数 =================
const truncate = (text, len) => {
  if (!text) return ''
  return text.length > len ? text.slice(0, len) + '...' : text
}

const presentationState = (item) => {
  if (Number(item.status) === 1) return { key: 'resolved', text: '已解决' }
  if (Number(item.status) === 2) return { key: 'closed', text: '已关闭' }
  if (item.latestMessageSenderType === 'ADMIN') {
    return Number(item.unreadCount) > 0
      ? { key: 'new-reply', text: '有新回复' }
      : { key: 'conversation', text: '沟通中' }
  }
  return { key: 'waiting', text: '等待回复' }
}

const conversationPreview = (item) => {
  const latest = String(item.latestMessage || '').trim()
  const original = String(item.content || '').trim()
  if (Number(item.status) === 1) {
    return `处理结果：${latest.replace(/^已处理[：:]\s*/, '') || '问题已处理'}`
  }
  if (Number(item.status) === 2) {
    return `关闭说明：${latest.replace(/^已忽略[：:]\s*/, '') || '反馈已关闭'}`
  }
  if (!latest || (latest === original && Number(item.messageCount || 1) <= 1)) {
    return '已提交，等待管理员回复'
  }
  if (item.latestMessageSenderType === 'ADMIN') return `客服：${latest}`
  return `我：${latest}`
}

const formatListTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  if (date.toDateString() === now.toDateString()) return `今天 ${time}`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return `昨天 ${time}`
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
  }
  return date.toLocaleDateString('zh-CN', { year: '2-digit', month: '2-digit', day: '2-digit' })
}

// ================= 生命周期 =================
onMounted(async () => {
  await fetchFeedbackList()
  fetchFeatureKeys()
  if (route.query.feedbackId) {
    const target = feedbackList.value.find((item) => String(item.id) === String(route.query.feedbackId))
    if (target) openConversation(target)
  }
})
</script>

<style scoped>
/* ============================================================
   🍎 FeedbackView — iOS 17 Settings 风格
   ============================================================ */

.feedback-page {
  min-height: 100vh;
  background: var(--apple-bg-secondary, #f2f2f7);
  padding-bottom: 100px;
}

/* ========== 顶部导航 ========== */
.feedback-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(30px) saturate(1.4);
  -webkit-backdrop-filter: blur(30px) saturate(1.4);
  border-bottom: 1px solid var(--apple-separator, rgba(60, 60, 67, 0.08));
  position: sticky;
  top: 0;
  z-index: 10;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-title {
  margin: 0;
  font-size: 17px;
  font-weight: 590;
  color: var(--apple-text-primary, #1d1d1f);
  letter-spacing: -0.2px;
}
.back-icon {
  cursor: pointer;
  padding: 6px;
  color: var(--apple-text-link, var(--theme-link));
  border-radius: 50%;
  transition: background 0.15s;
}
.back-icon:active {
  background: rgba(var(--theme-link-rgb), 0.08);
}
.header-switch-btn {
  font-size: 15px;
  font-weight: 500;
  color: var(--apple-text-link, var(--theme-link));
  background: transparent;
  border: none;
  padding: 6px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  -webkit-tap-highlight-color: transparent;
}
.header-switch-btn:active {
  background: rgba(var(--theme-link-rgb), 0.08);
}
.header-switch-btn.active {
  background: var(--apple-text-link, var(--theme-link));
  color: #fff;
}

/* ========== 卡片通用 ========== */
.feedback-card-item {
  margin: 12px 16px;
  animation: appleCardFadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}
.feedback-card-clickable {
  cursor: pointer;
  transition: all 0.15s;
  -webkit-tap-highlight-color: transparent;
}
.feedback-card-clickable:active {
  transform: scale(0.985);
}

/* ========== 分段标题 ========== */
.segment-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.card-subtitle {
  font-size: 11px;
  font-weight: 400;
  color: var(--apple-text-tertiary, #aeaeb2);
  letter-spacing: 0;
  text-transform: none;
}

/* ========== 文本输入 ========== */
.textarea-wrapper {
  position: relative;
  margin-top: 8px;
}
.feedback-textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--apple-separator, rgba(60, 60, 67, 0.08));
  border-radius: 12px;
  font-size: 15px;
  font-weight: 400;
  line-height: 1.5;
  resize: none;
  box-sizing: border-box;
  background: var(--apple-bg-tertiary, rgba(242, 242, 247, 0.5));
  color: var(--apple-text-primary, #1d1d1f);
  transition: all 0.2s;
  font-family:
    -apple-system, 'PingFang SC', 'SF Pro Text', 'Helvetica Neue', 'Noto Sans CJK SC', system-ui,
    sans-serif;
  letter-spacing: -0.1px;
}
.feedback-textarea:focus {
  outline: none;
  border-color: var(--apple-text-link, var(--theme-link));
  background: rgba(255, 255, 255, 0.9);
}
.feedback-textarea::placeholder {
  color: var(--apple-text-quaternary, #c7c7cc);
}
.textarea-count {
  text-align: right;
  font-size: 12px;
  color: var(--apple-text-tertiary, #aeaeb2);
  margin-top: 6px;
  letter-spacing: 0px;
}

/* ========== Bug 反馈提示文案 ========== */
.feature-warning {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 12px;
  margin-bottom: 10px;
  background: rgba(255, 149, 0, 0.06);
  border: 1px solid rgba(255, 149, 0, 0.12);
  border-radius: 10px;
  font-size: 12px;
  font-weight: 400;
  line-height: 1.5;
  color: #b87a00;
  letter-spacing: 0.1px;
}
.feature-warning van-icon {
  margin-top: 2px;
  flex-shrink: 0;
}

/* ========== 功能搜索 + 单选 ========== */
.feature-search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  margin: 10px 0 14px;
  background: var(--apple-bg-tertiary, rgba(242, 242, 247, 0.5));
  border-radius: 10px;
  border: 1px solid transparent;
  transition: border-color 0.2s;
}
.feature-search-box:focus-within {
  border-color: var(--apple-text-link, var(--theme-link));
  background: rgba(255, 255, 255, 0.9);
}
.feature-search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 14px;
  font-weight: 400;
  padding: 0;
  outline: none;
  color: var(--apple-text-primary, #1d1d1f);
  font-family:
    -apple-system, 'PingFang SC', 'SF Pro Text', 'Helvetica Neue', 'Noto Sans CJK SC', system-ui,
    sans-serif;
}
.feature-search-input::placeholder {
  color: var(--apple-text-quaternary, #c7c7cc);
}
.search-clear {
  cursor: pointer;
  flex-shrink: 0;
  padding: 2px;
}
.search-clear:active {
  opacity: 0.5;
}

.feature-group-list {
  max-height: 230px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.feature-group {
  margin-bottom: 14px;
}
.feature-group:last-child {
  margin-bottom: 0;
}
.feature-group-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--apple-text-secondary, #86868b);
  margin-bottom: 8px;
  padding-left: 2px;
  letter-spacing: 0.3px;
  text-transform: uppercase;
}
.feature-radio-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.feature-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 14px;
  border: 1px solid var(--apple-separator, rgba(60, 60, 67, 0.08));
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  color: var(--apple-text-primary, #1d1d1f);
  background: var(--apple-bg-tertiary, rgba(242, 242, 247, 0.5));
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.25, 0.1, 0.25, 1);
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}
.feature-chip:active {
  transform: scale(0.96);
}
.feature-chip--selected {
  background: var(--apple-text-link, var(--theme-link));
  border-color: var(--apple-text-link, var(--theme-link));
  color: #fff;
  box-shadow: 0 2px 8px rgba(var(--theme-link-rgb), 0.2);
}
.feature-chip--disabled {
  opacity: 0.55;
  cursor: not-allowed;
  background: rgba(242, 242, 247, 0.8);
}
.feature-chip--disabled:active {
  transform: none;
}
.feature-chip-name {
  display: inline-block;
}
.feature-chip-badge {
  font-size: 10px;
  font-weight: 500;
  padding: 1px 5px;
  background: rgba(142, 142, 147, 0.15);
  border-radius: 4px;
  color: var(--apple-text-tertiary, #aeaeb2);
  line-height: 1.3;
}
.no-match-state {
  text-align: center;
  color: var(--apple-text-tertiary, #aeaeb2);
  padding: 24px 0;
  font-size: 14px;
}

/* ========== 提交按钮 ========== */
.submit-bar {
  padding: 16px 20px;
}
.apple-submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 14px;
  background: var(--apple-text-link, var(--theme-link));
  color: #fff;
  border: none;
  border-radius: 14px;
  font-size: 17px;
  font-weight: 590;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 14px rgba(var(--theme-link-rgb), 0.25);
  font-family:
    -apple-system, 'PingFang SC', 'SF Pro Text', 'Helvetica Neue', 'Noto Sans CJK SC', system-ui,
    sans-serif;
  letter-spacing: -0.2px;
  -webkit-tap-highlight-color: transparent;
}
.apple-submit-btn:active:not(:disabled) {
  transform: scale(0.97);
  box-shadow: 0 2px 8px rgba(var(--theme-link-rgb), 0.15);
}
.apple-submit-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: none;
}

/* ========== 加载/空状态 ========== */
.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 40px 0;
  color: var(--apple-text-tertiary, #aeaeb2);
  font-size: 14px;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80px 20px;
}
.empty-icon {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(242, 242, 247, 0.6);
  border-radius: 30px;
  margin-bottom: 12px;
}
.empty-title {
  font-size: 17px;
  font-weight: 590;
  color: var(--apple-text-primary, #1d1d1f);
  margin: 0 0 6px;
}
.empty-desc {
  font-size: 13px;
  font-weight: 400;
  color: var(--apple-text-secondary, #86868b);
  margin: 0;
}

/* ========== 反馈列表 ========== */
.feedback-history-section {
  padding-bottom: 20px;
}
.feedback-list {
  padding: 8px 16px;
}

/* 卡片头部标签 */
.feedback-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.header-left {
  display: flex;
  gap: 6px;
}
.header-time {
  font-size: 12px;
  color: var(--apple-text-tertiary, #aeaeb2);
  flex-shrink: 0;
}

/* 类型/状态徽章 */
.type-badge,
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.2px;
}
.badge-suggest {
  background: rgba(var(--theme-link-rgb), 0.08);
  color: var(--apple-text-link, var(--theme-link));
}
.badge-bug {
  background: rgba(255, 59, 48, 0.08);
  color: var(--apple-text-destructive, #ff3b30);
}
.badge-pending {
  background: rgba(255, 149, 0, 0.08);
  color: #ff9500;
}
.badge-done {
  background: rgba(52, 199, 89, 0.08);
  color: var(--apple-text-success, #34c759);
}
.badge-ignored {
  background: rgba(142, 142, 147, 0.08);
  color: var(--apple-text-tertiary, #aeaeb2);
}

.feedback-content {
  font-size: 15px;
  font-weight: 400;
  color: var(--apple-text-primary, #1d1d1f);
  line-height: 1.45;
  letter-spacing: -0.1px;
}

.conversation-preview {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 8px;
  color: var(--apple-text-secondary, #86868b);
  font-size: 12px;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.conversation-unread {
  min-width: 18px;
  height: 18px;
  margin-right: 7px;
  padding: 0 5px;
  border-radius: 9px;
  color: #fff;
  background: #ff3b30;
  font-size: 10px;
  font-weight: 700;
  line-height: 18px;
}

/* ========== 展开详情（iOS 原生折叠动画） ========== */
.feedback-detail-wrapper {
  overflow: hidden;
  max-height: 0;
  transition: max-height 0.35s cubic-bezier(0.25, 0.1, 0.25, 1);
}
.feedback-detail-wrapper.detail-expanded {
  max-height: 600px;
}
.feedback-detail-inner {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--apple-separator, rgba(60, 60, 67, 0.08));
}
.detail-section {
  margin-bottom: 10px;
}
.detail-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--apple-text-tertiary, #aeaeb2);
  margin-bottom: 4px;
  letter-spacing: 0.3px;
  text-transform: uppercase;
}
.detail-text {
  font-size: 14px;
  font-weight: 400;
  color: var(--apple-text-primary, #1d1d1f);
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
  letter-spacing: -0.1px;
}
.reason-text {
  color: var(--apple-text-secondary, #86868b);
}
.compensate-section .detail-text {
  color: #ff9500;
}
.compensate-section strong {
  font-size: 15px;
}
.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.detail-tag {
  padding: 3px 10px;
  background: var(--apple-bg-tertiary, rgba(242, 242, 247, 0.5));
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--apple-text-secondary, #86868b);
}

/* 展开箭头 */
.expand-indicator {
  display: flex;
  justify-content: center;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--apple-separator-light, rgba(60, 60, 67, 0.04));
}

/* ========== 分页 ========== */
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 20px 16px;
}
.page-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--apple-separator, rgba(60, 60, 67, 0.08));
  background: rgba(255, 255, 255, 0.8);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
  -webkit-tap-highlight-color: transparent;
}
.page-btn:active:not(:disabled) {
  background: var(--apple-bg-tertiary, rgba(242, 242, 247, 0.5));
  transform: scale(0.93);
}
.page-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}
.page-info {
  font-size: 14px;
  font-weight: 500;
  color: var(--apple-text-secondary, #86868b);
  min-width: 48px;
  text-align: center;
}

/* ========== 2026-08 conversation-first feedback layout ========== */
.feedback-page {
  min-height: 100dvh;
  padding-bottom: max(42px, env(safe-area-inset-bottom));
  background: #f4f4f7;
  color: #1d1d1f;
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', system-ui, sans-serif;
}

.feedback-header {
  min-height: 44px;
  padding: 8px 14px 8px 8px;
  border-bottom: 0;
  background: rgba(250, 250, 252, 0.82);
  box-shadow: 0 1px 0 rgba(60, 60, 67, 0.08);
}

.back-button {
  display: grid;
  width: 36px;
  height: 36px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 18px;
  color: var(--theme-link);
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.back-button:active {
  transform: scale(0.92);
  background: rgba(var(--theme-link-rgb), 0.08);
}

.new-feedback-btn {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  gap: 5px;
  padding: 0 12px;
  border: 0;
  border-radius: 10px;
  color: #fff;
  background: var(--theme-link);
  box-shadow: 0 2px 8px rgba(var(--theme-link-rgb), 0.2);
  font: inherit;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.new-feedback-btn:active,
.empty-action:active {
  transform: scale(0.96);
  opacity: 0.88;
}

.feedback-history-section {
  width: min(100%, 720px);
  margin: 0 auto;
  padding: 22px 16px 24px;
  box-sizing: border-box;
}

.history-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 0 4px 11px;
}

.history-heading h4 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
}

.history-heading p {
  margin: 5px 0 0;
  color: rgba(60, 60, 67, 0.56);
  font-size: 12px;
  line-height: 1.4;
}

.history-count {
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  border-radius: 11px;
  color: rgba(60, 60, 67, 0.58);
  background: rgba(118, 118, 128, 0.1);
  font-size: 11px;
  font-weight: 650;
  line-height: 22px;
  text-align: center;
}

.feedback-list-group {
  overflow: hidden;
  border: 1px solid rgba(60, 60, 67, 0.07);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 8px 28px rgba(50, 50, 70, 0.055);
}

.feedback-row {
  position: relative;
  display: flex;
  width: 100%;
  min-height: 104px;
  align-items: stretch;
  gap: 12px;
  padding: 14px 14px 13px 16px;
  border: 0;
  color: inherit;
  text-align: left;
  background: transparent;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.feedback-row + .feedback-row::before {
  position: absolute;
  top: 0;
  right: 14px;
  left: 16px;
  height: 0.5px;
  background: rgba(60, 60, 67, 0.13);
  content: '';
}

.feedback-row:active {
  background: rgba(118, 118, 128, 0.075);
}

.feedback-row-main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.feedback-row-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 7px;
}

.type-badge,
.status-badge {
  padding: 3px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 650;
  letter-spacing: 0;
  line-height: 1.3;
}

.status-badge.state-waiting { color: #9a6200; background: rgba(255, 159, 10, 0.11); }
.status-badge.state-new-reply { color: #fff; background: #ff3b30; }
.status-badge.state-conversation { color: #7252a3; background: rgba(175, 82, 222, 0.11); }
.status-badge.state-resolved { color: #16713a; background: rgba(52, 199, 89, 0.12); }
.status-badge.state-closed { color: #6e6e73; background: rgba(142, 142, 147, 0.13); }

.feedback-title {
  display: block;
  overflow: hidden;
  color: #1d1d1f;
  font-size: 15px;
  font-weight: 620;
  letter-spacing: -0.01em;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conversation-preview {
  display: block;
  overflow: hidden;
  margin-top: 5px;
  color: rgba(60, 60, 67, 0.55);
  font-size: 12px;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conversation-preview.unread {
  color: rgba(29, 29, 31, 0.74);
  font-weight: 560;
}

.feedback-row-trailing {
  display: flex;
  min-width: 74px;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  padding: 3px 0 2px;
}

.feedback-row-trailing time {
  color: rgba(60, 60, 67, 0.4);
  font-size: 10px;
  white-space: nowrap;
}

.trailing-action {
  display: flex;
  align-items: center;
  gap: 4px;
}

.conversation-unread {
  min-width: 18px;
  height: 18px;
  margin: 0;
  padding: 0 5px;
  border-radius: 9px;
  color: #fff;
  background: #ff3b30;
  font-size: 10px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
}

.empty-action {
  min-height: 36px;
  margin-top: 18px;
  padding: 0 16px;
  border: 0;
  border-radius: 10px;
  color: #fff;
  background: var(--theme-link);
  font: inherit;
  font-size: 13px;
  font-weight: 650;
}

.submit-sheet-shell {
  display: flex;
  height: calc(100% - 54px);
  min-height: 0;
  flex: none;
  flex-direction: column;
}

.submit-sheet-scroll {
  width: min(100%, 680px);
  min-height: 0;
  flex: 1;
  margin: 0 auto;
  padding: 2px 16px 24px;
  overflow-y: auto;
  box-sizing: border-box;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.submit-sheet-intro {
  margin: 0 2px 16px;
  color: rgba(60, 60, 67, 0.58);
  font-size: 12px;
  line-height: 1.5;
}

.sheet-form-group {
  margin-bottom: 12px;
  padding: 15px;
  border: 1px solid rgba(60, 60, 67, 0.07);
  border-radius: 15px;
  background: #fff;
}

.sheet-form-group .segment-title {
  margin-bottom: 10px;
  color: rgba(60, 60, 67, 0.66);
  font-size: 12px;
  font-weight: 650;
}

.sheet-form-group .apple-segment {
  margin-top: 0;
}

.submit-sheet-footer {
  padding: 10px max(16px, calc((100% - 648px) / 2));
  border-top: 0.5px solid rgba(60, 60, 67, 0.14);
  background: rgba(250, 250, 252, 0.9);
  backdrop-filter: blur(20px) saturate(1.5);
  -webkit-backdrop-filter: blur(20px) saturate(1.5);
}

.submit-sheet-footer .apple-submit-btn {
  min-height: 46px;
  gap: 7px;
  padding: 0 14px;
  border-radius: 13px;
  font-size: 15px;
}

.loading-state.compact {
  padding: 24px 0;
}

.modern-sheet-safe-bottom {
  height: env(safe-area-inset-bottom, 4px);
}

@media (max-width: 480px) {
  .feedback-history-section { padding: 19px 12px 24px; }
  .history-heading { padding-right: 5px; padding-left: 5px; }
  .feedback-row { min-height: 100px; padding-left: 14px; }
  .feedback-row + .feedback-row::before { left: 14px; }
  .feedback-row-trailing { min-width: 67px; }
  .new-feedback-btn { padding: 0 10px; }
}

@media (prefers-reduced-motion: reduce) {
  .back-button:active,
  .new-feedback-btn:active,
  .empty-action:active { transform: none; }
}

@media (prefers-reduced-transparency: reduce) {
  .feedback-header,
  .submit-sheet-footer { background: #fafafc; backdrop-filter: none; }
}
</style>

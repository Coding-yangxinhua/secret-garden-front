<template>
  <ModernSheet
    :model-value="modelValue"
    title="消息中心"
    :position="isMobile ? 'bottom' : 'right'"
    :popup-style="popupStyle"
    popup-class="notification-popup"
    fill
    :swipe-to-close="isMobile"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header-actions>
      <button
        v-if="currentUnreadCount > 0"
        class="read-all-button"
        type="button"
        :disabled="markingAllRead"
        @click="markAllRead"
      >
        <van-loading v-if="markingAllRead" size="14" color="#65717d" />
        <span v-else>全部已读</span>
      </button>
    </template>

    <div class="message-tabs" role="tablist" aria-label="消息分类">
      <button type="button" role="tab" :aria-selected="activeTab === 'announcements'" :class="{ active: activeTab === 'announcements' }" @click="selectTab('announcements')">
        系统公告
        <span v-if="announcementUnreadCount > 0" class="tab-badge">{{ formatBadge(announcementUnreadCount) }}</span>
      </button>
      <button type="button" role="tab" :aria-selected="activeTab === 'station'" :class="{ active: activeTab === 'station' }" @click="selectTab('station')">
        通知
        <span v-if="unreadCount > 0" class="tab-badge">{{ formatBadge(unreadCount) }}</span>
      </button>
      <button type="button" role="tab" :aria-selected="activeTab === 'feedback'" :class="{ active: activeTab === 'feedback' }" @click="selectTab('feedback')">
        反馈与回复
        <span v-if="feedbackUnreadCount > 0" class="tab-badge">{{ formatBadge(feedbackUnreadCount) }}</span>
      </button>
    </div>

    <section v-if="activeTab === 'station'" class="notification-shell" aria-label="通知">
      <div ref="listRef" class="notification-scroll" data-sheet-scroll @scroll="handleScroll">
        <div v-if="loading" class="notification-skeleton" aria-label="正在加载站内信">
          <div v-for="index in 5" :key="index" class="skeleton-row">
            <span class="skeleton-dot"></span>
            <div class="skeleton-copy">
              <span class="skeleton-line skeleton-title"></span>
              <span class="skeleton-line skeleton-preview"></span>
            </div>
          </div>
        </div>

        <div v-else-if="loadError" class="panel-state">
          <div class="state-icon error-icon">
            <app-icon name="warning-o" size="24" />
          </div>
          <h3>暂时无法加载</h3>
          <p>请检查网络后重试</p>
          <button type="button" class="retry-button" @click="loadFirstPage">重新加载</button>
        </div>

        <div v-else-if="notifications.length === 0" class="panel-state">
          <div class="state-icon empty-icon">
            <CuteIcon name="envelope" size="25" color="#8e8e93" />
          </div>
          <h3>暂无通知</h3>
          <p>新的通知会显示在这里</p>
        </div>

        <div v-else class="notification-list">
          <article
            v-for="item in notifications"
            :key="item.id"
            class="notification-item"
            :class="{ unread: item.isRead === 0, expanded: expandedId === item.id }"
          >
            <button class="notification-summary" type="button" @click="toggleDetail(item)">
              <span class="status-column" aria-hidden="true">
                <span v-if="item.isRead === 0" class="unread-dot"></span>
              </span>
              <span class="message-copy">
                <span class="message-heading">
                  <span class="message-title">{{ item.title }}</span>
                  <time class="message-time">{{ formatTime(item.gmtCreate) }}</time>
                </span>
                <span
                  :ref="(element) => setPreviewRef(item.id, element)"
                  class="message-preview"
                  :class="{ 'message-preview-expanded': expandedId === item.id }"
                >
                  {{ expandedId === item.id ? item.content : getPreview(item.content) }}
                </span>
              </span>
              <app-icon
                v-if="expandableIds.has(item.id)"
                class="disclosure-icon"
                name="arrow-down"
                size="14"
                aria-hidden="true"
              />
            </button>
          </article>

          <div v-if="loadingMore" class="pagination-status">
            <van-loading size="16" color="#8e8e93" />
            <span>正在加载</span>
          </div>
          <div v-else-if="!hasMore" class="pagination-status end-status">
            <span>没有更多消息了</span>
          </div>
        </div>
      </div>
    </section>

    <section v-else-if="activeTab === 'announcements'" class="notification-shell" aria-label="系统公告">
        <div class="notification-scroll" data-sheet-scroll>
          <div v-if="announcementLoading" class="notification-skeleton" aria-label="正在加载系统公告">
            <div v-for="index in 3" :key="index" class="skeleton-row"><span class="skeleton-dot"></span><div class="skeleton-copy"><span class="skeleton-line skeleton-title"></span><span class="skeleton-line skeleton-preview"></span></div></div>
          </div>
          <div v-else-if="announcementError" class="panel-state"><div class="state-icon error-icon"><app-icon name="warning-o" size="24" /></div><h3>暂时无法加载</h3><p>请检查网络后重试</p><button type="button" class="retry-button" @click="loadAnnouncements">重新加载</button></div>
          <div v-else-if="announcements.length === 0" class="panel-state"><div class="state-icon empty-icon"><CuteIcon name="bell" size="25" color="#8e8e93" /></div><h3>暂无系统公告</h3><p>平台公告会显示在这里</p></div>
          <div v-else class="notification-list announcement-list">
            <article v-for="item in announcements" :key="item.id" class="notification-item" :class="{ unread: item.isRead === 0, expanded: expandedAnnouncementId === item.id }">
              <button class="notification-summary" type="button" @click="toggleAnnouncement(item)">
                <span class="status-column"><span v-if="item.isRead === 0" class="unread-dot"></span></span>
                <span class="message-copy"><span class="message-heading"><span class="message-title">{{ item.title }}</span><time class="message-time">{{ formatTime(item.publishedAt) }}</time></span><span class="message-preview" :class="{ 'message-preview-expanded': expandedAnnouncementId === item.id }">{{ expandedAnnouncementId === item.id ? item.content : getPreview(item.content) }}</span></span>
                <CuteIcon name="angle-small-right" size="14" color="#8e8e93" />
              </button>
            </article>
          </div>
        </div>
    </section>

    <FeedbackReplyList
      v-else
      @read="emit('update:feedbackUnreadCount', Math.max(0, feedbackUnreadCount - $event))"
    />
  </ModernSheet>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, onUpdated, ref, watch } from 'vue'
import { showNotify } from 'vant'
import request from '@/utils/request'
import CuteIcon from './CuteIcon.vue'
import ModernSheet from './ModernSheet.vue'
import FeedbackReplyList from './FeedbackReplyList.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  unreadCount: { type: Number, default: 0 },
  feedbackUnreadCount: { type: Number, default: 0 },
  announcementUnreadCount: { type: Number, default: 0 },
})

const emit = defineEmits([
  'update:modelValue',
  'update:unreadCount',
  'update:feedbackUnreadCount',
  'update:announcementUnreadCount',
])

const PAGE_SIZE = 20
const notifications = ref([])
const currentPage = ref(0)
const totalPages = ref(0)
const loading = ref(false)
const loadingMore = ref(false)
const loadError = ref(false)
const markingAllRead = ref(false)
const activeTab = ref('station')
const announcements = ref([])
const announcementLoading = ref(false)
const announcementError = ref(false)
const expandedAnnouncementId = ref(null)
const expandedId = ref(null)
const listRef = ref(null)
const previewRefs = new Map()
const expandableIds = ref(new Set())
let previewResizeObserver
const viewportWidth = ref(window.innerWidth)

const isMobile = computed(() => viewportWidth.value < 768)
const popupStyle = computed(() =>
  isMobile.value ? { height: '82dvh', maxHeight: '760px' } : { width: '440px', height: '100%' },
)
const hasMore = computed(() => currentPage.value < totalPages.value)
const currentUnreadCount = computed(() => activeTab.value === 'announcements'
  ? props.announcementUnreadCount
  : activeTab.value === 'station' ? props.unreadCount : props.feedbackUnreadCount)
const formatBadge = (count) => (count > 99 ? '99+' : count)

const updateViewportWidth = () => {
  viewportWidth.value = window.innerWidth
  nextTick(measureExpandable)
}

const setPreviewRef = (id, element) => {
  if (element) previewRefs.set(id, element)
  else previewRefs.delete(id)
}

const measureExpandable = () => {
  const nextExpandableIds = new Set(expandableIds.value)

  notifications.value.forEach((item) => {
    if (expandedId.value === item.id) return
    const element = previewRefs.get(item.id)
    if (!element) return

    const fullPreview = element.cloneNode(true)
    fullPreview.style.position = 'absolute'
    fullPreview.style.visibility = 'hidden'
    fullPreview.style.width = `${element.clientWidth}px`
    fullPreview.style.height = 'auto'
    fullPreview.style.maxHeight = 'none'
    fullPreview.style.overflow = 'visible'
    fullPreview.style.display = 'block'
    fullPreview.style.webkitBoxOrient = 'initial'
    fullPreview.style.webkitLineClamp = 'unset'
    element.parentElement.appendChild(fullPreview)

    const isClipped = fullPreview.scrollHeight > element.clientHeight + 1
    fullPreview.remove()
    if (isClipped) nextExpandableIds.add(item.id)
    else nextExpandableIds.delete(item.id)
  })

  const changed =
    nextExpandableIds.size !== expandableIds.value.size ||
    [...nextExpandableIds].some((id) => !expandableIds.value.has(id))
  if (changed) expandableIds.value = nextExpandableIds
}

const observePreviews = () => {
  previewResizeObserver?.disconnect()
  previewResizeObserver = new ResizeObserver(measureExpandable)
  previewRefs.forEach((element) => previewResizeObserver.observe(element))
  measureExpandable()
}

const parsePage = (data) => {
  if (!data || !Array.isArray(data.records)) {
    throw new Error('站内信分页数据格式错误')
  }
  return {
    records: data.records,
    current: Number(data.current),
    pages: Number(data.pages),
  }
}

const fetchPage = async (page, append) => {
  const res = await request({
    url: '/system/notification/page',
    method: 'GET',
    params: { page, size: PAGE_SIZE, category: 'NOTIFICATION' },
  })
  if (res.code !== 200) throw new Error(res.remark || '站内信加载失败')

  const pageData = parsePage(res.data)
  notifications.value = append ? [...notifications.value, ...pageData.records] : pageData.records
  currentPage.value = pageData.current
  totalPages.value = pageData.pages
}

const loadFirstPage = async () => {
  loading.value = true
  loadError.value = false
  expandedId.value = null
  expandableIds.value = new Set()
  try {
    await fetchPage(1, false)
    await nextTick()
    measureExpandable()
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
    await nextTick()
    observePreviews()
  }
}

const loadNextPage = async () => {
  if (loading.value || loadingMore.value || !hasMore.value) return
  loadingMore.value = true
  try {
    await fetchPage(currentPage.value + 1, true)
  } catch (error) {
    showNotify({ type: 'warning', message: error.message || '加载更多失败' })
  } finally {
    loadingMore.value = false
  }
}

const handleScroll = () => {
  const element = listRef.value
  if (!element || element.scrollHeight - element.scrollTop - element.clientHeight > 96) return
  loadNextPage()
}

const toggleDetail = async (item) => {
  if (expandedId.value === item.id) {
    expandedId.value = null
    await nextTick()
    measureExpandable()
  } else if (expandableIds.value.has(item.id)) {
    expandedId.value = item.id
  }

  await markAsRead(item)
}

const markAsRead = async (item) => {
  if (item.isRead !== 0) return

  try {
    const res = await request({
      url: '/system/notification/read',
      method: 'GET',
      params: { id: item.id },
    })
    if (res.code !== 200) throw new Error(res.remark || '标记已读失败')
    item.isRead = 1
    emit('update:unreadCount', Math.max(0, props.unreadCount - 1))
  } catch (error) {
    showNotify({ type: 'warning', message: error.message || '标记已读失败' })
  }
}

const markAllRead = async () => {
  if (markingAllRead.value) return
  markingAllRead.value = true
  try {
    const isAnnouncements = activeTab.value === 'announcements'
    const res = await request(isAnnouncements
      ? { url: '/system/notification/announcements/readAll', method: 'POST' }
      : { url: '/system/notification/readAll', method: 'POST', params: { category: 'NOTIFICATION' } })
    if (res.code !== 200) throw new Error(res.remark || '操作失败')
    if (isAnnouncements) {
      announcements.value.forEach((item) => { item.isRead = 1 })
      emit('update:announcementUnreadCount', 0)
    } else {
      notifications.value.forEach((item) => { item.isRead = 1 })
      emit('update:unreadCount', 0)
    }
  } catch (error) {
    showNotify({ type: 'warning', message: error.message || '操作失败' })
  } finally {
    markingAllRead.value = false
  }
}

const loadAnnouncements = async () => {
  announcementLoading.value = true
  announcementError.value = false
  try {
    const res = await request({ url: '/system/notification/announcements', method: 'GET' })
    if (res.code !== 200 || !Array.isArray(res.data)) throw new Error(res.remark || '系统公告加载失败')
    announcements.value = res.data
  } catch {
    announcementError.value = true
  } finally {
    announcementLoading.value = false
  }
}

const selectTab = (tab) => {
  activeTab.value = tab
  expandedId.value = null
  expandedAnnouncementId.value = null
  if (tab === 'announcements' && announcements.value.length === 0) loadAnnouncements()
  if (tab === 'station' && notifications.value.length === 0) loadFirstPage()
}

const toggleAnnouncement = async (item) => {
  expandedAnnouncementId.value = expandedAnnouncementId.value === item.id ? null : item.id
  if (item.isRead !== 0) return
  try {
    const res = await request({ url: '/system/notification/announcements/read', method: 'POST', params: { id: item.id } })
    if (res.code !== 200) throw new Error(res.remark || '标记已读失败')
    item.isRead = 1
    emit('update:announcementUnreadCount', Math.max(0, props.announcementUnreadCount - 1))
  } catch (error) {
    showNotify({ type: 'warning', message: error.message || '标记已读失败' })
  }
}

const getPreview = (content) =>
  String(content || '')
    .replace(/\s+/g, ' ')
    .trim() || '无正文内容'

const formatTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const now = new Date()
  const sameDay = date.toDateString() === now.toDateString()
  if (sameDay) {
    return `今天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`
  }

  return date.toLocaleDateString('zh-CN', {
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      activeTab.value = 'announcements'
      loadAnnouncements()
    }
  },
)

onMounted(() => window.addEventListener('resize', updateViewportWidth))
onMounted(() => {
  observePreviews()
})
onUnmounted(() => {
  window.removeEventListener('resize', updateViewportWidth)
  previewResizeObserver?.disconnect()
})
onUpdated(observePreviews)
</script>

<style scoped>
:global(.notification-popup) {
  overflow: hidden;
  background: #f7f7f9;
}

.notification-shell {
  --notification-accent: var(--theme-primary);
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  color: #1d1d1f;
  background: #f7f7f9;
}

.message-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
  margin: 0 12px 10px;
  padding: 3px;
  border-radius: 10px;
  background: rgba(118, 118, 128, 0.12);
}

.message-tabs button {
  position: relative;
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 10px;
  border: 0;
  border-radius: 8px;
  color: rgba(60, 60, 67, 0.68);
  background: transparent;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 160ms ease,
    box-shadow 160ms ease,
    transform 100ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.message-tabs button.active {
  color: #1d1d1f;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.message-tabs button:active { transform: scale(0.98); }

.tab-badge {
  display: inline-flex;
  min-width: 16px;
  height: 16px;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  border-radius: 999px;
  color: #fff;
  background: #ff3b30;
  font-size: 9px;
  line-height: 1;
}

.read-all-button,
.retry-button,
.notification-summary {
  border: 0;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.read-all-button {
  min-width: 64px;
  padding: 8px 6px;
  color: var(--notification-accent);
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  transition:
    opacity 120ms ease,
    transform 100ms ease-out;
}

.read-all-button:disabled {
  cursor: default;
  opacity: 0.55;
}

.read-all-button:active:not(:disabled) {
  opacity: 0.64;
  transform: scale(0.96);
}

.notification-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.notification-list {
  margin: 4px 12px 24px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 14px;
}

.notification-item {
  position: relative;
  background: #fff;
  transition: background-color 160ms ease;
}

.notification-item + .notification-item::before {
  content: '';
  position: absolute;
  top: 0;
  right: 16px;
  left: 42px;
  height: 1px;
  background: rgba(60, 60, 67, 0.09);
}

.notification-item.unread {
  background: var(--theme-tint);
}

.notification-item.expanded {
  background: var(--theme-tint);
}

.notification-summary {
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr) auto;
  gap: 9px;
  width: 100%;
  min-height: 94px;
  padding: 15px 14px 14px 12px;
  color: inherit;
  text-align: left;
  background: transparent;
}

.notification-summary:active {
  background: rgba(118, 118, 128, 0.08);
}

.status-column {
  display: flex;
  justify-content: center;
  padding-top: 6px;
}

.unread-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--notification-accent);
  box-shadow: 0 0 0 3px rgba(var(--theme-primary-rgb), 0.1);
}

.message-copy {
  display: block;
  min-width: 0;
}

.message-heading {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.message-title {
  display: -webkit-box;
  overflow: hidden;
  color: #1d1d1f;
  font-size: 15px;
  font-weight: 550;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  flex: 1;
  min-width: 0;
}

.unread .message-title {
  font-weight: 700;
}

.message-time {
  flex: 0 0 auto;
  color: rgba(60, 60, 67, 0.46);
  font-size: 11px;
  line-height: 1.3;
}

.message-preview {
  display: -webkit-box;
  margin-top: 6px;
  overflow: hidden;
  color: rgba(60, 60, 67, 0.62);
  font-size: 12px;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.message-preview-expanded {
  display: block;
  overflow: visible;
  -webkit-line-clamp: unset;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.disclosure-icon {
  align-self: center;
  color: rgba(60, 60, 67, 0.36);
  transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
}

.expanded .disclosure-icon {
  transform: rotate(180deg);
}

.pagination-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 44px;
  color: rgba(60, 60, 67, 0.48);
  font-size: 12px;
  border-top: 1px solid rgba(60, 60, 67, 0.08);
}

.end-status {
  min-height: 38px;
}

.panel-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 40px 24px;
  text-align: center;
}

.state-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 54px;
  margin-bottom: 16px;
  color: #8e8e93;
  background: #e9e9ed;
  border-radius: 16px;
}

.error-icon {
  color: #d70015;
  background: rgba(215, 0, 21, 0.08);
}

.panel-state h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}

.panel-state p {
  margin: 6px 0 0;
  color: rgba(60, 60, 67, 0.56);
  font-size: 13px;
}

.retry-button {
  margin-top: 18px;
  padding: 9px 16px;
  color: #3f4853;
  background: #fff;
  border: 1px solid #cfd5dc;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(24, 32, 43, 0.05);
  transition: transform 100ms ease-out, background-color 150ms ease-out;
}

.retry-button:active {
  transform: scale(0.96);
  background: #f1f3f5;
}

.notification-skeleton {
  margin: 12px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 14px;
}

.skeleton-row {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-height: 76px;
  padding: 17px 16px;
}

.skeleton-row + .skeleton-row {
  border-top: 1px solid rgba(60, 60, 67, 0.08);
}

.skeleton-dot {
  width: 8px;
  height: 8px;
  margin-top: 4px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: #ececef;
}

.skeleton-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 9px;
}

.skeleton-line {
  height: 11px;
  border-radius: 6px;
  background: #ececef;
  animation: skeleton-pulse 1.4s ease-in-out infinite;
}

.skeleton-title {
  width: 62%;
}

.skeleton-preview {
  width: 86%;
}

@keyframes skeleton-pulse {
  50% {
    opacity: 0.45;
  }
}

@media (min-width: 768px) {
  :global(.notification-popup) {
    border-radius: 18px 0 0 18px;
    box-shadow: -18px 0 50px rgba(0, 0, 0, 0.14);
  }
}

@media (max-width: 767px) {
  :global(.notification-popup) {
    border-radius: 22px 22px 0 0;
  }

  .notification-list,
  .notification-skeleton {
    margin-right: 10px;
    margin-left: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .read-all-button,
  .message-tabs button,
  .notification-item,
  .disclosure-icon,
  .retry-button {
    transition-duration: 0.01ms;
  }

  .skeleton-line {
    animation: none;
  }
}
</style>


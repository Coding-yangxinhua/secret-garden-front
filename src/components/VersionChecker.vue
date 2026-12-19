<template>
  <div v-if="showUpdateDialog" class="announcement-overlay" @click="handleOverlayClick">
    <section
      class="announcement-sheet"
      :class="{ 'announcement-sheet-required': updateInfo.forceRefresh }"
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcement-title"
      @click.stop
    >
      <div class="sheet-grabber" aria-hidden="true"></div>

      <header class="announcement-header">
        <div class="announcement-heading">
          <span class="announcement-icon" aria-hidden="true">
            <app-icon :name="updateInfo.forceRefresh ? 'replay' : 'volume-o'" size="18" />
          </span>
          <span class="announcement-eyebrow">
            {{ updateInfo.forceRefresh ? '需要更新页面' : '系统公告' }}
          </span>
        </div>
        <button
          v-if="!updateInfo.forceRefresh"
          class="announcement-close"
          type="button"
          aria-label="关闭公告"
          @click="handleDismiss"
        >
          <app-icon name="cross" size="16" />
        </button>
      </header>

      <div class="announcement-content">
        <h2 id="announcement-title">{{ updateInfo.title || '新公告' }}</h2>
        <p>{{ updateInfo.content }}</p>
      </div>

      <footer class="announcement-footer">
        <button
          class="announcement-action"
          type="button"
          @click="updateInfo.forceRefresh ? handleRefresh() : handleDismiss()"
        >
          <span>{{ updateInfo.forceRefresh ? '刷新并应用更新' : '知道了' }}</span>
          <app-icon v-if="updateInfo.forceRefresh" name="arrow" size="16" />
        </button>
      </footer>
    </section>
  </div>
</template>

<script setup>
import { GAME_LABELS } from '@/config/gameCatalog'
import { onMounted, onUnmounted, ref, watch } from 'vue'
import request from '@/utils/request'

const props = defineProps({
  systemUser: { type: Object, default: null },
  ready: { type: Boolean, default: false },
})

const showUpdateDialog = ref(false)
const checking = ref(false)
const updateInfo = ref({ version: '0', title: '', content: '', forceRefresh: false })
let checkTimer

const getStorageKey = () =>
  props.systemUser?.id ? `announcement_version:${props.systemUser.id}` : ''
const getPendingKey = () => {
  const key = getStorageKey()
  return key ? `${key}:pending-refresh` : ''
}
const getCurrentVersion = () => {
  const key = getStorageKey()
  return key ? localStorage.getItem(key) || '0' : '0'
}
const setStoredVersion = (version) => {
  const key = getStorageKey()
  if (key) localStorage.setItem(key, String(version))
}
const isNewerVersion = (candidate, current) => {
  try {
    return BigInt(String(candidate || 0)) > BigInt(String(current || 0))
  } catch {
    return false
  }
}

const collectGameIds = () => {
  const users = [props.systemUser?.currentUser, ...(props.systemUser?.otherUsers || [])]
  return [
    ...new Set(users.map((user) => Number(user?.gameId)).filter((id) => Object.hasOwn(GAME_LABELS, id))),
  ]
}

const finishPendingRefresh = () => {
  const pendingKey = getPendingKey()
  const pendingVersion = pendingKey ? localStorage.getItem(pendingKey) : null
  const query = new URLSearchParams(window.location.search)
  if (!pendingVersion || query.get('_announcement') !== pendingVersion) return

  setStoredVersion(pendingVersion)
  localStorage.removeItem(pendingKey)
  query.delete('_announcement')
  const nextUrl = `${window.location.pathname}${query.toString() ? `?${query}` : ''}${window.location.hash}`
  window.history.replaceState({}, '', nextUrl)
}

const checkVersionUpdate = async () => {
  if (!props.ready || !props.systemUser?.id || checking.value || showUpdateDialog.value)
    return false
  checking.value = true
  finishPendingRefresh()
  try {
    const response = await request({
      method: 'get',
      url: '/system/announcement/latest',
      params: { localVersion: getCurrentVersion(), gameIds: collectGameIds().join(',') },
    })
    if (response.code === 200 && response.data) {
      const version = String(response.data.version || response.data.id || '0')
      if (isNewerVersion(version, getCurrentVersion())) {
        updateInfo.value = {
          version,
          title: response.data.title || '新公告',
          content: response.data.content || '',
          forceRefresh: response.data.forceRefresh === 1,
        }
        showUpdateDialog.value = true
        return true
      }
    }
  } catch (error) {
    console.error('检查公告失败:', error)
  } finally {
    checking.value = false
  }
  return false
}

const handleDismiss = () => {
  setStoredVersion(updateInfo.value.version)
  showUpdateDialog.value = false
}

const handleRefresh = () => {
  const pendingKey = getPendingKey()
  if (!pendingKey) return
  localStorage.setItem(pendingKey, String(updateInfo.value.version))
  localStorage.removeItem('home_account_info_cache')
  localStorage.removeItem('home_cache_user_id')
  const url = new URL(window.location.href)
  url.searchParams.set('_announcement', String(updateInfo.value.version))
  window.location.replace(url.toString())
}

const handleOverlayClick = () => {}
const checkWhenVisible = () => {
  if (!document.hidden) checkVersionUpdate()
}

defineExpose({ checkVersionUpdate })
watch(() => [props.ready, props.systemUser?.id, collectGameIds().join(',')], checkVersionUpdate, {
  immediate: true,
})

onMounted(() => {
  checkTimer = window.setInterval(checkVersionUpdate, 60_000)
  document.addEventListener('visibilitychange', checkWhenVisible)
  window.addEventListener('focus', checkWhenVisible)
})

onUnmounted(() => {
  window.clearInterval(checkTimer)
  document.removeEventListener('visibilitychange', checkWhenVisible)
  window.removeEventListener('focus', checkWhenVisible)
})
</script>

<style scoped>
.announcement-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--overlay-dialog);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(20, 20, 24, 0.36);
  backdrop-filter: blur(18px) saturate(1.15);
  -webkit-backdrop-filter: blur(18px) saturate(1.15);
  animation: announcement-overlay-in 220ms ease-out both;
}

.announcement-sheet {
  width: min(100%, 440px);
  max-height: min(680px, calc(100vh - 48px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #1d1d1f;
  background: rgba(250, 250, 252, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 24px;
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.2);
  animation: announcement-sheet-in 300ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.announcement-sheet-required {
  border-color: rgba(var(--theme-primary-rgb), 0.24);
}

@keyframes announcement-overlay-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes announcement-sheet-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.sheet-grabber {
  display: none;
  width: 36px;
  height: 4px;
  margin: 10px auto 0;
  background: rgba(60, 60, 67, 0.18);
  border-radius: 999px;
}

.announcement-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 24px 10px;
}

.announcement-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}

.announcement-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  color: var(--theme-action-text);
  background: rgba(var(--theme-primary-rgb), 0.11);
  border-radius: 11px;
}

.announcement-eyebrow {
  color: rgba(60, 60, 67, 0.56);
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.02em;
}

.announcement-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  color: rgba(60, 60, 67, 0.64);
  background: rgba(118, 118, 128, 0.12);
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  transition:
    transform 140ms ease-out,
    background-color 140ms ease-out;
}

.announcement-close:active {
  background: rgba(118, 118, 128, 0.2);
  transform: scale(0.92);
}

.announcement-content {
  flex: 1;
  min-height: 0;
  padding: 10px 24px 26px;
  overflow-y: auto;
}

.announcement-content h2 {
  margin: 0;
  color: #1d1d1f;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.22;
  letter-spacing: -0.01em;
}

.announcement-content p {
  margin: 16px 0 0;
  color: rgba(60, 60, 67, 0.72);
  font-size: 15px;
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.announcement-footer {
  padding: 14px 24px 24px;
  background: rgba(245, 245, 247, 0.72);
  border-top: 1px solid rgba(60, 60, 67, 0.08);
}

.announcement-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 46px;
  padding: 0 18px;
  color: var(--theme-button-text);
  background: var(--theme-button-background);
  border: 0;
  border-radius: 13px;
  font: inherit;
  font-size: 15px;
  font-weight: 650;
  cursor: pointer;
  transition:
    transform 140ms ease-out,
    background-color 140ms ease-out;
}

.announcement-action:active {
  background: var(--theme-primary);
  transform: scale(0.98);
}

@media (max-width: 767px) {
  .announcement-overlay {
    align-items: flex-end;
    padding: 0;
  }

  .announcement-sheet {
    width: 100%;
    max-height: min(680px, 88dvh);
    border-right: 0;
    border-bottom: 0;
    border-radius: 26px 26px 0 0;
    animation-name: announcement-sheet-mobile-in;
  }

  .sheet-grabber {
    display: block;
  }

  .announcement-header {
    padding-top: 14px;
  }
}

@keyframes announcement-sheet-mobile-in {
  from {
    opacity: 0;
    transform: translateY(28px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .announcement-overlay,
  .announcement-sheet {
    animation: none;
  }

  .announcement-close,
  .announcement-action {
    transition-duration: 0.01ms;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .announcement-overlay {
    background: rgba(20, 20, 24, 0.58);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  .announcement-sheet,
  .announcement-footer {
    background: #fff;
  }
}
</style>

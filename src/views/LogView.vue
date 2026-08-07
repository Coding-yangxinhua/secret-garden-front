<template>
  <div class="log-page-container">
    <!-- 顶部导航栏 -->
    <div class="top-nav">
      <div class="nav-back" @click="goBack">
        <van-icon name="arrow-left" size="20" />
        <span>返回</span>
      </div>
      <h2 class="page-title">{{ logTitle }}</h2>
      <div class="nav-placeholder"></div>
    </div>

    <section class="controls-panel">
      <!-- 搜索栏 -->
      <div class="search-section">
        <van-search
          v-model="keyword"
          placeholder="搜索日志内容"
          show-action
          @search="onSearch"
          @clear="onClear"
          @cancel="onSearchCancel"
          class="search-input"
          :loading="isSearching"
        >
          <template #action>
            <span @click="onSearch" class="search-action" :class="{ disabled: isSearching }">
              搜索
            </span>
          </template>
        </van-search>
      </div>

      <!-- Tab 切换区域 -->
      <div class="tab-area">
        <div class="tab-switch">
          <button
            v-if="!manageAccess"
            class="tab-btn"
            :class="{ active: activeTab === 'run' }"
            @click="switchTab('run')"
          >
            <van-icon name="records-o" size="15" />
            <span>运行日志</span>
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'time' }"
            @click="switchTab('time')"
          >
            <van-icon name="clock-o" size="15" />
            <span>时长日志</span>
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'config' }"
            @click="switchTab('config')"
          >
            <van-icon name="edit" size="15" />
            <span>配置记录</span>
          </button>
        </div>
      </div>

      <!-- 运行日志筛选 -->
      <div v-if="activeTab === 'run'" class="run-filter-area">
        <button
          type="button"
          class="run-filter-trigger run-account-trigger"
          :disabled="runAccountOptions.length <= 1"
          @click="openRunAccountPicker"
        >
          <van-icon name="contact-o" size="15" />
          <span>{{ selectedRunAccountName }}</span>
          <van-icon v-if="runAccountOptions.length > 1" name="arrow-down" size="11" />
        </button>
        <div class="date-popover-wrap">
          <button class="run-filter-trigger date-trigger" type="button" @click.stop="toggleDatePopover">
            <van-icon name="calendar-o" size="15" />
            <span>{{ selectedDateLabel }}</span>
            <van-icon name="arrow-down" size="13" class="date-trigger-icon" />
          </button>
          <transition name="date-popover">
            <div v-if="showDatePopover" class="date-popover">
              <button
                v-for="option in dateOptions"
                :key="option.value"
                class="date-option"
                :class="{ active: option.value === selectedDate }"
                type="button"
                @click.stop="selectDate(option.value)"
              >
                <span>{{ option.text }}</span>
                <van-icon v-if="option.value === selectedDate" name="success" size="14" />
              </button>
            </div>
          </transition>
        </div>
      </div>
    </section>

    <!-- 主内容区域 -->
    <div class="main-content">
      <!-- 运行日志列表 -->
      <div v-if="activeTab === 'run'" class="log-list-container">
        <div v-if="logs.length === 0 && !loading" class="empty-state">
          <van-empty
            :image="keyword ? 'search' : 'search'"
            :description="keyword ? '未找到相关日志' : '暂无日志记录'"
            class="empty-content"
          />
        </div>
        <div v-else class="log-list">
          <div v-for="(log, index) in logs" :key="index" class="log-item run-log-item">
            <div class="log-date">
              <van-icon name="clock-o" size="14" />
              <span class="log-time">{{ log.toDate }}</span>
            </div>
            <div class="log-content" v-html="formatContent(log.content)"></div>
          </div>
        </div>
        <div class="bottom-padding"></div>
      </div>

      <!-- 时长分配与实际消耗 -->
      <div v-if="activeTab === 'time'" class="time-log-list-container">
        <template v-if="timeDashboard">
          <section class="time-hero-section">
            <div class="time-summary-grid">
              <div><span>未分配</span><strong>{{ formatDuration(timeDashboard.unallocatedSeconds) }}</strong></div>
              <div><span>账号剩余</span><strong>{{ formatAccountRemaining() }}</strong></div>
              <div><span>运行总计</span><strong>{{ formatDuration(timeDashboard.rangeRuntimeSeconds) }}</strong></div>
              <div><span>计费总计</span><strong>{{ formatDuration(timeDashboard.rangeConsumedSeconds) }}</strong></div>
              <div><span>免费运行</span><strong>{{ formatDuration(timeDashboard.rangeFreeSeconds) }}</strong></div>
            </div>
            <div class="time-section-heading">
              <div><h3>当前可用时长分布</h3><p>灰色为尚未分配的时长</p></div>
              <strong>{{ formatDuration(totalAvailableSeconds) }}</strong>
            </div>
            <div class="allocation-bar" aria-label="当前可用时长分布">
              <div
                v-for="segment in allocationBarSegments"
                :key="segment.key"
                class="allocation-segment"
                :style="segment.style"
                :title="`${segment.name}：${formatDuration(segment.seconds)}`"
              ></div>
            </div>
            <div class="allocation-legend">
              <div v-for="segment in allocationSegments" :key="`legend-${segment.key}`" class="allocation-legend-item">
                <span class="legend-dot" :style="{ background: segment.color }"></span>
                <span class="legend-name">{{ segment.name }}</span>
                <strong>{{ formatDuration(segment.seconds) }}</strong>
              </div>
            </div>
          </section>

          <section class="time-chart-section">
            <div class="time-section-heading">
              <div><h3>{{ usageConsumptionLabel }}</h3><p>选择日期查看当天消耗和运行明细</p></div>
              <button type="button" class="daily-date-filter" @click="openUsageDatePicker">
                <van-icon name="calendar-o" size="15" />
                <span>{{ usageDate }}</span>
              </button>
            </div>
            <div v-if="selectedDayHasData" class="daily-chart">
              <div
                v-for="day in timeDashboard.daily"
                :key="day.date"
                class="daily-chart-row"
              >
                <span class="daily-track">
                  <span
                    v-for="segment in dailySegments(day)"
                    :key="`${day.date}-${segment.userId}`"
                    class="daily-segment"
                    :style="segment.style"
                  ></span>
                </span>
                <strong>{{ formatDuration(day.runtimeSeconds) }}</strong>
              </div>
            </div>
            <div v-else class="time-empty">暂无数据</div>
          </section>

          <section class="time-chart-section timeline-section">
            <div class="time-section-heading timeline-heading">
              <div><h3>使用明细</h3><p>每段均为实际运行记录，空闲时间已折叠</p></div>
            </div>
            <div v-if="timelineAccounts.length" class="account-timelines">
              <div v-for="account in timelineAccounts" :key="account.userId" class="account-timeline-row">
                <div class="timeline-account-name">
                  <button
                    v-if="timelineAccountOptions.length > 1"
                    type="button"
                    class="timeline-account-selector"
                    @click="openTimelineAccountPicker"
                  >
                    <span class="timeline-account-dot" :style="{ background: accountColor(account.userId) }"></span>
                    <span>{{ account.accountName }}</span>
                    <van-icon name="arrow-down" size="10" />
                  </button>
                  <span v-else class="timeline-account-label">
                    <span class="timeline-account-dot" :style="{ background: accountColor(account.userId) }"></span>
                    <span>{{ account.accountName }}</span>
                  </span>
                  <strong>{{ formatDuration(account.dayConsumedSeconds) }}</strong>
                </div>
                <div class="timeline-visual">
                  <div ref="timelineViewport" class="timeline-scroll-viewport">
                    <div
                      class="timeline-scroll-content"
                      :style="{ '--timeline-min-width': `${account.timelineMinWidth}px` }"
                    >
                      <div class="timeline-track">
                        <template v-for="item in account.timelineItems" :key="item.key">
                          <span
                            v-if="item.type === 'idle'"
                            class="timeline-idle"
                            :style="{ width: `${item.width}px` }"
                            :title="`空闲 ${formatTimelineDuration(item.seconds)}`"
                          ></span>
                          <button
                            v-else
                            type="button"
                            class="timeline-period"
                            :class="{ live: item.period.open, free: item.period.usageMode === 'FREE', selected: selectedUsagePeriod?.id === item.period.id }"
                            :style="timelinePeriodStyle(item.period, account.userId)"
                            :title="timelinePeriodTitle(item.period)"
                            :aria-label="timelinePeriodTitle(item.period)"
                            @click="openUsagePeriodDetails(account, item.period)"
                          >{{ item.period.usageMode === 'FREE' ? `免费 ${formatTimelineDuration(item.period.runtimeSeconds)}` : formatTimelineDuration(item.period.billedSeconds) }}</button>
                        </template>
                      </div>
                      <div class="timeline-range">
                        <template v-for="item in account.timelineItems" :key="`range-${item.key}`">
                          <span
                            v-if="item.type === 'idle'"
                            class="timeline-range-idle"
                            :style="{ width: `${item.width}px` }"
                          ></span>
                          <span
                            v-else
                            class="timeline-range-item"
                            :style="{ flexGrow: Math.max(1, item.period.runtimeSeconds || 0) }"
                          >
                            <span>{{ formatClock(item.period.startedAt) }}</span>
                            <span>{{ item.period.open ? '当前' : formatClock(item.period.endedAt) }}</span>
                          </span>
                        </template>
                      </div>
                    </div>
                  </div>
                  <div v-if="account.timelineScrollable" class="timeline-scroll-hint">
                    <span aria-hidden="true">←</span>
                    <span>左右滑动查看全部时段</span>
                    <span aria-hidden="true">→</span>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="time-empty">暂无数据</div>
          </section>
        </template>
        <div v-else-if="!timeLoading" class="empty-state">
          <div class="time-empty">暂无数据</div>
        </div>
        <div class="bottom-padding"></div>
      </div>

      <!-- 配置修改记录 -->
      <div v-if="activeTab === 'config'" class="config-log-list-container">
        <div v-if="logs.length === 0 && !configLoading" class="empty-state">
          <van-empty
            image="records"
            :description="keyword ? '未找到相关配置记录' : '暂无配置修改记录'"
            class="empty-content"
          />
        </div>
        <div v-else class="log-list">
          <div v-for="(item, index) in logs" :key="item.id" class="log-item config-log-item">
            <div class="config-log-header">
              <div class="log-date">
                <van-icon name="clock-o" size="14" />
                <span class="log-time">{{ formatTime(item.gmtCreate) }}</span>
              </div>
              <div class="config-log-actions">
                <button
                  type="button"
                  class="config-expand-btn"
                  :aria-label="isConfigExpanded(item, index) ? '收起修改项' : '展开修改项'"
                  :title="isConfigExpanded(item, index) ? '收起修改项' : '展开修改项'"
                  @click="toggleConfigExpanded(item, index)"
                >
                  <span>{{ item.changeCount }} 项修改</span>
                  <van-icon
                    name="arrow-down"
                    size="13"
                    :class="{ expanded: isConfigExpanded(item, index) }"
                  />
                </button>
              </div>
            </div>
            <div class="config-actor">{{ formatActor(item) }}</div>
            <Transition name="config-details">
              <div v-if="isConfigExpanded(item, index)" class="config-change-details">
                <ConfigChangeDetails :changes="item.changes" :game-id="configGameId" compact />
              </div>
            </Transition>
          </div>
        </div>
        <div class="bottom-padding"></div>
      </div>

      <!-- 加载提示 -->
      <van-loading
        v-if="loading || timeLoading || configLoading"
        class="loading-indicator"
        color="#ff6767"
        size="24"
      />
    </div>

    <!-- 分页组件（两个 Tab 共用） -->
    <div v-if="totalPages > 1" class="pagination-container">
      <div class="custom-pagination-wrapper">
        <button
          class="pagination-btn prev-btn"
          :disabled="currentPage <= 1"
          @click="handlePageChange(currentPage - 1)"
        >
          上一页
        </button>
        <div class="page-input-container">
          <span class="current-page-info">第</span>
          <input
            type="number"
            class="page-input"
            :value="currentPage"
            :min="1"
            :max="totalPages"
            @change="handlePageInput"
            @blur="handlePageInput"
            @keydown.enter="handlePageInput"
          />
          <span class="current-page-info">页，共{{ totalPages }}页</span>
        </div>
        <button
          class="pagination-btn next-btn"
          :disabled="currentPage >= totalPages"
          @click="handlePageChange(currentPage + 1)"
        >
          下一页
        </button>
      </div>
    </div>

    <SingleSelectSheet
      v-model="showRunAccountPicker"
      :current-value="selectedRunUserId"
      title="选择游戏账号"
      :options="runAccountOptions"
      @update:current-value="selectRunAccount"
    />

    <SingleSelectSheet
      v-model="showTimelineAccountPicker"
      v-model:current-value="selectedTimelineUserId"
      title="选择游戏账号"
      :options="timelineAccountOptions"
    />

    <ModernSheet v-model="showUsagePeriodDetails" title="使用时段详情" @closed="selectedUsagePeriod = null">
      <div v-if="selectedUsagePeriod" class="usage-period-details">
        <div class="period-detail-summary">
          <span class="period-detail-dot" :style="{ background: accountColor(selectedUsagePeriod.userId) }"></span>
          <div>
            <strong>{{ selectedUsagePeriod.accountName }}</strong>
            <span>{{ usageModeLabel(selectedUsagePeriod) }} · 运行 {{ formatTimelineDuration(selectedUsagePeriod.runtimeSeconds) }}</span>
          </div>
        </div>
          <div class="period-detail-card">
          <div class="period-detail-row">
            <span>类型</span>
            <strong>{{ usageModeLabel(selectedUsagePeriod) }}</strong>
          </div>
          <div class="period-detail-divider"></div>
          <div class="period-detail-row">
            <span>运行时长</span>
            <strong>{{ formatTimelineDuration(selectedUsagePeriod.runtimeSeconds) }}</strong>
          </div>
          <div class="period-detail-divider"></div>
          <div class="period-detail-row">
            <span>计费时长</span>
            <strong>{{ formatTimelineDuration(selectedUsagePeriod.billedSeconds) }}</strong>
          </div>
          <div class="period-detail-divider"></div>
          <div class="period-detail-row">
            <span>开始时间</span>
            <strong>{{ formatPeriodDateTime(selectedUsagePeriod.actualStartedAt) }}</strong>
          </div>
          <div class="period-detail-row">
            <span>开始原因</span>
            <strong>{{ usageReasonLabel(selectedUsagePeriod.startReason, 'start') }}</strong>
          </div>
          <div class="period-detail-divider"></div>
          <div class="period-detail-row">
            <span>结束时间</span>
            <strong>{{ selectedUsagePeriod.actualEndedAt ? formatPeriodDateTime(selectedUsagePeriod.actualEndedAt) : '仍在运行' }}</strong>
          </div>
          <div class="period-detail-row">
            <span>结束原因</span>
            <strong>{{ selectedUsagePeriod.actualEndedAt ? usageReasonLabel(selectedUsagePeriod.endReason, 'end') : '当前仍在计时' }}</strong>
          </div>
        </div>
        <p v-if="selectedUsagePeriod.clippedAtDayStart || selectedUsagePeriod.clippedAtDayEnd" class="period-detail-note">
          时间轴只展示所选日期内的部分，上方为该时段的真实开始与结束时间。
        </p>
        <div v-if="selectedUsagePeriod.nodeId" class="period-detail-meta">
          <span>运行节点</span><span>{{ selectedUsagePeriod.nodeId }}</span>
        </div>
        <div class="modern-sheet-safe-bottom"></div>
      </div>
    </ModernSheet>

    <ModernSheet v-model="showUsageDatePicker" title="选择日期">
      <van-date-picker
        v-model="usageDatePickerValue"
        :min-date="minUsageDate"
        :max-date="maxUsageDateObject"
        :columns-type="['year', 'month', 'day']"
        :formatter="formatUsageDatePickerOption"
        :show-toolbar="true"
        confirm-button-text="确定"
        cancel-button-text="取消"
        @confirm="onUsageDateConfirm"
        class="modern-date-picker"
      />
      <div class="modern-sheet-safe-bottom"></div>
    </ModernSheet>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showNotify } from 'vant'
import request from '@/utils/request'
import TagToColorUtil from '@/utils/ColorUtil'
import flowerUtil from '@/utils/flowerUtil'
import ModernSheet from '@/components/ModernSheet.vue'
import SingleSelectSheet from '@/components/SingleSelectSheet.vue'
import ConfigChangeDetails from '@/components/ConfigChangeDetails.vue'

const router = useRouter()
const route = useRoute()

// ---------- 共享分页与列表 ----------
const selectedDate = ref('')
const currentPage = ref(1)
const totalItems = ref(0)
const logs = ref([])
const loading = ref(false)
const keyword = ref('')
const currentPageSize = ref(10)
const initialPageSize = ref(10)

const activeTab = ref('run')
const isSearching = ref(false)
const timeLoading = ref(false)
const timeDashboard = ref(null)
const usageDate = ref('')
const usageDatePickerValue = ref([])
const showUsageDatePicker = ref(false)
const runAccounts = ref([])
const selectedRunUserId = ref(String(route.query.userId || ''))
const showRunAccountPicker = ref(false)
const selectedTimelineUserId = ref('')
const showTimelineAccountPicker = ref(false)
const timelineViewport = ref(null)
const selectedUsagePeriod = ref(null)
const showUsagePeriodDetails = ref(false)
const configLoading = ref(false)
const showDatePopover = ref(false)
const expandedConfigLogs = ref(new Set())

const userId = ref(route.query.userId || '')
const manageAccess = computed(() => route.query.manageAccess === 'true')
const logTitle = computed(() =>
  manageAccess.value && route.query.accountName ? `${route.query.accountName} · 日志记录` : '日志记录',
)

const totalPages = computed(() => Math.ceil(totalItems.value / currentPageSize.value))
const selectedDateLabel = computed(
  () => dateOptions.value.find((option) => option.value === selectedDate.value)?.text || '选择日期',
)
const runAccountOptions = computed(() => runAccounts.value.map((account) => ({
  text: account.accountName,
  value: account.userId,
})))
const selectedRunAccountName = computed(() => runAccounts.value
  .find((account) => account.userId === selectedRunUserId.value)?.accountName || route.query.accountName || '当前账号')
const configGameId = computed(() => route.query.gameId || runAccounts.value
  .find((account) => account.userId === String(userId.value))?.gameId || '')

// ---------- Tab 切换（重置页码并重新计算页大小） ----------
const switchTab = (tab) => {
  activeTab.value = tab
  showDatePopover.value = false
  currentPage.value = 1
  currentPageSize.value = calculateDynamicPageSize()
  logs.value = []
  expandedConfigLogs.value = new Set()
  totalItems.value = 0
  fetchActiveTab()
}

const configLogKey = (item, index) => item.id ?? `${item.gmtCreate || 'config'}-${index}`
const isConfigExpanded = (item, index) => expandedConfigLogs.value.has(configLogKey(item, index))
const toggleConfigExpanded = (item, index) => {
  const key = configLogKey(item, index)
  const next = new Set(expandedConfigLogs.value)
  next.has(key) ? next.delete(key) : next.add(key)
  expandedConfigLogs.value = next
}

// ---------- 动态计算页面容量 ----------
const calculateDynamicPageSize = () => {
  const screenHeight = window.innerHeight
  const availableHeight = Math.max(100, screenHeight - 65 - 52 - 72 - 52 - 72 - 40)
  return Math.max(3, Math.min(Math.floor(availableHeight / 100), 30))
}

// ---------- 运行日志接口（使用共享分页） ----------
const fetchLogs = async () => {
  if (!selectedRunUserId.value) {
    showNotify({ type: 'warning', message: '缺少用户ID' })
    return
  }
  loading.value = true
  try {
    const response = await request({
      method: 'GET',
      url: '/log/list',
      params: {
        userId: selectedRunUserId.value,
        manageAccess: manageAccess.value || undefined,
        toDate: selectedDate.value,
        keyword: keyword.value.trim(),
        page: currentPage.value - 1,
        size: currentPageSize.value,
      },
    })
    if (response.code === 200) {
      logs.value = response.data.records || []
      totalItems.value = response.data.total || 0
      if (keyword.value && logs.value.length === 0) {
        showNotify({ type: 'primary', message: '未找到匹配的日志' })
      }
    } else {
      showNotify({ type: 'danger', message: response.remark || '获取日志失败' })
    }
  } catch {
    showNotify({ type: 'danger', message: '网络错误，请重试' })
  } finally {
    loading.value = false
  }
}

const fetchRunAccounts = async () => {
  if (manageAccess.value) return
  try {
    const response = await request({ url: '/user/bindAccounts', method: 'GET' })
    if (response.code !== 200) return
    runAccounts.value = (response.data || []).map((account) => ({
      userId: String(account.id ?? account.userId),
      accountName: account.nickName || account.userName || `账号 ${account.id ?? account.userId}`,
      gameId: account.gameId,
    }))
    const accountIds = runAccounts.value.map((account) => account.userId)
    if (!accountIds.includes(selectedRunUserId.value)) {
      selectedRunUserId.value = accountIds[0] || selectedRunUserId.value
    }
  } catch {
    // 账号列表失败不阻断当前账号日志查询。
  }
}

// ---------- 时长日志接口（后端分页，复用共享参数） ----------
const fetchTimeLogs = async () => {
  timeLoading.value = true
  try {
    const today = formatDateForApi(new Date())
    const requestedDate = usageDate.value || today
    const response = await request({
      url: '/system/timeLog/visualization',
      method: 'GET',
      params: {
        date: requestedDate,
        days: 1,
      },
    })
    if (response.code !== 200) {
      timeDashboard.value = null
      showNotify({ type: 'danger', message: response.remark || '获取时长日志失败' })
      return
    }

    const dashboard = normalizeTimeDashboard(response.data)
    timeDashboard.value = dashboard
    usageDate.value = dashboard.selectedDate
    const accountIds = dashboard.accounts.map((account) => account.userId)
    if (!accountIds.includes(selectedTimelineUserId.value)) {
      const preferredId = String(userId.value || '')
      selectedTimelineUserId.value = accountIds.includes(preferredId) ? preferredId : (accountIds[0] || '')
    }
    await scrollTimelineToLatest()
    totalItems.value = 0
  } catch {
    timeDashboard.value = null
    showNotify({ type: 'danger', message: '网络错误，请重试' })
  } finally {
    timeLoading.value = false
  }
}

const ACCOUNT_COLORS = ['#ec4899', '#3b82f6', '#22a06b', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#64748b']
const asNumber = (value) => value === null || value === undefined ? null : Number(value)
const normalizeTimeDashboard = (data) => ({
  ...data,
  serverNow: asNumber(data.serverNow),
  unallocatedSeconds: asNumber(data.unallocatedSeconds) || 0,
  accountRemainingSeconds: asNumber(data.accountRemainingSeconds) || 0,
  rangeRuntimeSeconds: asNumber(data.rangeRuntimeSeconds) || 0,
  rangeConsumedSeconds: asNumber(data.rangeConsumedSeconds) || 0,
  rangeFreeSeconds: asNumber(data.rangeFreeSeconds) || 0,
  accounts: (data.accounts || []).map((account) => ({
    ...account,
    userId: String(account.userId),
    remainingSeconds: asNumber(account.remainingSeconds),
    rangeRuntimeSeconds: asNumber(account.rangeRuntimeSeconds) || 0,
    rangeConsumedSeconds: asNumber(account.rangeConsumedSeconds) || 0,
    rangeFreeSeconds: asNumber(account.rangeFreeSeconds) || 0,
    freeRunning: Boolean(account.freeRunning),
  })),
  daily: (data.daily || []).map((day) => ({
    ...day,
    totalSeconds: asNumber(day.totalSeconds) || 0,
    runtimeSeconds: asNumber(day.runtimeSeconds) || 0,
    freeSeconds: asNumber(day.freeSeconds) || 0,
    accountSeconds: Object.fromEntries(
      Object.entries(day.accountSeconds || {}).map(([userId, seconds]) => [String(userId), asNumber(seconds) || 0]),
    ),
    accountRuntimeSeconds: Object.fromEntries(
      Object.entries(day.accountRuntimeSeconds || {}).map(([userId, seconds]) => [String(userId), asNumber(seconds) || 0]),
    ),
    accountFreeSeconds: Object.fromEntries(
      Object.entries(day.accountFreeSeconds || {}).map(([userId, seconds]) => [String(userId), asNumber(seconds) || 0]),
    ),
  })),
  selectedDayPeriods: (data.selectedDayPeriods || []).map((period) => ({
    ...period,
    id: String(period.id),
    userId: String(period.userId),
    startedAt: asNumber(period.startedAt),
    endedAt: asNumber(period.endedAt),
    actualStartedAt: asNumber(period.actualStartedAt) ?? asNumber(period.startedAt),
    actualEndedAt: Object.prototype.hasOwnProperty.call(period, 'actualEndedAt')
      ? asNumber(period.actualEndedAt)
      : asNumber(period.endedAt),
    billedSeconds: asNumber(period.billedSeconds) || 0,
    runtimeSeconds: asNumber(period.runtimeSeconds) || asNumber(period.billedSeconds) || 0,
    usageMode: period.usageMode || 'BILLED',
  })),
})
const accountColor = (userId) => {
  const hash = [...String(userId)].reduce((value, char) => ((value * 31) + char.charCodeAt(0)) >>> 0, 0)
  return ACCOUNT_COLORS[hash % ACCOUNT_COLORS.length]
}
const maxUsageDate = computed(() => formatDateForApi(new Date()))
const minUsageDate = new Date(2020, 0, 1)
const maxUsageDateObject = computed(() => new Date())
const usageConsumptionLabel = computed(() => usageDate.value === maxUsageDate.value ? '今日消耗' : `${usageDate.value} 消耗`)
const selectedDayHasData = computed(() => (timeDashboard.value?.daily || [])
  .some((day) => day.date === usageDate.value && day.runtimeSeconds > 0))
const timelineAccountOptions = computed(() => (timeDashboard.value?.accounts || []).map((account) => ({
  text: account.accountName,
  value: account.userId,
})))
const totalAvailableSeconds = computed(() =>
  (timeDashboard.value?.unallocatedSeconds || 0) + (timeDashboard.value?.accountRemainingSeconds || 0),
)
const allocationSegments = computed(() => {
  if (!timeDashboard.value) return []
  const total = Math.max(1, totalAvailableSeconds.value)
  const segments = [
    {
      key: 'unallocated',
      name: '未分配',
      seconds: timeDashboard.value.unallocatedSeconds || 0,
      color: '#d1d5db',
    },
    ...(timeDashboard.value.accounts || [])
      .filter((account) => account.unlimited || account.remainingSeconds > 0)
      .map((account) => ({
        key: account.userId,
        name: account.accountName,
        seconds: account.unlimited ? null : (account.remainingSeconds || 0),
        color: accountColor(account.userId),
        unlimited: account.unlimited,
      })),
  ]
  return segments.map((segment) => ({
    ...segment,
    style: { width: `${((segment.seconds || 0) / total) * 100}%`, background: segment.color },
  }))
})
const allocationBarSegments = computed(() => allocationSegments.value.filter((segment) => !segment.unlimited))
const maxDailySeconds = computed(() => Math.max(1, ...(timeDashboard.value?.daily || []).map((day) => day.runtimeSeconds || 0)))
const dailySegments = (day) => Object.entries(day.accountRuntimeSeconds || {}).map(([userId, seconds]) => ({
  userId,
  style: {
    width: `${(seconds / maxDailySeconds.value) * 100}%`,
    background: accountColor(userId),
  },
}))
const timelineAccounts = computed(() => {
  const periods = timeDashboard.value?.selectedDayPeriods || []
  return (timeDashboard.value?.accounts || [])
    .filter((account) => account.userId === selectedTimelineUserId.value)
    .map((account) => {
      const accountPeriods = periods
        .filter((period) => period.userId === account.userId)
        .sort((left, right) => left.startedAt - right.startedAt)
      const timelinePeriods = accountPeriods.map((period) => ({
        ...period,
        key: `period-${period.id}`,
        endedAt: period.endedAt || timeDashboard.value.serverNow,
      }))
      const timelineItems = buildTimelineItems(timelinePeriods)
      const minWidth = timelineMinWidth(timelineItems)
      return {
        ...account,
        periods: timelinePeriods,
        timelineItems,
        timelineMinWidth: minWidth,
        timelineScrollable: minWidth > TIMELINE_SCROLL_THRESHOLD,
        dayConsumedSeconds: accountPeriods.reduce((sum, period) => sum + (period.runtimeSeconds || 0), 0),
        firstStartedAt: timelinePeriods[0]?.startedAt,
        lastEndedAt: timelinePeriods[timelinePeriods.length - 1]?.endedAt,
        lastOpen: timelinePeriods[timelinePeriods.length - 1]?.open,
      }
    })
    .filter((account) => account.periods.length > 0)
})
const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined) return '永久'
  const safe = Math.max(0, Math.floor(seconds))
  const days = Math.floor(safe / 86400)
  const hours = Math.floor((safe % 86400) / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  if (days > 0) return `${days}天${hours ? `${hours}小时` : ''}`
  if (hours > 0) return `${hours}小时${minutes ? `${minutes}分` : ''}`
  return `${minutes}分钟`
}
const formatTimelineDuration = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds || 0))
  if (safe < 60) return `${safe}秒`
  if (safe < 3600) {
    const minutes = Math.floor(safe / 60)
    const remainSeconds = safe % 60
    return remainSeconds > 0 ? `${minutes}分${remainSeconds}秒` : `${minutes}分钟`
  }
  return formatDuration(safe)
}
const formatAccountRemaining = () => {
  const unlimitedCount = (timeDashboard.value?.accounts || []).filter((account) => account.unlimited).length
  const finite = formatDuration(timeDashboard.value?.accountRemainingSeconds || 0)
  return unlimitedCount > 0 ? `${unlimitedCount}个永久 · ${finite}` : finite
}
const compressedIdleWidth = (seconds) => Math.min(14, Math.max(4, 4 + Math.log10(Math.max(1, seconds / 60)) * 3))
const TIMELINE_PERIOD_MIN_WIDTH = 88
const TIMELINE_SCROLL_THRESHOLD = 560
const buildTimelineItems = (periods) => {
  const items = []
  const dayStart = new Date(`${usageDate.value}T00:00:00+08:00`).getTime()
  const dayEnd = dayStart + 86400000
  const elapsedDayEnd = Math.min(dayEnd, timeDashboard.value.serverNow)
  let previousEnd = dayStart
  const addIdle = (key, start, end) => {
    const idleSeconds = Math.max(0, Math.floor((end - start) / 1000))
    if (idleSeconds > 0) {
      items.push({
        type: 'idle',
        key,
        seconds: idleSeconds,
        width: compressedIdleWidth(idleSeconds),
      })
    }
  }
  periods.forEach((period) => {
    addIdle(`idle-before-${period.key}`, previousEnd, period.startedAt)
    items.push({ type: 'period', key: period.key, period })
    previousEnd = Math.max(previousEnd, period.endedAt)
  })
  addIdle('idle-after-last', previousEnd, elapsedDayEnd)
  return items
}
const timelineMinWidth = (items) => Math.ceil(items.reduce((width, item) => (
  width + (item.type === 'period' ? TIMELINE_PERIOD_MIN_WIDTH : item.width)
), Math.max(0, items.length - 1) * 2))
const timelinePeriodStyle = (period, userId) => {
  return {
    flexGrow: Math.max(1, period.runtimeSeconds || 0),
    background: period.usageMode === 'FREE' ? '#70a99a' : accountColor(userId),
  }
}
const formatClock = (timestamp) => {
  if (!Number.isFinite(timestamp)) return '--:--'
  return new Date(timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
}
const timelinePeriodTitle = (period) => {
  const end = period.open ? '当前' : formatTime(period.endedAt)
  return `${formatTime(period.startedAt)} - ${end}，${usageModeLabel(period)}，运行 ${formatTimelineDuration(period.runtimeSeconds)}，计费 ${formatTimelineDuration(period.billedSeconds)}`
}
const usageModeLabel = (period) => period?.usageMode === 'FREE' ? '免费运行' : '计费运行'
const scrollTimelineToLatest = async () => {
  await nextTick()
  const viewport = Array.isArray(timelineViewport.value)
    ? timelineViewport.value[timelineViewport.value.length - 1]
    : timelineViewport.value
  if (!viewport) return
  window.requestAnimationFrame(() => {
    viewport.scrollLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth)
  })
}
watch(selectedTimelineUserId, (current, previous) => {
  if (current && current !== previous) scrollTimelineToLatest()
})
const USAGE_REASON_LABELS = {
  MANUAL_START: '用户手动启用',
  SCHEDULE_START: '到达定时启用时间',
  LOOP_INTERVAL_DUE: '循环等待结束后自动启用',
  FORCE_OUT_RELOGIN: '挤号等待结束后自动重启',
  NODE_RECOVERY: '节点恢复后继续运行',
  NODE_MIGRATION: '节点迁移后恢复运行',
  SYSTEM_RECOVERY: '系统确认运行状态后恢复计时',
  MANUAL_STOP: '用户手动停止',
  SCHEDULE_END: '定时时段结束',
  LOOP_DURATION_DUE: '本轮循环运行结束',
  SUBSCRIPTION_EXPIRED: '套餐或可用时长到期',
  FORCE_OUT_WAIT: '检测到挤号，进入等待',
  LOGIN_REQUIRED: '登录失效，需要重新登录',
  NODE_LOST: '运行节点断开',
  START_FAILED: '启动失败',
  RUNTIME_FAILED: '运行异常中断',
  NO_AVAILABLE_NODE: '暂时没有可用节点',
  AVAILABILITY_RESET: '重新启用前等待运行确认',
  SYSTEM_UNAVAILABLE: '系统确认服务暂不可用',
  UNAVAILABLE: '服务暂停（旧记录未细分）',
}
const usageReasonLabel = (reason, boundary) => {
  if (reason && USAGE_REASON_LABELS[reason]) return USAGE_REASON_LABELS[reason]
  return boundary === 'start' ? '历史记录未记录开始原因' : '历史记录未记录结束原因'
}
const formatPeriodDateTime = (timestamp) => {
  if (!Number.isFinite(timestamp)) return '--'
  return new Date(timestamp).toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  })
}
const openUsagePeriodDetails = (account, period) => {
  selectedUsagePeriod.value = { ...period, accountName: account.accountName }
  showUsagePeriodDetails.value = true
}
const selectUsageDate = async (date) => {
  if (!date || date === usageDate.value) return
  usageDate.value = date
  await fetchTimeLogs()
}
const openUsageDatePicker = () => {
  usageDatePickerValue.value = usageDate.value.split('-')
  showUsageDatePicker.value = true
}
const formatUsageDatePickerOption = (type, option) => {
  if (type === 'year') option.text = `${option.text}年`
  if (type === 'month') option.text = `${option.text}月`
  if (type === 'day') option.text = `${option.text}日`
  return option
}
const onUsageDateConfirm = async ({ selectedValues }) => {
  const date = selectedValues.join('-')
  showUsageDatePicker.value = false
  await selectUsageDate(date)
}
const openTimelineAccountPicker = () => {
  if (timelineAccountOptions.value.length > 1) {
    showTimelineAccountPicker.value = true
  }
}

const fetchConfigLogs = async () => {
  if (!userId.value) {
    showNotify({ type: 'warning', message: '缺少用户ID' })
    return
  }
  configLoading.value = true
  try {
    const res = await request({
      url: '/log/config-change/page',
      method: 'GET',
      params: {
        userId: userId.value,
        manageAccess: manageAccess.value || undefined,
        keyword: keyword.value.trim(),
        page: currentPage.value - 1,
        size: currentPageSize.value,
      },
    })
    if (res.code === 200) {
      logs.value = res.data.records || []
      totalItems.value = res.data.total || 0
      expandedConfigLogs.value = new Set()
    } else {
      logs.value = []
      totalItems.value = 0
      showNotify({ type: 'danger', message: res.remark || '获取配置记录失败' })
    }
  } catch {
    logs.value = []
    totalItems.value = 0
    showNotify({ type: 'danger', message: '网络错误，请重试' })
  } finally {
    configLoading.value = false
  }
}

const fetchActiveTab = () => {
  if (activeTab.value === 'run') return fetchLogs()
  if (activeTab.value === 'time') return fetchTimeLogs()
  return fetchConfigLogs()
}

// ---------- 分页操作 ----------
const handlePageChange = async (page) => {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  await fetchActiveTab()
}

const handlePageInput = (event) => {
  let inputPage = event.target.value
  if (event.type === 'blur' || event.type === 'change' || event.key === 'Enter') {
    const pageNum = parseInt(inputPage, 10)
    if (isNaN(pageNum) || pageNum < 1) currentPage.value = 1
    else if (pageNum > totalPages.value) currentPage.value = totalPages.value
    else currentPage.value = pageNum
    fetchActiveTab()
  }
}

// ---------- 窗口大小变化处理 ----------
const handleResize = async () => {
  setTimeout(async () => {
    const newPageSize = calculateDynamicPageSize()
    if (newPageSize !== currentPageSize.value) {
      currentPageSize.value = newPageSize
      const maxPage = Math.ceil(totalItems.value / currentPageSize.value)
      if (currentPage.value > maxPage && maxPage > 0) currentPage.value = maxPage
      await fetchActiveTab()
      window.scrollTo(0, 0)
    }
  }, 100)
}

// ---------- 运行日志辅助函数（不变） ----------
const dateOptions = computed(() => {
  const options = []
  const today = new Date()
  options.push({ text: '今天', value: formatDateForApi(today) })
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  options.push({ text: '昨天', value: formatDateForApi(yesterday) })
  for (let i = 2; i <= 6; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    options.push({ text: formatDateForDisplay(date), value: formatDateForApi(date) })
  }
  return options
})

const formatDateForApi = (date) => {
  const beijingTime = new Date(date.getTime() + 8 * 60 * 60 * 1000)
  return `${beijingTime.getUTCFullYear()}-${String(beijingTime.getUTCMonth() + 1).padStart(2, '0')}-${String(beijingTime.getUTCDate()).padStart(2, '0')}`
}
const formatDateForDisplay = (date) => {
  const beijingTime = new Date(date.getTime() + 8 * 60 * 60 * 1000)
  return `${beijingTime.getUTCFullYear()}-${String(beijingTime.getUTCMonth() + 1).padStart(2, '0')}-${String(beijingTime.getUTCDate()).padStart(2, '0')}`
}
const formatContent = (content) => TagToColorUtil.convert(content)
const goBack = () => {
  if (manageAccess.value) {
    router.push({
      name: 'manage',
      query: { tab: 'gameUser', gameUserKeyword: route.query.gameUserKeyword || undefined },
    })
    return
  }
  router.back()
}

const onSearch = async () => {
  if (isSearching.value) return
  currentPage.value = 1
  isSearching.value = true
  try { await fetchActiveTab() } finally { isSearching.value = false }
}
const onClear = async () => {
  keyword.value = ''
  currentPage.value = 1
  await fetchActiveTab()
}
const onSearchCancel = () => {
  keyword.value = ''
  currentPage.value = 1
  fetchActiveTab()
}
const toggleDatePopover = () => {
  showDatePopover.value = !showDatePopover.value
}
const selectDate = async (value) => {
  if (selectedDate.value === value) {
    showDatePopover.value = false
    return
  }
  selectedDate.value = value
  showDatePopover.value = false
  await onDateChange()
}
const onDateChange = async () => {
  currentPage.value = 1
  await fetchLogs()
}
const openRunAccountPicker = () => {
  if (runAccountOptions.value.length > 1) showRunAccountPicker.value = true
}
const selectRunAccount = async (value) => {
  if (!value || value === selectedRunUserId.value) return
  selectedRunUserId.value = String(value)
  currentPage.value = 1
  logs.value = []
  await fetchLogs()
}
const closeDatePopoverIfClickedOutside = (event) => {
  if (!event.target.closest('.date-popover-wrap')) {
    showDatePopover.value = false
  }
}

// ---------- 时长日志辅助函数 ----------
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const d = new Date(timeStr)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const seconds = String(d.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

const formatActor = (item) => {
  if (item.actorType === 'MANAGE') return `管理员 ${item.actorName || '未知账号'} 修改`
  if (item.actorType === 'IP_AUTH') return 'IP 认证修改'
  return '本人修改'
}

// ---------- 生命周期 ----------
onMounted(async () => {
  initialPageSize.value = calculateDynamicPageSize()
  currentPageSize.value = initialPageSize.value
  window.addEventListener('resize', handleResize)
  document.addEventListener('click', closeDatePopoverIfClickedOutside)
  selectedDate.value = formatDateForApi(new Date())
  usageDate.value = selectedDate.value
  await fetchRunAccounts()
  await flowerUtil.ensureGameMetadata(configGameId.value)
  await fetchLogs()
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  document.removeEventListener('click', closeDatePopoverIfClickedOutside)
})
</script>

<style scoped>
/* 整体容器 */
.log-page-container {
  --log-brand: #ec4899;
  --log-coral: #ff6767;
  --log-text: #1d1d1f;
  --log-secondary: #6b6b70;
  --log-muted: #8c8c8c;
  --log-border: rgba(255, 255, 255, 0.48);
  --log-separator: rgba(60, 60, 67, 0.08);
  --log-glass:
    linear-gradient(135deg, rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0.48)),
    rgba(255, 255, 255, 0.58);
  --log-card:
    linear-gradient(135deg, rgba(255, 255, 255, 0.88), rgba(255, 250, 252, 0.76)),
    rgba(255, 255, 255, 0.72);
  --log-shadow: 0 8px 28px rgba(180, 120, 140, 0.11);
  min-height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(170deg, #fef6f9 0%, #fdf1f5 42%, #f8f4f7 100%);
  color: var(--log-text);
  font-family:
    -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', 'Segoe UI', Roboto,
    sans-serif;
  position: relative;
  overflow: hidden;
}

/* 顶部导航 */
.top-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 56px;
  padding: 8px 14px;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(22px) saturate(1.35);
  -webkit-backdrop-filter: blur(22px) saturate(1.35);
  border-bottom: 1px solid rgba(255, 255, 255, 0.5);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow:
    0 4px 20px rgba(180, 120, 140, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.86);
  flex-shrink: 0;
}
.nav-back {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 64px;
  min-height: 38px;
  color: var(--log-brand);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  padding: 7px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.46);
  border: 1px solid rgba(255, 255, 255, 0.58);
  -webkit-tap-highlight-color: transparent;
}
.nav-back:active {
  background: rgba(255, 255, 255, 0.72);
}
.page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--log-text);
  letter-spacing: 0;
}
.nav-placeholder {
  width: 64px;
}

.controls-panel {
  margin: 12px 14px 8px;
  padding: 10px;
  border-radius: 18px;
  background: var(--log-glass);
  border: 1px solid var(--log-border);
  box-shadow: var(--log-shadow);
  backdrop-filter: blur(24px) saturate(1.36);
  -webkit-backdrop-filter: blur(24px) saturate(1.36);
  flex-shrink: 0;
  overflow: visible;
  position: relative;
  z-index: 300;
}

/* 搜索栏 */
.search-section {
  padding: 0;
}
.search-input {
  padding: 0;
  background: transparent;
}
.search-input :deep(.van-search__field) {
  min-height: 38px;
}
.search-input :deep(.van-search__content) {
  min-height: 40px;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.92), rgba(255, 250, 252, 0.74)),
    rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(236, 72, 153, 0.1);
  border-radius: 999px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
}
.search-input :deep(.van-search__action) {
  padding-right: 2px;
  color: var(--log-brand);
  font-weight: 600;
}
.search-action {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  color: var(--log-brand);
  font-size: 14px;
  font-weight: 600;
}
.search-action.disabled {
  color: #cccccc;
  pointer-events: none;
}
.search-btn-disabled {
  pointer-events: none;
  opacity: 0.6;
}

/* Tab 切换（紧凑） */
.tab-area {
  padding: 10px 0 0;
}
.tab-switch {
  display: flex;
  min-height: 42px;
  background: rgba(242, 242, 247, 0.58);
  border: 1px solid rgba(255, 255, 255, 0.48);
  border-radius: 999px;
  padding: 4px;
  gap: 4px;
}
.tab-btn {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  text-align: center;
  min-height: 34px;
  padding: 0 10px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--log-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    color 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  -webkit-tap-highlight-color: transparent;
}
.tab-btn.active {
  background: rgba(255, 255, 255, 0.92);
  color: var(--log-brand);
  box-shadow:
    0 4px 12px rgba(236, 72, 153, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
}

/* 运行日志筛选 */
.run-filter-area {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 6px;
  margin-top: 10px;
  background: rgba(255, 255, 255, 0.54);
  border: 1px solid rgba(255, 255, 255, 0.58);
  border-radius: 14px;
}
.date-popover-wrap {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  z-index: 320;
}
.run-filter-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  min-height: 34px;
  padding: 0 12px;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(255, 250, 252, 0.72)),
    rgba(255, 255, 255, 0.68);
  border: 1px solid rgba(236, 72, 153, 0.12);
  border-radius: 999px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 3px 10px rgba(180, 120, 140, 0.08);
  color: var(--log-text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background 0.18s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
.run-filter-trigger > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.run-filter-trigger:active {
  background: rgba(255, 255, 255, 0.86);
}
.run-filter-trigger:disabled {
  cursor: default;
}
.run-account-trigger {
  flex: 1 1 0;
  color: var(--log-text);
}
.run-account-trigger > .van-icon:first-child,
.date-trigger-icon {
  color: var(--log-brand);
}
.date-popover {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 321;
  width: min(220px, calc(100vw - 44px));
  max-height: 48vh;
  border-radius: 18px;
  overflow: hidden;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.94), rgba(255, 250, 252, 0.86)),
    rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow:
    0 18px 40px rgba(98, 70, 82, 0.18),
    0 6px 18px rgba(236, 72, 153, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(22px) saturate(1.28);
  -webkit-backdrop-filter: blur(22px) saturate(1.28);
}
.date-option {
  width: 100%;
  min-height: 46px;
  padding: 11px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: none;
  border-bottom: 1px solid rgba(60, 60, 67, 0.07);
  background: transparent;
  color: var(--log-text);
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.date-option:last-child {
  border-bottom: none;
}
.date-option.active {
  background: rgba(236, 72, 153, 0.08);
  color: var(--log-brand);
  font-weight: 600;
}
.date-option:active {
  background: rgba(236, 72, 153, 0.11);
}
.date-popover-enter-active,
.date-popover-leave-active {
  transition:
    opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  transform-origin: top right;
}
.date-popover-enter-from,
.date-popover-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}

/* 主内容区 */
.main-content {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding-bottom: 8px;
}

/* 日志列表容器 */
.log-list-container,
.time-log-list-container,
.config-log-list-container {
  padding: 6px 14px;
  flex: 1;
  display: flex;
  flex-direction: column;
}
.log-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
  padding-right: 2px;
}

/* 日志卡片（通用） */
.log-item {
  position: relative;
  background: var(--log-card);
  border-radius: 15px;
  padding: 10px 13px 11px;
  box-shadow:
    0 3px 14px rgba(180, 120, 140, 0.07),
    inset 0 1px 0 rgba(255, 255, 255, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.58);
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
  overflow: hidden;
}
.run-log-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 13px;
  bottom: 13px;
  width: 2px;
  border-radius: 0 999px 999px 0;
  background: linear-gradient(180deg, rgba(236, 72, 153, 0.55), rgba(255, 103, 103, 0.28));
}
.time-log-item::before {
  content: '';
  position: absolute;
  left: 12px;
  top: 16px;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--log-accent, var(--log-brand));
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--log-accent, var(--log-brand)) 14%, transparent);
}
.config-log-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 13px;
  bottom: 13px;
  width: 2px;
  border-radius: 0 999px 999px 0;
  background: linear-gradient(180deg, #8b5cf6, rgba(236, 72, 153, 0.38));
}
.config-log-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.config-log-actions {
  --config-audit-accent: var(--log-brand);
  display: inline-flex;
  align-items: center;
}
.config-expand-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  margin: -8px -7px -8px 0;
  padding: 0 8px 0 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--log-brand);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background 0.16s ease,
    transform 0.16s cubic-bezier(0.2, 0, 0, 1);
}
.config-expand-btn .van-icon {
  transition: transform 0.24s cubic-bezier(0.2, 0, 0, 1);
}
.config-expand-btn .van-icon.expanded {
  transform: rotate(180deg);
}
.config-expand-btn:active {
  background: rgba(236, 72, 153, 0.08);
  transform: scale(0.97);
}
.config-actor {
  color: var(--log-secondary);
  font-size: 12px;
  font-weight: 600;
}
.config-change-details {
  --config-audit-accent: var(--log-brand);
  padding-top: 4px;
  transform-origin: top center;
}
.config-details-enter-active,
.config-details-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.24s cubic-bezier(0.2, 0, 0, 1);
}
.config-details-enter-from,
.config-details-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.99);
}
@media (prefers-reduced-motion: reduce) {
  .config-expand-btn,
  .config-expand-btn .van-icon,
  .config-details-enter-active,
  .config-details-leave-active {
    transition: opacity 0.12s ease;
  }
  .config-expand-btn:active,
  .config-expand-btn .van-icon.expanded,
  .config-details-enter-from,
  .config-details-leave-to {
    transform: none;
  }
}
.log-date {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--log-muted);
}
.log-time {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.log-content {
  padding: 1px 2px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.16);
  font-size: 13px;
  color: #2f2a2d;
  line-height: 1.52;
  word-break: break-word;
}

/* 时长可视化 */
.time-log-list-container {
  gap: 0;
  overflow-y: auto;
}
.time-hero-section,
.time-chart-section {
  padding: 14px 2px;
  border-bottom: 1px solid var(--log-separator);
}
.time-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 8px;
  margin-bottom: 18px;
}
.time-summary-grid > div {
  min-width: 0;
  padding: 10px;
  background: rgba(255, 255, 255, 0.58);
  border: 1px solid rgba(60, 60, 67, 0.07);
  border-radius: 8px;
}
.time-summary-grid span,
.time-section-heading p {
  display: block;
  margin: 0;
  color: var(--log-muted);
  font-size: 11px;
  line-height: 1.4;
}
.time-summary-grid strong {
  display: block;
  margin-top: 5px;
  color: var(--log-text);
  font-size: 14px;
  line-height: 1.35;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
.time-section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}
.time-section-heading h3 {
  margin: 0 0 2px;
  font-size: 14px;
  font-weight: 650;
  letter-spacing: 0;
}
.time-section-heading > strong {
  color: var(--log-brand);
  font-size: 13px;
}
.allocation-bar {
  display: flex;
  width: 100%;
  height: 18px;
  overflow: hidden;
  border-radius: 6px;
  background: #ececf0;
}
.allocation-segment {
  min-width: 0;
  height: 100%;
  border-right: 1px solid rgba(255, 255, 255, 0.72);
}
.allocation-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 14px;
  margin-top: 12px;
}
.allocation-legend-item {
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}
.legend-name {
  overflow: hidden;
  color: var(--log-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.allocation-legend-item strong {
  font-variant-numeric: tabular-nums;
}
.daily-chart {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.daily-chart-row {
  display: grid;
  grid-template-columns: minmax(80px, 1fr) 68px;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 3px 5px;
  border: 1px solid rgba(236, 72, 153, 0.16);
  border-radius: 6px;
  background: rgba(236, 72, 153, 0.06);
  color: var(--log-secondary);
  text-align: left;
}
.daily-chart-row strong {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.daily-chart-row strong { text-align: right; }
.daily-track {
  display: flex;
  height: 12px;
  overflow: hidden;
  border-radius: 3px;
  background: rgba(60, 60, 67, 0.06);
}
.daily-segment { height: 100%; }
.daily-date-filter {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  height: 32px;
  padding: 0 11px;
  border: 1px solid rgba(236, 72, 153, 0.18);
  border-radius: 9px;
  color: var(--log-brand);
  background: rgba(236, 72, 153, 0.07);
  font-size: 11px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  gap: 6px;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(236, 72, 153, 0.06);
  font-family: inherit;
  -webkit-tap-highlight-color: transparent;
}
.daily-date-filter:active {
  background: rgba(236, 72, 153, 0.14);
  transform: scale(0.98);
}
.modern-date-picker {
  padding: 0 14px 8px;
  background: transparent;
}
.modern-date-picker :deep(.van-picker__toolbar) {
  height: 44px;
  background: transparent;
}
.modern-date-picker :deep(.van-picker__cancel) {
  color: var(--log-secondary);
}
.modern-date-picker :deep(.van-picker__confirm) {
  color: var(--log-brand);
  font-weight: 650;
}
.modern-date-picker :deep(.van-picker-column__item) {
  color: #1d1d1f;
  font-weight: 550;
}
.timeline-section {
  padding-top: 4px;
  border-bottom: 0;
}
.timeline-heading > div { flex: 1; }
.timeline-account-dot {
  flex: 0 0 auto;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.1);
}
.account-timelines {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.account-timeline-row {
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}
.timeline-account-name {
  min-width: 0;
}
.timeline-account-name strong {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.timeline-account-selector,
.timeline-account-label {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  gap: 5px;
  color: var(--log-text);
  font-size: 11px;
  font-weight: 650;
}
.timeline-account-selector {
  padding: 2px 4px 2px 2px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  font-family: inherit;
  cursor: pointer;
}
.timeline-account-selector:active {
  background: rgba(139, 92, 246, 0.08);
}
.timeline-account-selector > span:not(.timeline-account-dot),
.timeline-account-label > span:not(.timeline-account-dot) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.timeline-account-name strong { margin-top: 2px; color: var(--log-muted); font-size: 9px; }
.timeline-visual {
  min-width: 0;
}
.timeline-scroll-viewport {
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 2px;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.timeline-scroll-viewport::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}
.timeline-scroll-content {
  width: max(100%, var(--timeline-min-width));
}
.timeline-track {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 20px;
  overflow: hidden;
  border-radius: 4px;
  background: rgba(60, 60, 67, 0.05);
}
.timeline-range {
  display: flex;
  gap: 2px;
  margin-top: 3px;
  color: var(--log-muted);
  font-size: 9px;
  font-variant-numeric: tabular-nums;
}
.timeline-range-idle {
  flex: 0 1 auto;
  min-width: 3px;
}
.timeline-range-item {
  display: flex;
  justify-content: space-between;
  gap: 2px;
  flex-basis: 0;
  flex-shrink: 1;
  min-width: 88px;
}
.timeline-range-item > span {
  white-space: nowrap;
}
.timeline-idle {
  flex: 0 1 auto;
  min-width: 3px;
  height: 8px;
  border-right: 1px solid rgba(60, 60, 67, 0.2);
  border-left: 1px solid rgba(60, 60, 67, 0.2);
  background: repeating-linear-gradient(90deg, transparent 0 2px, rgba(60, 60, 67, 0.12) 2px 3px);
}
.timeline-period {
  flex-basis: 0;
  flex-shrink: 1;
  height: 16px;
  min-width: 88px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  overflow: hidden;
  color: #ffffff;
  font-size: 9px;
  font-weight: 650;
  line-height: 16px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  scroll-snap-align: start;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28);
}
.timeline-period.live {
  background-image: repeating-linear-gradient(135deg, rgba(255,255,255,.18) 0 4px, transparent 4px 8px) !important;
}
.timeline-period.free {
  background-image: repeating-linear-gradient(135deg, rgba(255,255,255,.22) 0 5px, transparent 5px 10px);
}
.timeline-period {
  cursor: pointer;
  transition: transform 140ms ease, box-shadow 140ms ease, filter 140ms ease;
}
.timeline-period:active {
  transform: scale(0.97);
  filter: brightness(0.94);
}
.timeline-period.selected {
  box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.9), 0 0 0 2px rgba(139, 92, 246, 0.2);
}
.usage-period-details {
  padding: 2px 16px 0;
}
.period-detail-summary {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 8px 4px 16px;
}
.period-detail-dot {
  width: 11px;
  height: 11px;
  flex: 0 0 auto;
  border-radius: 50%;
  box-shadow: 0 0 0 4px rgba(139, 92, 246, 0.08);
}
.period-detail-summary > div {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 3px;
}
.period-detail-summary strong { color: var(--log-primary); font-size: 15px; }
.period-detail-summary span { color: var(--log-secondary); font-size: 12px; }
.period-detail-card {
  overflow: hidden;
  padding: 2px 14px;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 16px;
  background: rgba(118, 118, 128, 0.07);
}
.period-detail-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  min-height: 43px;
  padding: 12px 0;
  box-sizing: border-box;
  font-size: 13px;
}
.period-detail-row > span { flex: 0 0 auto; color: var(--log-secondary); }
.period-detail-row > strong { color: var(--log-primary); font-weight: 580; text-align: right; }
.period-detail-divider { height: 1px; margin-left: 0; background: rgba(60, 60, 67, 0.1); }
.period-detail-note {
  margin: 12px 4px 0;
  color: var(--log-muted);
  font-size: 11px;
  line-height: 1.55;
}
.period-detail-meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin: 14px 4px 0;
  color: var(--log-muted);
  font-size: 10px;
}
.period-detail-meta span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .timeline-period { transition: none; }
}
.timeline-scroll-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  margin: 4px 0 0 auto;
  padding: 2px 8px;
  border-radius: 999px;
  color: var(--log-secondary);
  background: rgba(139, 92, 246, 0.07);
  font-size: 9px;
  line-height: 1.5;
  gap: 5px;
  user-select: none;
}
.time-empty {
  padding: 20px 0 22px;
  color: var(--log-muted);
  font-size: 12px;
  text-align: center;
}

/* 类型标签 */
.type-tag {
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 999px;
  font-weight: 600;
  white-space: nowrap;
  margin-left: auto;
  border: 1px solid rgba(255, 255, 255, 0.58);
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 8px 0;
  border-radius: 18px;
  background: var(--log-card);
  border: 1px solid rgba(255, 255, 255, 0.58);
}
.empty-content :deep(.van-empty__image) {
  width: 100px;
  height: 100px;
}
.empty-content :deep(.van-empty__description) {
  font-size: 14px;
  color: var(--log-muted);
  margin-top: 12px;
}
:deep(.van-dropdown-menu__bar) {
  box-shadow: none;
}
.bottom-padding {
  height: 20px;
  flex-shrink: 0;
}

/* 加载指示器 */
.loading-indicator {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 1000;
}

/* 分页 */
.pagination-container {
  margin: 8px 14px calc(12px + env(safe-area-inset-bottom));
  background: var(--log-glass);
  backdrop-filter: blur(20px) saturate(1.28);
  -webkit-backdrop-filter: blur(20px) saturate(1.28);
  border: 1px solid var(--log-border);
  border-radius: 18px;
  padding: 8px;
  box-shadow: var(--log-shadow);
  flex-shrink: 0;
}
.custom-pagination-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.pagination-btn {
  min-height: 36px;
  padding: 6px 13px;
  border: 1px solid rgba(236, 72, 153, 0.14);
  background-color: rgba(255, 255, 255, 0.72);
  color: var(--log-brand);
  border-radius: 999px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  min-width: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  -webkit-tap-highlight-color: transparent;
}
.pagination-btn:hover:not(:disabled) {
  background-color: rgba(255, 255, 255, 0.9);
  border-color: rgba(236, 72, 153, 0.28);
}
.pagination-btn:disabled {
  color: #c9c9ce;
  background-color: rgba(255, 255, 255, 0.42);
  border-color: rgba(255, 255, 255, 0.42);
}
.page-input-container {
  display: flex;
  align-items: center;
  gap: 6px;
}
.current-page-info {
  font-size: 13px;
  color: var(--log-secondary);
}
.page-input {
  width: 48px;
  min-height: 32px;
  padding: 4px 5px;
  border: 1px solid rgba(236, 72, 153, 0.12);
  border-radius: 10px;
  text-align: center;
  font-size: 13px;
  color: var(--log-text);
  background: rgba(255, 255, 255, 0.74);
}
.page-input:focus {
  outline: none;
  border-color: var(--log-brand);
  box-shadow: 0 0 0 3px rgba(236, 72, 153, 0.12);
}

/* 移动端适配 */
@media (max-width: 600px) {
  .account-timeline-row {
    grid-template-columns: minmax(0, 1fr);
    align-items: stretch;
    gap: 6px;
  }
  .timeline-account-name {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 0 2px;
  }
  .timeline-account-name strong {
    display: inline;
  }
  .timeline-account-name strong {
    flex: 0 0 auto;
    margin-top: 0;
  }
  .timeline-scroll-hint {
    margin-right: auto;
  }
}

@media (max-width: 375px) {
  .top-nav { padding: 8px 12px; }
  .page-title { font-size: 16px; }
  .controls-panel { margin: 10px 12px 7px; padding: 9px; }
  .tab-btn { font-size: 12px; padding: 0 6px; }
  .run-filter-area { padding: 6px; }
  .log-list-container,
  .time-log-list-container,
  .config-log-list-container { padding: 5px 12px; }
  .log-item { padding: 11px 12px 12px; }
  .log-content { font-size: 13px; }
  .pagination-btn { padding: 5px 9px; font-size: 12px; min-width: 54px; }
  .page-input { width: 42px; }
  .current-page-info { font-size: 12px; }
}
</style>

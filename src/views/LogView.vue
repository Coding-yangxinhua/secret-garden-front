<template>
  <div class="log-page-container">
    <!-- 顶部导航栏 -->
    <div class="top-nav">
      <div class="nav-back" @click="goBack">
        <app-icon name="arrow-left" size="20" />
        <span>返回</span>
      </div>
      <h2 class="page-title">{{ logTitle }}</h2>
      <div class="nav-placeholder"></div>
    </div>

    <section class="controls-panel">
      <!-- Tab 切换区域 -->
      <div class="tab-area">
        <div class="tab-switch">
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'run' }"
            @click="switchTab('run')"
          >
            <app-icon name="records-o" size="15" />
            <span>运行日志</span>
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'time' }"
            @click="switchTab('time')"
          >
            <app-icon name="clock-o" size="15" />
            <span>时长日志</span>
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'config' }"
            @click="switchTab('config')"
          >
            <app-icon name="edit" size="15" />
            <span>配置记录</span>
          </button>
        </div>
      </div>

      <!-- 运行日志搜索，仅在运行日志下显示 -->
      <div v-if="activeTab === 'run'" class="search-section">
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

      <!-- 运行日志筛选 -->
      <div v-if="activeTab === 'run'" class="run-filter-area">
        <button
          type="button"
          class="run-filter-trigger run-account-trigger"
          :disabled="runAccountOptions.length <= 1"
          @click="openRunAccountPicker"
        >
          <app-icon name="contact-o" size="15" />
          <span>{{ selectedRunAccountName }}</span>
          <app-icon v-if="runAccountOptions.length > 1" name="arrow-down" size="11" />
        </button>
        <div class="date-popover-wrap">
          <button
            class="run-filter-trigger date-trigger"
            type="button"
            @click.stop="toggleDatePopover"
          >
            <app-icon name="calendar-o" size="15" />
            <span>{{ selectedDateLabel }}</span>
            <app-icon name="arrow-down" size="13" class="date-trigger-icon" />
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
                <app-icon v-if="option.value === selectedDate" name="success" size="14" />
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
        <div
          v-if="logQueryError"
          class="empty-state log-error-state"
          role="status"
          aria-live="polite"
        >
          <div class="log-error-content">
            <span class="log-error-icon" aria-hidden="true">
              <app-icon name="warning-o" size="17" />
            </span>
            <div class="log-error-copy">
              <strong>日志暂时无法加载</strong>
              <span>请检查网络后重试</span>
            </div>
            <button type="button" class="retry-log-button" @click="fetchLogs">重试</button>
          </div>
        </div>
        <div v-else-if="logs.length === 0 && !loading" class="empty-state">
          <van-empty
            :image="keyword ? 'search' : 'search'"
            :description="keyword ? '未找到相关日志' : '暂无日志记录'"
            class="empty-content"
          />
        </div>
        <div v-else class="log-list">
          <div v-for="(log, index) in logs" :key="index" class="log-item run-log-item">
            <div class="log-date">
              <app-icon name="clock-o" size="14" />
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
          <section class="time-assets-section">
            <div class="time-balance-summary">
              <span class="time-balance-label">当前剩余</span>
              <strong class="time-balance-value">{{
                formatDuration(totalAvailableSeconds)
              }}</strong>
              <div class="time-balance-breakdown">
                <span
                  >未分配
                  <strong>{{ formatDuration(timeDashboard.unallocatedSeconds) }}</strong></span
                >
                <span class="balance-divider" aria-hidden="true"></span>
                <span
                  >已分配
                  <strong>{{ formatDuration(timeDashboard.accountRemainingSeconds) }}</strong></span
                >
              </div>
              <div class="allocation-detail-card">
                <div class="allocation-heading">
                  <div>
                    <h3>账号分配</h3>
                    <p>时长已分配给的游戏账号</p>
                  </div>
                  <strong>{{ formatDuration(timeDashboard.accountRemainingSeconds) }}</strong>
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
                  <div
                    v-for="segment in allocationSegments"
                    :key="`legend-${segment.key}`"
                    class="allocation-legend-item"
                  >
                    <span class="legend-dot" :style="{ background: segment.color }"></span>
                    <span class="legend-name">{{ segment.name }}</span>
                    <strong>{{ formatDuration(segment.seconds) }}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div class="tracked-grants compact-section-card">
              <div class="time-section-heading grant-heading">
                <div>
                  <h3>可追溯获得</h3>
                  <p>已记录来源的非回收时长</p>
                </div>
                <strong>{{ formatDuration(timeDashboard.trackedGrantSeconds) }}</strong>
              </div>
              <div v-if="grantDisplaySegments.length" class="grant-bar" aria-label="可追溯获得时长">
                <button
                  v-for="segment in grantDisplaySegments"
                  :key="segment.key"
                  type="button"
                  class="grant-segment"
                  :class="{ compressed: segment.compressed }"
                  :style="segment.style"
                  :aria-label="grantSegmentLabel(segment)"
                  @click="openGrantDetails(segment)"
                >
                  <span v-if="segment.compressed">已用完 {{ segment.items.length }} 笔</span>
                </button>
              </div>
              <div v-else class="grant-empty">暂无可追溯记录</div>
            </div>
          </section>

          <section class="time-usage-section">
            <div class="time-section-heading usage-heading">
              <div>
                <h3>使用情况</h3>
                <p>{{ usageSummaryLabel }}</p>
              </div>
              <div class="usage-filters">
                <button
                  type="button"
                  class="usage-account-filter"
                  :disabled="timelineAccountOptions.length <= 1"
                  @click="openTimelineAccountPicker"
                >
                  <span
                    class="timeline-account-dot"
                    :style="{ background: accountColor(selectedTimelineUserId) }"
                  ></span>
                  <span>{{ selectedTimelineAccountName }}</span>
                  <app-icon v-if="timelineAccountOptions.length > 1" name="arrow-down" size="10" />
                </button>
                <button type="button" class="daily-date-filter" @click="openUsageDatePicker">
                  <app-icon name="calendar-o" size="15" />
                  <span>{{ usageDate }}</span>
                </button>
              </div>
            </div>
            <div class="usage-day-total">
              <span>{{ usageDayLabel }}</span>
              <strong>{{ formatDuration(selectedDayRuntimeSeconds) }}</strong>
            </div>
            <div v-if="timelineAccounts.length" class="account-timelines">
              <div
                v-for="account in timelineAccounts"
                :key="account.userId"
                class="account-timeline-row"
              >
                <div class="timeline-account-name">
                  <span class="timeline-account-label">
                    <span
                      class="timeline-account-dot"
                      :style="{ background: accountColor(account.userId) }"
                    ></span>
                    <span>{{ account.accountName }}</span>
                  </span>
                  <div class="timeline-account-time">
                    <span>剩余 {{ formatAccountRemainingValue(account) }}</span>
                    <strong v-if="timelineAccountOptions.length > 1"
                      >运行 {{ formatDuration(account.dayConsumedSeconds) }}</strong
                    >
                  </div>
                </div>
                <div class="timeline-visual" :class="{ scrollable: account.timelineScrollable }">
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
                            :class="{
                              live: item.period.open,
                              free: item.period.usageMode === 'FREE',
                              selected: selectedUsagePeriod?.id === item.period.id,
                            }"
                            :style="timelinePeriodStyle(item.period, account.userId)"
                            :title="timelinePeriodTitle(item.period)"
                            :aria-label="timelinePeriodTitle(item.period)"
                            @click="openUsagePeriodDetails(account, item.period)"
                          >
                            {{
                              item.period.usageMode === 'FREE'
                                ? `免费 ${formatTimelineDuration(item.period.runtimeSeconds)}`
                                : formatTimelineDuration(item.period.billedSeconds)
                            }}
                          </button>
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
                            <span>{{
                              item.period.open ? '当前' : formatClock(item.period.endedAt)
                            }}</span>
                          </span>
                        </template>
                      </div>
                    </div>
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
          <div class="quiet-empty-content">
            <span class="quiet-empty-icon" aria-hidden="true">
              <app-icon name="records-o" size="22" />
            </span>
            <p>{{ keyword ? '未找到相关配置记录' : '暂无配置修改记录' }}</p>
          </div>
        </div>
        <div v-else class="log-list">
          <div v-for="(item, index) in logs" :key="item.id" class="log-item config-log-item">
            <div class="config-log-header">
              <div class="log-date">
                <app-icon name="clock-o" size="14" />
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
                  <app-icon
                    name="arrow-down"
                    size="13"
                    :class="{ expanded: isConfigExpanded(item, index) }"
                  />
                </button>
              </div>
            </div>
            <div v-if="isNonSelfConfigActor(item)" class="config-actor">
              {{ formatActor(item) }}
            </div>
            <div class="config-record-summary">
              <span class="config-summary-module">{{ configRecordSummary(item).module }}</span>
              <span class="config-summary-text">{{ configRecordSummary(item).text }}</span>
            </div>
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
        color="var(--theme-action-text)"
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

    <AccountSelectSheet
      v-model="showRunAccountPicker"
      :current-value="selectedRunUserId"
      :accounts="runAccounts"
      @update:current-value="selectRunAccount"
    />

    <AccountSelectSheet
      v-model="showTimelineAccountPicker"
      :current-value="selectedTimelineUserId"
      :accounts="timelineAccountOptions"
      @update:current-value="selectedTimelineUserId = $event"
    />

    <ModernSheet
      v-model="showUsagePeriodDetails"
      title="使用时段详情"
      @closed="selectedUsagePeriod = null"
    >
      <div v-if="selectedUsagePeriod" class="usage-period-details">
        <div class="period-detail-summary">
          <span
            class="period-detail-dot"
            :style="{ background: accountColor(selectedUsagePeriod.userId) }"
          ></span>
          <div>
            <strong>{{ selectedUsagePeriod.accountName }}</strong>
            <span
            >{{ usageModeLabel(selectedUsagePeriod) }} · 运行
              {{ formatTimelineDuration(selectedUsagePeriod.runtimeSeconds) }}</span
            >
          </div>
        </div>
        <div class="period-detail-metrics">
          <div>
            <span>运行时长</span>
            <strong>{{ formatTimelineDuration(selectedUsagePeriod.runtimeSeconds) }}</strong>
          </div>
          <div>
            <span>实际计费</span>
            <strong :class="{ free: selectedUsagePeriod.usageMode === 'FREE' }">{{
              formatTimelineDuration(selectedUsagePeriod.billedSeconds)
            }}</strong>
          </div>
        </div>
        <section class="period-event-section" aria-label="运行过程">
          <div class="period-event-heading">
            <h3>运行过程</h3>
            <span>{{ selectedUsagePeriod.actualEndedAt ? '已结束' : '正在运行' }}</span>
          </div>
          <div class="period-event-timeline">
            <article class="period-event">
              <div class="period-event-topline">
                <strong>开始运行</strong>
                <time>{{ formatPeriodDateTime(selectedUsagePeriod.actualStartedAt) }}</time>
              </div>
              <p>{{ usageReasonLabel(selectedUsagePeriod.startReason, 'start') }}</p>
            </article>
            <article class="period-event end" :class="{ live: !selectedUsagePeriod.actualEndedAt }">
              <div class="period-event-topline">
                <strong>{{ selectedUsagePeriod.actualEndedAt ? '结束运行' : '仍在运行' }}</strong>
                <time>{{
                  selectedUsagePeriod.actualEndedAt
                    ? formatPeriodDateTime(selectedUsagePeriod.actualEndedAt)
                    : '当前'
                }}</time>
              </div>
              <p>{{
                selectedUsagePeriod.actualEndedAt
                  ? usageReasonLabel(selectedUsagePeriod.endReason, 'end')
                  : '当前运行仍在持续计时'
              }}</p>
            </article>
          </div>
        </section>
        <div
          v-if="selectedUsagePeriod.clippedAtDayStart || selectedUsagePeriod.clippedAtDayEnd || selectedUsagePeriod.nodeName"
          class="period-detail-context"
        >
          <p v-if="selectedUsagePeriod.clippedAtDayStart || selectedUsagePeriod.clippedAtDayEnd">
            时间轴仅展示所选日期内的部分。
          </p>
          <span v-if="selectedUsagePeriod.nodeName">运行节点 · {{ selectedUsagePeriod.nodeName }}</span>
        </div>
        <div class="modern-sheet-safe-bottom"></div>
      </div>
    </ModernSheet>

    <ModernSheet
      v-model="showGrantDetails"
      :title="selectedGrantSegment?.compressed ? '已用完时长' : '获得详情'"
      @closed="selectedGrantSegment = null"
    >
      <div v-if="selectedGrantSegment" class="grant-details" data-sheet-scroll>
        <template v-if="selectedGrantSegment.compressed">
          <div class="grant-detail-summary">
            <span>已用完 {{ selectedGrantSegment.items.length }} 笔</span>
            <strong>{{ formatDuration(selectedGrantSegment.initialSeconds) }}</strong>
          </div>
          <div class="used-grant-list">
            <div
              v-for="grant in selectedGrantSegment.items"
              :key="grant.id"
              class="used-grant-item"
            >
              <div>
                <span class="grant-source-type">{{ grantSourceTypeLabel(grant) }}</span>
                <strong>{{ grant.sourceDesc || '无补充备注' }}</strong>
                <span>{{ formatGrantDate(grant.acquiredAt) }}</span>
              </div>
              <strong>{{ formatDuration(grant.initialSeconds) }}</strong>
            </div>
          </div>
        </template>
        <template v-else>
          <div class="grant-timeline-hero">
            <span class="grant-source-type">{{ grantSourceTypeLabel(selectedGrantSegment) }}</span>
            <strong>{{ formatDuration(selectedGrantSegment.initialSeconds) }}</strong>
            <p>{{ grantStatusLabel(selectedGrantSegment) }}</p>
            <div class="grant-usage-track" aria-label="时长使用进度">
              <span :style="{ width: `${Math.min(100, Math.max(0, (1 - selectedGrantSegment.projectedRemainingSeconds / Math.max(1, selectedGrantSegment.initialSeconds)) * 100))}%` }"></span>
            </div>
            <div class="grant-usage-caption">
              <span>已使用 {{ formatDuration(Math.max(0, selectedGrantSegment.initialSeconds - selectedGrantSegment.projectedRemainingSeconds)) }}</span>
              <span>剩余 {{ formatDuration(Math.max(0, selectedGrantSegment.projectedRemainingSeconds)) }}</span>
            </div>
          </div>
          <section class="grant-event-section" aria-label="获得记录">
            <div class="period-event-heading"><h3>获得记录</h3></div>
            <div class="period-event-timeline grant-event-timeline">
              <article class="period-event">
                <div class="period-event-topline">
                  <strong>时长已到账</strong>
                  <time>{{ formatGrantDate(selectedGrantSegment.acquiredAt, true) }}</time>
                </div>
                <p>{{ selectedGrantSegment.sourceDesc || '系统已将该时长加入账户时长池' }}</p>
              </article>
              <article v-if="grantSourceReference(selectedGrantSegment)" class="period-event end">
                <div class="period-event-topline">
                  <strong>{{ grantSourceReference(selectedGrantSegment).label }}</strong>
                  <time>来源凭证</time>
                </div>
                <p class="grant-reference">{{ grantSourceReference(selectedGrantSegment).value }}</p>
              </article>
            </div>
          </section>
          <div class="grant-detail-context">
            <span>有效期 · {{ formatGrantValidUntil(selectedGrantSegment.validUntil) }}</span>
          </div>
        </template>
        <p class="grant-projection-note">使用状态按时长先进先出的顺序展示。</p>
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
import AccountSelectSheet from '@/components/AccountSelectSheet.vue'
import ConfigChangeDetails from '@/components/ConfigChangeDetails.vue'
import {
  configChangeLabel,
  configChangeModule,
  configChangeSummary,
} from '@/utils/configAuditDisplay'

const router = useRouter()
const route = useRoute()

// ---------- 共享分页与列表 ----------
const selectedDate = ref('')
const currentPage = ref(1)
const totalItems = ref(0)
const logs = ref([])
const logQueryError = ref(false)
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
const manageAccess = computed(() => route.query.manageAccess === 'true')
const selectedRunUserId = ref(String(route.query.accountId || ''))
const showRunAccountPicker = ref(false)
const selectedTimelineUserId = ref('')
const showTimelineAccountPicker = ref(false)
const timelineViewport = ref(null)
const selectedUsagePeriod = ref(null)
const showUsagePeriodDetails = ref(false)
const selectedGrantSegment = ref(null)
const showGrantDetails = ref(false)
const configLoading = ref(false)
const showDatePopover = ref(false)
const expandedConfigLogs = ref(new Set())

const userId = computed(() => selectedRunUserId.value)
const temporaryAccountHeaders = () => selectedRunUserId.value
  ? { 'X-Game-User-Id': String(selectedRunUserId.value) }
  : {}
const logTitle = computed(() =>
  manageAccess.value && route.query.accountName
    ? `${route.query.accountName} · 日志记录`
    : '日志记录',
)

const totalPages = computed(() => Math.ceil(totalItems.value / currentPageSize.value))
const selectedDateLabel = computed(
  () => dateOptions.value.find((option) => option.value === selectedDate.value)?.text || '选择日期',
)
const runAccountOptions = computed(() =>
  runAccounts.value.map((account) => ({
    text: account.accountName,
    value: account.userId,
  })),
)
const selectedRunAccountName = computed(
  () =>
    runAccounts.value.find((account) => account.userId === selectedRunUserId.value)?.accountName ||
    route.query.accountName ||
    '当前账号',
)
const configGameId = computed(
  () =>
    route.query.gameId ||
    runAccounts.value.find((account) => account.userId === String(userId.value))?.gameId ||
    '',
)

// ---------- Tab 切换（重置页码并重新计算页大小） ----------
const switchTab = (tab) => {
  activeTab.value = tab
  showDatePopover.value = false
  currentPage.value = 1
  currentPageSize.value = calculateDynamicPageSize()
  logs.value = []
  logQueryError.value = false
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
  logQueryError.value = false
  try {
    const response = await request({
      method: 'GET',
      url: '/log/list',
      headers: temporaryAccountHeaders(),
      params: {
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
      logQueryError.value = true
    }
  } catch {
    logQueryError.value = true
  } finally {
    loading.value = false
  }
}

const fetchRunAccounts = async () => {
  try {
    const response = await request({
      url: '/user/bindAccounts',
      method: 'GET',
      headers: manageAccess.value && route.query.accountId
        ? { 'X-Game-User-Id': String(route.query.accountId) }
        : {},
    })
    if (response.code !== 200) return
    runAccounts.value = (response.data || []).map((account) => ({
      userId: String(account.id ?? account.userId),
      accountName: account.nickName || account.userName || `账号 ${account.id ?? account.userId}`,
      gameId: account.gameId,
    }))
    const accountIds = runAccounts.value.map((account) => account.userId)
    if (!accountIds.includes(selectedRunUserId.value)) {
      selectedRunUserId.value = ''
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
      selectedTimelineUserId.value = accountIds.includes(preferredId)
        ? preferredId
        : accountIds[0] || ''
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

const ACCOUNT_COLORS = [
  '#ec4899',
  '#3b82f6',
  '#22a06b',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#64748b',
]
const asNumber = (value) => (value === null || value === undefined ? null : Number(value))
const normalizeTimeDashboard = (data) => ({
  ...data,
  serverNow: asNumber(data.serverNow),
  unallocatedSeconds: asNumber(data.unallocatedSeconds) || 0,
  accountRemainingSeconds: asNumber(data.accountRemainingSeconds) || 0,
  trackedGrantSeconds: asNumber(data.trackedGrantSeconds) || 0,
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
      Object.entries(day.accountSeconds || {}).map(([userId, seconds]) => [
        String(userId),
        asNumber(seconds) || 0,
      ]),
    ),
    accountRuntimeSeconds: Object.fromEntries(
      Object.entries(day.accountRuntimeSeconds || {}).map(([userId, seconds]) => [
        String(userId),
        asNumber(seconds) || 0,
      ]),
    ),
    accountFreeSeconds: Object.fromEntries(
      Object.entries(day.accountFreeSeconds || {}).map(([userId, seconds]) => [
        String(userId),
        asNumber(seconds) || 0,
      ]),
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
  grants: (data.grants || []).map((grant) => ({
    ...grant,
    id: String(grant.id),
    changeType: grant.changeType || '',
    sourceKey: grant.sourceKey || '',
    initialSeconds: asNumber(grant.initialSeconds) || 0,
    projectedRemainingSeconds: asNumber(grant.projectedRemainingSeconds) || 0,
    acquiredAt: asNumber(grant.acquiredAt) || 0,
    validUntil: asNumber(grant.validUntil) || 0,
  })),
})
const accountColor = (userId) => {
  const hash = [...String(userId)].reduce(
    (value, char) => (value * 31 + char.charCodeAt(0)) >>> 0,
    0,
  )
  return ACCOUNT_COLORS[hash % ACCOUNT_COLORS.length]
}
const maxUsageDate = computed(() => formatDateForApi(new Date()))
const minUsageDate = new Date(2020, 0, 1)
const maxUsageDateObject = computed(() => new Date())
const selectedUsageDay = computed(() =>
  (timeDashboard.value?.daily || []).find((day) => day.date === usageDate.value),
)
const selectedDayRuntimeSeconds = computed(() => selectedUsageDay.value?.runtimeSeconds || 0)
const usageDayLabel = computed(() =>
  usageDate.value === maxUsageDate.value ? '今日运行' : '当日运行',
)
const usageSummaryLabel = computed(() =>
  usageDate.value === maxUsageDate.value ? '今日运行记录' : `${usageDate.value} 运行记录`,
)
const timelineAccountOptions = computed(() =>
  (timeDashboard.value?.accounts || []).map((account) => ({
    text: account.accountName,
    value: account.userId,
  })),
)
const selectedTimelineAccountName = computed(
  () =>
    timelineAccountOptions.value.find((account) => account.value === selectedTimelineUserId.value)
      ?.text || '选择账号',
)
const totalAvailableSeconds = computed(
  () =>
    (timeDashboard.value?.unallocatedSeconds || 0) +
    (timeDashboard.value?.accountRemainingSeconds || 0),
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
        seconds: account.unlimited ? null : account.remainingSeconds || 0,
        color: accountColor(account.userId),
        unlimited: account.unlimited,
      })),
  ]
  return segments.map((segment) => ({
    ...segment,
    style: { width: `${((segment.seconds || 0) / total) * 100}%`, background: segment.color },
  }))
})
const allocationBarSegments = computed(() =>
  allocationSegments.value.filter((segment) => !segment.unlimited),
)
const GRANT_COLORS = ['#4f7cac', '#4d908e', '#7a6fa8', '#c4775b', '#6f8f72']
const grantDisplaySegments = computed(() => {
  const grants = timeDashboard.value?.grants || []
  const used = grants.filter((grant) => grant.projectedRemainingSeconds <= 0)
  const active = grants.filter((grant) => grant.projectedRemainingSeconds > 0)
  const segments = []
  if (used.length) {
    segments.push({
      key: 'used-grants',
      compressed: true,
      items: used,
      initialSeconds: used.reduce((sum, grant) => sum + grant.initialSeconds, 0),
      style: { flex: active.length ? '0 0 min(28%, 112px)' : '1 1 100%' },
    })
  }
  active.forEach((grant, index) => {
    const usedPercent =
      grant.initialSeconds > 0
        ? ((grant.initialSeconds - grant.projectedRemainingSeconds) / grant.initialSeconds) * 100
        : 0
    const color = GRANT_COLORS[index % GRANT_COLORS.length]
    segments.push({
      ...grant,
      key: `grant-${grant.id}`,
      compressed: false,
      items: [grant],
      style: {
        flex: `${Math.max(1, grant.initialSeconds)} 1 24px`,
        '--grant-fill': `linear-gradient(90deg, #c9c9ce 0 ${usedPercent}%, ${color} ${usedPercent}% 100%)`,
      },
    })
  })
  return segments
})
const grantSegmentLabel = (segment) =>
  segment.compressed
    ? `已用完 ${segment.items.length} 笔，共 ${formatDuration(segment.initialSeconds)}`
    : `${grantSourceTypeLabel(segment)}，${segment.sourceDesc || '无补充备注'}，获得 ${formatDuration(segment.initialSeconds)}，${grantStatusLabel(segment)}`
const GRANT_TYPE_LABELS = {
  COMPENSATE: '系统补偿',
  GIFT: '系统赠送',
  EXCHANGE: '卡密兑换',
  INVITE_REWARD: '邀请奖励',
  SYSTEM_ADD: '系统增加',
}
const grantSourceTypeLabel = (grant) => {
  const key = grant?.sourceKey || ''
  if (key.startsWith('CARD_CODE:')) return '卡密兑换'
  if (key.startsWith('INVITE_CLAIM:')) return '邀请活动'
  if (key.startsWith('EXTRA_REWARD:')) return '开卡活动'
  if (key.startsWith('GROUP_BIND:')) return '绑定活动'
  if (key.startsWith('EXCHANGE_CODE_PROVIDE:')) return '兑换码分享奖励'
  if (key.startsWith('FEEDBACK:')) return '问题补偿'
  return GRANT_TYPE_LABELS[grant?.changeType] || '系统发放'
}
const grantSourceReference = (grant) => {
  const key = grant?.sourceKey || ''
  if (key.startsWith('CARD_CODE:'))
    return { label: '兑换码', value: key.slice('CARD_CODE:'.length) }
  return null
}
const grantStatusLabel = (grant) => {
  if (grant.projectedRemainingSeconds <= 0) return '已用完'
  if (grant.projectedRemainingSeconds < grant.initialSeconds) {
    return `剩余 ${formatDuration(grant.projectedRemainingSeconds)}`
  }
  return '尚未使用'
}
const openGrantDetails = (segment) => {
  selectedGrantSegment.value = segment
  showGrantDetails.value = true
}
const formatGrantDate = (timestamp, withTime = false) => {
  if (!timestamp) return '--'
  return new Date(timestamp).toLocaleString(
    'zh-CN',
    withTime
      ? {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }
      : { year: 'numeric', month: '2-digit', day: '2-digit' },
  )
}
const formatGrantValidUntil = (timestamp) => {
  if (!timestamp || timestamp >= 4_000_000_000_000) return '长期有效'
  return formatGrantDate(timestamp, true)
}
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
        dayConsumedSeconds: accountPeriods.reduce(
          (sum, period) => sum + (period.runtimeSeconds || 0),
          0,
        ),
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
const formatAccountRemainingValue = (account) =>
  account?.unlimited ? '永久' : formatDuration(account?.remainingSeconds || 0)
const compressedIdleWidth = (seconds) =>
  Math.min(14, Math.max(4, 4 + Math.log10(Math.max(1, seconds / 60)) * 3))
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
const timelineMinWidth = (items) =>
  Math.ceil(
    items.reduce(
      (width, item) => width + (item.type === 'period' ? TIMELINE_PERIOD_MIN_WIDTH : item.width),
      Math.max(0, items.length - 1) * 2,
    ),
  )
const timelinePeriodStyle = (period, userId) => {
  return {
    flexGrow: Math.max(1, period.runtimeSeconds || 0),
    background: period.usageMode === 'FREE' ? '#70a99a' : accountColor(userId),
  }
}
const formatClock = (timestamp) => {
  if (!Number.isFinite(timestamp)) return '--:--'
  return new Date(timestamp).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
const timelinePeriodTitle = (period) => {
  const end = period.open ? '当前' : formatTime(period.endedAt)
  return `${formatTime(period.startedAt)} - ${end}，${usageModeLabel(period)}，运行 ${formatTimelineDuration(period.runtimeSeconds)}，计费 ${formatTimelineDuration(period.billedSeconds)}`
}
const usageModeLabel = (period) => (period?.usageMode === 'FREE' ? '免费运行' : '计费运行')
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
  WORKER_UPDATE: 'Worker 更新中',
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
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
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
      headers: temporaryAccountHeaders(),
      params: {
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
const clearTemporaryAccount = () => {
  selectedRunUserId.value = ''
  selectedTimelineUserId.value = ''
}
const goBack = () => {
  clearTemporaryAccount()
  router.back()
}

const onSearch = async () => {
  if (isSearching.value) return
  currentPage.value = 1
  isSearching.value = true
  try {
    await fetchActiveTab()
  } finally {
    isSearching.value = false
  }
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
const isNonSelfConfigActor = (item) => item?.actorType === 'MANAGE' || item?.actorType === 'IP_AUTH'

const configRecordSummary = (item) => {
  const changes = Array.isArray(item?.changes) ? item.changes : []
  if (!changes.length) return { module: '配置设置', text: '配置内容已调整' }

  const modules = [...new Set(changes.map((change) =>
    configChangeModule(change, { gameId: configGameId.value }),
  ))]
  const visible = changes.slice(0, 2).map((change) => {
    const label = configChangeLabel(change, { gameId: configGameId.value })
    const summary = String(configChangeSummary(change, { gameId: configGameId.value }) || '')
      .split('\n')[0]
      .trim()
    return summary ? `${label}：${summary}` : label
  })
  const remaining = changes.length - visible.length
  return {
    module: modules.length === 1 ? modules[0] : `${modules[0]}等 ${modules.length} 个模块`,
    text: `${visible.join('；')}${remaining > 0 ? `；还有 ${remaining} 项` : ''}`,
  }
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
  clearTemporaryAccount()
  window.removeEventListener('resize', handleResize)
  document.removeEventListener('click', closeDatePopoverIfClickedOutside)
})
</script>

<style scoped>
/* 整体容器 */
.log-page-container {
  --log-brand: var(--theme-action-text);
  --log-coral: var(--theme-primary);
  --log-primary: #1c1c1e;
  --log-text: #2c2c2e;
  --log-secondary: #68686d;
  --log-muted: #929297;
  --log-border: rgba(60, 60, 67, 0.08);
  --log-separator: rgba(60, 60, 67, 0.08);
  --log-glass: rgba(255, 255, 255, 0.76);
  --log-card: rgba(255, 255, 255, 0.82);
  --log-shadow: 0 4px 18px rgba(44, 44, 46, 0.045);
  min-height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--theme-page-bg);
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
  min-height: 54px;
  padding: 7px 14px;
  background: var(--theme-header-bg);
  backdrop-filter: blur(18px) saturate(1.18);
  -webkit-backdrop-filter: blur(18px) saturate(1.18);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 8px 22px rgba(44, 44, 46, 0.025);
  flex-shrink: 0;
}
.nav-back {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 4px;
  min-width: 64px;
  min-height: 44px;
  color: var(--log-brand);
  font-size: 14px;
  font-weight: 550;
  cursor: pointer;
  padding: 6px 4px;
  border-radius: 8px;
  background: transparent;
  -webkit-tap-highlight-color: transparent;
}
.nav-back:active {
  background: rgba(118, 118, 128, 0.08);
}
.page-title {
  margin: 0;
  font-size: 17px;
  font-weight: 650;
  color: var(--log-text);
  letter-spacing: 0;
}
.nav-placeholder {
  width: 64px;
}

.controls-panel {
  margin: 8px 14px 9px;
  padding: 0;
  flex-shrink: 0;
  overflow: visible;
  position: relative;
  z-index: 300;
}

/* 搜索栏 */
.search-section {
  padding: 9px 0 0;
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
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(60, 60, 67, 0.055);
  border-radius: 999px;
  box-shadow:
    0 1px 3px rgba(44, 44, 46, 0.035),
    inset 0 1px 0 rgba(255, 255, 255, 0.72);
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
  padding: 0;
}
.tab-switch {
  display: flex;
  min-height: 40px;
  padding: 3px;
  gap: 2px;
  border-radius: 10px;
  background: rgba(118, 118, 128, 0.075);
}
.tab-btn {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  text-align: center;
  min-height: 34px;
  padding: 0 8px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--log-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    color 180ms ease,
    background-color 180ms ease,
    box-shadow 180ms cubic-bezier(0.23, 1, 0.32, 1),
    transform 140ms cubic-bezier(0.23, 1, 0.32, 1);
  -webkit-tap-highlight-color: transparent;
}
.tab-btn.active {
  color: var(--log-brand);
  background: rgba(255, 255, 255, 0.9);
  box-shadow:
    0 1px 3px rgba(44, 44, 46, 0.09),
    inset 0 1px 0 rgba(255, 255, 255, 0.82);
}
.tab-btn:active {
  transform: scale(0.98);
}

/* 运行日志筛选 */
.run-filter-area {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 38px;
  margin-top: 9px;
  padding: 0;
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
  min-height: 38px;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.68);
  border: 1px solid rgba(60, 60, 67, 0.055);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(44, 44, 46, 0.025);
  color: var(--log-text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 160ms ease,
    transform 140ms cubic-bezier(0.23, 1, 0.32, 1);
}
.run-filter-trigger > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.run-filter-trigger:active {
  background: rgba(255, 255, 255, 0.9);
  transform: scale(0.98);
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
  border-radius: 12px;
  overflow: hidden;
  background: rgba(250, 250, 251, 0.94);
  border: 1px solid rgba(60, 60, 67, 0.08);
  box-shadow:
    0 18px 40px rgba(44, 44, 46, 0.14),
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
  background: rgba(var(--theme-primary-rgb), 0.08);
  color: var(--log-brand);
  font-weight: 600;
}
.date-option:active {
  background: rgba(var(--theme-primary-rgb), 0.11);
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
  padding: 5px 14px;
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
  border-radius: 8px;
  padding: 12px 14px 14px;
  box-shadow: var(--log-shadow);
  border: 1px solid rgba(60, 60, 67, 0.045);
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
  overflow: hidden;
}
.run-log-item::before {
  content: none;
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
  content: none;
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
  background: rgba(var(--theme-primary-rgb), 0.08);
  transform: scale(0.97);
}
.config-actor {
  margin-top: 5px;
  color: var(--log-secondary);
  font-size: 10px;
  font-weight: 550;
}
.config-record-summary {
  display: flex;
  align-items: baseline;
  min-width: 0;
  gap: 7px;
  margin-top: 7px;
  color: var(--log-muted);
  font-size: 11px;
  line-height: 1.45;
}
.config-summary-module {
  flex: 0 0 auto;
  max-width: 38%;
  overflow: hidden;
  padding: 3px 6px;
  border-radius: 5px;
  background: rgba(232, 91, 131, 0.09);
  color: var(--log-brand);
  font-size: 10px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.config-summary-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
.run-log-item .log-date {
  padding-bottom: 2px;
}
.log-time {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.log-content {
  padding: 0 2px;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  color: #2f2a2d;
  line-height: 1.68;
  overflow-wrap: anywhere;
  word-break: normal;
  text-wrap: pretty;
}

/* 时长可视化 */
.time-log-list-container {
  gap: 0;
  overflow-y: auto;
}
.time-assets-section,
.time-usage-section {
  padding: 18px 3px;
  border-bottom: 0;
}
.time-assets-section {
  display: grid;
  gap: 20px;
}
.time-balance-summary {
  min-width: 0;
}
.time-balance-label {
  display: block;
  color: var(--log-secondary);
  font-size: 12px;
  font-weight: 550;
}
.time-balance-value {
  display: block;
  margin-top: 3px;
  color: var(--log-primary);
  font-size: 25px;
  font-weight: 680;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}
.time-balance-breakdown {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 7px;
  color: var(--log-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.time-balance-breakdown strong {
  color: var(--log-secondary);
  font-weight: 600;
}
.balance-divider {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: rgba(60, 60, 67, 0.28);
}
.time-section-heading p {
  display: block;
  margin: 0;
  color: var(--log-muted);
  font-size: 11px;
  line-height: 1.4;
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
  color: var(--log-secondary);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.allocation-detail-card,
.compact-section-card {
  padding: 15px;
  border: 1px solid rgba(55, 47, 43, 0.035);
  border-radius: 16px;
  background: rgba(60, 60, 67, 0.045);
}
.allocation-detail-card {
  margin-top: 18px;
}
.allocation-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.allocation-heading h3 {
  margin: 0 0 2px;
  color: var(--log-primary);
  font-size: 14px;
  font-weight: 650;
}
.allocation-heading p {
  margin: 0;
  color: var(--log-muted);
  font-size: 11px;
  line-height: 1.4;
}
.allocation-heading > strong {
  flex: 0 0 auto;
  padding-top: 1px;
  color: var(--log-secondary);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.tracked-grants {
  margin-top: 0;
  padding-top: 15px;
}
.grant-heading {
  margin-bottom: 8px;
}
.grant-bar {
  display: flex;
  align-items: center;
  width: 100%;
  height: 30px;
  overflow: visible;
}
.grant-segment {
  position: relative;
  min-width: 0;
  height: 30px;
  padding: 0;
  overflow: visible;
  border: 0;
  background: transparent;
  color: #5f6368;
  cursor: pointer;
  font: inherit;
  -webkit-tap-highlight-color: transparent;
  transition:
    filter 120ms ease,
    transform 120ms ease;
}
.grant-segment::before {
  position: absolute;
  inset: 11px 0;
  border-right: 1px solid rgba(255, 255, 255, 0.84);
  background: var(--grant-fill, #d5d5d9);
  content: '';
}
.grant-segment:first-child::before {
  border-radius: 5px 0 0 5px;
}
.grant-segment:last-child::before {
  border-right: 0;
  border-radius: 0 5px 5px 0;
}
.grant-segment:only-child::before {
  border-radius: 5px;
}
.grant-segment.compressed {
  padding: 0 8px;
}
.grant-segment.compressed::before {
  background: repeating-linear-gradient(135deg, #c8c8cd 0 5px, #d5d5d9 5px 10px);
}
.grant-segment.compressed span {
  position: relative;
  z-index: 1;
  display: block;
  overflow: hidden;
  font-size: 9px;
  font-weight: 650;
  line-height: 30px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.grant-segment:active {
  filter: brightness(0.92);
  transform: scale(0.98);
}
.grant-empty {
  display: flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  background: rgba(60, 60, 67, 0.05);
  color: var(--log-muted);
  font-size: 11px;
}
.allocation-bar {
  display: flex;
  width: 100%;
  height: 6px;
  margin-top: 15px;
  overflow: hidden;
  border-radius: 3px;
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
  gap: 7px 14px;
  margin-top: 10px;
}
.allocation-legend-item {
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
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
.grant-details {
  max-height: min(62vh, 520px);
  padding: 0 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.grant-detail-summary {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 2px 16px;
}
.grant-detail-summary span {
  color: var(--log-secondary);
  font-size: 13px;
}
.grant-detail-summary strong {
  color: #355f8a;
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}
.used-grant-list {
  overflow: hidden;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.58);
}
.used-grant-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 54px;
  padding: 8px 12px;
  border-bottom: 1px solid rgba(60, 60, 67, 0.07);
}
.used-grant-item:last-child {
  border-bottom: 0;
}
.used-grant-item > div {
  min-width: 0;
}
.used-grant-item > div strong,
.used-grant-item > div span {
  display: block;
}
.used-grant-item > div strong {
  overflow: hidden;
  color: var(--log-text);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.used-grant-item .grant-source-type {
  display: inline-flex;
  width: fit-content;
  margin-bottom: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(79, 124, 172, 0.1);
  color: #355f8a;
  font-size: 10px;
  font-weight: 650;
}
.used-grant-item > div span {
  margin-top: 3px;
  color: var(--log-muted);
  font-size: 11px;
}
.used-grant-item > strong {
  flex: 0 0 auto;
  color: var(--log-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.grant-projection-note {
  margin: 12px 2px 4px;
  color: var(--log-muted);
  font-size: 11px;
  line-height: 1.45;
}
.grant-reference {
  max-width: min(68%, 360px);
  overflow-wrap: anywhere;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 12px !important;
}
.usage-filters {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  gap: 7px;
}
.usage-account-filter,
.daily-date-filter {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  height: 36px;
  min-width: 0;
  padding: 0 10px;
  border: 1px solid rgba(60, 60, 67, 0.05);
  border-radius: 8px;
  color: var(--log-secondary);
  background: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  gap: 6px;
  cursor: pointer;
  font-family: inherit;
  -webkit-tap-highlight-color: transparent;
  transition:
    transform 140ms cubic-bezier(0.23, 1, 0.32, 1),
    background 140ms ease;
}
.usage-account-filter {
  flex: 1 1 0;
  max-width: none;
  justify-content: flex-start;
}
.daily-date-filter {
  flex: 0 0 auto;
}
.usage-account-filter > span:not(.timeline-account-dot),
.daily-date-filter > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.usage-account-filter:active,
.daily-date-filter:active {
  background: rgba(255, 255, 255, 0.94);
  transform: scale(0.98);
}
.usage-account-filter:disabled {
  cursor: default;
  opacity: 1;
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
.time-usage-section {
  border-bottom: 0;
}
.usage-heading {
  align-items: flex-start;
  flex-direction: column;
  margin-bottom: 15px;
}
.usage-heading > div {
  flex: 0 0 auto;
}
.usage-day-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 0 2px 12px;
  color: var(--log-secondary);
  font-size: 12px;
}
.usage-day-total strong {
  color: var(--log-primary);
  font-size: 15px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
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
  gap: 16px;
  margin-top: 15px;
}
.account-timeline-row {
  min-width: 0;
}
.timeline-account-name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  gap: 10px;
  margin-bottom: 8px;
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
  font-size: 12px;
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
.timeline-account-name strong {
  margin-top: 2px;
  color: var(--log-muted);
  font-size: 9px;
}
.timeline-account-time {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 3px 9px;
  margin-top: 0;
  color: var(--log-muted);
  font-size: 10px;
  line-height: 1.35;
  text-align: right;
}
.timeline-account-time strong {
  margin-top: 0;
  color: var(--log-secondary);
  font-weight: 600;
}
.timeline-visual {
  min-width: 0;
}
.timeline-visual.scrollable .timeline-scroll-viewport {
  -webkit-mask-image: linear-gradient(
    to right,
    transparent,
    #000 10px,
    #000 calc(100% - 18px),
    transparent
  );
  mask-image: linear-gradient(
    to right,
    transparent,
    #000 10px,
    #000 calc(100% - 18px),
    transparent
  );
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
  height: 22px;
  overflow: hidden;
  border-radius: 6px;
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
  height: 18px;
  min-width: 88px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  overflow: hidden;
  color: #ffffff;
  font-size: 9px;
  font-weight: 650;
  line-height: 18px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  scroll-snap-align: start;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28);
}
.timeline-period.live {
  background-image: repeating-linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.18) 0 4px,
    transparent 4px 8px
  ) !important;
}
.timeline-period.free {
  background-image: repeating-linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.22) 0 5px,
    transparent 5px 10px
  );
}
.timeline-period {
  cursor: pointer;
  transition:
    transform 140ms ease,
    box-shadow 140ms ease,
    filter 140ms ease;
}
.timeline-period:active {
  transform: scale(0.97);
  filter: brightness(0.94);
}
.timeline-period.selected {
  box-shadow:
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.9),
    0 0 0 2px rgba(139, 92, 246, 0.2);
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
.period-detail-summary strong {
  color: var(--log-primary);
  font-size: 15px;
}
.period-detail-summary span {
  color: var(--log-secondary);
  font-size: 12px;
}
.period-detail-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
.period-detail-metrics > div {
  min-width: 0;
  padding: 14px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 1px 1px rgba(42, 36, 39, 0.04);
}
.period-detail-metrics span,
.period-detail-metrics strong {
  display: block;
}
.period-detail-metrics span {
  color: var(--log-secondary);
  font-size: 11px;
}
.period-detail-metrics strong {
  margin-top: 7px;
  color: var(--log-primary);
  font-size: 17px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.period-detail-metrics strong.free {
  color: #377c6a;
}
.period-event-section,
.grant-event-section {
  margin-top: 22px;
}
.period-event-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 20px;
  margin: 0 3px 11px;
}
.period-event-heading h3 {
  margin: 0;
  color: var(--log-primary);
  font-size: 13px;
  font-weight: 700;
}
.period-event-heading span {
  color: var(--log-muted);
  font-size: 11px;
}
.period-event-timeline {
  position: relative;
  padding: 1px 2px 3px 24px;
}
.period-event-timeline::before {
  position: absolute;
  top: 10px;
  bottom: 13px;
  left: 7px;
  width: 1px;
  background: rgba(60, 60, 67, 0.18);
  content: '';
}
.period-event {
  position: relative;
  padding: 0 0 19px;
}
.period-event:last-child {
  padding-bottom: 0;
}
.period-event::before {
  position: absolute;
  top: 4px;
  left: -21px;
  width: 9px;
  height: 9px;
  box-sizing: border-box;
  border: 2px solid rgba(139, 92, 246, 0.2);
  border-radius: 50%;
  background: #8b5cf6;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.07);
  content: '';
}
.period-event.end::before {
  border-color: rgba(60, 60, 67, 0.15);
  background: #858085;
  box-shadow: 0 0 0 3px rgba(60, 60, 67, 0.06);
}
.period-event.live::before {
  background: #4e9681;
}
.period-event-topline {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
}
.period-event-topline strong {
  color: var(--log-primary);
  font-size: 13px;
  font-weight: 680;
}
.period-event-topline time {
  flex: 0 0 auto;
  color: var(--log-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.period-event p {
  margin: 5px 0 0;
  color: var(--log-secondary);
  font-size: 12px;
  line-height: 1.5;
}
.period-detail-context,
.grant-detail-context {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin: 17px 3px 0;
  color: var(--log-muted);
  font-size: 11px;
  line-height: 1.5;
}
.period-detail-context p {
  margin: 0;
}
.grant-timeline-hero {
  padding: 16px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.74);
  box-shadow: 0 5px 18px rgba(42, 36, 39, 0.045);
}
.grant-timeline-hero > strong {
  display: block;
  margin-top: 10px;
  color: #355f8a;
  font-size: 23px;
  font-weight: 720;
  font-variant-numeric: tabular-nums;
}
.grant-timeline-hero > p {
  margin: 4px 0 0;
  color: var(--log-secondary);
  font-size: 12px;
}
.grant-usage-track {
  height: 7px;
  margin-top: 17px;
  overflow: hidden;
  border-radius: 999px;
  background: #e4ebf2;
}
.grant-usage-track > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #5781ad;
  transition: width 180ms cubic-bezier(0.23, 1, 0.32, 1);
}
.grant-usage-caption {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
  color: var(--log-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.grant-usage-caption span:last-child {
  color: var(--log-primary);
  font-weight: 650;
}
@media (prefers-reduced-motion: reduce) {
  .timeline-period {
    transition: none;
  }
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
  border-radius: 8px;
  background: transparent;
  border: 0;
}

.log-error-state {
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: flex-start;
  padding: 14px;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(60, 60, 67, 0.05);
  box-shadow: var(--log-shadow);
}
.log-error-content {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 11px;
}
.log-error-icon {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--log-brand);
  background: rgba(223, 77, 145, 0.09);
  border-radius: 50%;
}
.log-error-copy {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  text-align: left;
}
.log-error-copy strong {
  color: var(--log-primary);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
}
.log-error-copy span {
  color: var(--log-muted);
  font-size: 12px;
  line-height: 1.35;
}

.retry-log-button {
  flex: 0 0 auto;
  border: 0;
  border-radius: 8px;
  padding: 7px 13px;
  color: var(--log-brand);
  background: rgba(223, 77, 145, 0.09);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    transform 160ms ease;
}
.retry-log-button:active {
  transform: scale(0.96);
  background: rgba(var(--theme-primary-rgb), 0.16);
}
@media (prefers-reduced-motion: reduce) {
  .retry-log-button {
    transition: none;
  }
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
.quiet-empty-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--log-muted);
  text-align: center;
}
.quiet-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(118, 118, 128, 0.075);
  color: var(--log-secondary);
}
.quiet-empty-content p {
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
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
  margin: 6px 14px calc(12px + env(safe-area-inset-bottom));
  padding: 4px 0;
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
  border: 1px solid rgba(60, 60, 67, 0.05);
  background-color: rgba(255, 255, 255, 0.72);
  color: var(--log-brand);
  border-radius: 8px;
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
  border-color: rgba(var(--theme-primary-rgb), 0.28);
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
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 8px;
  text-align: center;
  font-size: 13px;
  color: var(--log-text);
  background: rgba(255, 255, 255, 0.74);
}
.page-input:focus {
  outline: none;
  border-color: var(--log-brand);
  box-shadow: 0 0 0 3px rgba(var(--theme-primary-rgb), 0.12);
}

@media (prefers-reduced-motion: reduce) {
  .tab-btn,
  .run-filter-trigger,
  .usage-account-filter,
  .daily-date-filter,
  .date-popover-enter-active,
  .date-popover-leave-active {
    transition: none;
  }
}

/* 移动端适配 */
@media (max-width: 600px) {
  .timeline-account-name {
    padding: 0 2px;
  }
  .timeline-account-name strong {
    display: inline;
    flex: 0 0 auto;
    margin-top: 0;
  }
}

@media (max-width: 375px) {
  .top-nav {
    padding: 8px 12px;
  }
  .page-title {
    font-size: 16px;
  }
  .controls-panel {
    margin: 8px 12px 8px;
    padding: 0;
  }
  .tab-btn {
    font-size: 12px;
    padding: 0 6px;
  }
  .run-filter-area {
    padding: 0;
  }
  .log-list-container,
  .time-log-list-container,
  .config-log-list-container {
    padding: 5px 12px;
  }
  .log-item {
    padding: 12px 14px 14px;
  }
  .log-content {
    font-size: 13px;
    line-height: 1.68;
  }
  .pagination-btn {
    padding: 5px 9px;
    font-size: 12px;
    min-width: 54px;
  }
  .page-input {
    width: 42px;
  }
  .current-page-info {
    font-size: 12px;
  }
}
</style>

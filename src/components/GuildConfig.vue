<template>
  <div class="guild-config-card apple-card">
    <div class="apple-card-header">
      <cute-icon name="bank" size="20" color="#52c41a" />
      <span class="apple-card-title">{{ currentUser.gameId == 1 ? '社团功能' : '公会功能' }}</span>
    </div>
    <div class="apple-card-content">
      <!-- 捐献/建设 -->
      <div class="apple-cell">
        <div class="apple-cell-left">
          <div class="apple-cell-title">
            {{ currentUser.gameId == 1 ? '社团捐献' : '公会建设' }}
          </div>
          <div class="apple-cell-label">自动捐献指定资源</div>
        </div>
        <div class="apple-cell-right">
          <div class="apple-segment">
            <button
              v-for="opt in currentUser.gameId == 1 ? donateOptions : dsDonateOptions"
              :key="opt.value"
              class="apple-segment-btn"
              :class="{ active: localConfig.autoDonate === opt.value }"
              @click="localConfig.autoDonate = opt.value"
            >
              {{ opt.text }}
            </button>
          </div>
        </div>
      </div>

      <!-- 公会种植开关 -->
      <div class="apple-cell">
        <div class="apple-cell-left">
          <div class="apple-cell-title">
            {{ currentUser.gameId == 1 ? '社团收获' : '公会种植' }}
          </div>
          <div class="apple-cell-label">
            {{ currentUser.gameId == 1 ? '自动收获社团花盆' : '自动收获公会土地' }}
          </div>
        </div>
        <div class="apple-cell-right">
          <van-switch
            :disabled="!localConfig"
            v-model="localConfig.club.clubPlant.status"
            size="22"
          />
        </div>
      </div>

      <!-- 种植详细配置（子分区） -->
      <div
        v-show="localConfig.club.clubPlant.status == 1 && currentUser.gameId == 2"
        class="apple-sub-section apple-indent"
      >
        <div class="apple-sub-header">
          <app-icon name="setting-o" size="14" color="#86868B" />
          <span>种植配置</span>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动种植</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.club.clubPlant.autoPlant"
              size="22"
            />
          </div>
        </div>

        <div v-show="localConfig.club.clubPlant.autoPlant" class="apple-sub-section">
          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">种植模式</div>
              <div class="apple-cell-label">按品质筛选，或仅种植指定鲜花</div>
            </div>
            <div class="apple-cell-right">
              <div class="apple-segment">
                <button
                  v-for="opt in plantModeOptions"
                  :key="opt.value"
                  class="apple-segment-btn"
                  :class="{ active: localConfig.club.clubPlant.plantMode === opt.value }"
                  @click="localConfig.club.clubPlant.plantMode = opt.value"
                >
                  {{ opt.text }}
                </button>
              </div>
            </div>
          </div>

          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">等级限制</div>
              <div class="apple-cell-label">升级到此等级就不再种植</div>
            </div>
            <div class="apple-cell-right">
              <custom-array-stepper
                :min="1"
                :max="20"
                :step="1"
                v-model="localConfig.club.clubPlant.level"
                :inputDisabled="false"
                class="apple-stepper-wrap"
              />
            </div>
          </div>

          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">种植优先级</div>
              <div class="apple-cell-label">候选鲜花较多时的选择顺序</div>
            </div>
            <div class="apple-cell-right">
              <div class="apple-segment">
                <button
                  v-for="opt in plantPriorityOptions"
                  :key="opt.value"
                  class="apple-segment-btn"
                  :class="{ active: localConfig.club.clubPlant.priorityMode === opt.value }"
                  @click="localConfig.club.clubPlant.priorityMode = opt.value"
                >
                  {{ opt.text }}
                </button>
              </div>
            </div>
          </div>

          <QualityColorSelector
            v-if="localConfig.club.clubPlant.plantMode === 0"
            v-model="localConfig.club.clubPlant.color"
            title="种植品质选择"
          />

          <div v-else class="apple-flower-select-wrap">
            <div class="apple-sub-header">
              <app-icon name="flower-o" size="14" color="#86868B" />
              <span>自选鲜花</span>
            </div>
            <FlowerSelect
              v-model="localConfig.club.clubPlant.flowerIds"
              :game-id="2"
              placeholder="请选择要种植的鲜花"
            />
          </div>
        </div>
      </div>

      <!-- 公会分享 -->
      <template v-if="currentUser.gameId == 2">
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">公会分享</div>
            <div class="apple-cell-label">自动领取与分享公会鲜花</div>
          </div>
        </div>

        <div class="apple-sub-section apple-indent club-share-section">
          <div class="apple-sub-header">
            <app-icon name="flower-o" size="14" color="#86868B" />
            <span>鲜花领取与分享</span>
          </div>

          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">自动领取鲜花</div>
              <div class="apple-cell-label">有领取次数时按所选方式领取</div>
            </div>
            <div class="apple-cell-right">
              <van-switch
                :disabled="!localConfig"
                v-model="localConfig.club.clubShare.autoTake"
                size="22"
              />
            </div>
          </div>

          <div v-show="localConfig.club.clubShare.autoTake" class="apple-sub-section">
            <div class="apple-cell">
              <div class="apple-cell-left">
                <div class="apple-cell-title">领取方式</div>
                <div class="apple-cell-label">按品质筛选，或只领取指定鲜花</div>
              </div>
              <div class="apple-cell-right">
                <div class="apple-segment">
                  <button
                    v-for="opt in flowerSelectModeOptions"
                    :key="opt.value"
                    class="apple-segment-btn"
                    :class="{ active: localConfig.club.clubShare.takeMode === opt.value }"
                    @click="localConfig.club.clubShare.takeMode = opt.value"
                  >
                    {{ opt.text }}
                  </button>
                </div>
              </div>
            </div>

            <QualityColorSelector
              v-if="localConfig.club.clubShare.takeMode === 0"
              v-model="localConfig.club.clubShare.takeColors"
              title="领取品质"
            />

            <div v-else class="apple-flower-select-wrap">
              <div class="apple-sub-header">
                <app-icon name="flower-o" size="14" color="#86868B" />
                <span>指定领取鲜花</span>
              </div>
              <FlowerSelect
                v-model="localConfig.club.clubShare.takeFlowerIds"
                :game-id="2"
                placeholder="请选择要领取的鲜花"
              />
            </div>
          </div>

          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">自动分享鲜花</div>
              <div class="apple-cell-label">有空闲格子时优先分享库存较多的鲜花</div>
            </div>
            <div class="apple-cell-right">
              <van-switch
                :disabled="!localConfig"
                v-model="localConfig.club.clubShare.autoShare"
                size="22"
              />
            </div>
          </div>

          <div v-show="localConfig.club.clubShare.autoShare" class="apple-sub-section">
            <div class="apple-cell">
              <div class="apple-cell-left">
                <div class="apple-cell-title">分享方式</div>
                <div class="apple-cell-label">两种方式都按当前库存由多到少选择</div>
              </div>
              <div class="apple-cell-right">
                <div class="apple-segment">
                  <button
                    v-for="opt in flowerSelectModeOptions"
                    :key="opt.value"
                    class="apple-segment-btn"
                    :class="{ active: localConfig.club.clubShare.shareMode === opt.value }"
                    @click="localConfig.club.clubShare.shareMode = opt.value"
                  >
                    {{ opt.text }}
                  </button>
                </div>
              </div>
            </div>

            <QualityColorSelector
              v-if="localConfig.club.clubShare.shareMode === 0"
              v-model="localConfig.club.clubShare.shareColors"
              title="分享品质"
            />

            <div v-else class="apple-flower-select-wrap">
              <div class="apple-sub-header">
                <app-icon name="flower-o" size="14" color="#86868B" />
                <span>指定分享鲜花</span>
              </div>
              <FlowerSelect
                v-model="localConfig.club.clubShare.shareFlowerIds"
                :game-id="2"
                placeholder="请选择要分享的鲜花"
              />
            </div>
          </div>
        </div>
      </template>

      <!-- 视频捐献/建设 -->
      <div class="apple-cell">
        <div class="apple-cell-left">
          <div class="apple-cell-title">
            {{ currentUser.gameId == 1 ? '视频捐献' : '视频建设' }}
          </div>
          <div class="apple-cell-label">
            {{ currentUser.gameId == 1 ? '自动观看社团广告获取奖励' : '自动进行视频建设' }}
          </div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoGuildAd" size="22" />
        </div>
      </div>

      <!-- 公会协助 -->
      <div class="apple-cell" v-if="currentUser.gameId == 2">
        <div class="apple-cell-left">
          <div class="apple-cell-title">公会协助</div>
          <div class="apple-cell-label">自动协助公会成员</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoHelp" size="22" />
        </div>
      </div>

      <!-- 公会红包 -->
      <div class="apple-cell" v-if="currentUser.gameId == 2">
        <div class="apple-cell-left">
          <div class="apple-cell-title">公会红包</div>
          <div class="apple-cell-label">自动抢公会红包</div>
        </div>
        <div class="apple-cell-right">
          <van-switch
            :disabled="!localConfig"
            v-model="localConfig.activity.hd54.status"
            size="22"
          />
        </div>
      </div>

      <!-- 公会竞赛 -->
      <div class="apple-cell" v-if="currentUser.gameId == 2">
        <div class="apple-cell-left">
          <div class="apple-cell-title">公会竞赛</div>
          <div class="apple-cell-label">自动参加公会竞赛</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoRace" size="22" />
        </div>
      </div>

      <!-- 竞赛详细配置（子分区） -->
      <div v-show="localConfig.autoRace" class="apple-sub-section apple-indent">
        <div class="apple-sub-header">
          <app-icon name="setting-o" size="14" color="#86868B" />
          <span>竞赛配置</span>
        </div>

        <!-- ① 特殊任务类型 -->
        <div class="apple-cell" style="padding-bottom: 2px">
          <div class="apple-cell-left">
            <div class="apple-cell-title">特殊任务类型</div>
            <div class="apple-cell-label">特殊情况下的任务接取规则配置</div>
          </div>
        </div>
        <RaceTaskSelector
          :accept-type-options="acceptTypeOptions"
          :accepts="localConfig.race.accepts"
          :tasks="[]"
          :task-statuses="{}"
          @update:accepts="(v) => (localConfig.race.accepts = v)"
          @update:task-statuses="() => {}"
        />

        <div v-if="localConfig.race.accepts.includes(3)" class="race-friend-scope">
          <div class="race-friend-scope-heading">
            <app-icon name="users" size="15" color="#8a8d98" />
            <span>升级来源</span>
          </div>
          <button class="race-friend-summary" type="button" @click="openRaceFriendSelector">
            <div class="race-friend-summary-mark" aria-hidden="true">
              <app-icon v-if="selectedRaceFriends.length === 0" name="users" size="17" color="#7d8190" />
              <div v-else class="race-friend-avatar-stack">
                <span v-for="friend in selectedRaceFriends.slice(0, 2)" :key="friend.userId" class="race-friend-avatar">
                  {{ friend.townName?.slice(0, 1) || '?' }}
                </span>
              </div>
            </div>
            <span class="race-friend-copy">
              <strong>{{ selectedRaceFriends.length ? `指定 ${selectedRaceFriends.length} 位好友` : '所有其他人' }}</strong>
              <small>{{ selectedRaceFriendNames || '未限定好友' }}</small>
            </span>
            <span class="race-friend-action">选择</span>
            <app-icon name="angle-small-right" size="16" color="#A7AAB4" />
          </button>
        </div>

        <ModernSheet v-model="showRaceFriendSelector" title="选择升级任务好友">
          <template #header-actions><span class="race-sheet-selected-count">已选 {{ tempRaceFriendIds.length }} 人</span></template>
          <div class="race-friend-sheet" data-sheet-scroll>
            <div class="race-friend-search">
              <app-icon name="search" size="15" color="#86868B" />
              <input v-model="raceFriendSearch" type="search" placeholder="搜索好友" />
            </div>
            <div class="race-friend-list">
              <button v-for="friend in filteredRaceFriends" :key="friend.userId" type="button" class="race-friend-row" :class="{ selected: tempRaceFriendIds.includes(friend.userId) }" @click="toggleRaceFriend(friend.userId)">
                <span class="race-friend-avatar">{{ friend.townName?.slice(0, 1) || '?' }}</span>
                <span class="race-friend-name">{{ friend.townName || friend.userId }}</span>
                <span class="race-friend-check" aria-hidden="true"></span>
              </button>
              <div v-if="filteredRaceFriends.length === 0" class="race-friend-empty">没有找到匹配的好友</div>
            </div>
            <div class="race-friend-actionbar">
              <span>仅接取这些好友升级的任务</span>
              <button type="button" @click="confirmRaceFriends">完成</button>
            </div>
          </div>
        </ModernSheet>

        <!-- ② 积分配置 -->
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">竞赛积分</div>
            <div class="apple-cell-label">低于该积分的任务不会接取, -1为不接取竞赛任务</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="-1"
              :max="60"
              v-model="localConfig.race.racePoint"
              class="apple-stepper-wrap"
            />
          </div>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">原金积分</div>
            <div class="apple-cell-label">
              低于该积分的系统升级任务不会接（30分的任务显示为60分）, -1为不接取原金
            </div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="-1"
              :max="60"
              v-model="localConfig.race.highPoint"
              class="apple-stepper-wrap"
            />
          </div>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">升级任务积分</div>
            <div class="apple-cell-label">达到此积分自动升级，-1为不升级</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="-1"
              :max="30"
              v-model="localConfig.race.upPoint"
              class="apple-stepper-wrap"
            />
          </div>
        </div>

        <div v-if="localConfig.race.upPoint !== -1" class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">升级后丢出</div>
            <div class="apple-cell-label">任务升级成功后自动放弃，便于其他账号接取</div>
          </div>
          <div class="apple-cell-right">
            <van-switch v-model="localConfig.race.abandonAfterUpgrade" size="22" />
          </div>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">购买任务次数</div>
            <div class="apple-cell-label">自动购买指定次数</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="0"
              :max="6"
              v-model="localConfig.race.buyCount"
              class="apple-stepper-wrap"
            />
          </div>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">删除任务</div>
            <div class="apple-cell-label">自动删除不高于此积分</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="0"
              :max="25"
              v-model="localConfig.race.deletePoint"
              class="apple-stepper-wrap"
            />
          </div>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动放弃</div>
            <div class="apple-cell-label">无法完成且没有进度的任务自动放弃</div>
          </div>
          <div class="apple-cell-right">
            <van-switch v-model="localConfig.race.abandon" size="22" />
          </div>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动加速</div>
            <div class="apple-cell-label">鲜花任务自动使用加速卡</div>
          </div>
          <div class="apple-cell-right">
            <van-switch v-model="localConfig.race.autoSpeedCard" size="22" />
          </div>
        </div>

        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动开宝箱</div>
            <div class="apple-cell-label">自动开启竞赛宝箱</div>
          </div>
          <div class="apple-cell-right">
            <van-switch v-model="localConfig.race.autoOpenBox" size="22" />
          </div>
        </div>

        <!-- ③ 收获鲜花 -->
        <div class="apple-sub-header" style="margin-top: 16px">
          <app-icon name="flower-o" size="14" color="#86868B" />
          <span>收获鲜花</span>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">收获鲜花</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :model-value="getTaskStatus(20046)"
              @change="toggleTaskStatus(20046)"
              size="22"
            />
          </div>
        </div>
        <div v-if="getTaskStatus(20046)" class="apple-flower-select-wrap">
          <FlowerSelect
            v-model="localConfig.race.flowerIds"
            :game-id="2"
            placeholder="可选择指定接取的鲜花"
          />
        </div>

        <!-- ④ 任务配置 -->
        <div class="apple-sub-header" style="margin-top: 16px">
          <app-icon name="list-o" size="14" color="#86868B" />
          <span>任务配置 — 优先接取积分更高的任务</span>
        </div>
        <RaceTaskSelector
          :accept-type-options="[]"
          :accepts="[]"
          :tasks="normalTaskList"
          :task-statuses="computedTaskStatuses"
          @update:accepts="() => {}"
          @update:task-statuses="onTaskStatusesChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref, computed, watch, nextTick } from 'vue'
import CustomArrayStepper from './CustomArrayStepper.vue'
import FlowerSelect from './FlowerSelect.vue'
import QualityColorSelector from './QualityColorSelector.vue'
import RaceTaskSelector from './RaceTaskSelector.vue'
import ModernSheet from './ModernSheet.vue'

const props = defineProps({
  user: { type: Object, required: true },
  config: { type: Object, required: true },
  friends: { type: Array, default: () => [] },
  expandStates: { type: Object, required: true },
})
const emit = defineEmits(['update:config', 'update-expand-states'])

const localConfig = ref({})
const syncLocalConfig = (newConfig) => {
  localConfig.value = JSON.parse(JSON.stringify(newConfig))
  if (!localConfig.value.race.flowerIds) localConfig.value.race.flowerIds = []
  if (!Array.isArray(localConfig.value.race.otherUpgradeFriendIds)) localConfig.value.race.otherUpgradeFriendIds = []
  const clubPlant = localConfig.value.club?.clubPlant
  if (clubPlant) {
    if (clubPlant.plantMode == null) clubPlant.plantMode = 0
    if (!Array.isArray(clubPlant.flowerIds)) clubPlant.flowerIds = []
    if (clubPlant.priorityMode == null) clubPlant.priorityMode = 0
  }
  if (localConfig.value.club && !localConfig.value.club.clubShare) {
    localConfig.value.club.clubShare = {
      autoTake: 0,
      takeMode: 1,
      takeColors: [],
      takeFlowerIds: [],
      autoShare: 0,
      shareMode: 1,
      shareColors: [],
      shareFlowerIds: [],
    }
  }
  const clubShare = localConfig.value.club?.clubShare
  if (clubShare) {
    if (clubShare.autoTake == null) clubShare.autoTake = 0
    if (clubShare.takeMode == null) clubShare.takeMode = 1
    if (!Array.isArray(clubShare.takeColors)) clubShare.takeColors = []
    if (!Array.isArray(clubShare.takeFlowerIds)) clubShare.takeFlowerIds = []
    if (clubShare.autoShare == null) clubShare.autoShare = 0
    if (clubShare.shareMode == null) clubShare.shareMode = 1
    if (!Array.isArray(clubShare.shareColors)) clubShare.shareColors = []
    if (!Array.isArray(clubShare.shareFlowerIds)) clubShare.shareFlowerIds = []
  }
}
syncLocalConfig(props.config)

watch(
  () => props.config,
  (newConfig) => {
    if (JSON.stringify(localConfig.value) !== JSON.stringify(newConfig)) syncLocalConfig(newConfig)
  },
  { deep: true, flush: 'pre' },
)

let isUpdatingFromChild = false
watch(
  localConfig,
  (newConfig) => {
    if (!isUpdatingFromChild) {
      isUpdatingFromChild = true
      emit('update:config', newConfig)
      nextTick(() => (isUpdatingFromChild = false))
    }
  },
  { deep: true },
)

// 配置项
const donateOptions = [
  { text: '关闭', value: 0 },
  { text: '5000金币', value: 1 },
  { text: '20000金币', value: 2 },
  { text: '10玉石', value: 3 },
]
const dsDonateOptions = [
  { text: '关闭', value: 0 },
  { text: '金币建设', value: 2 },
  { text: '钻石建设', value: 3 },
]
const plantModeOptions = [
  { text: '品质模式', value: 0 },
  { text: '自选模式', value: 1 },
]
const flowerSelectModeOptions = [
  { text: '品质', value: 0 },
  { text: '指定鲜花', value: 1 },
]
const plantPriorityOptions = [
  { text: '等级较低', value: 0 },
  { text: '数量较少', value: 1 },
]
const acceptTypeOptions = [
  { text: '自己升级的任务', value: 2 },
  { text: '他人升级的任务', value: 3 },
  { text: '已有进度的任务', value: 1 },
]

// 普通任务列表（排除收获鲜花）
const normalTaskList = [
  { id: 2005, title: '材料商店购买' },
  { id: 20003, title: '培育鲜花' },
  { id: 20007, title: '顾客订单' },
  { id: 20009, title: '居民订单' },
  { id: 20010, title: '珍珠雇佣' },
  { id: 20011, title: '皇室特供订单' },
  { id: 20015, title: '升级鲜花' },
  { id: 20045, title: '制作花艺' },
]

const currentUser = computed(() => props.user)

const showRaceFriendSelector = ref(false)
const raceFriendSearch = ref('')
const tempRaceFriendIds = ref([])
const normalizedFriends = computed(() => props.friends.map((friend) => ({
  userId: Number(friend.userId ?? friend.value),
  townName: friend.townName ?? friend.text ?? '',
})).filter((friend) => Number.isInteger(friend.userId)))
const selectedRaceFriends = computed(() => {
  const selected = new Set(localConfig.value.race.otherUpgradeFriendIds || [])
  return normalizedFriends.value.filter((friend) => selected.has(friend.userId))
})
const selectedRaceFriendNames = computed(() => selectedRaceFriends.value.map((friend) => friend.townName).filter(Boolean).join('、'))
const filteredRaceFriends = computed(() => {
  const query = raceFriendSearch.value.trim().toLowerCase()
  if (!query) return normalizedFriends.value
  return normalizedFriends.value.filter((friend) => friend.townName.toLowerCase().includes(query) || String(friend.userId).includes(query))
})
const openRaceFriendSelector = () => {
  tempRaceFriendIds.value = [...(localConfig.value.race.otherUpgradeFriendIds || [])]
  raceFriendSearch.value = ''
  showRaceFriendSelector.value = true
}
const toggleRaceFriend = (friendId) => {
  const index = tempRaceFriendIds.value.indexOf(friendId)
  if (index >= 0) tempRaceFriendIds.value.splice(index, 1)
  else tempRaceFriendIds.value.push(friendId)
}
const confirmRaceFriends = () => {
  localConfig.value.race.otherUpgradeFriendIds = [...new Set(tempRaceFriendIds.value)]
  showRaceFriendSelector.value = false
  raceFriendSearch.value = ''
}

// 获取任务状态（通用方法）
const getTaskStatus = (taskId) => {
  const task = localConfig.value.race.tasks.find((t) => t.id === taskId)
  return task?.status === 1
}

// 切换任务状态（所有任务共用一套逻辑）
const toggleTaskStatus = (taskId) => {
  const taskIndex = localConfig.value.race.tasks.findIndex((t) => t.id === taskId)
  if (taskIndex !== -1) {
    const task = localConfig.value.race.tasks[taskIndex]
    task.status = task.status === 1 ? 0 : 1
  } else {
    // 如果 config 中不存在该任务（如新 config），则自动创建并默认启用
    localConfig.value.race.tasks.push({ id: taskId, status: 1 })
  }
}

// 计算任务状态映射（给子组件用）
const computedTaskStatuses = computed(() => {
  const map = {}
  if (localConfig.value?.race?.tasks) {
    for (const t of localConfig.value.race.tasks) {
      map[t.id] = t.status === 1
    }
  }
  return map
})

// 子组件任务状态变化回调
const onTaskStatusesChange = (newMap) => {
  if (!localConfig.value?.race?.tasks) return
  // 更新已有的
  for (const t of localConfig.value.race.tasks) {
    if (newMap[t.id] !== undefined) {
      t.status = newMap[t.id] ? 1 : 0
    }
  }
  // 追加 newMap 中有但 tasks 中没有的（例如用户参数没返回该任务，但 UI 需要能勾选）
  for (const [id, checked] of Object.entries(newMap)) {
    const idNum = Number(id)
    if (!localConfig.value.race.tasks.some((t) => t.id === idNum)) {
      localConfig.value.race.tasks.push({ id: idNum, status: checked ? 1 : 0 })
    }
  }
}
</script>

<style scoped>
/* ============================================================
   🏛 GuildConfig — iOS 17 Settings 风格
   通用样式见 apple-card.css（全局），此处仅处理组件特有覆写
   ============================================================ */

/* ---------- 卡片容器微调 ---------- */
.guild-config-card {
  margin-bottom: 16px;
}

/* 覆盖全局 apple-card 部分 padding，使其更紧凑 */
.guild-config-card .apple-card-header {
  padding: 16px 16px 0;
}

.guild-config-card .apple-card-content {
  padding: 4px 16px 12px;
}

/* ---------- Apple 分段控制器（收获模式风格） ---------- */
.apple-segment {
  display: inline-flex;
  background: #f2f2f7;
  border-radius: 8px;
  padding: 2px;
  gap: 1px;
}

.apple-segment-btn {
  padding: 4px 10px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #6b5e6b;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.25, 0.1, 0.25, 1);
  background: transparent;
  font-family:
    -apple-system, 'PingFang SC', 'SF Pro Text', 'Helvetica Neue', 'Noto Sans CJK SC', system-ui,
    sans-serif;
  letter-spacing: -0.05px;
  white-space: nowrap;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.apple-segment-btn.active {
  background: #ffffff;
  color: #5a3d5a;
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.apple-segment-btn:active {
  opacity: 0.7;
}

/* ---------- Stepper 宽度统一 ---------- */
.apple-stepper-wrap {
  width: 108px;
}

/* ---------- 鲜花选择器包裹 ---------- */
.apple-flower-select-wrap {
  margin: 4px 0 10px;
  width: 100%;
}

.apple-flower-select-wrap :deep(.flower-select) {
  max-width: 100%;
}

.race-friend-scope { margin: 4px 0 14px; padding: 10px; border: 1px solid rgba(60, 60, 67, 0.07); border-radius: 10px; background: rgba(255, 103, 103, 0.028); }
.race-friend-scope-heading { display: flex; align-items: center; gap: 6px; padding: 1px 3px 8px; color: #6c6f79; font-size: 12px; font-weight: 600; }
.race-friend-summary { display: flex; width: 100%; min-height: 48px; align-items: center; gap: 10px; padding: 7px 8px; border: 1px solid transparent; border-radius: 8px; color: #252631; text-align: left; background: rgba(255, 255, 255, 0.72); transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1), border-color 150ms ease-out, background-color 150ms ease-out; }
.race-friend-summary:active { transform: scale(0.985); border-color: rgba(255, 103, 103, 0.25); background: #fff; }
.race-friend-summary-mark { display: flex; width: 32px; height: 32px; flex: 0 0 32px; align-items: center; justify-content: center; border-radius: 9px; background: rgba(110, 117, 137, 0.075); }
.race-friend-avatar-stack { display: flex; padding-left: 5px; }
.race-friend-avatar { display: inline-flex; width: 27px; height: 27px; align-items: center; justify-content: center; margin-left: -5px; border: 2px solid #fff; border-radius: 50%; color: #596579; font-size: 11px; font-weight: 600; background: #e8edf4; }
.race-friend-copy { min-width: 0; flex: 1; }
.race-friend-copy strong { display: block; font-size: 14px; font-weight: 620; }
.race-friend-copy small { display: block; margin-top: 2px; overflow: hidden; color: #9295a0; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.race-friend-action { color: #8a8d98; font-size: 12px; }
.race-sheet-selected-count { color: #8e8e93; font-size: 12px; }
.race-friend-sheet { display: flex; max-height: min(72vh, 620px); flex-direction: column; padding: 0 16px env(safe-area-inset-bottom, 12px); }
.race-friend-search { display: flex; align-items: center; gap: 8px; padding: 9px 12px; border-radius: 10px; background: rgba(118, 118, 128, 0.1); }
.race-friend-search input { min-width: 0; flex: 1; border: 0; outline: 0; color: #252631; font-size: 14px; background: transparent; }
.race-friend-list { overflow-y: auto; margin: 10px 0; }
.race-friend-row { display: flex; width: 100%; align-items: center; gap: 10px; padding: 9px 4px; border: 0; border-bottom: 1px solid rgba(60, 60, 67, 0.08); text-align: left; background: transparent; transition: background-color 140ms ease, transform 140ms cubic-bezier(0.23, 1, 0.32, 1); }
.race-friend-row:active { transform: scale(0.99); background: rgba(118, 118, 128, 0.06); }
.race-friend-name { min-width: 0; flex: 1; overflow: hidden; color: #252631; font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
.race-friend-check { width: 20px; height: 20px; border: 1.5px solid #c7c9ce; border-radius: 50%; }
.race-friend-row.selected .race-friend-check { border-color: #7189a6; background: #7189a6; box-shadow: inset 0 0 0 5px #fff; }
.race-friend-empty { padding: 32px 0; color: #9295a0; font-size: 13px; text-align: center; }
.race-friend-actionbar { display: flex; align-items: center; gap: 12px; padding-top: 10px; border-top: 1px solid rgba(60, 60, 67, 0.1); }
.race-friend-actionbar span { flex: 1; color: #8e8e93; font-size: 12px; }
.race-friend-actionbar button { min-width: 76px; padding: 9px 18px; border: 0; border-radius: 10px; color: #fff; font-size: 14px; font-weight: 600; background: #7189a6; transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1), background-color 140ms ease; }
.race-friend-actionbar button:active { transform: scale(0.97); background: #647c99; }

/* ---------- 子分区内子分区缩进 ---------- */
.apple-sub-section .apple-sub-section {
  margin-top: 2px;
  margin-bottom: 2px;
}
</style>

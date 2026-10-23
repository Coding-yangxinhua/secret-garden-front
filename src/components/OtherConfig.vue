<!-- OtherConfig.vue - 更多功能配置组件 -->
<template>
  <div class="other-config-card apple-card">
    <div class="apple-card-header">
      <cute-icon name="settings" size="20" color="#722ed1" />
      <span class="apple-card-title">更多功能</span>
    </div>
    <div class="apple-card-content">
      <!-- ════════════════════════════════════════════════
           高级功能（带子配置区域）
           ════════════════════════════════════════════════ -->
      <div class="apple-sub-header">
        <app-icon name="star-o" size="14" color="#86868B" />
        <span>高级功能</span>
      </div>

      <!-- ───────── 自动鲜花升级 ───────── -->
      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.flowerUp')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.flowerUp') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.flowerUp') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch
            :disabled="!localConfig"
            v-model="localConfig.other.flowerUp.status"
            size="22"

            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div
        v-if="hasGameFeature(currentUser?.gameId, 'other.flowerUp') && localConfig.other.flowerUp.status"
        class="apple-sub-section apple-indent"
      >
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">等级限制</div>
            <div class="apple-cell-label">高于该等级，不再升级</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="0"
              :step="1"
              v-model="localConfig.other.flowerUp.maxLevel"
              :inputDisabled="false"
              class="apple-stepper-wrap"
            />
          </div>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">保留金币数（万）</div>
            <div class="apple-cell-label">低于该金币数，不再升级</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="0"
              :step="1"
              v-model="localConfig.other.flowerUp.minGold"
              :inputDisabled="false"
              class="apple-stepper-wrap"
            />
          </div>
        </div>
      </div>

      <!-- ───────── 自动皇室特供 ───────── -->
      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.palace')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.palace') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.palace') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch
            :disabled="!localConfig"
            v-model="localConfig.other.palace.status"
            size="22"

            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div
        v-if="hasGameFeature(currentUser?.gameId, 'other.palace') && localConfig.other.palace.status"
        class="apple-sub-section apple-indent"
      >
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">每日提交次数</div>
            <div class="apple-cell-label">每天提交次数上限</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="0"
              :step="1"
              :max="3"
              v-model="localConfig.other.palace.num"
              :inputDisabled="false"
              class="apple-stepper-wrap"
            />
          </div>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">刷新次数</div>
            <div class="apple-cell-label">每日总刷新次数，1为仅使用免费刷新</div>
          </div>
          <div class="apple-cell-right">
            <custom-array-stepper
              :min="0"
              :step="1"
              v-model="localConfig.other.palace.refreshNum"
              :inputDisabled="false"
              class="apple-stepper-wrap"
            />
          </div>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动种植</div>
            <div class="apple-cell-label">开启后会主动种植缺少的鲜花</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.other.palace.autoPlant"
              size="22"

            :active-value="1"
            :inactive-value="0"
          />
          </div>
        </div>
        <QualityColorSelector v-model="localConfig.other.palace.color" title="提交品质选择" />
      </div>
      <!-- ───────── 自动珍珠雇佣 ───────── -->
      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoRob')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.autoRob') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.autoRob') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoRob" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>
            <div
        v-if="hasGameFeature(currentUser?.gameId, 'ad.pearl.buyHireTicket') && localConfig.autoRob"
        class="apple-sub-section apple-indent"
      >
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">{{ featureTitle('ad.pearl.buyHireTicket') }}</div>
            <div class="apple-cell-label">{{ featureDescribe('ad.pearl.buyHireTicket') }}</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.ad.pearl.buyHireTicket"
              size="22"
              :active-value="1"
              :inactive-value="0"
            />
          </div>
        </div>

        <div
          v-if="hasGameFeature(currentUser?.gameId, 'ad.pearl.hireBuyId') && localConfig.ad.pearl.buyHireTicket"
          class="apple-sub-section apple-indent"
        >
          <div class="apple-cell">
            <div class="apple-cell-left">
            <div class="apple-cell-title">{{ featureTitle('ad.pearl.hireBuyId') }}</div>
            <div class="apple-cell-label">{{ featureDescribe('ad.pearl.hireBuyId') }}</div>
            </div>
            <div class="apple-cell-right">
              <div class="apple-segment">
                <button
                  v-for="tier in tiers"
                  :key="tier.id"
                  class="apple-segment-btn"
                  :class="{ active: (localConfig.ad.pearl.hireBuyId || 1) === tier.id }"
                  @click="localConfig.ad.pearl.hireBuyId = tier.id"
                >
                  {{ tier.label }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="hasGameFeature(currentUser?.gameId, 'other.flowerShare')" class="apple-cell">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.flowerShare') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.flowerShare') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch v-model="localConfig.other.flowerShare.status" size="22"
            :active-value="1" :inactive-value="0" />
        </div>
      </div>

      <div v-if="hasGameFeature(currentUser?.gameId, 'other.flowerShare') && localConfig.other.flowerShare.status" class="apple-cell apple-indent">
        <div class="apple-cell-left">
          <div class="apple-cell-title">未制作花艺自动制作</div>
          <div class="apple-cell-label">按未完成花艺列表逐个加入制作任务</div>
        </div>
        <div class="apple-cell-right">
          <van-switch v-model="localConfig.other.flowerShare.autoMake" size="22"
            :active-value="1" :inactive-value="0" />
        </div>
      </div>




      <!-- ───────── 星灵派遣 ───────── -->
      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.elves')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.elves') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.elves') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.other.elves.status" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div
        v-if="hasGameFeature(currentUser?.gameId, 'other.elves') && localConfig.other.elves.status"
        class="apple-sub-section apple-indent"
      >
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动协助</div>
            <div class="apple-cell-label">自动协助好友星灵</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.other.elves.autoHelp"
              size="22"

            :active-value="1"
            :inactive-value="0"
          />
          </div>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动派遣</div>
            <div class="apple-cell-label">优先派遣当周双倍星灵</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.other.elves.autoDispatch"
              size="22"

            :active-value="1"
            :inactive-value="0"
          />
          </div>
        </div>

        <div
          v-if="hasGameFeature(currentUser?.gameId, 'other.elves') && localConfig.other.elves.autoDispatch"
          class="apple-sub-section"
        >
          <!-- 收获模式：Apple 分段控制器 -->
          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">奖励类型</div>
              <div class="apple-cell-label">派遣奖励类型</div>
            </div>
            <div class="apple-cell-right">
              <div class="apple-segment">
                <button
                  v-for="opt in typeOptions"
                  :key="opt.value"
                  class="apple-segment-btn"
                  :class="{ active: localConfig.other.elves.dispatchType === opt.value }"
                  @click="localConfig.other.elves.dispatchType = opt.value"
                >
                  {{ opt.text }}
                </button>
              </div>
            </div>
          </div>
          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">派遣数量</div>
              <div class="apple-cell-label">单个位置派遣数量</div>
            </div>
            <div class="apple-cell-right">
              <custom-array-stepper
                :min="0"
                :step="1"
                :max="12"
                v-model="localConfig.other.elves.dispatchNum"
                :inputDisabled="false"
                class="apple-stepper-wrap"
              />
            </div>
          </div>
          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">只派双倍</div>
              <div class="apple-cell-label">只派遣当周双倍的星灵</div>
            </div>
            <div class="apple-cell-right">
              <van-switch
                :disabled="!localConfig"
                v-model="localConfig.other.elves.onlyDouble"
                size="22"

            :active-value="1"
            :inactive-value="0"
          />
            </div>
          </div>
          <div class="apple-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">临期加速（有问题，请勿开启）</div>
              <div class="apple-cell-label">当派遣结束时间跨周且为当周双倍时，自动加速</div>
            </div>
            <div class="apple-cell-right">
              <van-switch
                :disabled="!localConfig || true"
                v-model="localConfig.other.elves.speedUpDouble"
                size="22"

            :active-value="1"
            :inactive-value="0"
          />
            </div>
          </div>
        </div>
      </div>

      <!-- ───────── 自动鲜花培育 ───────── -->
      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.foster')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.foster') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.foster') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch
            :disabled="!localConfig"
            v-model="localConfig.other.foster.status"
            size="22"

            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div
        v-if="hasGameFeature(currentUser?.gameId, 'other.foster') && localConfig.other.foster.status"
        class="apple-sub-section apple-indent"
      >
        <QualityColorSelector v-model="localConfig.other.foster.color" title="培育品质选择" />
      </div>

      <!-- ───────── 花之密令 ───────── -->
      <div v-if="hasGameFeature(currentUser?.gameId, 'other.hd12')" class="apple-cell">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.hd12') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.hd12') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch
            :disabled="!localConfig"
            v-model="localConfig.other.hd12.status"
            size="22"

            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <!-- ───────── 自动任务 ───────── -->
      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.task')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.task') }}</div>
          <div class="apple-cell-label">任务相关配置</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.other.task.status" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div v-if="localConfig.other.task.status" class="apple-sub-section apple-indent">
        <div class="apple-sub-header">
          <app-icon name="flag-o" size="14" color="#86868B" />
          <span>主线任务</span>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动领取</div>
            <div class="apple-cell-label">自动领取主线奖励</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.other.task.main.status"
              size="22"

            :active-value="1"
            :inactive-value="0"
          />
          </div>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动完成</div>
            <div class="apple-cell-label">自动完成主线任务</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.other.task.main.autoComplete"
              size="22"

            :active-value="1"
            :inactive-value="0"
          />
          </div>
        </div>

        <div class="apple-sub-header" style="margin-top: 10px">
          <app-icon name="clock-o" size="14" color="#86868B" />
          <span>日常任务</span>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动领取</div>
            <div class="apple-cell-label">自动领取日常奖励</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.other.task.daily.status"
              size="22"

            :active-value="1"
            :inactive-value="0"
          />
          </div>
        </div>
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">自动完成</div>
            <div class="apple-cell-label">自动完成日常任务</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :disabled="!localConfig"
              v-model="localConfig.other.task.daily.autoComplete"
              size="22"

            :active-value="1"
            :inactive-value="0"
          />
          </div>
        </div>
      </div>

      <!-- ════════════════════════════════════════════════
           基础功能（纯开关列表）
           ════════════════════════════════════════════════ -->
      <div class="apple-sub-header" style="margin-top: 16px">
        <app-icon name="list" size="14" color="#86868B" />
        <span>基础功能</span>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoSell')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">
            {{ featureTitle('other.autoSell') }}
          </div>
          <div class="apple-cell-label">{{ featureDescribe('other.autoSell') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoSell" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoCultivate')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">培育忘忧树</div>
          <div class="apple-cell-label">自动培育最高数量道具</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoCultivate" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoShop')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.autoShop') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.autoShop') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoShop" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoMonster')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.autoMonster') }}</div>
          <div class="apple-cell-label">每日上限50次</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoMonster" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.betterGame') && currentUser?.userName == null">
        <div class="apple-cell-left">
          <div class="apple-cell-title">更好的游戏</div>
          <div class="apple-cell-label">VIP功能/免广告</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.betterGame" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoGame')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.autoGame') }}</div>
          <div class="apple-cell-label">完成活动游戏任务</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoGame" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoAd')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.autoAd') }}</div>
          <div class="apple-cell-label">领取所有广告奖励、转盘奖励、活动水滴</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.autoAd" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoPet')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.autoPet') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.autoPet') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.other.autoPet" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>

      <div class="apple-cell" v-if="hasGameFeature(currentUser?.gameId, 'other.autoOpenLand')">
        <div class="apple-cell-left">
          <div class="apple-cell-title">{{ featureTitle('other.autoOpenLand') }}</div>
          <div class="apple-cell-label">{{ featureDescribe('other.autoOpenLand') }}</div>
        </div>
        <div class="apple-cell-right">
          <van-switch :disabled="!localConfig" v-model="localConfig.other.autoOpenLand" size="22"
            :active-value="1"
            :inactive-value="0"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, ref, computed, watch } from 'vue'
import CustomArrayStepper from '@/components/CustomArrayStepper.vue'
import QualityColorSelector from './QualityColorSelector.vue'
import { getGameFeatureDescribe, getGameFeatureTitle, hasGameFeature } from '@/config/gameFeatures'

const featureTitle = (key) => getGameFeatureTitle(currentUser.value?.gameId, key)
const featureDescribe = (key) => getGameFeatureDescribe(currentUser.value?.gameId, key)

// 定义props
const props = defineProps({
  user: {
    type: Object,
    required: true,
  },
  config: {
    type: Object,
    required: true,
  },
  expandStates: {
    type: Object,
    required: true,
  },
})

// 定义emits
const emit = defineEmits(['update:config', 'update:expand-states'])

// 创建本地数据副本
const localConfig = ref({})

// 同步props到本地数据的函数
const syncLocalConfig = (newConfig) => {
  localConfig.value = JSON.parse(JSON.stringify(newConfig))
  if (!localConfig.value.other) localConfig.value.other = {}
  if (!localConfig.value.other.flowerShare) localConfig.value.other.flowerShare = { status: 1, autoMake: 0 }
  if (localConfig.value.other.flowerShare.status == null) localConfig.value.other.flowerShare.status = 1
  if (localConfig.value.other.flowerShare.autoMake == null) localConfig.value.other.flowerShare.autoMake = 0
  if (!localConfig.value.other.hd12) localConfig.value.other.hd12 = { status: 0 }
  if (localConfig.value.other.hd12.status == null) localConfig.value.other.hd12.status = 0
  if (!localConfig.value.ad) localConfig.value.ad = {}
  if (!localConfig.value.ad.pearl) {
    localConfig.value.ad.pearl = {
      autoPearlAd: 1,
      autoPearlHarvest: 0,
      autoPearlDraw: 0,
      buyHireTicket: 0,
      hireBuyId: 1,
    }
  }
}

// 初始化数据
syncLocalConfig(props.config)

// 监听props变化，同步到本地数据（使用immediate防止初始化时的递归）
watch(
  () => props.config,
  (newConfig) => {
    // 只有当本地数据与新配置不同时才更新
    if (JSON.stringify(localConfig.value) !== JSON.stringify(newConfig)) {
      syncLocalConfig(newConfig)
    }
  },
  { deep: true, flush: 'pre' },
)

const tiers = [
  { id: 1, label: '一档' },
  { id: 2, label: '二档' },
  { id: 3, label: 'VIP档' },
]

const typeOptions = [
  { text: '星灵币', value: 1107 },
  { text: '星芒币', value: 1173 },
]


// 防止递归更新的标志
let isUpdatingFromChild = false

// 监听本地数据变化，触发更新事件
watch(
  localConfig,
  (newConfig) => {
    // 如果是props变化引起的更新，则跳过
    if (!isUpdatingFromChild) {
      isUpdatingFromChild = true
      emit('update:config', newConfig)
      // 在下一个tick重置标志
      nextTick(() => {
        isUpdatingFromChild = false
      })
    }
  },
  { deep: true },
)

// 计算属性
const currentUser = computed(() => props.user)

// 引入nextTick
import { nextTick } from 'vue'
</script>

<style scoped>
/* ============================================================
   🧩 OtherConfig — iOS 17 Settings 风格
   通用样式见 apple-card.css（全局），此处仅处理组件特有覆写
   ============================================================ */

/* 卡片容器微调 */
.other-config-card {
  margin-bottom: 16px;
}

/* 覆盖全局 apple-card 部分 padding，使其更紧凑 */
.other-config-card .apple-card-header {
  padding: 16px 16px 0;
}

.other-config-card .apple-card-content {
  padding: 4px 16px 12px;
}

/* CustomArrayStepper 宽度限制 */
.apple-stepper-wrap {
  width: 108px;
}

/* 子分区内嵌套子分区 */
.apple-sub-section .apple-sub-section {
  margin-top: 2px;
  margin-bottom: 2px;
}
</style>

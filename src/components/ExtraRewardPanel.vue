<template>
  <div class="activity-panel">
    <div class="reward-notice">重复注册账号后再绑定，奖励无效哦。</div>
    <van-loading v-if="loading" class="loading" size="24" color="var(--theme-action-text)" />
    <template v-else-if="records.length">
      <div v-for="item in orderedRewards" :key="item.cardDays">
        <div v-if="item.cardDays === 1 && newUserReward" class="divider">
          <span>{{ isNewUserCompleted ? '新人奖励已领取，其他奖励已解锁' : '先领取新人奖励，再领取以下活动奖励' }}</span>
        </div>
        <div
          class="reward-card"
          :class="[
            item.cardDays === 0 ? 'type-new' : item.cardDays === 1 ? 'type-invite' : 'type-card',
            { locked: !item.claimable && !item.claimed },
          ]"
        >
          <div class="card-icon">
            <span v-if="item.cardDays === 0">🎀</span>
            <span v-else-if="item.cardDays === 1">🤝</span>
            <cute-icon v-else name="vip" :color="cardTierColor(item.cardDays)" size="28" />
          </div>
          <div class="card-body">
            <div class="card-header">
              <strong>{{ typeName(item) }}</strong>
              <button
                type="button"
                class="reward-badge"
                :class="{
                  claimed: item.claimed,
                  locked: !item.claimable && !item.claimed,
                  purchase: shouldShowPurchase(item),
                }"
                :disabled="!shouldShowPurchase(item)"
                @click="shouldShowPurchase(item) && emit('go-purchase')"
              >
                {{ stateText(item) }}
              </button>
            </div>
            <p>{{ description(item) }}</p>
            <small v-if="!item.claimable && !item.claimed && item.lockedReason">{{ item.lockedReason }}</small>
            <van-button
              v-if="item.claimable"
              type="primary"
              size="small"
              round
              block
              class="claim-btn"
              :loading="receivingCard === item.cardDays"
              @click="doReceive(item.cardDays)"
            >
              领取
            </van-button>
          </div>
        </div>
      </div>
    </template>
    <div v-else class="empty-rewards">暂无可展示的活动奖励</div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { showNotify } from 'vant'
import request from '@/utils/request'
import CuteIcon from './CuteIcon.vue'

const records = ref([])
const loading = ref(true)
const receivingCard = ref(null)
const emit = defineEmits(['go-purchase'])

const fetchRecords = async () => {
  loading.value = true
  try {
    const res = await request({ url: '/user/extra-reward/list', method: 'GET' })
    if (res.code !== 200) throw new Error(res.remark || '活动加载失败')
    records.value = res.data || []
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '活动加载失败' })
  } finally {
    loading.value = false
  }
}

const doReceive = async (cardDays) => {
  receivingCard.value = cardDays
  try {
    const res = await request({ url: '/user/extra-reward/receive', method: 'POST', params: { cardDays } })
    if (res.code !== 200) throw new Error(res.remark || '领取失败')
    showNotify({ type: 'success', message: '领取成功' })
    await fetchRecords()
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '领取失败' })
  } finally {
    receivingCard.value = null
  }
}

const orderedRewards = computed(() => [...records.value].sort((a, b) => a.cardDays - b.cardDays))
const newUserReward = computed(() => records.value.find((item) => item.cardDays === 0) || null)
const isNewUserCompleted = computed(() => Boolean(newUserReward.value?.claimed))
const shouldShowPurchase = (item) => item.cardDays > 1 && !item.claimable && !item.claimed
const cardTierColor = (cardDays) => {
  if (cardDays >= 210) return '#d6a53e'
  if (cardDays >= 100) return '#9ca3af'
  return '#bc7a44'
}
const typeName = (item) => item.cardDays === 0 ? '新用户奖励' : item.cardDays === 1 ? '被邀请奖励' : `${item.cardDays}天卡奖励`
const stateText = (item) => item.claimed ? '已领取' : item.claimable ? '待领取' : item.qualified ? '待解锁' : shouldShowPurchase(item) ? '去购买' : '未达成'
const description = (item) => {
  if (item.cardDays === 0) return `注册并绑定账号送 ${item.rewardDays} 天会员`
  if (item.cardDays === 1) return `通过好友邀请注册，额外获 ${item.rewardDays} 天会员`
  return `购买 ${item.cardDays} 天卡，额外赠送 ${item.rewardDays} 天`
}

onMounted(fetchRecords)
</script>

<style scoped>
.activity-panel { padding: 12px 14px 24px; min-height: 180px; color: #1d1d1f; }
.reward-notice { margin: 0 0 12px; padding: 9px 11px; border: 1px solid rgba(var(--theme-primary-rgb), .14); border-radius: 12px; background: var(--theme-tint); color: var(--theme-action-text); font-size: 11px; line-height: 1.45; }
.loading { display: flex; justify-content: center; margin-top: 60px; }
.reward-card { display: flex; gap: 11px; align-items: center; margin-bottom: 12px; padding: 14px; border: 1px solid rgba(0,0,0,.04); border-radius: 17px; box-shadow: 0 5px 16px rgba(0,0,0,.05); }
.type-new { background: var(--theme-reward-background); }
.type-invite { background: var(--theme-invite-background); }
.type-card { background: linear-gradient(135deg, #fffaf0, #ffebcc); }
.reward-card.locked { filter: saturate(.65); }
.card-icon { display: grid; width: 40px; flex: 0 0 40px; place-items: center; font-size: 28px; text-align: center; }
.card-body { min-width: 0; flex: 1; }
.card-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.card-header strong { font-size: 14px; }
.reward-badge { padding: 2px 9px; border: 0; border-radius: 999px; background: var(--theme-button-background); color: var(--theme-button-text); font-size: 11px; line-height: 1.45; }
.reward-badge:disabled { cursor: default; }
.reward-badge.claimed { background: #aaa; }
.reward-badge.locked { background: rgba(60,60,67,.1); color: rgba(60,60,67,.6); }
.reward-badge.purchase { background: #eaa35b; color: #fff; cursor: pointer; }
.reward-badge.purchase:active { background: #d8904a; transform: scale(.96); }
.card-body p { margin: 5px 0; color: rgba(60,60,67,.74); font-size: 13px; line-height: 1.4; }
.card-body small { display: block; margin-bottom: 4px; color: rgba(60,60,67,.48); font-size: 11px; }
.claim-btn { height: 32px; margin-top: 6px; border: 0; background: linear-gradient(135deg, var(--theme-primary), var(--theme-primary)); font-size: 13px; font-weight: 650; }
.divider { display: flex; align-items: center; margin: 11px 0 14px; }
.divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: rgba(60,60,67,.12); }
.divider span { padding: 0 10px; color: rgba(60,60,67,.54); font-size: 11px; text-align: center; }
.empty-rewards { padding: 48px 10px; color: rgba(60,60,67,.46); font-size: 13px; text-align: center; }
</style>

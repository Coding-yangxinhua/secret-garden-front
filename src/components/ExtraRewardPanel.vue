<template>
  <div class="activity-panel">
    <van-loading v-if="loading" class="loading" size="24" color="#ff6767" />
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
          <div class="card-icon">{{ item.cardDays === 0 ? '🎉' : item.cardDays === 1 ? '💌' : '👑' }}</div>
          <div class="card-body">
            <div class="card-header">
              <strong>{{ typeName(item) }}</strong>
              <span class="reward-badge" :class="{ claimed: item.claimed, locked: !item.claimable && !item.claimed }">
                {{ stateText(item) }}
              </span>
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

const records = ref([])
const loading = ref(true)
const receivingCard = ref(null)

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
const typeName = (item) => item.cardDays === 0 ? '新用户奖励' : item.cardDays === 1 ? '被邀请奖励' : `${item.cardDays}天卡奖励`
const stateText = (item) => item.claimed ? '已领取' : item.claimable ? '待领取' : item.qualified ? '待解锁' : '未达成'
const description = (item) => {
  if (item.cardDays === 0) return `注册并绑定账号送 ${item.rewardDays} 天会员`
  if (item.cardDays === 1) return `通过好友邀请注册，得 ${item.rewardDays} 天会员`
  return `购买 ${item.cardDays} 天卡，额外送 ${item.rewardDays} 天`
}

onMounted(fetchRecords)
</script>

<style scoped>
.activity-panel { padding: 12px 14px 24px; min-height: 180px; color: #1d1d1f; }
.loading { display: flex; justify-content: center; margin-top: 60px; }
.reward-card { display: flex; gap: 11px; align-items: center; margin-bottom: 12px; padding: 14px; border: 1px solid rgba(0,0,0,.04); border-radius: 17px; box-shadow: 0 5px 16px rgba(0,0,0,.05); }
.type-new { background: linear-gradient(135deg, #fff5f5, #ffe7e7); }
.type-invite { background: linear-gradient(135deg, #f8f3ff, #ebe1ff); }
.type-card { background: linear-gradient(135deg, #fffaf0, #ffebcc); }
.reward-card.locked { filter: saturate(.65); }
.card-icon { width: 40px; flex: 0 0 40px; font-size: 28px; text-align: center; }
.card-body { min-width: 0; flex: 1; }
.card-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.card-header strong { font-size: 14px; }
.reward-badge { padding: 2px 9px; border-radius: 999px; background: #ec6683; color: #fff; font-size: 11px; }
.reward-badge.claimed { background: #aaa; }
.reward-badge.locked { background: rgba(60,60,67,.1); color: rgba(60,60,67,.6); }
.card-body p { margin: 5px 0; color: rgba(60,60,67,.74); font-size: 13px; line-height: 1.4; }
.card-body small { display: block; margin-bottom: 4px; color: rgba(60,60,67,.48); font-size: 11px; }
.claim-btn { height: 32px; margin-top: 6px; border: 0; background: linear-gradient(135deg, #ff6767, #ff8c8c); font-size: 13px; font-weight: 650; }
.divider { display: flex; align-items: center; margin: 11px 0 14px; }
.divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: rgba(60,60,67,.12); }
.divider span { padding: 0 10px; color: rgba(60,60,67,.54); font-size: 11px; text-align: center; }
.empty-rewards { padding: 48px 10px; color: rgba(60,60,67,.46); font-size: 13px; text-align: center; }
</style>

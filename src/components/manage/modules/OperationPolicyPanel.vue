<template>
  <section class="manage-module">
    <ManageModuleHeader
      title="运营策略"
      description="配置指定游戏的免费运行，以及不同卡面额的首次开卡奖励。"
    />

    <div class="manage-panel policy-section">
      <div class="policy-heading">
        <div>
          <h3>免费运行</h3>
          <p>仅对可暂停套餐生效。运行时长照常统计，但剩余时间不减少。</p>
        </div>
        <van-switch v-model="freeForm.enabled" size="22px" @change="refreshImpact" />
      </div>

      <div class="game-options" :class="{ disabled: !freeForm.enabled }">
        <label v-for="(name, gameId) in policy.games" :key="gameId" class="game-option">
          <input
            v-model="freeForm.gameIds"
            type="checkbox"
            :value="Number(gameId)"
            :disabled="!freeForm.enabled"
            @change="refreshImpact"
          />
          <span>{{ name }}</span>
        </label>
      </div>

      <div v-if="impact" class="impact-card">
        <span>运行中 {{ impact.runningAccounts }} 个账号</span>
        <strong v-if="impact.toFree">{{ impact.toFree }} 个将转为免费</strong>
        <strong v-if="impact.toBilled" class="warning">{{ impact.toBilled }} 个将恢复计费</strong>
        <span v-if="!impact.toFree && !impact.toBilled">当前运行账号不受影响</span>
      </div>

      <label class="manage-form-row full">
        <span class="manage-label">变更备注</span>
        <input v-model.trim="freeForm.remark" class="manage-input" placeholder="可选，便于后续审计" />
      </label>

      <div class="policy-actions">
        <button type="button" class="manage-btn manage-btn-primary" :disabled="savingFree" @click="saveFreePolicy">
          {{ savingFree ? '保存中…' : '保存免费运行策略' }}
        </button>
      </div>
    </div>

    <div class="manage-panel policy-section">
      <div class="policy-heading">
        <div>
          <h3>首次开卡奖励</h3>
          <p>每种卡面额首次兑换各奖励一次；修改规则不会改变已经获得的历史奖励。</p>
        </div>
      </div>

      <div class="reward-list">
        <div v-for="rule in rewardRules" :key="rule.id" class="reward-row">
          <label><span>卡面额</span><input v-model.number="rule.cardDays" type="number" min="2" class="manage-input" /></label>
          <label><span>奖励天数</span><input v-model.number="rule.rewardDays" type="number" min="1" class="manage-input" /></label>
          <label class="reward-switch"><span>启用</span><van-switch v-model="rule.enabled" size="20px" /></label>
          <button type="button" class="manage-btn manage-btn-ghost" @click="saveReward(rule)">保存</button>
        </div>
        <div class="reward-row new-rule">
          <label><span>新卡面额</span><input v-model.number="newRule.cardDays" type="number" min="2" class="manage-input" /></label>
          <label><span>奖励天数</span><input v-model.number="newRule.rewardDays" type="number" min="1" class="manage-input" /></label>
          <label class="reward-switch"><span>启用</span><van-switch v-model="newRule.enabled" size="20px" /></label>
          <button type="button" class="manage-btn manage-btn-primary" @click="saveReward(newRule)">添加</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { showConfirmDialog, showNotify } from 'vant'
import request from '@/utils/request'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'

const policy = reactive({ games: {}, freeUsage: { enabled: false, version: 0, gameIds: [] } })
const freeForm = reactive({ enabled: false, version: 0, gameIds: [], remark: '' })
const rewardRules = ref([])
const newRule = reactive({ cardDays: null, rewardDays: null, enabled: true, remark: '' })
const impact = ref(null)
const savingFree = ref(false)
let previewSequence = 0

const applyPolicy = (data) => {
  policy.games = data?.games || {}
  policy.freeUsage = data?.freeUsage || { enabled: false, version: 0, gameIds: [] }
  freeForm.enabled = Boolean(policy.freeUsage.enabled)
  freeForm.version = Number(policy.freeUsage.version || 0)
  freeForm.gameIds = [...(policy.freeUsage.gameIds || [])].map(Number)
  freeForm.remark = ''
  rewardRules.value = (data?.firstCardRewards || []).map((rule) => ({ ...rule }))
}

const refresh = async () => {
  try {
    const response = await request({ url: '/manage/operation-policy', method: 'GET' })
    if (response?.code === 200) {
      applyPolicy(response.data)
      await refreshImpact()
    }
  } catch (error) {
    showNotify({ type: 'danger', message: error?.message || '运营策略加载失败' })
  }
}

const refreshImpact = async () => {
  if (freeForm.enabled && freeForm.gameIds.length === 0) {
    impact.value = null
    return
  }
  const sequence = ++previewSequence
  const params = new URLSearchParams()
  params.append('enabled', String(freeForm.enabled))
  freeForm.gameIds.forEach((gameId) => params.append('gameIds', String(gameId)))
  try {
    const response = await request({
      url: `/manage/operation-policy/impact-preview?${params.toString()}`,
      method: 'GET',
    })
    if (sequence === previewSequence && response?.code === 200) impact.value = response.data
  } catch {
    if (sequence === previewSequence) impact.value = null
  }
}

const saveFreePolicy = async () => {
  if (freeForm.enabled && freeForm.gameIds.length === 0) {
    showNotify({ type: 'warning', message: '启用免费运行时至少选择一个游戏' })
    return
  }
  const impactText = impact.value
    ? `将有 ${impact.value.toFree} 个账号转为免费，${impact.value.toBilled} 个账号恢复计费。`
    : '当前影响人数尚未计算。'
  try {
    await showConfirmDialog({ title: '确认修改免费运行策略', message: impactText })
  } catch {
    return
  }
  savingFree.value = true
  try {
    const response = await request({
      url: '/manage/operation-policy/free-usage',
      method: 'PUT',
      data: {
        enabled: freeForm.enabled,
        expectedVersion: freeForm.version,
        gameIds: freeForm.gameIds,
        remark: freeForm.remark,
      },
    })
    if (response?.code !== 200) throw new Error(response?.remark || '保存失败')
    showNotify({ type: 'success', message: '免费运行策略已生效' })
    await refresh()
  } catch (error) {
    showNotify({ type: 'danger', message: error?.message || '免费运行策略保存失败' })
  } finally {
    savingFree.value = false
  }
}

const saveReward = async (rule) => {
  if (!Number.isInteger(Number(rule.cardDays)) || Number(rule.cardDays) <= 1
      || !Number.isInteger(Number(rule.rewardDays)) || Number(rule.rewardDays) <= 0) {
    showNotify({ type: 'warning', message: '卡面额需大于 1，奖励天数需大于 0' })
    return
  }
  try {
    const response = await request({
      url: '/manage/operation-policy/first-card-reward',
      method: 'POST',
      data: {
        id: rule.id || null,
        expectedVersion: rule.id ? rule.version : null,
        cardDays: Number(rule.cardDays),
        rewardDays: Number(rule.rewardDays),
        enabled: Boolean(rule.enabled),
        remark: rule.remark || null,
      },
    })
    if (response?.code !== 200) throw new Error(response?.remark || '保存失败')
    showNotify({ type: 'success', message: rule.id ? '奖励规则已更新' : '奖励规则已添加' })
    newRule.cardDays = null
    newRule.rewardDays = null
    newRule.enabled = true
    await refresh()
  } catch (error) {
    showNotify({ type: 'danger', message: error?.message || '奖励规则保存失败' })
  }
}

onMounted(refresh)
defineExpose({ refresh })
</script>

<style scoped>
.policy-section { padding: 20px; margin-bottom: 16px; }
.policy-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
.policy-heading h3 { margin: 0; color: #1d1d1f; font-size: 17px; }
.policy-heading p { margin: 6px 0 0; color: #6e6e73; font-size: 13px; line-height: 1.55; }
.game-options { display: flex; flex-wrap: wrap; gap: 10px; margin: 18px 0; }
.game-options.disabled { opacity: .55; }
.game-option { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px; border: 1px solid rgba(60,60,67,.12); border-radius: 12px; background: rgba(255,255,255,.72); }
.game-option input { accent-color: #ff6767; }
.impact-card { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-bottom: 16px; padding: 12px 14px; border-radius: 12px; background: rgba(52,199,89,.08); color: #3a3a3c; font-size: 13px; }
.impact-card strong { color: #16863c; }
.impact-card .warning { color: #c2410c; }
.policy-actions { display: flex; justify-content: flex-end; margin-top: 16px; }
.reward-list { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; }
.reward-row { display: grid; grid-template-columns: minmax(120px,1fr) minmax(120px,1fr) 90px auto; align-items: end; gap: 10px; padding: 12px; border: 1px solid rgba(60,60,67,.1); border-radius: 14px; }
.reward-row label { display: flex; flex-direction: column; gap: 6px; color: #6e6e73; font-size: 12px; }
.reward-row .reward-switch { align-items: center; }
.new-rule { border-style: dashed; background: rgba(255,103,103,.035); }
@media (max-width: 640px) {
  .policy-section { padding: 16px; }
  .reward-row { grid-template-columns: 1fr 1fr; }
  .reward-row .manage-btn { min-height: 40px; }
}
</style>

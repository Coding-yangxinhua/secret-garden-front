<template>
  <div class="invitation-panel">
    <section class="invite-card">
      <div class="invite-card-head">
        <div>
          <div class="invite-eyebrow">长期邀请权益</div>
          <h3>邀请好友，一起获得时长</h3>
          <p>好友完成新人任务，你得 1 天；好友解锁办卡奖励，你再得奖励天数的一半。</p>
        </div>
        <span class="invite-gift" aria-hidden="true">🎁</span>
      </div>
      <div class="invite-notice">重复注册账号后再绑定，邀请奖励无效哦。</div>

      <div class="invite-code-row">
        <span>我的邀请码</span>
        <strong>{{ invitation.inviteCode || (loadFailed ? '加载失败' : '生成中') }}</strong>
      </div>

      <div class="invite-stats">
        <div><strong>{{ invitation.claimableHours }}</strong><span>待领小时</span></div>
        <div><strong>{{ invitation.totalEarnedHours }}</strong><span>累计小时</span></div>
        <div><strong>{{ invitation.invitedCount }}</strong><span>成功邀请</span></div>
        <div><strong>{{ invitation.activatedCount }}</strong><span>完成新人任务</span></div>
      </div>

      <div v-if="loadFailed" class="load-error">
        邀请信息加载失败
        <button type="button" @click="loadInvitation">重新加载</button>
      </div>

      <div class="invite-actions">
        <button
          type="button"
          class="copy-link-btn"
          :disabled="!invitation.inviteCode"
          @click="copyInviteLink"
        >
          {{ linkCopied ? '邀请链接已复制 ✓' : '复制邀请链接' }}
        </button>
        <button
          type="button"
          class="share-btn"
          :disabled="!invitation.inviteCode"
          @click="shareInvite"
        >
          分享到微信
        </button>
      </div>

      <button
        type="button"
        class="claim-btn"
        :disabled="invitation.claimableHours <= 0 || claiming"
        @click="claimInvitation"
      >
        {{ claiming ? '领取中…' : `领取奖励到可用时长${invitation.claimableHours > 0 ? `（${invitation.claimableHours}小时）` : ''}` }}
      </button>
    </section>

    <section class="how-card">
      <h4>好友如何参加</h4>
      <ol>
        <li><span>1</span><div><strong>发送邀请链接</strong><p>复制链接或分享到微信，不需要好友手动输入邀请码。</p></div></li>
        <li><span>2</span><div><strong>好友注册并绑定账号</strong><p>邀请关系和群号会在注册时自动绑定。</p></div></li>
        <li><span>3</span><div><strong>好友领取新人奖励</strong><p>完成后你的邀请奖励会进入待领取余额。</p></div></li>
      </ol>
    </section>

    <section class="reward-detail-card">
      <div class="section-title">
        <h4>奖励明细</h4>
        <span>共 {{ invitation.rewards.length }} 条</span>
      </div>
      <div v-if="invitation.rewards.length" class="detail-list">
        <div v-for="reward in invitation.rewards" :key="reward.id" class="detail-item">
          <div class="detail-main">
            <strong>{{ reward.inviteeName || '好友' }}</strong>
            <span>{{ rewardText(reward) }}</span>
            <small>{{ formatDate(reward.gmtCreate) }}</small>
          </div>
          <div class="detail-hours">
            <strong>+{{ reward.rewardHours }} 小时</strong>
            <span :class="{ claimed: reward.status === 'CLAIMED' }">
              {{ reward.status === 'CLAIMED' ? '已领取' : '待领取' }}
            </span>
          </div>
        </div>
      </div>
      <div v-else class="empty-detail">邀请好友完成新人任务后，奖励会显示在这里</div>
    </section>
  </div>
</template>

<script setup>
import { copyText as copyClipboardText } from '@/utils/clipboard'
import { computed, onMounted, ref } from 'vue'
import { showNotify } from 'vant'
import request from '@/utils/request'
import { entryPathFor, entryProfile } from '@/config/entryContext'

const invitation = ref({
  inviteCode: '', invitedCount: 0, activatedCount: 0,
  claimableHours: 0, claimedHours: 0, totalEarnedHours: 0, rewards: [],
})
const loadFailed = ref(false)
const claiming = ref(false)
const linkCopied = ref(false)

const inviteUrl = computed(() => window.location.origin + entryPathFor('/login')
  + '?mode=register&inviteCode=' + encodeURIComponent(invitation.value.inviteCode || ''))
const brandName = computed(() => entryProfile.value.brandName)

const loadInvitation = async () => {
  try {
    const res = await request({ url: '/user/invitation/overview', method: 'GET' })
    if (res.code !== 200) throw new Error(res.remark || '邀请信息加载失败')
    invitation.value = { ...invitation.value, ...(res.data || {}), rewards: res.data?.rewards || [] }
    loadFailed.value = false
  } catch (error) {
    loadFailed.value = true
    showNotify({ type: 'danger', message: error.message || '邀请信息加载失败' })
  }
}

const copyText = async (text) => {
  if (!await copyClipboardText(text)) throw new Error('copy failed')
}

const copyInviteLink = async () => {
  try {
    await copyText(inviteUrl.value)
    linkCopied.value = true
    showNotify({ type: 'success', message: '邀请链接已复制，可直接发送给好友' })
  } catch {
    showNotify({ type: 'warning', message: '复制失败，请稍后重试' })
  }
}

const shareInvite = async () => {
  try {
    if (navigator.share) {
      await navigator.share({
        title: brandName.value + '邀请',
        text: '邀请你一起使用' + brandName.value,
        url: inviteUrl.value,
      })
      return
    }
    await copyInviteLink()
    showNotify({ type: 'primary', message: '邀请链接已复制，请打开微信发送给好友' })
  } catch (error) {
    if (error?.name === 'AbortError') return
    await copyInviteLink()
  }
}

const claimInvitation = async () => {
  claiming.value = true
  try {
    const res = await request({ url: '/user/invitation/claim', method: 'POST' })
    if (res.code !== 200) throw new Error(res.remark || '领取失败')
    showNotify({ type: 'success', message: `已领取 ${res.data?.claimedHours || 0} 小时邀请奖励` })
    await loadInvitation()
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '领取失败' })
  } finally {
    claiming.value = false
  }
}

const rewardText = (reward) => reward.rewardType === 'NEW_USER_UNLOCK'
  ? '完成新人任务奖励' : `解锁 ${reward.cardDays || 0} 天卡额外奖励`
const formatDate = (value) => value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : ''

onMounted(loadInvitation)
</script>

<style scoped>
.invitation-panel { padding: 0 18px 18px; color: #1d1d1f; }
.invite-card, .how-card, .reward-detail-card { border: 1px solid rgba(60,60,67,.07); border-radius: 21px; background: #fff; }
.invite-card { padding: 18px; background: linear-gradient(145deg, var(--theme-tint), var(--theme-tint)); box-shadow: 0 10px 28px rgba(var(--theme-primary-rgb), .08); }
.invite-card-head { display: flex; gap: 12px; align-items: flex-start; }
.invite-eyebrow { margin-bottom: 3px; color: var(--theme-action-text); font-size: 12px; font-weight: 750; }
h3, h4, p { margin: 0; }
h3 { font-size: 19px; letter-spacing: -.02em; }
.invite-card-head p { margin-top: 7px; color: rgba(60,60,67,.65); font-size: 12px; line-height: 1.55; }
.invite-notice { margin-top: 12px; padding: 9px 11px; border: 1px solid rgba(var(--theme-primary-rgb), .14); border-radius: 12px; background: rgba(255,255,255,.62); color: var(--theme-action-text); font-size: 11px; line-height: 1.45; }
.invite-gift { margin-left: auto; font-size: 34px; }
.invite-code-row { display: flex; justify-content: space-between; align-items: baseline; margin-top: 16px; padding: 12px 13px; border-radius: 14px; background: rgba(255,255,255,.78); }
.invite-code-row span { color: rgba(60,60,67,.56); font-size: 12px; }
.invite-code-row strong { color: var(--theme-action-text); font-size: 18px; letter-spacing: .1em; }
.invite-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 15px 0; text-align: center; }
.invite-stats strong, .invite-stats span { display: block; }
.invite-stats strong { font-size: 18px; }
.invite-stats span { margin-top: 3px; color: rgba(60,60,67,.52); font-size: 10px; white-space: nowrap; }
.invite-actions { display: grid; grid-template-columns: 1.15fr 1fr; gap: 9px; }
.invite-actions button, .claim-btn { min-height: 42px; border-radius: 13px; font-size: 14px; font-weight: 700; }
.copy-link-btn { border: 0; background: var(--theme-button-background); color: var(--theme-button-text); box-shadow: 0 6px 14px rgba(var(--theme-primary-rgb), .2); }
.share-btn { border: 1px solid rgba(var(--theme-primary-rgb), .18); background: rgba(255,255,255,.75); color: var(--theme-action-text); }
.claim-btn { width: 100%; margin-top: 9px; border: 0; background: rgba(255,255,255,.78); color: var(--theme-action-text); }
button:disabled { opacity: .4; box-shadow: none; }
.load-error { margin-bottom: 10px; color: #d24b64; font-size: 12px; text-align: center; }
.load-error button { margin-left: 5px; border: 0; background: transparent; color: var(--theme-action-text); font-weight: 700; }
.how-card, .reward-detail-card { margin-top: 13px; padding: 16px; }
.how-card h4, .section-title h4 { font-size: 15px; }
.how-card ol { display: flex; flex-direction: column; gap: 14px; margin: 15px 0 0; padding: 0; list-style: none; }
.how-card li { display: flex; gap: 11px; }
.how-card li > span { display: grid; width: 25px; height: 25px; flex: 0 0 25px; place-items: center; border-radius: 50%; background: var(--theme-tint); color: var(--theme-action-text); font-size: 12px; font-weight: 750; }
.how-card li strong { font-size: 13px; }
.how-card li p { margin-top: 3px; color: rgba(60,60,67,.56); font-size: 11px; line-height: 1.45; }
.section-title { display: flex; justify-content: space-between; align-items: center; }
.section-title span { color: rgba(60,60,67,.48); font-size: 11px; }
.detail-list { display: flex; flex-direction: column; gap: 9px; margin-top: 13px; }
.detail-item { display: flex; justify-content: space-between; gap: 12px; padding: 12px; border-radius: 14px; background: #f6f6f8; }
.detail-main { min-width: 0; }
.detail-main strong, .detail-main span, .detail-main small, .detail-hours strong, .detail-hours span { display: block; }
.detail-main strong { overflow: hidden; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
.detail-main span { margin-top: 3px; color: rgba(60,60,67,.65); font-size: 11px; }
.detail-main small { margin-top: 4px; color: rgba(60,60,67,.43); font-size: 10px; }
.detail-hours { flex: 0 0 auto; text-align: right; }
.detail-hours strong { color: var(--theme-action-text); font-size: 12px; }
.detail-hours span { margin-top: 5px; color: var(--theme-action-text); font-size: 10px; }
.detail-hours span.claimed { color: #999; }
.empty-detail { padding: 28px 5px 12px; color: rgba(60,60,67,.45); font-size: 12px; text-align: center; }
@media (max-width: 380px) { .invitation-panel { padding-inline: 14px; } .invite-card { padding: 15px; } .invite-stats { grid-template-columns: repeat(2, 1fr); row-gap: 8px; } .invite-stats span { font-size: 11px; } }
</style>

<template>
  <main class="trade-authorize-page">
    <section class="trade-authorize-card">
      <button class="trade-authorize-back" @click="router.push({ name: 'home' })">
        <van-icon name="arrow-left" /> 返回
      </button>
      <div class="trade-authorize-icon"><van-icon name="exchange" /></div>
      <h1>交易授权</h1>
      <p class="trade-authorize-intro">
        授权后，邀请方账号下符合条件的同游戏账号可以从你的游戏市场自动购买；实际购买账号仍须是你的游戏好友。授权不会共享登录信息，也不能修改你的配置。
      </p>

      <div v-if="loading" class="trade-authorize-state">正在验证邀请…</div>
      <div v-else-if="error" class="trade-authorize-state error">{{ error }}</div>
      <template v-else-if="preview">
        <div class="trade-authorize-buyer">
          <span>邀请来源账号</span>
          <strong>{{ preview.buyer?.nickName || '未知账号' }}</strong>
          <small>游戏 {{ preview.buyer?.gameId }} · 区服 {{ preview.buyer?.serverId || '-' }}</small>
        </div>

        <div v-if="accepted" class="trade-authorize-success">
          <van-icon name="checked" /> 授权已完成
        </div>
        <template v-else-if="preview.candidateAccounts?.length">
          <div class="trade-authorize-label">选择向邀请方开放的账号（可多选）</div>
          <van-checkbox-group v-model="selectedIds" class="trade-authorize-options">
            <van-checkbox
              v-for="account in preview.candidateAccounts"
              :key="account.userId"
              :name="String(account.userId)"
              shape="square"
              class="trade-authorize-option"
            >
              <span>{{ account.nickName }}</span>
              <small>区服 {{ account.serverId || '-' }}</small>
            </van-checkbox>
          </van-checkbox-group>
          <van-button
            block
            round
            type="primary"
            :loading="submitting"
            :disabled="selectedIds.length === 0"
            @click="accept"
          >确认授权</van-button>
        </template>
        <div v-else class="trade-authorize-state">
          没有可授权的同游戏好友账号，或这些账号已经不属于你。
        </div>
      </template>
    </section>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showNotify } from 'vant'
import request from '@/utils/request'

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const submitting = ref(false)
const preview = ref(null)
const error = ref('')
const selectedIds = ref([])
const accepted = ref(false)

const load = async () => {
  const token = route.query.token
  if (!token) {
    error.value = '邀请链接无效'
    loading.value = false
    return
  }
  try {
    const res = await request({
      url: '/market/trade/invite/preview',
      method: 'GET',
      params: { token },
    })
    if (res.code !== 200) throw new Error(res.remark || '邀请不可用')
    preview.value = res.data
    accepted.value = res.data?.status === 'ACCEPTED'
  } catch (exception) {
    error.value = exception.response?.data?.remark || '邀请不可用或已过期'
  } finally {
    loading.value = false
  }
}

const accept = async () => {
  submitting.value = true
  try {
    const res = await request({
      url: '/market/trade/invite/accept',
      method: 'POST',
      data: { token: route.query.token, sellerUserIds: selectedIds.value },
    })
    if (res.code !== 200) throw new Error(res.remark || '授权失败')
    accepted.value = true
    showNotify({ type: 'success', message: '交易授权已生效' })
  } catch (exception) {
    showNotify({
      type: 'danger',
      message: exception.response?.data?.remark || exception.message || '授权失败',
    })
  } finally {
    submitting.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.trade-authorize-page { min-height: 100vh; box-sizing: border-box; display: grid; place-items: center; padding: 28px 16px; background: linear-gradient(160deg, #fff7f8 0%, #f5f7fb 55%, #eef5ff 100%); }
.trade-authorize-card { width: min(480px, 100%); box-sizing: border-box; padding: 22px; border: 1px solid rgba(255,255,255,.8); border-radius: 24px; background: rgba(255,255,255,.82); box-shadow: 0 18px 55px rgba(37,45,70,.12); backdrop-filter: blur(24px); }
.trade-authorize-back { border: 0; padding: 5px 0; color: #6e6e73; background: transparent; font-size: 13px; }
.trade-authorize-icon { width: 52px; height: 52px; display: grid; place-items: center; margin: 16px auto 10px; border-radius: 16px; color: #fff; background: linear-gradient(145deg, #ff7b8c, #ff4e68); font-size: 25px; box-shadow: 0 8px 22px rgba(255,78,104,.25); }
h1 { margin: 0; text-align: center; color: #1d1d1f; font-size: 24px; }
.trade-authorize-intro { margin: 10px 4px 20px; color: #6e6e73; font-size: 13px; line-height: 1.65; text-align: center; }
.trade-authorize-buyer { display: flex; flex-direction: column; gap: 3px; padding: 14px; margin-bottom: 18px; border-radius: 15px; background: rgba(118,118,128,.07); }
.trade-authorize-buyer span, .trade-authorize-buyer small { color: #8e8e93; font-size: 12px; }
.trade-authorize-buyer strong { color: #1d1d1f; font-size: 16px; }
.trade-authorize-label { margin: 0 4px 8px; color: #6e6e73; font-size: 13px; font-weight: 600; }
.trade-authorize-options { margin-bottom: 18px; }
.trade-authorize-option { padding: 12px; margin-bottom: 7px; border-radius: 13px; background: rgba(118,118,128,.06); }
.trade-authorize-option :deep(.van-checkbox__label) { flex: 1; display: flex; justify-content: space-between; gap: 8px; }
.trade-authorize-option small { color: #8e8e93; }
.trade-authorize-state, .trade-authorize-success { padding: 28px 10px; color: #8e8e93; text-align: center; }
.trade-authorize-state.error { color: #ff3b30; }
.trade-authorize-success { color: #34c759; font-weight: 600; }
</style>

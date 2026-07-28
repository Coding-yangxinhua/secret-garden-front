<template>
  <ModernSheet v-model="show" title="交易授权">
    <div class="trade-auth-content">
      <div v-if="loading" class="trade-auth-empty">正在加载…</div>
      <template v-else>
        <section class="trade-auth-section">
          <div class="trade-auth-heading">我授权的账号</div>
          <div v-if="grantedByMe.length === 0" class="trade-auth-empty">暂无授权</div>
          <article v-for="item in grantedByMe" :key="item.authorizationId" class="trade-auth-card">
            <div class="trade-auth-main">
              <strong>{{ item.seller?.nickName || '未知账号' }}</strong>
              <span>允许对方账号下的同游戏好友自动交易</span>
            </div>
            <button v-if="item.status === 'ACTIVE'" class="trade-auth-revoke" @click="revoke(item)">
              取消授权
            </button>
            <span v-else class="trade-auth-status">已取消</span>
          </article>
        </section>

        <section class="trade-auth-section">
          <div class="trade-auth-heading">授权给我的账号</div>
          <div v-if="grantedToMe.length === 0" class="trade-auth-empty">暂无授权</div>
          <article v-for="item in grantedToMe" :key="item.authorizationId" class="trade-auth-card">
            <div class="trade-auth-main">
              <strong>{{ item.seller?.nickName || '未知账号' }}</strong>
              <span>你账号下的同游戏好友可使用</span>
            </div>
            <span class="trade-auth-status">{{ item.status === 'ACTIVE' ? '有效' : '已取消' }}</span>
          </article>
        </section>
      </template>
    </div>
  </ModernSheet>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { showConfirmDialog, showNotify } from 'vant'
import ModernSheet from './ModernSheet.vue'
import request from '@/utils/request'

const props = defineProps({ modelValue: { type: Boolean, default: false } })
const emit = defineEmits(['update:modelValue'])
const show = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})
const loading = ref(false)
const grantedByMe = ref([])
const grantedToMe = ref([])

const load = async () => {
  loading.value = true
  try {
    const res = await request({ url: '/market/trade/authorization/overview', method: 'GET' })
    grantedByMe.value = res.code === 200 ? res.data?.grantedByMe || [] : []
    grantedToMe.value = res.code === 200 ? res.data?.grantedToMe || [] : []
  } catch {
    grantedByMe.value = []
    grantedToMe.value = []
    showNotify({ type: 'danger', message: '交易授权加载失败' })
  } finally {
    loading.value = false
  }
}

const revoke = async (item) => {
  try {
    await showConfirmDialog({
      title: '取消交易授权',
      message: '取消后，对方账号下的所有游戏账号都不能再使用这条授权自动购买该账号的商品。',
      confirmButtonText: '取消授权',
    })
    const res = await request({
      url: `/market/trade/authorization/${item.authorizationId}/revoke`,
      method: 'POST',
    })
    if (res.code !== 200) throw new Error(res.remark || '取消失败')
    showNotify({ type: 'success', message: '授权已取消' })
    await load()
  } catch (error) {
    if (error === 'cancel') return
    showNotify({ type: 'danger', message: error.message || '取消授权失败' })
  }
}

watch(show, (value) => {
  if (value) load()
})
</script>

<style scoped>
.trade-auth-content { padding: 0 16px 12px; }
.trade-auth-section + .trade-auth-section { margin-top: 18px; }
.trade-auth-heading { margin: 0 4px 8px; color: #6e6e73; font-size: 13px; font-weight: 600; }
.trade-auth-card { display: flex; align-items: center; gap: 12px; padding: 13px 14px; margin-bottom: 8px; border-radius: 14px; background: rgba(118, 118, 128, 0.07); }
.trade-auth-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.trade-auth-main strong { color: #1d1d1f; font-size: 15px; }
.trade-auth-main span, .trade-auth-status { color: #86868b; font-size: 12px; }
.trade-auth-revoke { border: 0; border-radius: 999px; padding: 7px 10px; color: #ff3b30; background: rgba(255, 59, 48, 0.09); font-size: 12px; font-weight: 600; }
.trade-auth-empty { padding: 24px 12px; text-align: center; color: #8e8e93; font-size: 14px; }
</style>

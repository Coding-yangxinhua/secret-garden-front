<template>
  <section class="manage-module account-manage">
    <ManageModuleHeader title="账号管理" description="统一管理系统账号、游戏账号归属与排查入口。" />

    <div class="manage-panel account-toolbar">
      <div class="manage-search-row">
        <div class="manage-form-row">
          <label class="manage-label" for="account-keyword">搜索账号</label>
          <input id="account-keyword" v-model.trim="keyword" class="manage-input" type="search"
            placeholder="ID、用户名、昵称或 OpenID" @keyup.enter="searchAccounts" />
        </div>
        <div class="manage-toolbar-actions">
          <button class="manage-btn manage-btn-primary" type="button" :disabled="loading || !keyword" @click="searchAccounts">
            {{ loading ? '查询中...' : '查询' }}
          </button>
          <button class="manage-btn manage-btn-ghost" type="button" @click="openBindSheet()">绑定游戏账号</button>
        </div>
      </div>
    </div>

    <div class="manage-panel" v-if="searched">
      <ManageModuleHeader title="系统账号" :description="`${systemAccounts.length} 个匹配结果`" />
      <div v-if="systemAccounts.length" class="account-groups">
        <article v-for="account in systemAccounts" :key="account.id" class="account-group">
          <header class="account-group-head">
            <div class="account-identity">
              <strong>{{ account.nickName || account.userName || '未命名账号' }}</strong>
              <span class="account-identity-meta">{{ account.userName || '-' }}</span>
              <span class="account-identity-password">密码：{{ account.password || '-' }}</span>
            </div>
            <div class="account-group-actions">
              <button class="manage-btn manage-btn-ghost" type="button" @click="resetPassword(account)">重置密码</button>
              <button class="manage-btn manage-btn-ghost" type="button" @click="setPassword(account)">指定密码</button>
              <button class="manage-btn manage-btn-ghost" type="button" @click="addReward(account)">补发新人奖励</button>
              <button class="manage-btn manage-btn-primary" type="button" @click="openBindSheet(account.id)">绑定账号</button>
            </div>
          </header>
          <div v-if="account.gameAccounts?.length" class="game-account-list">
            <div v-for="game in account.gameAccounts" :key="game.id" class="game-account-row">
              <div class="game-account-main">
                <strong>{{ game.nickName || game.userName || '未命名游戏账号' }}</strong>
                <span class="game-account-meta">{{ gameLabel(game.gameId) }}<em>{{ game.userName || '-' }}</em></span>
                <small class="game-account-status"><i>{{ statusLabel(game) }}</i><i>节点 {{ game.assignedNode || '-' }}</i></small>
              </div>
              <div class="game-account-actions">
                <button class="manage-btn manage-btn-ghost" type="button" @click="inspectUser(game)">排查</button>
                <button class="manage-btn manage-btn-ghost" type="button" @click="openBindSheet(account.id, game, account.id)">修改归属</button>
                <button class="manage-btn manage-btn-danger" type="button" @click="unbindGame(game, account)">解除绑定</button>
              </div>
            </div>
          </div>
          <ManageEmptyState v-else title="暂无游戏账号" description="可直接绑定一个已存在或新的游戏账号。" />
        </article>
      </div>
      <ManageEmptyState v-else title="没有匹配的系统账号" description="可以继续按游戏账号信息搜索。" />
    </div>

    <div class="manage-panel" v-if="unboundAccounts.length">
      <ManageModuleHeader title="未绑定游戏账号" description="搜索到但尚未归属系统账号的游戏账号。" />
      <div class="game-account-list">
        <div v-for="game in unboundAccounts" :key="game.id" class="game-account-row">
          <div class="game-account-main"><strong>{{ game.nickName || game.userName || '未命名游戏账号' }}</strong><span class="game-account-meta">{{ gameLabel(game.gameId) }}<em>{{ game.userName || '-' }}</em></span></div>
          <div class="game-account-actions"><button class="manage-btn manage-btn-primary" type="button" @click="openBindSheet(null, game)">绑定到系统账号</button></div>
        </div>
      </div>
    </div>

    <ModernSheet v-model="showBindSheet" title="绑定游戏账号" :swipe-to-close="false">
      <form class="manage-sheet-form" @submit.prevent="submitBind">
        <div class="manage-form-grid">
          <label class="manage-form-row"><span class="manage-label">游戏</span><select v-model.number="bindForm.gameId" class="manage-select"><option :value="1">秘密花园</option><option :value="2">深海花园</option><option :value="3">我的花园世界</option><option :value="4">奇幻果园</option></select></label>
          <label class="manage-form-row"><span class="manage-label">游戏账号</span><input v-model.trim="bindForm.userName" class="manage-input" required /></label>
          <label class="manage-form-row"><span class="manage-label">游戏密码</span><input v-model="bindForm.password" class="manage-input" type="password" :placeholder="bindForm.gameUserId ? '***  留空保持已保存密码' : '输入游戏密码'" :required="!bindForm.gameUserId" /></label>
          <div class="manage-form-row target-account-picker">
            <span class="manage-label">目标系统账号</span>
            <div class="target-account-search"><input v-model.trim="targetKeyword" class="manage-input" placeholder="搜索用户名、昵称或 ID" @keyup.enter="searchTargetAccounts" /><button class="manage-btn manage-btn-ghost" type="button" :disabled="targetLoading || !targetKeyword" @click="searchTargetAccounts">{{ targetLoading ? '查询中...' : '搜索' }}</button></div>
            <div v-if="targetAccounts.length" class="target-account-options">
              <button v-for="account in targetAccounts" :key="account.id" class="target-account-option" :class="{ selected: String(bindForm.targetSystemUserId) === String(account.id) }" type="button" @click="selectTargetAccount(account)">
                <span><strong>{{ account.nickName || account.userName || '未命名账号' }}</strong><small>{{ account.userName || '-' }}</small></span><em>{{ String(bindForm.targetSystemUserId) === String(account.id) ? '已选择' : '选择' }}</em>
              </button>
            </div>
            <div v-if="selectedTargetAccount" class="selected-target-account">已选择：{{ selectedTargetAccount.userName }}</div>
          </div>
          <label class="manage-form-row full"><span class="manage-label">操作原因（可选）</span><input v-model.trim="bindForm.reason" class="manage-input" placeholder="例如：用户反馈归属错误" /></label>
        </div>
        <div class="manage-sheet-footer"><button class="manage-btn manage-btn-ghost" type="button" @click="showBindSheet = false">取消</button><button class="manage-btn manage-btn-primary" type="submit" :disabled="binding">{{ binding ? '验证并绑定中...' : '验证并绑定' }}</button></div>
      </form>
    </ModernSheet>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showNotify } from 'vant'
import request from '@/utils/request'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'
import ModernSheet from '@/components/ModernSheet.vue'
import { copyText } from '@/utils/clipboard'

const route = useRoute(); const router = useRouter()
const keyword = ref(String(route.query.gameUserKeyword || '')); const searched = ref(false); const loading = ref(false); const binding = ref(false); const showBindSheet = ref(false); const targetKeyword = ref(''); const targetAccounts = ref([]); const targetLoading = ref(false); const selectedTargetAccount = ref(null)
const systemAccounts = ref([]); const unboundAccounts = ref([])
const bindForm = reactive({ gameUserId: null, expectedSystemUserId: null, targetSystemUserId: '', gameId: 3, userName: '', password: '', reason: '' })
const ok = (res) => [0, 200, '0', '200'].includes(res?.code); const message = (res, fallback) => res?.remark || res?.message || res?.msg || fallback
const gameLabel = (id) => ({ 1: '秘密花园', 2: '深海花园', 3: '我的花园世界', 4: '奇幻果园' })[Number(id)] || `游戏 ${id}`
const phase = (p) => ({ RUNNING: '运行中', STARTING: '启动中', RECOVERING: '恢复中', WAITING: '等待中', STOPPING: '停止中', ACTION_REQUIRED: '需处理', PAUSED: '已暂停' })[p] || '未运行'
const statusLabel = (user) => phase(user?.sessionState?.displayPhase)

const searchAccounts = async () => {
  if (!keyword.value) return
  loading.value = true; searched.value = true
  try {
    const res = await request({ url: '/manage/account/search', method: 'GET', params: { keyword: keyword.value } })
    if (!ok(res)) throw new Error(message(res, '查询失败'))
    systemAccounts.value = res.data?.systemAccounts || []; unboundAccounts.value = res.data?.unboundGameAccounts || []
    await router.replace({ query: { ...route.query, tab: 'gameUser', gameUserKeyword: keyword.value } })
  } catch (e) { systemAccounts.value = []; unboundAccounts.value = []; showNotify({ type: 'danger', message: e.message || '查询失败' }) } finally { loading.value = false }
}
const openBindSheet = (ownerId = null, game = null, currentOwnerId = null) => {
  const owner = ownerId ? systemAccounts.value.find((item) => String(item.id) === String(ownerId)) || null : null
  Object.assign(bindForm, { gameUserId: game?.id || null, expectedSystemUserId: game ? (currentOwnerId || game.systemUserId || null) : null, targetSystemUserId: ownerId || '', gameId: game?.gameId || 3, userName: game?.userName || '', password: '', reason: '' }); targetKeyword.value = owner?.userName || ''; targetAccounts.value = []; selectedTargetAccount.value = owner; showBindSheet.value = true
}
const searchTargetAccounts = async () => {
  if (!targetKeyword.value) return
  targetLoading.value = true
  try { const res = await request({ url: '/manage/account/search', method: 'GET', params: { keyword: targetKeyword.value } }); if (!ok(res)) throw new Error(message(res, '系统账号查询失败')); targetAccounts.value = res.data?.systemAccounts || [] } catch (e) { targetAccounts.value = []; showNotify({ type: 'danger', message: e.message || '系统账号查询失败' }) } finally { targetLoading.value = false }
}
const selectTargetAccount = (account) => { if (!account?.id || !account.userName) return; bindForm.targetSystemUserId = String(account.id); selectedTargetAccount.value = account; targetAccounts.value = [] }
const submitBind = async () => {
  const selectedId = selectedTargetAccount.value?.id || bindForm.targetSystemUserId
  if (!selectedId) { showNotify({ type: 'warning', message: '请选择目标系统账号' }); return }
  binding.value = true
  try {
    const payload = { ...bindForm, targetSystemUserId: String(selectedId), expectedSystemUserId: bindForm.expectedSystemUserId ? String(bindForm.expectedSystemUserId) : null }
    const res = await request({ url: '/manage/account/game-user/bind', method: 'POST', data: payload })
    if (!ok(res)) throw new Error(message(res, '绑定失败'))
    showBindSheet.value = false; showNotify({ type: 'success', message: '绑定成功' }); await searchAccounts()
  } catch (e) { showNotify({ type: 'danger', message: e.message || '绑定失败' }) } finally { binding.value = false }
}
const unbindGame = async (game, account) => {
  if (!window.confirm(`确认解除“${game.nickName || game.userName}”的绑定吗？`)) return
  try { const res = await request({ url: `/manage/account/game-user/${game.id}/unbind`, method: 'POST', data: { expectedSystemUserId: account.id } }); if (!ok(res)) throw new Error(message(res, '解除绑定失败')); showNotify({ type: 'success', message: '已解除绑定' }); await searchAccounts() } catch (e) { showNotify({ type: 'danger', message: e.message || '解除绑定失败' }) }
}
const finishPasswordReset = async (account, newPassword, label = '密码') => {
  const copied = await copyText(newPassword)
  showNotify({ type: 'success', message: copied ? `${label}成功并已复制：${newPassword}` : `${label}成功：${newPassword}` })
  account.password = newPassword
}
const resetPassword = async (account) => {
  if (!window.confirm(`确认重置“${account.nickName || account.userName}”的密码吗？`)) return
  try {
    const res = await request({ url: `/manage/account/system-user/${account.id}/reset-password`, method: 'POST' })
    if (!ok(res)) throw new Error(message(res, '重置失败'))
    await finishPasswordReset(account, res.data?.newPassword, '随机密码重置')
  } catch (e) { showNotify({ type: 'danger', message: e.message || '重置失败' }) }
}
const setPassword = async (account) => {
  const newPassword = window.prompt(`请输入“${account.nickName || account.userName}”的新密码（6-14位）：`, '')
  if (newPassword === null) return
  if (!newPassword) { showNotify({ type: 'warning', message: '密码不能为空' }); return }
  try {
    const res = await request({
      url: `/manage/account/system-user/${account.id}/reset-password`,
      method: 'POST',
      data: { newPassword },
    })
    if (!ok(res)) throw new Error(message(res, '设置密码失败'))
    await finishPasswordReset(account, res.data?.newPassword, '指定密码设置')
  } catch (e) { showNotify({ type: 'danger', message: e.message || '设置密码失败' }) }
}
const addReward = async (account) => {
  if (!window.confirm(`确认给“${account.nickName || account.userName}”补发新人奖励吗？`)) return
  try { const res = await request({ url: `/manage/account/system-user/${account.id}/extra-reward`, method: 'POST' }); if (!ok(res)) throw new Error(message(res, '补发失败')); showNotify({ type: 'success', message: '新人奖励已补发' }) } catch (e) { showNotify({ type: 'danger', message: e.message || '补发失败' }) }
}
const inspectUser = (game) => router.push({ name: 'manageInspect', query: { accountId: String(game.id), gameUserKeyword: keyword.value || undefined } })
onMounted(() => { if (keyword.value) searchAccounts() })
defineExpose({ refresh: searchAccounts })
</script>

<style scoped>
.account-toolbar { padding-bottom: 12px; }
.manage-toolbar-actions, .account-group-actions, .game-account-actions, .manage-sheet-footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.account-groups, .game-account-list { display: grid; gap: 10px; }
.account-group { border: 1px solid var(--manage-border); border-radius: 8px; overflow: hidden; background: #fff; }
.account-group-head { display: grid; gap: 11px; padding: 13px; background: #f8fbff; border-bottom: 1px solid var(--manage-border); }
.account-identity, .game-account-main { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0; }
.account-identity strong, .game-account-main strong { display: block; max-width: 100%; font-size: 14px; line-height: 1.35; color: var(--manage-text); overflow-wrap: anywhere; }
.account-identity-meta, .game-account-meta, .game-account-status { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; color: var(--manage-muted); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
.account-identity-password { color: var(--manage-text); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
.account-identity-meta em, .game-account-meta em, .game-account-status i { font-style: normal; }
.account-identity-meta em::before, .game-account-meta em::before, .game-account-status i::before { content: '·'; margin-right: 7px; color: #a8b3c2; }
.account-group-actions { padding-top: 2px; }
.game-account-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 18px; padding: 13px; border-bottom: 1px solid #edf1f5; }
.game-account-row:last-child { border-bottom: 0; }
.game-account-actions { justify-content: flex-end; flex-wrap: nowrap; }
.manage-sheet-form { padding: 4px 20px calc(18px + env(safe-area-inset-bottom)); }
.manage-sheet-footer { justify-content: flex-end; margin-top: 16px; }
.target-account-search { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
.target-account-options { display: grid; gap: 4px; max-height: 180px; overflow: auto; padding: 4px; border: 1px solid var(--manage-border); border-radius: 7px; background: #f8fbff; }
.target-account-option { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 10px; border: 1px solid transparent; border-radius: 6px; background: #fff; color: var(--manage-text); text-align: left; cursor: pointer; }
.target-account-option:hover, .target-account-option.selected { border-color: #bfdbfe; background: var(--manage-accent-soft); }
.target-account-option span { display: grid; gap: 2px; min-width: 0; }
.target-account-option strong, .target-account-option small { overflow-wrap: anywhere; }
.target-account-option small, .target-account-option em, .selected-target-account { color: var(--manage-muted); font-size: 12px; font-style: normal; }
.selected-target-account { padding: 7px 9px; border-radius: 6px; background: #f0fdf4; color: #166534; }
.manage-btn:active { transform: scale(.97); }
@media (max-width: 768px) { .account-group-head, .game-account-row { grid-template-columns: 1fr; gap: 10px; } .account-group-actions, .game-account-actions { justify-content: flex-start; flex-wrap: wrap; } .game-account-actions .manage-btn { flex: 1 1 auto; } .manage-sheet-form { padding-inline: 12px; } }
@media (prefers-reduced-motion: reduce) { .manage-btn { transition: none; } .manage-btn:active { transform: none; } }
</style>

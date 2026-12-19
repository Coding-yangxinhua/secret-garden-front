<template>
  <ModernSheet
    :model-value="modelValue"
    :title="sheetTitle"
    :fill="true"
    :swipe-to-close="false"
    :popup-style="{ height: 'min(760px, 92vh)' }"
    @update:model-value="emit('update:modelValue', $event)"
    @closed="reset"
  >
    <div class="conversation-shell">
      <div ref="messageScroll" class="message-scroll" data-sheet-scroll>
        <div v-if="loading" class="conversation-state">
          <van-loading size="20" color="#8e8e93" />
          <span>正在加载对话</span>
        </div>
        <div v-else-if="loadError" class="conversation-state">
          <span>对话加载失败</span>
          <button type="button" @click="loadMessages">重新加载</button>
        </div>
        <template v-else>
          <div class="ticket-context">
            <div class="context-tags">
              <span :class="feedback?.type === 2 ? 'bug' : 'suggestion'">
                {{ feedback?.type === 2 ? '功能紧急关闭' : 'Bug 与优化' }}
              </span>
              <span :class="`status-${feedback?.status}`">{{ statusText(feedback?.status) }}</span>
            </div>
          </div>

          <div class="message-list">
            <div
              v-for="message in messages"
              :key="message.id"
              class="message-row"
              :class="{ own: isOwn(message), system: message.messageType === 'STATUS' }"
            >
              <template v-if="message.messageType === 'STATUS'">
                <div class="status-message">
                  <span>{{ message.content }}</span>
                  <time>{{ formatTime(message.gmtCreate) }}</time>
                </div>
              </template>
              <template v-else>
                <div class="message-group">
                  <span class="sender-name">{{ senderName(message) }}</span>
                  <div class="message-bubble">{{ message.content }}</div>
                  <time>{{ formatTime(message.gmtCreate) }}</time>
                </div>
              </template>
            </div>
          </div>
        </template>
      </div>

      <div class="reply-composer">
        <textarea
          v-model="replyContent"
          :maxlength="1000"
          rows="1"
          :placeholder="admin ? '回复用户（不会自动结案）' : '继续补充问题或回复管理员'"
          @keydown.enter.exact.prevent="submitReply"
        ></textarea>
        <button
          type="button"
          :disabled="!replyContent.trim() || sending"
          @click="submitReply"
        >
          <van-loading v-if="sending" size="15" color="#fff" />
          <span v-else>发送</span>
        </button>
      </div>
      <div class="modern-sheet-safe-bottom"></div>
    </div>
  </ModernSheet>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { showNotify } from 'vant'
import ModernSheet from './ModernSheet.vue'
import request from '@/utils/request'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  feedback: { type: Object, default: null },
  admin: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'updated', 'read'])
const messages = ref([])
const loading = ref(false)
const loadError = ref(false)
const sending = ref(false)
const replyContent = ref('')
const messageScroll = ref(null)

const sheetTitle = computed(() => (props.feedback?.id ? `反馈 #${props.feedback.id}` : '反馈对话'))

const statusText = (status) => {
  if (status === 1) return props.admin ? '已处理' : '已解决'
  if (status === 2) return props.admin ? '已忽略' : '已关闭'
  if (props.admin) return '待处理'
  return props.feedback?.latestMessageSenderType === 'ADMIN' ? '沟通中' : '等待回复'
}

const baseUrl = computed(() => (props.admin ? '/manage/feedback' : '/feedback'))

const isOwn = (message) =>
  props.admin ? message.senderType === 'ADMIN' : message.senderType === 'USER'

const senderName = (message) => {
  if (message.senderType === 'USER') return props.admin ? '用户' : '我'
  if (message.senderType === 'ADMIN') return props.admin ? '管理员' : '客服'
  return '系统'
}

const formatTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const scrollToLatest = async () => {
  await nextTick()
  if (messageScroll.value) messageScroll.value.scrollTop = messageScroll.value.scrollHeight
}

const markRead = async () => {
  if (!props.feedback?.id) return
  try {
    await request({ url: `${baseUrl.value}/${props.feedback.id}/read`, method: 'POST' })
    emit('read', props.feedback.id)
  } catch {
    // Reading is best-effort; the conversation itself remains usable.
  }
}

const loadMessages = async () => {
  if (!props.feedback?.id) return
  loading.value = true
  loadError.value = false
  try {
    const res = await request({
      url: `${baseUrl.value}/${props.feedback.id}/messages`,
      method: 'GET',
    })
    if (res.code !== 200) throw new Error(res.remark || '加载失败')
    messages.value = res.data || []
    loading.value = false
    await scrollToLatest()
    await markRead()
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

const submitReply = async () => {
  const content = replyContent.value.trim()
  if (!content || sending.value) return
  sending.value = true
  try {
    const res = await request({
      url: `${baseUrl.value}/${props.feedback.id}/reply`,
      method: 'POST',
      data: { content },
    })
    if (res.code !== 200) throw new Error(res.remark || '发送失败')
    replyContent.value = ''
    await loadMessages()
    emit('updated', props.feedback.id)
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '发送失败' })
  } finally {
    sending.value = false
  }
}

const reset = () => {
  messages.value = []
  replyContent.value = ''
  loadError.value = false
}

watch(
  () => [props.modelValue, props.feedback?.id],
  ([visible]) => {
    if (visible) loadMessages()
  },
)
</script>

<style scoped>
.conversation-shell { display: flex; min-height: 0; flex: 1; flex-direction: column; }
.message-scroll { min-height: 0; flex: 1; overflow-y: auto; padding: 0 14px 18px; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
.ticket-context { display: flex; justify-content: center; padding: 2px 0 14px; }
.context-tags { display: flex; gap: 6px; }
.context-tags span { padding: 4px 9px; border-radius: 999px; color: #6e6e73; background: rgba(142, 142, 147, 0.12); font-size: 11px; font-weight: 650; }
.context-tags .bug { color: #b42318; background: rgba(255, 59, 48, 0.1); }
.context-tags .suggestion, .context-tags .status-1 { color: #156f3b; background: rgba(52, 199, 89, 0.12); }
.context-tags .status-0 { color: #725200; background: rgba(255, 204, 0, 0.15); }
.message-list { display: flex; flex-direction: column; gap: 13px; }
.message-row { display: flex; justify-content: flex-start; }
.message-row.own { justify-content: flex-end; }
.message-row.system { justify-content: center; padding: 3px 0; }
.message-group { display: flex; max-width: min(78%, 520px); flex-direction: column; align-items: flex-start; gap: 4px; }
.own .message-group { align-items: flex-end; }
.sender-name, .message-group time { padding: 0 4px; color: rgba(60, 60, 67, 0.48); font-size: 10px; }
.message-bubble { padding: 9px 12px; border-radius: 17px 17px 17px 5px; color: #1d1d1f; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); font-size: 14px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.own .message-bubble { border-radius: 17px 17px 5px; color: var(--theme-button-text); background: var(--theme-button-background); }
.status-message { display: flex; max-width: 88%; flex-direction: column; align-items: center; gap: 3px; padding: 7px 11px; border-radius: 11px; color: #6e6e73; background: rgba(142, 142, 147, 0.1); font-size: 11px; line-height: 1.45; text-align: center; }
.status-message time { opacity: 0.66; font-size: 9px; }
.reply-composer { display: flex; align-items: flex-end; gap: 8px; padding: 10px 12px; border-top: 0.5px solid rgba(60, 60, 67, 0.16); background: rgba(250, 250, 252, 0.92); backdrop-filter: blur(20px); }
.reply-composer textarea { min-height: 38px; max-height: 100px; flex: 1; resize: none; padding: 9px 12px; border: 1px solid rgba(60, 60, 67, 0.14); border-radius: 18px; outline: none; color: #1d1d1f; background: #fff; font: inherit; font-size: 14px; line-height: 18px; }
.reply-composer textarea:focus { border-color: rgba(var(--theme-primary-rgb), 0.45); }
.reply-composer button { display: grid; width: 52px; height: 38px; place-items: center; border: 0; border-radius: 19px; color: var(--theme-button-text); background: var(--theme-button-background); font-size: 13px; font-weight: 650; }
.reply-composer button:disabled { opacity: 0.35; }
.conversation-state { display: flex; min-height: 260px; align-items: center; justify-content: center; gap: 8px; color: #8e8e93; font-size: 13px; }
.conversation-state button { border: 0; color: var(--theme-action-text); background: transparent; font: inherit; }
.modern-sheet-safe-bottom { height: env(safe-area-inset-bottom, 8px); }
@media (min-width: 768px) { .message-scroll { padding-right: 24px; padding-left: 24px; } }
</style>

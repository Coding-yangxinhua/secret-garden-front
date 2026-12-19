<template>
  <div class="checkout-card" data-sheet-scroll>
    <div v-if="loading" class="checkout-state">正在读取套餐…</div>

    <template v-else-if="!bound && catalog.canBindGroup !== false">
      <div class="checkout-hero">
        <div class="checkout-icon"><app-icon name="friends-o" size="27" /></div>
        <h1>进群有礼</h1>
        <p>绑定群号后，可直接在这里选择套餐开卡</p>
      </div>
      <div class="checkout-field">
        <span>群号</span>
        <van-field v-model="groupName" placeholder="输入群号" :border="false" clearable />
      </div>
      <button class="checkout-primary" :disabled="!groupName.trim() || binding" @click="bindGroup">
        <span v-if="binding" class="spinner" />
        <span v-else>绑定并继续</span>
      </button>
    </template>

    <template v-else-if="!order && !showHistory">
      <div class="checkout-heading">
        <div>
          <strong>选择套餐</strong>
          <small>{{ catalog.groupName }} · 支付完成后自动到账</small>
        </div>
        <div class="checkout-heading-actions">
          <a
            v-if="catalog.shopLink"
            class="direct-shop-entry"
            :href="catalog.shopLink"
            target="_blank"
            rel="noopener noreferrer"
          >无法购买时点击这里</a>
          <button class="history-entry" @click="openHistory">
            <app-icon name="orders-o" size="15" />
            我的订单
          </button>
        </div>
      </div>
      <div v-if="!products.length" class="checkout-empty">当前店铺暂未配置可售套餐</div>
      <div v-else class="plans">
        <button
          v-for="item in products"
          :key="item.id"
          class="plan"
          :class="{ selected: selected?.id === item.id }"
          @click="selected = item"
        >
          <span class="plan-copy">
            <span class="plan-title">{{ productTitle(item) }}</span>
            <span class="plan-name">{{ item.addDay }} 天 · 约 ¥{{ dailyPrice(item) }}/天</span>
          </span>
          <span class="plan-offer">
            <span class="plan-current"><strong>¥{{ money(item.price) }}</strong></span>
            <span v-if="hasOriginal(item)" class="plan-original"><del>¥{{ money(item.originalPrice) }}</del></span>
          </span>
          <span class="plan-check" aria-hidden="true">
            <app-icon v-if="selected?.id === item.id" name="success" size="13" />
          </span>
        </button>
      </div>
      <div v-if="needsContact" class="checkout-field contact-field">
        <span>联系方式</span>
        <van-field v-model="contact" placeholder="用于查询订单" :border="false" clearable />
      </div>
      <div class="order-config">
        <div class="checkout-option-row">
          <span>支付方式</span>
          <div class="channel-list">
            <button v-for="channel in paymentChannels" :key="channel.id" type="button" class="channel-option"
              :class="{ selected: selectedChannel?.id === channel.id }" @click="selectedChannel = channel">
              <span class="channel-mark" :class="channelKind(channel)" aria-hidden="true">
                <span class="channel-fallback">{{ channelGlyph(channel) }}</span>
                <img v-if="channel.icon" :src="channel.icon" alt="" @error="hideChannelIcon" />
              </span>
              <span>{{ channel.name || channel.typeName || '支付' }}</span>
              <app-icon v-if="selectedChannel?.id === channel.id" name="success" size="12" />
            </button>
          </div>
        </div>
        <div class="checkout-option-row quantity-row">
          <span>购买数量</span>
          <div class="quantity-control">
            <button type="button" aria-label="减少数量" :disabled="quantity <= 1" @click="quantity--">
              <app-icon name="minus" size="14" />
            </button>
            <strong>{{ quantity }}</strong>
            <button type="button" aria-label="增加数量" :disabled="quantity >= 10" @click="quantity++">
              <app-icon name="plus" size="14" />
            </button>
          </div>
        </div>
      </div>
      <div class="purchase-bar">
        <div class="purchase-total">
          <small>合计</small>
          <strong>¥{{ totalAmount }}</strong>
        </div>
        <button class="checkout-primary purchase-action" :disabled="!selected || !selectedChannel || creating" @click="createOrder">
          <span v-if="creating" class="spinner" />
          <span v-else>{{ purchaseAction }}</span>
        </button>
      </div>
    </template>

    <template v-else-if="showHistory">
      <div class="history-heading subview-heading">
        <button class="icon-button" aria-label="返回套餐" @click="showHistory = false">
          <app-icon name="arrow-left" size="19" />
        </button>
        <div>
          <strong>我的订单</strong>
          <small>支付与到账记录</small>
        </div>
      </div>
      <div v-if="historyLoading && !historyOrders.length" class="checkout-state">正在读取订单…</div>
      <div v-else-if="!historyOrders.length" class="checkout-empty">还没有开卡订单</div>
      <div v-else class="order-list">
        <button v-for="item in historyOrders" :key="item.id" class="order-row" @click="openOrder(item)">
          <span class="order-row-main">
          <strong>{{ item.productName || `${item.addDay}天套餐` }} ×{{ item.quantity || 1 }}</strong>
          <small>{{ formatDate(item.createdAt) }} · {{ item.tradeNo || '订单创建中' }}</small>
          </span>
          <span class="order-row-side">
            <strong>¥{{ money(item.totalAmount ?? item.saleAmount) }}</strong>
            <small :class="['history-status', statusTone(item.status)]">{{ statusText(item.status) }}</small>
          </span>
          <app-icon name="arrow" color="#c7c7cc" size="15" />
        </button>
        <button v-if="historyOrders.length < historyTotal" class="checkout-ghost history-more" :disabled="historyLoading" @click.stop="loadMoreOrders">
          {{ historyLoading ? '加载中…' : '加载更多' }}
        </button>
      </div>
    </template>

    <template v-else>
      <div v-if="!['DELIVERED', 'REDEEMED', 'COMPLETED'].includes(order.status)" class="order-heading subview-heading">
        <span class="order-status-dot" :class="order.status.toLowerCase()" />
        <div>
          <strong>{{ statusTitle }}</strong>
          <small>{{ order.addDay }}天套餐 · {{ order.tradeNo || '订单创建中' }}</small>
        </div>
      </div>
      <div v-if="isPaying" class="pay-panel">
        <div class="pay-amount">
          <small>{{ order.productName || `${order.addDay}天套餐` }} ×{{ order.quantity || 1 }}</small>
          <strong>¥{{ money(order.totalAmount) }}</strong>
        </div>
        <canvas ref="qrCanvas" class="pay-qr" />
        <div v-if="order.expiresAt" class="pay-expiry" :class="{ expired: expirySeconds <= 0 }">
          <strong>{{ expiryLabel }}</strong>
          <span>{{ expirySeconds > 0 ? '二维码剩余有效时间' : '二维码已过期' }}</span>
          <small>有效至 {{ formatDate(order.expiresAt) }}</small>
        </div>
        <p class="pay-hint">请使用{{ order.payChannelName || '所选应用' }}扫码支付</p>
        <a v-if="order.payUrl" class="pay-open" :href="order.payUrl" target="_blank" rel="noopener">无法扫码？打开支付页</a>
        <div class="pay-actions">
          <button type="button" class="pay-back" @click="resetOrder"><app-icon name="arrow-left" size="14" /> 返回套餐</button>
          <button type="button" class="pay-redeem" @click="emit('goExchange')">已有卡密？去兑换</button>
        </div>
      </div>
      <div v-else-if="['DELIVERED', 'REDEEMED', 'COMPLETED'].includes(order.status)" class="success-panel">
        <div class="success-hero">
          <div class="success-icon" aria-hidden="true">✓</div>
          <div class="success-copy">
            <strong>{{ isRedeemedOrder ? '开卡成功' : '支付成功' }}</strong>
            <p>{{ isRedeemedOrder ? `已到账 ${orderGrantDays} 天使用时长` : `卡密已准备好，共 ${orderCardCount} 张` }}</p>
          </div>
        </div>
        <div class="receipt-summary">
          <div><span>套餐</span><strong>{{ order.productName || `${order.addDay}天套餐` }} ×{{ order.quantity || 1 }}</strong></div>
          <div v-if="order.totalAmount != null"><span>实付</span><strong>¥{{ money(order.totalAmount) }}</strong></div>
          <button v-if="order.tradeNo" type="button" @click="copyText(order.tradeNo)">
            <span>订单号</span>
            <span>{{ order.tradeNo }} <app-icon name="records-o" size="13" /></span>
          </button>
        </div>
        <div v-if="order.cards?.length" class="card-result">
          <div class="card-result-heading">
            <div>
              <strong>卡密</strong>
              <small>{{ orderCardCount }} 张</small>
            </div>
            <button type="button" class="copy-all" @click="copyAllCards">
              <app-icon name="records-o" size="14" /> 复制全部
            </button>
          </div>
          <div v-for="card in order.cards" :key="card.id" class="card-code-row">
            <code>{{ card.code }}</code>
            <span v-if="card.redeemed" class="card-used">已使用</span>
            <button v-else type="button" aria-label="复制卡密" @click="copyCard(card.code)">
              <app-icon name="records-o" size="15" />
            </button>
          </div>
          <div class="success-actions">
            <button v-if="order.cards.some(card => !card.redeemed)" type="button" class="checkout-primary redeem-button" :disabled="redeeming" @click="redeemOrder">
              {{ redeeming ? '使用中…' : `立即使用全部 ${remainingCardCount} 张` }}
            </button>
            <button v-else type="button" class="completed-action" disabled>
              <app-icon name="checked" size="16" /> 已全部使用
            </button>
          </div>
        </div>
        <div class="success-footer">
          <button type="button" @click="openHistory">查看我的订单</button>
          <button type="button" @click="resetOrder">继续选择套餐</button>
        </div>
      </div>
      <div v-else-if="isTerminalProblem" class="problem-panel">
        <div class="problem-icon">!</div>
        <strong>{{ statusTitle }}</strong>
        <p>{{ order.lastError || '请返回套餐或在订单记录中稍后查看' }}</p>
        <template v-if="['CREATE_FAILED', 'CREATE_UNCERTAIN'].includes(order.status)">
          <div class="manual-query-panel">
            <div class="fallback-heading">
              <div>
                <strong>已购买？输入订单号查询</strong>
                <p>如果订单已在链动小铺创建成功，可输入订单号验证并取回卡密。</p>
              </div>
            </div>
            <div class="manual-order-entry">
              <van-field v-model.trim="manualTradeNo" placeholder="输入链动订单号" :border="false" clearable
                maxlength="128" @keyup.enter="startManualChainQuery" />
              <button type="button" class="fallback-query-button" :disabled="chainQueryLoading || !manualTradeNo.trim()"
                @click="startManualChainQuery">{{ chainQueryLoading ? '查询中…' : '查询订单' }}</button>
            </div>
            <div v-if="chainQueryPhase === 'captcha'" class="captcha-panel">
              <button type="button" class="captcha-image" :disabled="chainQueryLoading" aria-label="刷新验证码" @click="startManualChainQuery">
                <img :src="chainCaptcha.imageUrl" alt="链动订单查询验证码" />
              </button>
              <div class="captcha-entry">
                <van-field v-model.trim="chainCaptcha.code" placeholder="输入图中验证码" :border="false"
                  maxlength="8" autocomplete="off" @keyup.enter="submitManualChainCaptcha" />
                <button type="button" :disabled="!chainCaptcha.code || chainQueryLoading" @click="submitManualChainCaptcha">
                  {{ chainQueryLoading ? '验证中…' : '验证并查询' }}
                </button>
              </div>
              <small>看不清可点击图片刷新</small>
            </div>
            <p v-if="chainQueryError" class="fallback-error">{{ chainQueryError }}</p>
            <div v-if="chainCards.length" class="card-result fallback-card-result">
              <div class="card-result-heading">
                <div><strong>查询到的卡密</strong><small>{{ chainCards.length }} 张</small></div>
                <button type="button" class="copy-all" @click="copyChainCards"><app-icon name="records-o" size="14" /> 复制全部</button>
              </div>
              <div v-for="card in chainCards" :key="card.code" class="card-code-row">
                <code>{{ card.code }}</code>
                <span v-if="card.status === 'success'" class="card-used">已使用</span>
                <span v-else-if="card.status === 'error'" class="card-failed">{{ card.message || '使用失败' }}</span>
                <button v-else type="button" aria-label="复制卡密" @click="copyCard(card.code)"><app-icon name="records-o" size="15" /></button>
              </div>
              <div class="success-actions">
                <button type="button" class="checkout-primary redeem-button"
                  :disabled="chainRedeeming || !chainCards.some(card => card.status !== 'success')" @click="redeemChainCards">
                  {{ chainRedeeming ? `正在使用 ${chainRedeemProgress}/${chainCards.length}` : '一键使用全部卡密' }}
                </button>
              </div>
              <p v-if="chainRedeemSummary" class="redeem-summary">{{ chainRedeemSummary }}</p>
            </div>
          </div>
        </template>
      </div>
      <div v-else-if="order.status === 'FULFILLMENT_RETRY'" class="fallback-panel">
        <div class="fallback-heading">
          <div>
            <strong>查询链动订单</strong>
            <p>自动发卡暂时失败，可验证后直接取回卡密。</p>
          </div>
          <button v-if="chainQueryPhase !== 'captcha'" type="button" class="fallback-query-button"
            :disabled="chainQueryLoading" @click="startChainQuery">
            {{ chainQueryLoading ? '查询中…' : '查询订单' }}
          </button>
        </div>

        <div v-if="chainQueryPhase === 'captcha'" class="captcha-panel">
          <button type="button" class="captcha-image" :disabled="chainQueryLoading" aria-label="刷新验证码" @click="startChainQuery">
            <img :src="chainCaptcha.imageUrl" alt="链动订单查询验证码" />
          </button>
          <div class="captcha-entry">
            <van-field v-model.trim="chainCaptcha.code" placeholder="输入图中验证码" :border="false"
              maxlength="8" autocomplete="off" @keyup.enter="submitChainCaptcha" />
            <button type="button" :disabled="!chainCaptcha.code || chainQueryLoading" @click="submitChainCaptcha">
              {{ chainQueryLoading ? '验证中…' : '验证并查询' }}
            </button>
          </div>
          <small>看不清可点击图片刷新</small>
        </div>

        <p v-if="chainQueryError" class="fallback-error">{{ chainQueryError }}</p>

        <div v-if="chainCards.length" class="card-result fallback-card-result">
          <div class="card-result-heading">
            <div><strong>查询到的卡密</strong><small>{{ chainCards.length }} 张</small></div>
            <button type="button" class="copy-all" @click="copyChainCards">
              <app-icon name="records-o" size="14" /> 复制全部
            </button>
          </div>
          <div v-for="card in chainCards" :key="card.code" class="card-code-row">
            <code>{{ card.code }}</code>
            <span v-if="card.status === 'success'" class="card-used">已使用</span>
            <span v-else-if="card.status === 'error'" class="card-failed">{{ card.message || '使用失败' }}</span>
            <button v-else type="button" aria-label="复制卡密" @click="copyCard(card.code)">
              <app-icon name="records-o" size="15" />
            </button>
          </div>
          <div class="success-actions">
            <button type="button" class="checkout-primary redeem-button"
              :disabled="chainRedeeming || !chainCards.some(card => card.status !== 'success')" @click="redeemChainCards">
              {{ chainRedeeming ? `正在使用 ${chainRedeemProgress}/${chainCards.length}` : '一键使用全部卡密' }}
            </button>
          </div>
          <p v-if="chainRedeemSummary" class="redeem-summary">{{ chainRedeemSummary }}</p>
        </div>
      </div>
      <div v-else class="pending-panel">
        <van-loading size="22" color="var(--theme-link)" />
        <strong>{{ statusTitle }}</strong>
        <p>{{ order.lastError || '系统会自动继续处理，无需重复下单' }}</p>
      </div>
      <button v-if="canReset && !isPaying && !['DELIVERED', 'REDEEMED', 'COMPLETED'].includes(order.status)" class="checkout-ghost" @click="resetOrder">返回套餐</button>
    </template>

    <p v-if="!order" class="checkout-exchange" @click="emit('goExchange')">已有卡密？去兑换</p>
  </div>
</template>

<script setup>
import { copyText as copyClipboardText } from '@/utils/clipboard'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { showNotify } from 'vant'
import QRCode from 'qrcode'
import request from '@/utils/request'

const props = defineProps({
  defaultOpenId: { type: String, default: '' },
})
const emit = defineEmits(['goExchange', 'exchangeSuccess'])
const loading = ref(true)
const binding = ref(false)
const creating = ref(false)
const bound = ref(false)
const groupName = ref('')
const contact = ref('')
const catalog = ref({ groupName: '', products: [], canBindGroup: true, defaultGroup: false })
const selected = ref(null)
const selectedChannel = ref(null)
const quantity = ref(1)
const redeeming = ref(false)
const order = ref(null)
const showHistory = ref(false)
const manualTradeNo = ref('')
const historyLoading = ref(false)
const historyOrders = ref([])
const historyTotal = ref(0)
const historyPage = ref(1)
const createRequestId = ref('')
const qrCanvas = ref(null)
const nowTick = ref(Date.now())
const chainQueryPhase = ref('idle')
const chainQueryLoading = ref(false)
const chainQueryError = ref('')
const chainCaptcha = ref({ imageUrl: '', challengeId: '', code: '' })
const chainCards = ref([])
const chainRedeeming = ref(false)
const chainRedeemProgress = ref(0)
const chainRedeemSummary = ref('')
let pollTimer
let expiryTimer
let chainRedeemCancelled = false

const products = computed(() => catalog.value.products || [])
const paymentChannels = computed(() => catalog.value.paymentChannels || [])
const needsContact = computed(() => selected.value && selected.value.contactFormat && selected.value.contactFormat !== 'any')
const isPaying = computed(() => order.value && ['WAITING_PAYMENT'].includes(order.value.status))
const expirySeconds = computed(() => {
  if (!order.value?.expiresAt) return 0
  return Math.max(0, Math.ceil((new Date(order.value.expiresAt).getTime() - nowTick.value) / 1000))
})
const expiryLabel = computed(() => {
  const total = expirySeconds.value
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
})
const isTerminalProblem = computed(() => order.value && ['PAYMENT_EXPIRED', 'CREATE_FAILED', 'CREATE_UNCERTAIN'].includes(order.value.status))
const canReset = computed(() => !!order.value)
const statusTitle = computed(() => ({
  CREATING: '正在创建订单', WAITING_PAYMENT: '等待支付', PAID: '支付成功，正在发卡',
  FULFILLING: '正在发放卡密', FULFILLMENT_RETRY: '正在重试发卡', DELIVERED: '卡密已发放', REDEEMED: '开卡成功', COMPLETED: '开卡成功',
  CREATE_FAILED: '订单创建失败', CREATE_UNCERTAIN: '订单状态待确认',
  PAYMENT_EXPIRED: '订单已过期',
}[order.value?.status] || '处理中'))

const statusText = (status) => ({
  CREATING: '创建中', WAITING_PAYMENT: '待支付', PAID: '已支付', FULFILLING: '发放中',
  FULFILLMENT_RETRY: '发放重试', DELIVERED: '待使用', REDEEMED: '已到账', COMPLETED: '已到账', PAYMENT_EXPIRED: '已过期',
  CREATE_FAILED: '创建失败', CREATE_UNCERTAIN: '待确认',
}[status] || '处理中')
const statusTone = (status) => {
  if (['DELIVERED', 'REDEEMED', 'COMPLETED'].includes(status)) return 'success'
  if (['PAYMENT_EXPIRED', 'CREATE_FAILED'].includes(status)) return 'muted'
  if (status === 'CREATE_UNCERTAIN') return 'warning'
  return 'active'
}
const formatDate = (value) => {
  if (!value) return '时间未知'
  const date = new Date(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

const money = (value) => Number(value || 0).toFixed(2)
const dailyPrice = (item) => (Number(item?.price || 0) / Math.max(1, Number(item?.addDay || 1))).toFixed(2)
const productTitle = (item) => item?.name || `${item?.addDay || 0}天套餐`
const totalAmount = computed(() => money(Number(selected.value?.price || 0) * quantity.value))
const purchaseAction = computed(() => Number(selected.value?.price || 0) === 0 ? '免费领取' : '立即支付')
const isRedeemedOrder = computed(() => ['REDEEMED', 'COMPLETED'].includes(order.value?.status))
const orderCardCount = computed(() => order.value?.cards?.length || Number(order.value?.quantity || 1))
const remainingCardCount = computed(() => order.value?.cards?.filter(card => !card.redeemed).length || 0)
const orderGrantDays = computed(() => Number(order.value?.addDay || 0) * Number(order.value?.quantity || 1))
const channelText = (channel) => `${channel?.name || ''} ${channel?.typeName || ''}`.toLowerCase()
const channelKind = (channel) => {
  const text = channelText(channel)
  if (text.includes('支付宝') || text.includes('alipay')) return 'alipay'
  if (text.includes('微信') || text.includes('wechat')) return 'wechat'
  return 'generic'
}
const channelGlyph = (channel) => channelKind(channel) === 'alipay' ? '支' : channelKind(channel) === 'wechat' ? '微' : '付'
const hideChannelIcon = (event) => { event.currentTarget.style.display = 'none' }
const hasOriginal = (item) => Number(item?.originalPrice || 0) > 0

const loadCatalog = async () => {
  loading.value = true
  try {
    const res = await request({ url: '/user/checkout/catalog', method: 'GET' })
    if (res.code === 200) {
      catalog.value = res.data || { products: [] }
      bound.value = true
      selected.value = products.value[0] || null
      selectedChannel.value = paymentChannels.value[0] || null
    } else if (String(res.remark || '').includes('绑定')) {
      bound.value = false
    } else {
      showNotify({ type: 'warning', message: res.remark || '套餐读取失败' })
    }
  } catch (error) {
    if (!error?.isAuthError) showNotify({ type: 'warning', message: '套餐读取失败，请稍后再试' })
  } finally { loading.value = false }
}

const bindGroup = async () => {
  binding.value = true
  try {
    const res = await request({ url: '/user/bindGroup', method: 'POST', params: { groupName: groupName.value.trim() } })
    if (res.code === 200) await loadCatalog()
    else showNotify({ type: 'warning', message: res.remark || '群号绑定失败' })
  } catch (error) {
    if (!error?.isAuthError) showNotify({ type: 'warning', message: '群号绑定失败，请稍后再试' })
  } finally { binding.value = false }
}

const createOrder = async () => {
  if (!selected.value) return
  if (!createRequestId.value) createRequestId.value = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
  creating.value = true
  try {
    const res = await request({ url: '/user/checkout/orders', method: 'POST', data: { productId: selected.value.id, quantity: quantity.value, paymentChannelId: selectedChannel.value?.id, contact: contact.value.trim(), requestId: createRequestId.value } })
    if (res.code !== 200) {
      order.value = {
        status: 'CREATE_FAILED',
        productName: selected.value?.name,
        addDay: selected.value?.addDay,
        quantity: quantity.value,
        lastError: res.remark || '订单创建失败，请核对订单状态',
      }
      showNotify({ type: 'warning', message: res.remark || '订单创建失败，可手动查询订单' })
      return
    }
    order.value = res.data
    createRequestId.value = ''
    await renderQr()
    if (!['DELIVERED', 'REDEEMED', 'COMPLETED', 'CREATE_FAILED', 'CREATE_UNCERTAIN'].includes(order.value.status)) startPolling()
  } catch (error) {
    if (!error?.isAuthError) {
      order.value = {
        status: 'CREATE_UNCERTAIN',
        productName: selected.value?.name,
        addDay: selected.value?.addDay,
        quantity: quantity.value,
        lastError: '订单创建结果未能确认，请先核对是否已购买',
      }
      showNotify({ type: 'warning', message: '订单创建失败？可填写订单号查询' })
    }
  } finally { creating.value = false }
}

const renderQr = async () => {
  await nextTick()
  if (order.value?.payUrl && qrCanvas.value) await QRCode.toCanvas(qrCanvas.value, order.value.payUrl, { width: 220, margin: 1 })
}

const refreshOrder = async () => {
  if (!order.value?.id) return
  try {
    const res = await request({ url: `/user/checkout/orders/${order.value.id}`, method: 'GET' })
    if (res.code === 200) {
      order.value = res.data
      if (['DELIVERED', 'REDEEMED', 'COMPLETED', 'PAYMENT_EXPIRED', 'CREATE_FAILED', 'CREATE_UNCERTAIN'].includes(order.value.status)) stopPolling()
    }
  } catch (error) {
    if (!error?.isAuthError && !pollErrorNotified) {
      pollErrorNotified = true
      showNotify({ type: 'warning', message: '订单状态暂时无法刷新，系统会继续处理' })
    }
  }
}
let pollErrorNotified = false
const startPolling = () => { stopPolling(); pollTimer = window.setInterval(refreshOrder, 3000) }
const stopPolling = () => { if (pollTimer) { window.clearInterval(pollTimer); pollTimer = undefined } }
const resetOrder = () => { stopPolling(); order.value = null; manualTradeNo.value = ''; resetChainQuery() }
const copyText = async (text) => {
  const copied = await copyClipboardText(text)
  showNotify({ type: copied ? 'success' : 'warning', message: copied ? '已复制' : '复制失败，请长按卡密复制' })
  return copied
}
const copyCard = (code) => copyText(code)
const copyAllCards = () => copyText((order.value?.cards || []).map(card => card.code).join('\n'))
const copyChainCards = () => copyText(chainCards.value.map(card => card.code).join('\n'))

const resetChainQuery = () => {
  chainRedeemCancelled = true
  chainQueryPhase.value = 'idle'
  chainQueryLoading.value = false
  chainQueryError.value = ''
  chainCaptcha.value = { imageUrl: '', challengeId: '', code: '' }
  chainCards.value = []
  chainRedeeming.value = false
  chainRedeemProgress.value = 0
  chainRedeemSummary.value = ''
}

const startManualChainQuery = async () => {
  const tradeNo = manualTradeNo.value.trim()
  if (!tradeNo || chainQueryLoading.value) return
  chainQueryLoading.value = true
  chainQueryError.value = ''
  chainRedeemSummary.value = ''
  chainCards.value = []
  try {
    const response = await request({
      url: '/user/checkout/chain-query/challenge',
      method: 'POST',
      data: { tradeNo },
    })
    if (response.code !== 200 || !response.data?.imageUrl || !response.data?.challengeId) {
      throw new Error(response.remark || '验证码加载失败')
    }
    chainCaptcha.value = { imageUrl: response.data.imageUrl, challengeId: response.data.challengeId, code: '' }
    chainQueryPhase.value = 'captcha'
  } catch (error) {
    chainQueryError.value = error?.message || '验证码加载失败，请稍后重试'
  } finally { chainQueryLoading.value = false }
}

const submitManualChainCaptcha = async () => {
  const code = chainCaptcha.value.code.trim()
  if (!code || !chainCaptcha.value.challengeId || chainQueryLoading.value) return
  chainQueryLoading.value = true
  chainQueryError.value = ''
  try {
    const response = await request({
      url: '/user/checkout/chain-query/verify',
      method: 'POST',
      data: { challengeId: chainCaptcha.value.challengeId, code },
    })
    if (response.code !== 200) throw new Error(response.remark || '验证码错误')
    const codes = [...new Set((response.data?.cards || []).map(chainCardValue).filter(Boolean))]
    if (!codes.length) throw new Error('订单已找到，但链动暂未返回卡密')
    chainCards.value = codes.map(value => ({ code: value, status: 'idle', message: '' }))
    chainQueryPhase.value = 'result'
  } catch (error) {
    chainQueryError.value = error?.message || '查询失败，请重新验证'
    chainCaptcha.value.challengeId = ''
    chainQueryPhase.value = 'captcha'
  } finally { chainQueryLoading.value = false }
}

const chainCardValue = (card) => {
  if (typeof card === 'string') return card.trim()
  return String(card?.card || card?.code || card?.content || card?.card_no || '').trim()
}
const startChainQuery = async () => {
  if (!order.value?.tradeNo || chainQueryLoading.value) return
  chainQueryLoading.value = true
  chainQueryError.value = ''
  chainRedeemSummary.value = ''
  try {
    const response = await request({ url: `/user/checkout/orders/${order.value.id}/chain-query/challenge`, method: 'POST' })
    if (response.code !== 200 || !response.data?.imageUrl || !response.data?.challengeId) throw new Error(response.remark || '验证码加载失败')
    chainCaptcha.value = {
      imageUrl: response.data.imageUrl,
      challengeId: response.data.challengeId,
      code: '',
    }
    chainQueryPhase.value = 'captcha'
  } catch (error) {
    chainQueryError.value = error?.message || '验证码加载失败，请稍后重试'
  } finally {
    chainQueryLoading.value = false
  }
}

const submitChainCaptcha = async () => {
  const code = chainCaptcha.value.code.trim()
  if (!code || !chainCaptcha.value.challengeId || chainQueryLoading.value) return
  chainQueryLoading.value = true
  chainQueryError.value = ''
  try {
    const response = await request({ url: `/user/checkout/orders/${order.value.id}/chain-query/verify`, method: 'POST', data: { challengeId: chainCaptcha.value.challengeId, code } })
    if (response.code !== 200) throw new Error(response.remark || '验证码错误')
    const codes = [...new Set((response.data?.cards || []).map(chainCardValue).filter(Boolean))]
    if (!codes.length) throw new Error('订单已找到，但链动暂未返回卡密')
    chainCards.value = codes.map(value => ({ code: value, status: 'idle', message: '' }))
    chainQueryPhase.value = 'result'
  } catch (error) {
    chainQueryError.value = error?.message || '查询失败，请重新验证'
    chainCaptcha.value.challengeId = ''
    chainQueryPhase.value = 'captcha'
  } finally {
    chainQueryLoading.value = false
  }
}

const redeemChainCards = async () => {
  if (chainRedeeming.value) return
  if (!props.defaultOpenId) {
    showNotify({ type: 'warning', message: '请先选择需要到账的游戏账号' })
    return
  }
  chainRedeeming.value = true
  chainRedeemCancelled = false
  chainRedeemProgress.value = 0
  chainRedeemSummary.value = ''
  let successCount = 0
  let failedCount = 0
  try {
    for (const card of chainCards.value) {
      if (chainRedeemCancelled) break
      if (card.status === 'success') {
        successCount++
        chainRedeemProgress.value++
        continue
      }
      try {
        const result = await request({
          url: '/api/useCdKey',
          method: 'GET',
          params: { cdKey: card.code, openId: props.defaultOpenId },
        })
        if (result.code === 200) {
          card.status = 'success'
          card.message = ''
          successCount++
        } else {
          card.status = 'error'
          card.message = result.remark || '使用失败'
          failedCount++
        }
      } catch (error) {
        card.status = 'error'
        card.message = error?.message || '网络异常'
        failedCount++
      }
      chainRedeemProgress.value++
    }
    chainRedeemSummary.value = `成功 ${successCount} 张，失败 ${failedCount} 张`
    showNotify({
      type: failedCount ? 'warning' : 'success',
      message: failedCount ? chainRedeemSummary.value : '全部卡密已使用',
    })
    if (successCount) emit('exchangeSuccess', { openId: props.defaultOpenId })
  } finally {
    chainRedeeming.value = false
  }
}

const redeemOrder = async () => {
  if (!order.value?.id) return
  redeeming.value = true
  try {
    const res = await request({ url: `/user/checkout/orders/${order.value.id}/redeem`, method: 'POST' })
    if (res.code !== 200) throw new Error(res.remark || '使用卡密失败')
    order.value = res.data
    showNotify({ type: 'success', message: '卡密已全部使用' })
  } catch (error) {
    if (!error?.isAuthError) showNotify({ type: 'warning', message: error?.message || '使用卡密失败' })
  } finally { redeeming.value = false }
}
const loadOrders = async (page = 1, append = false) => {
  historyLoading.value = true
  try {
    const res = await request({ url: '/user/checkout/orders', method: 'GET', params: { current: page, pageSize: 10 } })
    if (res.code !== 200) { showNotify({ type: 'warning', message: res.remark || '订单读取失败' }); return }
    const items = res.data?.items || []
    historyOrders.value = append ? [...historyOrders.value, ...items] : items
    historyTotal.value = Number(res.data?.total || 0)
    historyPage.value = page
  } catch (error) {
    if (!error?.isAuthError) showNotify({ type: 'warning', message: '订单读取失败，请稍后再试' })
  } finally { historyLoading.value = false }
}
const openHistory = async () => { showHistory.value = true; await loadOrders() }
const loadMoreOrders = () => loadOrders(historyPage.value + 1, true)
const openOrder = async (item) => {
  resetChainQuery()
  order.value = item
  showHistory.value = false
  await renderQr()
  if (['WAITING_PAYMENT', 'PAID', 'FULFILLING', 'FULFILLMENT_RETRY'].includes(item.status)) startPolling()
}

watch(() => order.value?.tradeNo, (tradeNo, previousTradeNo) => {
  if (tradeNo !== previousTradeNo) {
    manualTradeNo.value = tradeNo || ''
    resetChainQuery()
  }
})

watch(manualTradeNo, (tradeNo, previousTradeNo) => {
  if (tradeNo !== previousTradeNo && chainQueryPhase.value !== 'idle') resetChainQuery()
})

onMounted(() => {
  loadCatalog()
  expiryTimer = window.setInterval(() => { nowTick.value = Date.now() }, 1000)
})
onBeforeUnmount(() => {
  chainRedeemCancelled = true
  stopPolling()
  if (expiryTimer) window.clearInterval(expiryTimer)
})
defineExpose({ loadCatalog })
</script>

<style scoped>
.checkout-card {
  --action: var(--theme-link);
  --action-soft: rgba(var(--theme-link-rgb), 0.08);
  --text: #18181b;
  --secondary: #71717a;
  --tertiary: #a1a1aa;
  --surface: #f4f4f5;
  --separator: rgba(24, 24, 27, .09);
  --ease-out: cubic-bezier(.23, 1, .32, 1);
  max-height: calc(100dvh - 90px);
  overflow-y: auto;
  padding: 4px 0 calc(8px + env(safe-area-inset-bottom));
  color: var(--text);
  scrollbar-width: none;
  overscroll-behavior: contain;
}
.checkout-card::-webkit-scrollbar { display: none; }
.checkout-card button { font: inherit; letter-spacing: 0; -webkit-tap-highlight-color: transparent; }
.checkout-hero { padding: 24px 8px 26px; text-align: center; }
.checkout-icon { display: grid; place-items: center; width: 58px; height: 58px; margin: 0 auto 14px; border-radius: 16px; color: var(--action); background: var(--action-soft); }
.checkout-hero h1 { margin: 0 0 7px; font-size: 22px; font-weight: 700; line-height: 1.2; }
.checkout-hero p, .order-heading small, .checkout-heading small { margin: 0; color: var(--secondary); font-size: 12px; line-height: 1.45; }
.checkout-field { display: flex; align-items: center; min-height: 50px; padding: 2px 12px 2px 15px; margin-bottom: 14px; border-radius: 10px; background: var(--surface); }
.checkout-field > span { flex: 0 0 auto; font-size: 14px; font-weight: 600; }
.checkout-field :deep(.van-cell) { padding: 4px 0 4px 12px; background: transparent; }
.checkout-field :deep(input) { text-align: right; }
.checkout-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin: 2px 2px 15px; }
.checkout-heading > div { display: flex; min-width: 0; flex-direction: column; gap: 4px; }
.checkout-heading-actions { display: flex !important; flex: 0 0 auto; align-items: center; gap: 8px !important; min-width: 0 !important; flex-direction: row !important; }
.checkout-heading strong { font-size: 19px; font-weight: 700; line-height: 1.25; }
.history-entry { display: inline-flex; flex: 0 0 auto; align-items: center; gap: 5px; min-height: 36px; padding: 5px 2px 5px 10px; border: 0; color: var(--action); background: transparent; font-size: 13px; transition: opacity 120ms ease, transform 120ms var(--ease-out); }
.history-entry:active { opacity: .62; transform: scale(.97); }
.direct-shop-entry { display: inline-flex; flex: 0 0 auto; align-items: center; min-height: 36px; padding: 5px 0 5px 2px; color: var(--secondary); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; transition: opacity 120ms ease; }
.direct-shop-entry:active { opacity: .62; }
.plans { display: grid; gap: 8px; margin-bottom: 16px; }
.plan { display: grid; grid-template-columns: minmax(0, 1fr) auto 22px; align-items: center; gap: 11px; width: 100%; min-height: 70px; padding: 11px 12px 11px 14px; border: 1px solid transparent; border-radius: 10px; color: var(--text); text-align: left; background: var(--surface); transition: transform 140ms var(--ease-out), background-color 180ms ease, border-color 180ms ease; }
.plan:active { transform: scale(.97); }
.plan.selected { border-color: rgba(var(--theme-link-rgb), .22); background: var(--action-soft); }
.plan-copy, .plan-offer { display: flex; min-width: 0; flex-direction: column; }
.plan-copy { gap: 5px; }
.plan-title { overflow: hidden; font-size: 16px; font-weight: 650; line-height: 1.2; text-overflow: ellipsis; white-space: nowrap; }
.plan-name { overflow: hidden; color: var(--secondary); font-size: 11px; line-height: 1.2; text-overflow: ellipsis; white-space: nowrap; }
.plan-offer { align-items: flex-end; gap: 3px; }
.plan-current { white-space: nowrap; }
.plan-current strong { color: var(--text); font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; }
.plan-original { color: var(--tertiary); font-size: 10px; white-space: nowrap; }
.plan-original del { text-decoration-color: rgba(113, 113, 122, .55); font-variant-numeric: tabular-nums; }
.plan-check { display: grid; place-items: center; width: 20px; height: 20px; border: 1.5px solid #d4d4d8; border-radius: 50%; color: #fff; transition: background-color 180ms ease, border-color 180ms ease; }
.plan.selected .plan-check { border-color: var(--action); background: var(--action); }
.order-config { margin: 2px 0 2px; border-top: 1px solid var(--separator); border-bottom: 1px solid var(--separator); }
.checkout-option-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; padding: 7px 2px; color: #3f3f46; font-size: 14px; }
.checkout-option-row + .checkout-option-row { border-top: 1px solid var(--separator); }
.channel-list { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.channel-option { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 5px 10px 5px 7px; border: 1px solid transparent; border-radius: 8px; color: #52525b; background: var(--surface); font-size: 13px; transition: transform 140ms var(--ease-out), background-color 180ms ease, border-color 180ms ease; }
.channel-option:active { transform: scale(.97); }
.channel-option.selected { border-color: rgba(var(--theme-link-rgb), .2); color: var(--action); background: var(--action-soft); }
.channel-mark { position: relative; display: grid; place-items: center; width: 22px; height: 22px; overflow: hidden; border-radius: 6px; color: #fff; font-size: 11px; font-weight: 700; line-height: 1; }
.channel-mark.wechat { background: #07c160; }
.channel-mark.alipay { background: #1677ff; }
.channel-mark.generic { background: #71717a; }
.channel-mark img, .channel-fallback { position: absolute; inset: 0; width: 100%; height: 100%; }
.channel-mark img { object-fit: contain; background: #fff; }
.channel-fallback { display: grid; place-items: center; }
.quantity-control { display: inline-grid; grid-template-columns: 34px 30px 34px; align-items: center; }
.quantity-control button { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 9px; color: var(--action); background: var(--action-soft); transition: transform 120ms var(--ease-out), opacity 120ms ease; }
.quantity-control button:active { transform: scale(.94); }
.quantity-control button:disabled { color: #a1a1aa; background: var(--surface); opacity: .65; }
.quantity-control strong { text-align: center; font-size: 14px; font-variant-numeric: tabular-nums; }
.checkout-primary, .checkout-ghost { width: 100%; min-height: 46px; border: 0; border-radius: 10px; font-size: 15px; font-weight: 650; transition: transform 140ms var(--ease-out), opacity 140ms ease, background-color 180ms ease; }
.checkout-primary { color: #fff; background: var(--action); }
.checkout-primary:not(:disabled):active { transform: scale(.97); }
.checkout-primary:disabled { color: #fff; background: #c7c7cc; opacity: .82; }
.checkout-ghost { margin-top: 12px; color: var(--action); background: transparent; }
.checkout-ghost:active { opacity: .62; transform: scale(.97); }
.purchase-bar { position: sticky; z-index: 3; bottom: calc(-8px - env(safe-area-inset-bottom)); display: flex; align-items: center; gap: 16px; margin: 14px 0 0; padding: 12px 0 calc(12px + env(safe-area-inset-bottom)); border-top: 1px solid rgba(255, 255, 255, .78); background: rgba(250, 250, 250, .9); backdrop-filter: blur(18px) saturate(160%); -webkit-backdrop-filter: blur(18px) saturate(160%); }
.purchase-total { display: flex; min-width: 92px; flex-direction: column; gap: 2px; }
.purchase-total small { color: var(--secondary); font-size: 11px; }
.purchase-total strong { font-size: 21px; font-weight: 720; line-height: 1.1; font-variant-numeric: tabular-nums; }
.purchase-action { flex: 1; width: auto; }
.checkout-empty, .checkout-state { padding: 34px 0; color: var(--secondary); text-align: center; font-size: 13px; }
.subview-heading { display: flex; align-items: center; gap: 10px; margin: 2px 0 17px; }
.subview-heading > div { display: flex; min-width: 0; flex-direction: column; gap: 2px; }
.subview-heading strong { font-size: 17px; font-weight: 680; }
.order-heading { justify-content: flex-start; }
.order-status-dot { width: 9px; height: 9px; border-radius: 50%; background: #ff9500; }
.order-status-dot.completed { background: #30b557; }
.icon-button { display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; color: var(--action); background: transparent; transition: transform 140ms var(--ease-out), opacity 140ms ease; }
.icon-button:active { opacity: .7; transform: scale(.94); }
.order-list { border-top: 1px solid var(--separator); }
.order-row { display: grid; grid-template-columns: minmax(0, 1fr) auto 15px; align-items: center; gap: 10px; width: 100%; min-height: 66px; padding: 10px 2px; border: 0; border-bottom: 1px solid var(--separator); color: var(--text); text-align: left; background: transparent; transition: transform 140ms var(--ease-out), opacity 140ms ease; }
.order-row:active { opacity: .62; transform: scale(.985); }
.order-row-main, .order-row-side { display: flex; min-width: 0; flex-direction: column; gap: 4px; }
.order-row-main strong { overflow: hidden; font-size: 14px; font-weight: 620; text-overflow: ellipsis; white-space: nowrap; }
.order-row-main small { overflow: hidden; color: var(--secondary); font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
.order-row-side { align-items: flex-end; }
.order-row-side > strong { font-size: 14px; font-weight: 620; font-variant-numeric: tabular-nums; }
.history-status { font-size: 10px; }
.history-status.success { color: #248a3d; }
.history-status.active { color: var(--action); }
.history-status.warning { color: #b86400; }
.history-status.muted { color: var(--secondary); }
.history-more { margin: 0; border-bottom: 1px solid var(--separator); border-radius: 0; }
.pay-panel, .pending-panel, .problem-panel { display: flex; flex-direction: column; align-items: center; padding: 4px 0 12px; text-align: center; }
.problem-panel { width: 100%; }
.manual-query-panel { width: 100%; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--separator); text-align: left; }
.manual-query-panel .fallback-heading { border-top: 0; }
.manual-order-entry { display: grid; grid-template-columns: minmax(0, 1fr) auto; min-height: 46px; overflow: hidden; border-radius: 10px; background: var(--surface); }
.manual-order-entry :deep(.van-cell) { min-width: 0; padding: 5px 12px; background: transparent; }
.manual-order-entry .fallback-query-button { min-height: 46px; border-radius: 0; }
.fallback-panel { display: flex; flex-direction: column; gap: 12px; padding: 2px 0 8px; }
.fallback-heading { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px 2px; border-top: 1px solid var(--separator); border-bottom: 1px solid var(--separator); }
.fallback-heading > div { display: flex; min-width: 0; flex-direction: column; gap: 3px; }
.fallback-heading strong { font-size: 15px; }
.fallback-heading p { margin: 0; color: var(--secondary); font-size: 11px; line-height: 1.45; }
.fallback-query-button { flex: 0 0 auto; min-width: 88px; min-height: 38px; padding: 0 12px; border: 0; border-radius: 9px; color: #fff; background: var(--action); font-size: 13px; font-weight: 650; }
.fallback-query-button:disabled { background: #c7c7cc; }
.captcha-panel { display: flex; flex-direction: column; gap: 10px; padding: 2px 0 8px; }
.captcha-image { width: 100%; min-height: 82px; padding: 8px; border: 1px solid var(--separator); border-radius: 10px; background: #fff; }
.captcha-image img { display: block; max-width: 100%; height: 66px; margin: 0 auto; object-fit: contain; }
.captcha-entry { display: grid; grid-template-columns: minmax(0, 1fr) auto; overflow: hidden; min-height: 46px; border-radius: 10px; background: var(--surface); }
.captcha-entry :deep(.van-cell) { min-width: 0; padding: 5px 12px; background: transparent; }
.captcha-entry > button { min-width: 104px; padding: 0 13px; border: 0; color: #fff; background: var(--action); font-size: 13px; font-weight: 650; }
.captcha-entry > button:disabled { background: #c7c7cc; }
.captcha-panel > small { color: var(--secondary); font-size: 11px; text-align: center; }
.fallback-error { margin: 0; padding: 9px 11px; border-radius: 8px; color: #b42318; background: #fff1f0; font-size: 12px; line-height: 1.45; }
.fallback-card-result { margin-top: 1px; }
.card-failed { flex: 0 1 auto; max-width: 45%; overflow: hidden; color: #b42318; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
.redeem-summary { margin: -4px 0 10px; color: var(--secondary); font-size: 12px; text-align: center; }
.pay-amount { display: flex; width: 100%; align-items: baseline; justify-content: space-between; gap: 16px; margin: 0 0 16px; padding: 12px 2px; border-top: 1px solid var(--separator); border-bottom: 1px solid var(--separator); }
.pay-amount small { overflow: hidden; color: var(--secondary); text-overflow: ellipsis; white-space: nowrap; }
.pay-amount strong { flex: 0 0 auto; font-size: 20px; font-variant-numeric: tabular-nums; }
.pay-qr { width: 220px; height: 220px; padding: 8px; border-radius: 10px; background: #fff; }
.pay-panel p, .pending-panel p, .problem-panel p { margin: 9px 0 4px; color: var(--secondary); font-size: 12px; line-height: 1.5; }
.pay-panel .pay-expiry { display: flex; flex-direction: column; align-items: center; gap: 3px; margin: 2px 0 2px; color: #71717a; font-variant-numeric: tabular-nums; }
.pay-panel .pay-expiry strong { color: #f04444; font-size: 28px; line-height: 1.1; letter-spacing: 1px; }
.pay-panel .pay-expiry span { font-size: 12px; color: #52525b; }
.pay-panel .pay-expiry small { font-size: 11px; color: #a1a1aa; }
.pay-panel .pay-expiry.expired strong { color: #a1a1aa; }
.pay-hint { margin-top: 13px !important; }
.pay-panel .pay-open { display: inline-flex; align-items: center; justify-content: center; min-height: 30px; margin-top: 4px; padding: 0 8px; color: var(--action); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; }
.pay-actions { display: flex; flex-direction: column; align-items: center; gap: 5px; width: 100%; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--separator); }
.pay-actions button { border: 0; background: transparent; font-size: 13px; }
.pay-back { display: inline-flex; min-height: 36px; align-items: center; gap: 5px; padding: 0 18px; border: 1px solid var(--separator) !important; border-radius: 9px; color: var(--text); background: #fff !important; font-weight: 600; }
.pay-redeem { min-height: 28px; color: var(--action); font-size: 12px !important; }
.success-panel { display: flex; flex-direction: column; gap: 14px; padding: 2px 0 8px; opacity: 1; transform: translateY(0); transition: opacity 200ms ease, transform 220ms var(--ease-out); }
.success-hero { display: flex; flex-direction: column; align-items: center; padding: 10px 0 8px; text-align: center; }
.success-icon { display: grid; place-items: center; width: 48px; height: 48px; margin-bottom: 11px; border-radius: 50%; color: #248a3d; background: #e8f7ec; font-size: 24px; font-weight: 700; }
.success-copy { display: flex; flex-direction: column; gap: 4px; }
.success-copy strong { font-size: 21px; font-weight: 720; line-height: 1.2; }
.success-copy p { margin: 0; color: var(--secondary); font-size: 13px; }
.receipt-summary { border-top: 1px solid var(--separator); border-bottom: 1px solid var(--separator); }
.receipt-summary > div, .receipt-summary > button { display: flex; width: 100%; min-height: 43px; align-items: center; justify-content: space-between; gap: 14px; padding: 7px 2px; border: 0; color: var(--text); background: transparent; font-size: 12px; }
.receipt-summary > * + * { border-top: 1px solid var(--separator); }
.receipt-summary span:first-child { color: var(--secondary); }
.receipt-summary strong, .receipt-summary button span:last-child { min-width: 0; overflow: hidden; text-align: right; text-overflow: ellipsis; white-space: nowrap; }
.receipt-summary button:active { opacity: .6; }
.card-result { width: 100%; border-bottom: 1px solid var(--separator); text-align: left; }
.card-result-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; padding: 6px 2px; }
.card-result-heading > div { display: flex; min-width: 0; flex-direction: column; gap: 2px; }
.card-result-heading strong { font-size: 15px; }
.card-result-heading small { color: var(--secondary); font-size: 10px; }
.copy-all, .card-code-row button { display: inline-flex; align-items: center; justify-content: center; gap: 4px; border: 0; color: var(--action); background: transparent; font-size: 12px; }
.copy-all { flex: 0 0 auto; min-height: 36px; padding: 5px 2px 5px 10px; transition: transform 120ms var(--ease-out), opacity 120ms ease; }
.copy-all:active { opacity: .62; transform: scale(.97); }
.card-code-row { display: flex; align-items: center; gap: 8px; min-height: 46px; border-top: 1px solid var(--separator); }
.card-code-row code { flex: 1; min-width: 0; overflow-x: auto; color: var(--text); font-size: 13px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.card-code-row button { flex: 0 0 auto; width: 36px; height: 36px; padding: 0; border-radius: 9px; transition: transform 120ms var(--ease-out), background-color 120ms ease; }
.card-code-row button:active { background: var(--action-soft); transform: scale(.94); }
.card-used { flex: 0 0 auto; color: #248a3d; font-size: 11px; font-weight: 600; }
.success-actions { padding: 12px 0 14px; border-top: 1px solid var(--separator); }
.redeem-button { min-height: 45px; margin: 0; }
.completed-action { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; min-height: 44px; border: 0; border-radius: 10px; color: #248a3d; background: #e8f7ec; font-size: 14px; font-weight: 600; }
.success-footer { display: flex; align-items: center; justify-content: center; gap: 25px; min-height: 40px; }
.success-footer button { min-height: 36px; padding: 7px 2px; border: 0; color: var(--action); background: transparent; font-size: 13px; transition: transform 120ms var(--ease-out), opacity 120ms ease; }
.success-footer button:active { opacity: .6; transform: scale(.97); }
.problem-icon { display: grid; place-items: center; width: 50px; height: 50px; margin-bottom: 12px; border-radius: 50%; color: #b86400; background: #fff2df; font-size: 24px; font-weight: 700; }
.spinner { display: inline-block; width: 19px; height: 19px; border: 2px solid rgba(255,255,255,.35); border-top-color: #fff; border-radius: 50%; animation: spin .65s linear infinite; }
.checkout-exchange { min-height: 38px; margin: 7px 0 0; padding: 9px 0; color: var(--action); text-align: center; font-size: 13px; cursor: pointer; }
.checkout-exchange:active { opacity: .6; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 370px) {
  .plan { grid-template-columns: minmax(0, 1fr) auto 20px; gap: 8px; padding-left: 12px; }
  .plan-title { font-size: 15px; }
  .plan-current strong { font-size: 16px; }
  .purchase-bar { gap: 10px; }
  .purchase-total { min-width: 82px; }
  .fallback-heading { align-items: stretch; flex-direction: column; }
  .fallback-query-button { width: 100%; }
  .manual-order-entry { grid-template-columns: 1fr; }
  .manual-order-entry .fallback-query-button { min-height: 42px; }
  .captcha-entry { grid-template-columns: 1fr; }
  .captcha-entry > button { min-height: 42px; }
}
@media (prefers-reduced-motion: reduce) {
  .checkout-card button, .plan, .channel-option, .success-panel { transition-duration: 0ms; }
  .checkout-card button:active, .plan:active, .channel-option:active { transform: none; }
  .spinner { animation-duration: 1.2s; }
}
@media (prefers-reduced-transparency: reduce) {
  .purchase-bar { background: #fafafa; backdrop-filter: none; -webkit-backdrop-filter: none; }
}
</style>

<template>
  <section class="manage-module chain-shop-module">
    <ManageModuleHeader
      title="链动小铺"
      description="店铺库存、补货与经营数据。"
    >
      <template #actions>
        <button type="button" class="manage-btn manage-btn-ghost" :disabled="loading" @click="refresh">
          {{ loading ? '刷新中...' : '刷新' }}
        </button>
      </template>
    </ManageModuleHeader>

    <div class="shop-context-bar">
      <label v-if="isAdmin" class="owner-switcher">
        <span>系统用户</span>
        <select v-model="selectedOwnerId" class="manage-select" @change="switchOwner">
          <option v-for="owner in owners" :key="owner.id" :value="owner.id">
            {{ owner.nickName || owner.userName || `用户 ${owner.id}` }} · {{ owner.userName || owner.id }}
          </option>
        </select>
      </label>
      <div class="shop-identity">
        <div class="identity-copy">
          <strong>{{ activeAccount?.username || '尚未配置店铺' }}</strong>
          <span>{{ activeAccount ? '链动小铺账号' : '请先完成账号设置' }}</span>
        </div>
        <span class="auth-state" :class="authStateClass">{{ authStateText }}</span>
      </div>
    </div>

    <nav class="shop-tabs" aria-label="链动小铺功能">
      <button v-for="tab in visibleTabs" :key="tab.key" type="button" :class="{ active: activeSection === tab.key }" @click="activeSection = tab.key">
        {{ tab.label }}
      </button>
    </nav>

    <div class="shop-workspace">
      <section v-if="activeSection === 'overview'" class="workspace-section">
        <template v-if="overview && accountForm.id">
          <div class="task-strip">
            <button v-for="item in taskMetrics" :key="item.key" type="button" :disabled="!item.action" @click="item.action?.()">
              <strong>{{ item.value }}</strong><span>{{ item.label }}</span>
            </button>
          </div>
          <div class="section-heading overview-heading"><div><h3>店铺数据</h3><p>今日经营情况与昨日对比。</p></div></div>
          <div class="metric-strip store-metrics">
            <div v-for="item in storeMetrics" :key="item.key"><span>{{ item.label }}</span><strong>{{ item.prefix }}{{ item.value }}</strong><small>昨日：{{ item.yesterdayPrefix }}{{ item.yesterday }}</small></div>
          </div>
          <div class="trade-chart-section">
            <div class="section-heading chart-heading"><div><h3>交易数据</h3><p>最近 {{ chartModel.points.length }} 天成交额</p></div><strong>合计 ¥{{ money(chartModel.total) }}</strong></div>
            <div v-if="chartModel.points.length" class="chart-scroll">
              <svg class="trade-chart" :viewBox="`0 0 ${chartModel.width} ${chartModel.height}`" role="img" aria-label="最近成交额趋势图">
                <g class="chart-grid">
                  <line v-for="tick in chartModel.ticks" :key="tick.value" :x1="chartModel.left" :x2="chartModel.width - chartModel.right" :y1="tick.y" :y2="tick.y" />
                  <text v-for="tick in chartModel.ticks" :key="`label-${tick.value}`" x="0" :y="tick.y + 4">{{ compactMoney(tick.value) }}</text>
                </g>
                <polygon :points="chartModel.area" class="chart-area" />
                <polyline :points="chartModel.line" class="chart-line" />
                <g v-for="point in chartModel.points" :key="point.date" class="chart-point">
                  <circle :cx="point.x" :cy="point.y" r="4"><title>{{ point.date }}：¥{{ money(point.amount) }}</title></circle>
                  <text class="point-value" :x="point.x" :y="point.y - 10">¥{{ money(point.amount) }}</text>
                  <text :x="point.x" :y="chartModel.height - 8">{{ shortDate(point.date) }}</text>
                </g>
              </svg>
            </div>
            <ManageEmptyState v-else title="暂无交易数据" description="链动小铺暂未返回近期成交记录。" />
          </div>
        </template>
        <ManageEmptyState v-else title="尚未配置链动小铺" description="先在账号设置中保存店铺账号。" />
      </section>

      <section v-else-if="activeSection === 'account'" class="workspace-section narrow-section">
        <div class="section-heading"><div><h3>账号设置</h3><p>登录密码和令牌加密保存，不会在页面回显。</p></div></div>
        <div class="settings-form">
          <label><span>链动账号</span><input v-model.trim="accountForm.username" class="manage-input" autocomplete="off" /></label>
          <label><span>{{ accountForm.passwordConfigured ? '更新密码' : '登录密码' }}</span><input v-model="accountForm.password" type="password" class="manage-input" autocomplete="new-password" :placeholder="accountForm.passwordConfigured ? '留空表示不修改' : '请输入密码'" /></label>
          <div class="settings-toggle"><div><strong>自动补货</strong><span>定时检查该店铺中已启用商品的库存</span></div><van-switch v-model="accountForm.autoRestockEnabled" size="21px" /></div>
        </div>
        <div v-if="activeAccount?.lastError" class="manage-inline-error">{{ activeAccount.lastError }}</div>
        <div class="panel-actions">
          <button type="button" class="manage-btn manage-btn-primary" :disabled="savingAccount" @click="saveAccount">{{ savingAccount ? '保存中...' : '保存账号' }}</button>
        </div>
      </section>

      <section v-else-if="activeSection === 'products'" class="workspace-section">
        <div class="section-heading action-heading"><div><h3>商品补货</h3><p>查看在售商品，并按需编辑套餐映射和自动补货规则。</p></div><button v-if="productView === 'goods'" type="button" class="manage-btn manage-btn-primary" :disabled="!accountForm.id" @click="addProductMapping">添加商品</button></div>
        <div class="sub-tabs" role="tablist" aria-label="商品补货内容">
          <button type="button" :class="{ active: productView === 'goods' }" @click="productView = 'goods'">在售商品</button>
          <button type="button" :class="{ active: productView === 'batches' }" @click="productView = 'batches'">补货记录 <span v-if="batches.length">{{ batches.length }}</span></button>
        </div>
        <template v-if="productView === 'goods'">
          <div v-if="productForms.length" class="product-list">
            <article v-for="(product, index) in productForms" :key="product.id || `new-${index}`" class="product-row" :class="{ editing: editingProductKey === productKey(product, index) }">
              <div class="product-summary">
                 <div class="product-title"><strong>{{ product.productName || upstreamById(product.upstreamGoodsId)?.name || '未选择链动商品' }}</strong><span>{{ product.addDay }} 天{{ Number(product.subscribeId) === 4 ? '代理 IP 时长' : '订阅' }}</span></div>
                <div class="product-stat"><span>库存</span><strong>{{ upstreamById(product.upstreamGoodsId)?.stockCount ?? product.lastStockCount ?? '-' }}</strong></div>
                <div class="product-stat"><span>累计销量</span><strong>{{ upstreamById(product.upstreamGoodsId)?.sellCount ?? product.lastSellCount ?? '-' }}</strong></div>
                <span class="mapping-state" :class="{ enabled: product.enabled }">{{ product.enabled ? `库存 < ${product.lowStockThreshold} 补至 ${product.restockTarget}` : '自动补货已停用' }}</span>
                <div class="product-actions"><button type="button" class="manage-btn manage-btn-ghost" @click="toggleProductEdit(product, index)">{{ editingProductKey === productKey(product, index) ? '收起' : '编辑' }}</button><button type="button" class="manage-btn manage-btn-ghost" :disabled="!product.id || restockingProductId === product.id" @click="restock(product.id)">{{ restockingProductId === product.id ? '检查中...' : '检查补货' }}</button><button type="button" class="manage-btn manage-btn-danger" :disabled="deletingProductId === product.id" @click="deleteProduct(product, index)">{{ deletingProductId === product.id ? '删除中...' : '删除' }}</button></div>
              </div>
              <div v-if="editingProductKey === productKey(product, index)" class="product-editor">
                <div class="product-main">
                  <label><span>链动商品</span><select v-model.number="product.upstreamGoodsId" class="manage-select" @change="syncProductName(product)"><option :value="null">请选择</option><option v-for="goods in upstreamGoods" :key="goods.id" :value="goods.id">{{ goods.name }}</option></select></label>
                   <label><span>套餐天数</span><select v-model.number="product.addDay" class="manage-select"><option :value="30">30 天</option><option :value="100">100 天</option><option :value="210">210 天</option></select></label>
                   <label><span>兑换码类型</span><select v-model.number="product.subscribeId" class="manage-select"><option :value="2">订阅时长</option><option :value="4">代理 IP 时长</option></select></label>
                  <label><span>低库存阈值</span><input v-model.number="product.lowStockThreshold" type="number" min="0" class="manage-input" /></label>
                  <label><span>补货目标</span><input v-model.number="product.restockTarget" type="number" min="1" class="manage-input" /></label>
                  <label class="mapping-switch"><span>自动补货</span><van-switch v-model="product.enabled" size="20px" /></label>
                </div>
                <div class="editor-actions"><button type="button" class="manage-btn manage-btn-primary" :disabled="savingProducts" @click="saveProducts">{{ savingProducts ? '保存中...' : '保存配置' }}</button></div>
              </div>
            </article>
          </div>
          <ManageEmptyState v-else title="尚未配置商品映射" description="添加 30 天、100 天、210 天卡对应的链动商品。" />
        </template>
        <template v-else>
          <div class="subsection-copy"><strong>补货记录</strong><span>核对自动补货结果，异常批次可重试原批次。</span></div>
          <div v-if="batches.length" class="manage-table-wrap">
          <table class="manage-table">
            <thead><tr><th>时间</th><th>商品</th><th>数量</th><th>状态</th><th>结果</th><th></th></tr></thead>
            <tbody>
              <tr v-for="batch in batches" :key="batch.id">
                <td>{{ formatDate(batch.createdAt) }}</td><td>{{ productName(batch.productId) }}</td><td>{{ batch.requestedCount }}</td>
                <td><span class="batch-status" :class="`status-${String(batch.status).toLowerCase()}`">{{ batchStatus(batch.status) }}</span></td>
                <td>{{ batch.upstreamMessage || '-' }}</td>
                <td><button v-if="retryable(batch.status)" type="button" class="manage-btn manage-btn-ghost" @click="retryBatch(batch.id)">重试原批次</button></td>
              </tr>
            </tbody>
          </table>
          </div>
          <ManageEmptyState v-else title="暂无补货记录" description="库存低于阈值并完成检查后会在这里记录。" />
        </template>
      </section>

      <section v-else class="workspace-section">
        <div class="section-heading action-heading"><div><h3>经营汇总</h3><p>按成交日期汇总已完成订单的成交金额与实际收益。</p></div></div>
        <div class="report-filter">
          <label><span>开始日期</span><input v-model="reportStartDate" type="date" class="manage-input" /></label>
          <label><span>结束日期</span><input v-model="reportEndDate" type="date" class="manage-input" /></label>
          <button type="button" class="manage-btn manage-btn-primary" :disabled="!accountForm.id || reportLoading" @click="loadReports">{{ reportLoading ? '查询中...' : '查询' }}</button>
        </div>
        <template v-if="reportStats">
          <div class="report-summary report-metrics">
            <span>成交金额 <strong>¥{{ money(reportStats.totalAmount) }}</strong></span>
            <span>实际收益 <strong>¥{{ money(reportStats.actualIncome) }}</strong></span>
            <span>已完成订单 <strong>{{ reportStats.orderCount }} 笔</strong></span>
          </div>
          <div class="table-scroll daily-summary">
            <table class="manage-table">
              <thead><tr><th>日期</th><th>成交金额</th><th>实际收益</th><th>订单数</th></tr></thead>
              <tbody><tr v-for="day in reportStats.daily || []" :key="day.date"><td>{{ day.date }}</td><td>¥{{ money(day.totalAmount) }}</td><td>¥{{ money(day.actualIncome) }}</td><td>{{ day.orderCount }} 笔</td></tr></tbody>
            </table>
          </div>
        </template>

        <div class="card-query-section">
          <div class="section-heading"><div><h3>卡密查询</h3><p>输入订单号或买家联系方式查询已完成订单交付的卡密。</p></div></div>
          <div class="card-query-form">
            <label><span>订单号</span><input v-model.trim="cardQuery.tradeNo" class="manage-input" placeholder="链动订单号" /></label>
            <label><span>联系方式</span><input v-model.trim="cardQuery.contact" class="manage-input" placeholder="手机号、QQ 等" /></label>
            <button type="button" class="manage-btn manage-btn-primary" :disabled="cardQueryLoading" @click="queryCards">{{ cardQueryLoading ? '查询中...' : '查询卡密' }}</button>
          </div>
          <div v-if="cardQueryResult" class="card-query-results">
            <article v-for="order in cardQueryResult.orders || []" :key="order.tradeNo" class="card-query-order">
              <div class="card-query-meta"><strong>{{ order.goodsName || '订单卡密' }}</strong><span>{{ order.tradeNo }}</span><small>{{ order.contact || '-' }} · ¥{{ money(order.totalAmount) }} · {{ timestamp(order.createTime) }}</small></div>
              <div v-if="order.cards?.length" class="card-code-list"><code v-for="(card, index) in order.cards" :key="index">{{ cardText(card) }}</code></div>
              <small v-else class="no-card-code">该订单详情未返回卡密</small>
            </article>
            <ManageEmptyState v-if="!cardQueryResult.orders?.length" title="未查到卡密" description="请核对订单号或买家联系方式。" />
            <p v-if="cardQueryResult.limited" class="query-limit-note">结果较多，仅展示前 20 笔，请补充订单号缩小范围。</p>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { showConfirmDialog, showNotify } from 'vant'
import request from '@/utils/request'
import { useUserStore } from '@/stores/user'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'

const { userInfo } = storeToRefs(useUserStore())
const isAdmin = computed(() => Number(userInfo.value?.userType) >= 2)
const owners = ref([])
const accounts = ref([])
const selectedOwnerId = ref(null)
const selectedAccountId = ref(null)
const overview = ref(null)
const activeSection = ref('overview')
const loading = ref(false)
const savingAccount = ref(false)
const savingProducts = ref(false)
const restockingProductId = ref(null)
const deletingProductId = ref(null)
const reportLoading = ref(false)
const productForms = ref([])
const productView = ref('goods')
const editingProductKey = ref(null)
const reportStats = ref(null)
const cardQuery = reactive({ tradeNo: '', contact: '' })
const cardQueryLoading = ref(false)
const cardQueryResult = ref(null)
const dateInput = (date) => {
  const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, '0'); const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const reportEndDate = ref(dateInput(new Date()))
const reportStartDate = ref(dateInput(new Date(Date.now() - 6 * 86400 * 1000)))
const tabs = [
  { key: 'overview', label: '概览' },
  { key: 'account', label: '账号设置' },
  { key: 'products', label: '商品补货' },
  { key: 'reports', label: '经营汇总' },
]

const accountForm = reactive({ id: null, ownerSystemUserId: null, username: '', password: '', passwordConfigured: false, autoRestockEnabled: true })
const activeAccount = computed(() => accounts.value.find((item) => Number(item.id) === Number(selectedAccountId.value)) || null)
const visibleTabs = computed(() => accountForm.id ? tabs : tabs.filter((tab) => tab.key === 'account'))
const upstreamGoods = computed(() => overview.value?.upstreamGoods || [])
const batches = computed(() => overview.value?.batches || [])
const statistics = computed(() => overview.value?.dashboard?.statistics || overview.value?.dashboard || {})
const afterSaleCount = computed(() => Number(overview.value?.dashboard?.topbar?.complaint_count || 0))
const dashboardTopbar = computed(() => overview.value?.dashboard?.topbar || {})
const metricNumber = (...keys) => {
  for (const key of keys) {
    const value = statistics.value?.[key]
    if (value !== undefined && value !== null && value !== '') return Number(value) || 0
  }
  return 0
}
const topbarNumber = (...keys) => {
  for (const key of keys) {
    const value = dashboardTopbar.value?.[key]
    if (value !== undefined && value !== null && value !== '') return Number(value) || 0
  }
  return 0
}
const taskMetrics = computed(() => [
  { key: 'payment', label: '待付款', value: topbarNumber('wait_pay_count', 'pending_payment_count', 'unpaid_count') },
  { key: 'delivery', label: '待发货', value: topbarNumber('wait_send_count', 'pending_delivery_count', 'undelivered_count') },
  { key: 'after-sale', label: '待处理售后', value: afterSaleCount.value, action: openAfterSales },
  { key: 'inventory', label: '库存预警', value: topbarNumber('stock_warning_count', 'inventory_warning_count', 'warning_count'), action: () => { activeSection.value = 'products'; productView.value = 'goods' } },
  { key: 'violation', label: '违规', value: topbarNumber('violation_count', 'illegal_count') },
])
const storeMetrics = computed(() => [
  { key: 'amount', label: '成交金额', prefix: '¥', value: money(metricNumber('today_amount', 'amount')), yesterdayPrefix: '¥', yesterday: money(metricNumber('yesterday_amount')) },
  { key: 'orders', label: '订单数', prefix: '', value: metricNumber('today_order_count', 'order_count'), yesterdayPrefix: '', yesterday: metricNumber('yesterday_order_count') },
  { key: 'visitors', label: '访客数', prefix: '', value: metricNumber('today_visitor_count', 'visitor_count', 'visitors'), yesterdayPrefix: '', yesterday: metricNumber('yesterday_visitor_count', 'yesterday_visitors') },
  { key: 'buyers', label: '支付买家数', prefix: '', value: metricNumber('today_buyer_count', 'buyer_count', 'pay_buyer_count'), yesterdayPrefix: '', yesterday: metricNumber('yesterday_buyer_count', 'yesterday_pay_buyer_count') },
])
const tradeSeries = computed(() => overview.value?.dashboard?.date_statistics || [])
const chartModel = computed(() => {
  const rows = tradeSeries.value.map((row) => ({ ...row, amount: Number(row.amount || 0) }))
  const width = 760; const height = 190; const left = 42; const right = 18; const top = 14; const bottom = 34
  const innerWidth = width - left - right; const innerHeight = height - top - bottom
  const maxValue = Math.max(...rows.map((row) => row.amount), 1)
  const ceiling = Math.ceil(maxValue / 100) * 100 || 1
  const points = rows.map((row, index) => ({
    ...row,
    x: left + (rows.length <= 1 ? innerWidth / 2 : index * innerWidth / (rows.length - 1)),
    y: top + innerHeight - row.amount / ceiling * innerHeight,
  }))
  return {
    width, height, left, right,
    total: rows.reduce((sum, row) => sum + row.amount, 0),
    points,
    ticks: [0, ceiling / 2, ceiling].map((value) => ({ value, y: top + innerHeight - value / ceiling * innerHeight })),
    line: points.map((point) => `${point.x},${point.y}`).join(' '),
    area: points.length ? `${left},${top + innerHeight} ${points.map((point) => `${point.x},${point.y}`).join(' ')} ${left + innerWidth},${top + innerHeight}` : '',
  }
})
const authStateText = computed(() => ({ ENABLED: '连接正常', AUTH_FAILED: '认证失败', UNAVAILABLE: '接口不可用', NOT_TESTED: '尚未验证' }[activeAccount.value?.authStatus] || '尚未验证'))
const authStateClass = computed(() => `state-${String(activeAccount.value?.authStatus || 'not_tested').toLowerCase()}`)

const applyAccount = (account) => {
  accountForm.id = account?.id || null; accountForm.ownerSystemUserId = account?.ownerSystemUserId || selectedOwnerId.value || userInfo.value?.id || null
  accountForm.username = account?.username || ''; accountForm.password = ''; accountForm.passwordConfigured = Boolean(account?.passwordConfigured)
  accountForm.autoRestockEnabled = account?.autoRestockEnabled !== false
}

const loadOwners = async () => {
  if (!isAdmin.value) {
    owners.value = [{ id: userInfo.value?.id, userName: userInfo.value?.userName, nickName: userInfo.value?.nickName }]
    selectedOwnerId.value = userInfo.value?.id || null
    return
  }
  const response = await request({ url: '/manage/chain-shop/owners', method: 'GET' })
  if (response?.code !== 200) throw new Error(response?.remark || '系统用户加载失败')
  owners.value = response.data || []
  if (!selectedOwnerId.value || !owners.value.some((item) => Number(item.id) === Number(selectedOwnerId.value))) {
    selectedOwnerId.value = owners.value[0]?.id || userInfo.value?.id || null
  }
}

const loadAccounts = async () => {
  const response = await request({ url: '/manage/chain-shop/accounts', method: 'GET' })
  if (response?.code !== 200) throw new Error(response?.remark || '链动小铺账号加载失败')
  accounts.value = response.data || []
  const ownerAccount = accounts.value.find((item) => Number(item.ownerSystemUserId) === Number(selectedOwnerId.value))
  selectedAccountId.value = ownerAccount?.id || null
  applyAccount(ownerAccount)
  if (!ownerAccount) activeSection.value = 'account'
}

const switchOwner = async () => {
  overview.value = null; productForms.value = []; reportStats.value = null; cardQueryResult.value = null
  const ownerAccount = accounts.value.find((item) => Number(item.ownerSystemUserId) === Number(selectedOwnerId.value))
  selectedAccountId.value = ownerAccount?.id || null
  applyAccount(ownerAccount)
  activeSection.value = ownerAccount ? 'overview' : 'account'
  await loadOverview()
}

const loadOverview = async () => {
  applyAccount(activeAccount.value); overview.value = null; productForms.value = []; reportStats.value = null; cardQueryResult.value = null
  if (!selectedAccountId.value) return
  loading.value = true
  try {
    const response = await request({ url: `/manage/chain-shop/account/${selectedAccountId.value}/overview`, method: 'GET', timeout: 30000 })
    if (response?.code !== 200) throw new Error(response?.remark || '链动小铺数据加载失败')
    overview.value = response.data
    productForms.value = (response.data?.products || []).map((item) => ({ ...item, enabled: Number(item.enabled) === 1 }))
    const refreshedAccount = response.data?.account
    if (refreshedAccount) { const index = accounts.value.findIndex((item) => Number(item.id) === Number(refreshedAccount.id)); if (index >= 0) accounts.value[index] = refreshedAccount; applyAccount(refreshedAccount) }
  } catch (error) { showNotify({ type: 'danger', message: error?.message || '链动小铺数据加载失败' }) }
  finally { loading.value = false }
}

const refresh = async () => { loading.value = true; try { await loadOwners(); await loadAccounts(); await loadOverview() } catch (error) { showNotify({ type: 'danger', message: error?.message || '链动小铺加载失败' }) } finally { loading.value = false } }

const saveAccount = async () => {
  if (!accountForm.username || (!accountForm.passwordConfigured && !accountForm.password)) { showNotify({ type: 'warning', message: '请填写链动账号和密码' }); return }
  savingAccount.value = true
  try {
    const response = await request({ url: '/manage/chain-shop/account', method: 'PUT', data: { ...accountForm, ownerSystemUserId: isAdmin.value ? selectedOwnerId.value : undefined } })
    if (response?.code !== 200) throw new Error(response?.remark || '保存失败')
    selectedOwnerId.value = response.data.ownerSystemUserId; selectedAccountId.value = response.data.id; showNotify({ type: 'success', message: '链动小铺账号已保存' }); await refresh()
  } catch (error) { showNotify({ type: 'danger', message: error?.message || '账号保存失败' }) } finally { savingAccount.value = false }
}

const upstreamById = (id) => upstreamGoods.value.find((item) => Number(item.id) === Number(id))
const syncProductName = (product) => {
  const goods = upstreamById(product.upstreamGoodsId)
  product.productName = goods?.name || product.productName
  product.upstreamGoodsKey = goods?.goodsKey || product.upstreamGoodsKey
}
const productKey = (product, index) => product.id ? `id-${product.id}` : `new-${index}`
const toggleProductEdit = (product, index) => { const key = productKey(product, index); editingProductKey.value = editingProductKey.value === key ? null : key }
const addProductMapping = () => {
  productView.value = 'goods'
  productForms.value.push({ id: null, upstreamGoodsId: null, upstreamGoodsKey: '', productName: '', subscribeId: 2, addDay: 30, lowStockThreshold: 10, restockTarget: 50, enabled: true })
  editingProductKey.value = `new-${productForms.value.length - 1}`
}

 const saveProducts = async () => { savingProducts.value = true; try { const products = productForms.value.map((item) => ({ ...item, upstreamGoodsKey: item.upstreamGoodsKey || upstreamById(item.upstreamGoodsId)?.goodsKey, subscribeId: Number(item.subscribeId) === 4 ? 4 : 2 })); const response = await request({ url: `/manage/chain-shop/account/${accountForm.id}/products`, method: 'PUT', data: products }); if (response?.code !== 200) throw new Error(response?.remark || '策略保存失败'); showNotify({ type: 'success', message: '商品与补货策略已保存' }); editingProductKey.value = null; await loadOverview() } catch (error) { showNotify({ type: 'danger', message: error?.message || '策略保存失败' }) } finally { savingProducts.value = false } }
const deleteProduct = async (product, index) => {
  const name = product.productName || upstreamById(product.upstreamGoodsId)?.name || '该商品'
  try { await showConfirmDialog({ title: '删除商品映射', message: `确认删除“${name}”吗？删除后将不再展示套餐或自动补货，历史订单和补货记录会保留。` }) } catch { return }
  if (!product.id) { productForms.value.splice(index, 1); editingProductKey.value = null; return }
  deletingProductId.value = product.id
  try {
    const response = await request({ url: `/manage/chain-shop/account/${accountForm.id}/product/${product.id}`, method: 'DELETE' })
    if (response?.code !== 200) throw new Error(response?.remark || '商品删除失败')
    showNotify({ type: 'success', message: '商品映射已删除' })
    editingProductKey.value = null
    await loadOverview()
  } catch (error) { showNotify({ type: 'danger', message: error?.message || '商品删除失败' }) }
  finally { deletingProductId.value = null }
}
const restock = async (productId) => { restockingProductId.value = productId; try { const response = await request({ url: `/manage/chain-shop/account/${accountForm.id}/restock?productId=${productId}`, method: 'POST', timeout: 60000 }); if (response?.code !== 200) throw new Error(response?.remark || '补货失败'); const result = response.data?.results?.[0]; showNotify({ type: result?.status === 'COMPLETED' ? 'success' : 'primary', message: restockText(result?.status) }); await loadOverview() } catch (error) { showNotify({ type: 'danger', message: error?.message || '补货失败' }) } finally { restockingProductId.value = null } }
const retryBatch = async (batchId) => { try { const response = await request({ url: `/manage/chain-shop/batch/${batchId}/retry`, method: 'POST', timeout: 60000 }); if (response?.code !== 200) throw new Error(response?.remark || '重试失败'); showNotify({ type: 'success', message: '原补货批次已重新提交' }); await loadOverview() } catch (error) { showNotify({ type: 'danger', message: error?.message || '补货批次重试失败' }) } }

const toShanghaiBoundary = (value, endOfDay) => {
  if (!value) return 0
  return Math.floor(new Date(`${value}T${endOfDay ? '23:59:59' : '00:00:00'}+08:00`).getTime() / 1000)
}
const loadReports = async () => {
  if (!reportStartDate.value || !reportEndDate.value || reportStartDate.value > reportEndDate.value) { showNotify({ type: 'warning', message: '请选择有效的日期范围' }); return }
  const start = toShanghaiBoundary(reportStartDate.value, false); const end = toShanghaiBoundary(reportEndDate.value, true)
  if (end - start > 60 * 86400) { showNotify({ type: 'warning', message: '单次最多查询 60 天收益' }); return }
  reportLoading.value = true
  try {
    const response = await request({ url: `/manage/chain-shop/account/${accountForm.id}/actual-income?startTime=${start}&endTime=${end}`, method: 'GET', timeout: 60000 })
    if (response?.code !== 200) throw new Error(response?.remark || '查询失败')
    reportStats.value = response.data || { totalAmount: 0, actualIncome: 0, orderCount: 0, daily: [] }
  } catch (error) { showNotify({ type: 'danger', message: error?.message || '销售与收益数据查询失败' }) } finally { reportLoading.value = false }
}

const queryCards = async () => {
  if (!cardQuery.tradeNo && !cardQuery.contact) { showNotify({ type: 'warning', message: '请输入订单号或买家联系方式' }); return }
  if (!cardQuery.tradeNo && cardQuery.contact.length < 4) { showNotify({ type: 'warning', message: '联系方式至少输入 4 位' }); return }
  cardQueryLoading.value = true
  try {
    const params = new URLSearchParams()
    if (cardQuery.tradeNo) params.set('tradeNo', cardQuery.tradeNo)
    if (cardQuery.contact) params.set('contact', cardQuery.contact)
    const response = await request({ url: `/manage/chain-shop/account/${accountForm.id}/card-query?${params}`, method: 'GET', timeout: 60000 })
    if (response?.code !== 200) throw new Error(response?.remark || '卡密查询失败')
    cardQueryResult.value = response.data || { orders: [], count: 0, limited: false }
  } catch (error) { showNotify({ type: 'danger', message: error?.message || '卡密查询失败' }) } finally { cardQueryLoading.value = false }
}

const money = (value) => Number(value || 0).toFixed(2)
const compactMoney = (value) => Number(value) >= 10000 ? `${(Number(value) / 10000).toFixed(1)}万` : Number(value).toFixed(0)
const shortDate = (value) => String(value || '').slice(5).replace('-', '/')
const openAfterSales = () => window.open('https://www.ldxp.cn/merchant/complaint/list', '_blank', 'noopener,noreferrer')
const formatDate = (value) => value ? new Date(value).toLocaleString() : '-'
const timestamp = (value) => value ? new Date(Number(value) * 1000).toLocaleString() : '-'
const cardText = (card) => typeof card === 'string' ? card : (card?.card_no || card?.card || card?.content || JSON.stringify(card))
const productName = (id) => productForms.value.find((item) => Number(item.id) === Number(id))?.productName || `商品 ${id}`
const retryable = (status) => ['FAILED', 'UPLOAD_UNCERTAIN', 'PENDING_UPLOAD'].includes(status)
const batchStatus = (status) => ({ COMPLETED: '已完成', FAILED: '失败', UPLOAD_UNCERTAIN: '结果待确认', PENDING_UPLOAD: '待上传' }[status] || status)
const restockText = (status) => ({ COMPLETED: '补货完成', ENOUGH_STOCK: '当前库存充足', BLOCKED_UNRESOLVED_BATCH: '存在待确认批次，未生成新卡', NO_UPSTREAM_GOODS: '未找到链动商品', UPLOAD_UNCERTAIN: '上传结果不确定，请核对批次', FAILED: '链动拒绝了本次补货' }[status] || '补货检查完成')

onMounted(refresh)
defineExpose({ refresh })
</script>

<style scoped>
.chain-shop-module { --shop-border: rgba(60, 60, 67, .12); }
.shop-context-bar { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; padding: 14px 0; border-bottom: 1px solid var(--shop-border); }
.owner-switcher { display: flex; flex-direction: column; gap: 5px; width: min(340px, 100%); color: #6e6e73; font-size: 12px; }
.shop-identity { display: flex; align-items: center; gap: 12px; min-width: 0; }
.identity-copy { display: flex; flex-direction: column; align-items: flex-end; min-width: 0; }
.identity-copy strong { max-width: 260px; overflow: hidden; color: #1d1d1f; font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
.identity-copy span { color: #8e8e93; font-size: 11px; }
.shop-tabs { display: flex; gap: 2px; overflow-x: auto; padding: 12px 0 0; border-bottom: 1px solid var(--shop-border); scrollbar-width: none; }
.shop-tabs::-webkit-scrollbar { display: none; }
.shop-tabs button { flex: 0 0 auto; min-height: 40px; padding: 0 14px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: #6e6e73; font-size: 13px; cursor: pointer; transition: color 150ms ease, border-color 150ms ease, transform 120ms ease-out; }
.shop-tabs button.active { border-bottom-color: #2468e5; color: #1d1d1f; font-weight: 600; }
.shop-tabs button:active { transform: scale(.97); }
.shop-workspace { min-height: 420px; }
.workspace-section { padding: 22px 0; }
.narrow-section { max-width: 720px; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
.section-heading h3 { margin: 0; color: #1d1d1f; font-size: 16px; letter-spacing: 0; }
.section-heading p { margin: 3px 0 0; color: #8e8e93; font-size: 12px; }
.action-heading { align-items: flex-end; }
.heading-actions { display: flex; gap: 8px; }
.overview-heading { margin: 24px 0 10px; }
.task-strip { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); overflow: hidden; border-radius: 6px; background: #3478e9; }
.task-strip button { display: flex; min-height: 82px; flex-direction: column; align-items: center; justify-content: center; gap: 5px; border: 0; border-left: 1px solid rgba(255,255,255,.14); background: transparent; color: #fff; cursor: default; transition: background-color 150ms ease, transform 120ms ease-out; }
.task-strip button:first-child { border-left: 0; }
.task-strip button:not(:disabled) { cursor: pointer; }
.task-strip button:not(:disabled):active { transform: scale(.97); }
.task-strip strong { font-size: 20px; font-weight: 500; font-variant-numeric: tabular-nums; }
.task-strip span { color: rgba(255,255,255,.78); font-size: 12px; }
.metric-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border: 1px solid var(--shop-border); border-radius: 6px; margin-bottom: 24px; }
.metric-strip > div { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-left: 1px solid var(--shop-border); }
.metric-strip > div:first-child { border-left: 0; }
.metric-strip span { color: #8e8e93; font-size: 11px; }
.metric-strip strong { color: #1d1d1f; font-size: 19px; font-variant-numeric: tabular-nums; }
.metric-strip small { color: #8e8e93; font-size: 10px; }
.trade-chart-section { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid var(--shop-border); }
.chart-heading { margin-bottom: 8px; }
.chart-heading > strong { color: #3a3a3c; font-size: 13px; font-variant-numeric: tabular-nums; }
.chart-scroll { overflow-x: auto; }
.trade-chart { display: block; width: 100%; min-width: 560px; height: 190px; overflow: visible; }
.chart-grid line { stroke: rgba(60,60,67,.12); stroke-dasharray: 3 4; }
.chart-grid text { fill: #8e8e93; font-size: 10px; }
.chart-area { fill: rgba(36,104,229,.07); }
.chart-line { fill: none; stroke: #2468e5; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2.5; }
.chart-point circle { fill: #fff; stroke: #2468e5; stroke-width: 2; }
.chart-point text { fill: #8e8e93; font-size: 10px; text-anchor: middle; }
.chart-point .point-value { fill: #3a3a3c; font-size: 10px; font-weight: 600; }
.mapping-state { justify-self: end; padding: 3px 7px; border-radius: 5px; background: #f2f2f7; color: #6e6e73 !important; }
.mapping-state.enabled { background: rgba(52, 199, 89, .1); color: #16863c !important; }
.settings-form { border-top: 1px solid var(--shop-border); }
.settings-form > label, .settings-toggle { display: grid; grid-template-columns: 150px minmax(0, 1fr); align-items: center; gap: 18px; min-height: 62px; border-bottom: 1px solid var(--shop-border); }
.settings-form > label span { color: #3a3a3c; font-size: 13px; }
.settings-toggle { grid-template-columns: minmax(0, 1fr) auto; }
.settings-toggle > div { display: flex; flex-direction: column; gap: 2px; }
.settings-toggle strong { color: #3a3a3c; font-size: 13px; font-weight: 500; }
.settings-toggle span { color: #8e8e93; font-size: 11px; }
.product-main label { display: flex; flex-direction: column; gap: 5px; color: #6e6e73; font-size: 11px; }
.mapping-switch { display: flex; min-height: 38px; align-items: center; justify-content: space-between; gap: 8px; color: #3a3a3c; font-size: 12px; }
.panel-actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; margin-top: 16px; }
.auth-state, .batch-status { flex: 0 0 auto; padding: 4px 8px; border-radius: 5px; background: #f2f2f7; color: #636366; font-size: 11px; }
.state-enabled, .status-completed { background: rgba(52,199,89,.11); color: #16863c; }
.state-auth_failed, .state-unavailable, .status-failed { background: rgba(255,59,48,.1); color: #c62b22; }
.status-upload_uncertain, .status-pending_upload { background: rgba(255,149,0,.12); color: #a65f00; }
.manage-inline-error { margin-top: 12px; padding: 9px 11px; border-radius: 5px; background: rgba(255,59,48,.07); color: #b42318; font-size: 12px; }
.sub-tabs { display: flex; gap: 18px; margin-bottom: 4px; border-bottom: 1px solid var(--shop-border); }
.sub-tabs button { min-height: 36px; padding: 0 1px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: #8e8e93; font-size: 12px; cursor: pointer; transition: color 150ms ease, border-color 150ms ease, transform 120ms ease-out; }
.sub-tabs button.active { border-bottom-color: #2468e5; color: #1d1d1f; font-weight: 600; }
.sub-tabs button:active { transform: scale(.97); }
.sub-tabs span { margin-left: 3px; color: #8e8e93; font-size: 10px; font-variant-numeric: tabular-nums; }
.product-list { border-top: 1px solid var(--shop-border); }
.product-row { border-bottom: 1px solid var(--shop-border); }
.product-summary { display: grid; grid-template-columns: minmax(190px, 1fr) 72px 82px minmax(140px, auto) auto; align-items: center; gap: 14px; min-height: 66px; }
.product-title, .product-stat { display: flex; min-width: 0; flex-direction: column; gap: 2px; }
.product-title strong { overflow: hidden; color: #1d1d1f; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
.product-title span, .product-stat span { color: #8e8e93; font-size: 10px; }
.product-stat strong { color: #3a3a3c; font-size: 13px; font-variant-numeric: tabular-nums; }
.product-actions { display: flex; justify-content: flex-end; gap: 6px; }
.product-editor { padding: 12px; border: 1px solid rgba(36,104,229,.16); border-radius: 6px; margin: 0 0 12px; background: rgba(36,104,229,.035); }
.product-main { display: grid; grid-template-columns: minmax(200px, 1.6fr) 110px 110px 110px 66px; gap: 8px; align-items: end; }
.editor-actions { display: flex; justify-content: flex-end; margin-top: 10px; }
.subsection-copy { display: flex; flex-direction: column; gap: 3px; padding: 14px 0 10px; }
.subsection-copy strong { color: #1d1d1f; font-size: 13px; }
.subsection-copy span { color: #8e8e93; font-size: 11px; }
.report-filter { display: flex; align-items: flex-end; gap: 10px; margin: 4px 0 12px; }
.report-filter label { display: flex; flex-direction: column; gap: 5px; color: #6e6e73; font-size: 11px; }
.report-filter .manage-input { width: 150px; min-height: 34px; }
.report-summary { display: flex; flex-wrap: wrap; gap: 18px; margin: 4px 0 12px; color: #8e8e93; font-size: 12px; }
.report-summary strong { margin-left: 4px; color: #1d1d1f; font-size: 14px; font-variant-numeric: tabular-nums; }
.report-metrics { gap: 0; border-block: 1px solid var(--shop-border); }
.report-metrics span { min-width: 180px; padding: 12px 22px 12px 0; }
.daily-summary { max-width: 760px; margin-top: 12px; }
.daily-summary .manage-table { min-width: 560px; }
.card-query-section { max-width: 900px; margin-top: 32px; padding-top: 22px; border-top: 1px solid var(--shop-border); }
.card-query-form { display: grid; grid-template-columns: minmax(180px, 1fr) minmax(180px, 1fr) auto; align-items: end; gap: 10px; }
.card-query-form label { display: flex; flex-direction: column; gap: 5px; color: #6e6e73; font-size: 11px; }
.card-query-results { margin-top: 16px; border-top: 1px solid var(--shop-border); }
.card-query-order { display: grid; grid-template-columns: minmax(220px, .8fr) minmax(280px, 1.2fr); gap: 18px; padding: 14px 0; border-bottom: 1px solid var(--shop-border); }
.card-query-meta { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.card-query-meta strong { color: #1d1d1f; font-size: 13px; }
.card-query-meta span, .card-query-meta small, .no-card-code, .query-limit-note { color: #8e8e93; font-size: 11px; }
.card-code-list { display: flex; flex-direction: column; gap: 5px; }
.card-code-list code { overflow-wrap: anywhere; padding: 6px 8px; border-radius: 4px; background: #f5f5f7; color: #3a3a3c; font-size: 12px; user-select: all; }
.query-limit-note { margin: 10px 0; }
@media (hover: hover) and (pointer: fine) { .shop-tabs button:hover, .sub-tabs button:hover { color: #1d1d1f; } .task-strip button:not(:disabled):hover { background: rgba(255,255,255,.08); } }
@media (max-width: 900px) { .product-summary { grid-template-columns: minmax(170px, 1fr) 64px 74px auto; } .product-summary .mapping-state { display: none; } .product-main { grid-template-columns: 1fr 1fr 1fr; } .mapping-switch { justify-content: flex-start; } }
@media (max-width: 640px) {
  .shop-context-bar { align-items: stretch; flex-direction: column; gap: 10px; }
  .shop-identity { justify-content: space-between; }
  .identity-copy { align-items: flex-start; }
  .shop-tabs { margin-inline: -4px; }
  .shop-tabs button { padding-inline: 11px; }
  .workspace-section { padding-top: 18px; }
  .section-heading, .action-heading { align-items: stretch; flex-direction: column; }
  .heading-actions { display: grid; grid-template-columns: 1fr 1fr; }
  .task-strip { grid-template-columns: repeat(5, minmax(72px, 1fr)); overflow-x: auto; }
  .task-strip button { min-height: 72px; }
  .task-strip strong { font-size: 18px; }
  .metric-strip { grid-template-columns: 1fr 1fr; }
  .metric-strip > div { border-bottom: 1px solid var(--shop-border); }
  .metric-strip > div:nth-child(odd) { border-left: 0; }
  .metric-strip > div:nth-last-child(-n+2) { border-bottom: 0; }
  .settings-form > label { grid-template-columns: 1fr; gap: 7px; padding: 10px 0; }
  .product-summary { grid-template-columns: minmax(0, 1fr) 52px 60px; gap: 9px; padding: 10px 0; }
  .product-actions { grid-column: 1 / -1; justify-content: flex-start; }
  .product-actions .manage-btn { flex: 1; }
  .product-main { grid-template-columns: 1fr 1fr; }
  .product-main label:first-child { grid-column: 1 / -1; }
  .panel-actions { display: flex; }
  .panel-actions .manage-btn { width: 100%; }
  .product-editor { padding: 10px; }
  .editor-actions .manage-btn { width: 100%; }
  .manage-table { min-width: 720px; }
  .report-filter { align-items: stretch; flex-direction: column; }
  .report-filter .manage-input { width: 100%; }
  .report-filter .manage-btn { width: 100%; }
  .card-query-form { grid-template-columns: 1fr; }
  .card-query-form .manage-btn { width: 100%; }
  .card-query-order { grid-template-columns: 1fr; gap: 10px; }
}
</style>

<template>
  <div class="config-card shop-config-card apple-card">
    <div class="apple-card-header">
      <div class="shop-title-wrap">
        <cute-icon name="shop" size="20" color="var(--theme-action-text)" />
        <div>
          <div class="apple-card-title">店铺管理</div>
          <div class="shop-card-subtitle">管理鲜花上架与好友购买规则</div>
        </div>
      </div>
    </div>

    <div class="trade-sections">
      <!-- ===== 自动上架 ===== -->
      <section class="trade-section trade-section--sell" :class="{ 'is-active': localConfig.autoTradeOut }">
        <div class="trade-section-head">
          <div class="trade-section-copy">
            <div class="trade-section-title">自动上架</div>
            <div class="trade-section-desc">按设定次数补充空闲摊位，每次自动上架最大数量</div>
          </div>
          <van-switch
            :modelValue="localConfig.autoTradeOut"
            :active-value="1"
            :inactive-value="0"
            @update:modelValue="
              (v) => {
                localConfig.autoTradeOut = v
                updateConfig()
              }
            "
            size="22"
          />
        </div>

        <Transition name="section-reveal">
          <div v-show="localConfig.autoTradeOut" class="trade-section-body">
            <div class="trade-section-toolbar">
              <span>上架规则</span>
              <span class="trade-rule-count">{{ localConfig.trade.outs.length }} 条</span>
            </div>

            <div v-if="localConfig.trade.outs.length === 0" class="trade-empty">
              <app-icon name="shop-o" />
              <div>
                <strong>还没有上架规则</strong>
                <span>添加后会按规则选择库存鲜花</span>
              </div>
            </div>

            <div class="trade-rule-list">
              <article
                v-for="(out, index) in localConfig.trade.outs"
                :key="`out-${index}`"
                class="trade-rule-card"
                :class="{ 'is-collapsed': !isOutRuleExpanded(index) }"
              >
                <div class="trade-rule-head">
                  <button
                    type="button"
                    class="trade-rule-toggle"
                    :aria-expanded="isOutRuleExpanded(index)"
                    :aria-label="`${isOutRuleExpanded(index) ? '收起' : '展开'}上架规则 ${index + 1}`"
                    @click="toggleOutRule(index)"
                  >
                    <span class="trade-rule-index">{{ index + 1 }}</span>
                    <span class="trade-rule-copy">
                      <strong>{{ out.seedName || '未选择鲜花' }}</strong>
                      <small>{{ isOutRuleExpanded(index) ? '上架规则' : outRuleSummary(out) }}</small>
                    </span>
                    <app-icon :name="isOutRuleExpanded(index) ? 'arrow-up' : 'arrow-down'" size="13" />
                  </button>
                  <div class="trade-rule-actions">
                    <span class="trade-rule-enabled">{{ out.enable ? '已启用' : '已停用' }}</span>
                    <van-switch
                      :modelValue="out.enable"
                      @update:modelValue="
                        (v) => {
                          out.enable = v
                          updateConfig()
                        }
                      "
                      size="20"
                    />
                    <button class="trade-delete-btn" :aria-label="`删除上架规则 ${index + 1}`" @click="deleteTradeOut(index)">
                      <app-icon name="delete-o" size="17" />
                    </button>
                  </div>
                </div>

                <Transition name="rule-reveal">
                <div v-show="isOutRuleExpanded(index)" class="trade-rule-grid">
                  <div class="trade-field trade-field--selector">
                    <div class="trade-field-label">上架鲜花</div>
                    <button class="trade-selector" @click="editOutFlower(out)">
                      <span>{{ out.seedName || '选择鲜花' }}</span>
                      <app-icon name="arrow" size="14" />
                    </button>
                  </div>

                  <div class="trade-field">
                    <div class="trade-field-label">价格</div>
                    <div class="trade-control-surface">
                      <custom-array-stepper
                        :options="getTradePriceOptions(out)"
                        :default-value="getTradePriceOptions(out)[1] || 0"
                        v-model="out.price"
                        size="small"
                        @change="updateConfig"
                      />
                    </div>
                  </div>

                  <div class="trade-field">
                    <div class="trade-field-label">上架次数</div>
                    <div class="trade-control-surface">
                      <van-stepper
                        v-model="out.count"
                        :min="1"
                        :step="1"
                        integer
                        size="small"
                        @change="updateConfig"
                      />
                    </div>
                  </div>

                  <div class="trade-field trade-field--password">
                    <div class="trade-field-label">摊位密码</div>
                    <van-field
                      v-model="out.password"
                      type="number"
                      inputmode="numeric"
                      maxlength="4"
                      placeholder="不设置"
                      clearable
                      class="trade-password-field"
                      @blur="updateConfig"
                    />
                  </div>
                </div>
                </Transition>
              </article>
            </div>

            <button class="apple-add-btn trade-add-btn" @click="addTradeOut">
              <app-icon name="add-o" size="16" />
              <span>添加上架规则</span>
            </button>
          </div>
        </Transition>
      </section>

      <!-- ===== 自动购买 ===== -->
      <section class="trade-section trade-section--buy" :class="{ 'is-active': localConfig.autoTradeIn }">
        <div class="trade-section-head">
          <div class="trade-section-copy">
            <div class="trade-section-title">自动购买</div>
            <div class="trade-section-desc">
              {{ restrictedTargetPolicy ? '仅从本人或已授权账号购买' : '按规则从好友商店购买鲜花' }}
            </div>
          </div>
          <van-switch
            :modelValue="localConfig.autoTradeIn"
            :active-value="1"
            :inactive-value="0"
            @update:modelValue="
              (v) => {
                localConfig.autoTradeIn = v
                updateConfig()
              }
            "
            size="22"
          />
        </div>

        <Transition name="section-reveal">
          <div v-show="localConfig.autoTradeIn" class="trade-section-body">
            <div class="trade-section-toolbar">
              <div>
                <span>购买规则</span>
                <span class="trade-rule-count">{{ localConfig.trade.ins.length }} 条</span>
              </div>
            </div>

            <div v-if="localConfig.trade.ins.length === 0" class="trade-empty">
              <app-icon name="cart-o" />
              <div>
                <strong>还没有购买规则</strong>
                <span>{{ restrictedTargetPolicy ? '先选择本人账号，或邀请好友授权' : '添加好友与鲜花购买条件' }}</span>
              </div>
            </div>

            <div class="trade-rule-list">
              <article
                v-for="(inc, index) in localConfig.trade.ins"
                :key="`in-${index}`"
                class="trade-rule-card"
                :class="{ 'is-collapsed': !isInRuleExpanded(index) }"
              >
                <div class="trade-rule-head">
                  <button
                    type="button"
                    class="trade-rule-toggle"
                    :aria-expanded="isInRuleExpanded(index)"
                    :aria-label="`${isInRuleExpanded(index) ? '收起' : '展开'}购买规则 ${index + 1}`"
                    @click="toggleInRule(index)"
                  >
                    <span class="trade-rule-index">{{ index + 1 }}</span>
                    <span class="trade-rule-copy">
                      <strong>{{ inc.townName || '未选择账号' }}</strong>
                      <small>{{ isInRuleExpanded(index) ? (inc.seedName || '未选择鲜花') : inRuleSummary(inc) }}</small>
                    </span>
                    <app-icon :name="isInRuleExpanded(index) ? 'arrow-up' : 'arrow-down'" size="13" />
                  </button>
                  <div class="trade-rule-actions">
                    <span class="trade-rule-enabled">{{ inc.enable ? '已启用' : '已停用' }}</span>
                    <van-switch
                      :modelValue="inc.enable"
                      @update:modelValue="
                        (v) => {
                          inc.enable = v
                          updateConfig()
                        }
                      "
                      size="20"
                    />
                    <button class="trade-delete-btn" :aria-label="`删除购买规则 ${index + 1}`" @click="deleteTradeIn(index)">
                      <app-icon name="delete-o" size="17" />
                    </button>
                  </div>
                </div>

                <Transition name="rule-reveal">
                <div v-show="isInRuleExpanded(index)" class="trade-rule-grid">
                  <div class="trade-field trade-field--selector">
                    <div class="trade-field-label">购买账号</div>
                    <button class="trade-selector" @click="editInFriend(inc)">
                      <span>{{ inc.townName || '选择账号' }}</span>
                      <app-icon name="arrow" size="14" />
                    </button>
                  </div>

                  <div class="trade-field trade-field--selector">
                    <div class="trade-field-label">目标鲜花</div>
                    <button class="trade-selector" @click="editInFlower(inc)">
                      <span>{{ inc.seedName || '选择鲜花' }}</span>
                      <app-icon name="arrow" size="14" />
                    </button>
                  </div>

                  <div class="trade-field">
                    <div class="trade-field-label">最高价格</div>
                    <div class="trade-control-surface">
                      <custom-array-stepper
                        :options="getTradePriceOptions(inc)"
                        :default-value="getTradePriceOptions(inc)[1] || 0"
                        :input-readonly="true"
                        v-model="inc.price"
                        size="small"
                        @change="updateConfig"
                      />
                    </div>
                  </div>

                  <div class="trade-field">
                    <div class="trade-field-label">架子数量</div>
                    <div class="trade-control-surface">
                      <van-stepper
                        v-model="inc.count"
                        :min="1"
                        :step="1"
                        integer
                        size="small"
                        @change="updateConfig"
                      />
                    </div>
                  </div>

                  <div class="trade-field trade-field--password">
                    <div class="trade-field-label">摊位密码</div>
                    <van-field
                      v-model="inc.password"
                      type="number"
                      inputmode="numeric"
                      maxlength="4"
                      placeholder="不限制"
                      clearable
                      class="trade-password-field"
                      @blur="updateConfig"
                    />
                  </div>
                </div>
                </Transition>
              </article>
            </div>

            <button class="apple-add-btn trade-add-btn" @click="addTradeIn">
              <app-icon name="add-o" size="16" />
              <span>添加购买规则</span>
            </button>
          </div>
        </Transition>
      </section>
    </div>

    <!-- 鲜花选择器弹出层 -->
    <ModernSheet v-model="showFlowerPicker" title="选择鲜花" :popup-style="{ maxHeight: '82vh' }">
      <div class="trade-picker-sheet" data-sheet-scroll>
      <van-field
        placeholder="搜索花种名称..."
        right-icon="search"
        clearable
        v-model="searchSeed"
        @update:model-value="filterSeed"
        class="search-field"
      />
      <van-picker
        :columns="filteredSeeds"
        @confirm="confirmFlower"
        class="custom-picker"
        show-toolbar
        cancel-button-text="取消"
        confirm-button-text="确认"
      />
      </div>
    </ModernSheet>

    <!-- 好友选择器弹出层 -->
    <ModernSheet v-model="showFriendPicker" :title="restrictedTargetPolicy ? '选择交易账号' : '选择好友'" :popup-style="{ maxHeight: '82vh' }">
      <div class="trade-picker-sheet" data-sheet-scroll>
        <van-field
          :placeholder="restrictedTargetPolicy ? '搜索已授权账号...' : '搜索好友名称...'"
        right-icon="search"
        clearable
        v-model="searchFriend"
          @update:model-value="filterFriend"
          class="search-field"
        />
        <div v-if="tradeTargetsLoading" class="trade-picker-state">
          <van-loading size="22" color="#007aff" />
          <strong>正在加载交易账号</strong>
          <span>请稍候</span>
        </div>
        <div v-else-if="restrictedTargetPolicy && tradeTargetsError" class="trade-picker-state">
          <app-icon name="warning-o" class="trade-picker-state-icon" />
          <strong>交易账号加载失败</strong>
          <span>{{ tradeTargetsError }}</span>
          <button class="trade-picker-action" @click="loadTradeTargets">重新加载</button>
        </div>
        <div v-else-if="restrictedTargetPolicy && filteredFriends.length === 0" class="trade-picker-state">
          <app-icon name="friends-o" class="trade-picker-state-icon" />
          <strong>暂无可用交易账号</strong>
          <span>你可以邀请好友开放他名下的游戏账号</span>
          <button class="trade-picker-action" @click="openTradeInviteSheet">
            邀请好友开放账号
          </button>
        </div>
        <div v-else-if="restrictedTargetPolicy" class="trade-account-picker">
          <section v-if="ownTradeTargets.length" class="trade-account-group">
            <h4>我的账号</h4>
            <button
              v-for="option in ownTradeTargets"
              :key="option.value"
              class="trade-account-option"
              @click="selectTradeTarget(option)"
            >
              <span>{{ option.text }}</span>
              <app-icon name="arrow" />
            </button>
          </section>
          <section v-if="authorizedTradeTargets.length" class="trade-account-group">
            <h4>好友已授权</h4>
            <button
              v-for="option in authorizedTradeTargets"
              :key="option.value"
              class="trade-account-option"
              @click="selectTradeTarget(option)"
            >
              <span>{{ option.text }}</span>
              <app-icon name="arrow" />
            </button>
          </section>
          <button class="trade-invite-entry" @click="openTradeInviteSheet">
            <span>
              <strong>邀请好友开放交易账号</strong>
              <small>好友授权后，可从他的摊位自动购买</small>
            </span>
            <app-icon name="arrow" />
          </button>
        </div>
        <van-picker
          v-else
          :columns="filteredFriends"
        @confirm="confirmFriend"
        class="custom-picker"
        show-toolbar
        cancel-button-text="取消"
        confirm-button-text="确认"
      />
      </div>
    </ModernSheet>

    <ModernSheet
      v-model="showTradeInviteSheet"
      title="邀请好友开放交易账号"
      :popup-style="{ maxHeight: '88vh' }"
    >
      <div class="trade-invite-sheet" data-sheet-scroll>
        <template v-if="!inviteResult">
          <p class="trade-invite-intro">
            好友打开邀请后，可以选择他名下的游戏账号，允许你账号下符合条件的同游戏账号从这些摊位自动购买。
          </p>

          <div class="trade-permission-list">
            <div><app-icon name="success" /><span>仅允许自动购买摊位商品</span></div>
            <div><app-icon name="success" /><span>不会共享登录信息</span></div>
            <div><app-icon name="success" /><span>不能修改对方配置</span></div>
            <div><app-icon name="success" /><span>对方可以随时取消授权</span></div>
          </div>

          <div class="trade-current-account">
            <small>邀请来源账号</small>
            <strong>{{ currentBuyerName }}</strong>
            <span>{{ currentGameName }}</span>
          </div>
          <p class="trade-invite-scope">授权给当前登录账号整体；实际购买账号仍须是对方的游戏好友。</p>

          <div v-if="inviteError" class="trade-invite-error">{{ inviteError }}</div>
          <button class="trade-primary-action" :disabled="inviteCreating" @click="createTradeInvite">
            <van-loading v-if="inviteCreating" size="18" color="#fff" />
            <span>{{ inviteCreating ? '正在生成…' : '生成邀请链接' }}</span>
          </button>
        </template>

        <template v-else>
          <div class="trade-invite-success">
            <app-icon name="checked" />
            <strong>邀请链接已生成</strong>
            <span>请将链接发送给好友</span>
          </div>

          <div class="trade-invite-result">
            <small>有效期至 {{ formattedInviteExpiry }}</small>
            <p>{{ inviteUrl }}</p>
          </div>

          <button class="trade-primary-action" @click="shareInviteLink">
            分享到微信
          </button>
          <button
            class="trade-secondary-action"
            :class="{ 'is-copied': inviteCopied }"
            @click="copyInviteLink"
          >
            {{ inviteCopied ? '已复制 ✓' : '复制邀请链接' }}
          </button>
          <p class="trade-invite-next">好友完成后，回到“购买账号”中重新打开选择器即可选择。</p>
        </template>
      </div>
    </ModernSheet>
  </div>
</template>

<script setup>
import { gameLabel } from '@/config/gameCatalog'
import { copyText as copyClipboardText } from '@/utils/clipboard'
import { computed, ref, watch } from 'vue'
import { showNotify } from 'vant'
import CustomArrayStepper from '@/components/CustomArrayStepper.vue'
import ModernSheet from '@/components/ModernSheet.vue'
import request from '@/utils/request'
import flowerUtil from '@/utils/flowerUtil'

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
    default: () => ({ autoTradeOut: 0, autoTradeIn: 0, trade: { outs: [], ins: [] } }),
  },
  currentUser: { type: Object, required: true },
  friends: { type: Array, default: () => [] },
  availableSeeds: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])
const restrictedTargetPolicy = computed(() => Number(props.currentUser?.gameId) !== 1)
const tradeTargets = ref([])
const tradeTargetsLoading = ref(false)
const tradeTargetsError = ref('')

const createRuleId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `rule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

const legacyRuleId = (rule, index) => {
  const source = `${index}|${rule?.seedId ?? ''}|${rule?.price ?? ''}|${rule?.password ?? ''}`
  let hash = 2166136261
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `legacy-${(hash >>> 0).toString(16)}`
}

const loadTradeTargets = async () => {
  if (!restrictedTargetPolicy.value || !props.currentUser?.id) return
  tradeTargetsLoading.value = true
  tradeTargetsError.value = ''
  try {
    const res = await request({
      url: '/market/trade/targets',
      method: 'GET',
      params: { buyerUserId: props.currentUser.id },
    })
    tradeTargets.value = res.code === 200 ? res.data || [] : []
  } catch {
    tradeTargets.value = []
    tradeTargetsError.value = '请检查服务是否已更新，然后重试'
  } finally {
    tradeTargetsLoading.value = false
  }
}

watch(() => [props.currentUser?.id, props.currentUser?.gameId], loadTradeTargets, { immediate: true })

// ==================== 本地配置 ====================
const toIntegerSwitch = (value) =>
  value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0

const normalizeConfig = (value) => {
  const normalized = JSON.parse(JSON.stringify(value || {}))
  normalized.autoTradeOut = toIntegerSwitch(normalized.autoTradeOut)
  normalized.autoTradeIn = toIntegerSwitch(normalized.autoTradeIn)
  if (!normalized.trade) normalized.trade = {}
  if (!Array.isArray(normalized.trade.outs)) normalized.trade.outs = []
  if (!Array.isArray(normalized.trade.ins)) normalized.trade.ins = []
  normalized.trade.outs = normalized.trade.outs.map((rule, index) => ({
    ...rule,
    ruleId: rule?.ruleId || legacyRuleId(rule, index),
  }))
  normalized.trade.ins = normalized.trade.ins.map((rule) => ({
    ...rule,
    count: Number(rule?.count) > 0 ? Math.floor(Number(rule.count)) : 1,
  }))
  return normalized
}

const localConfig = ref(normalizeConfig(props.modelValue))
const expandedOutRules = ref([])
const expandedInRules = ref([])

const isOutRuleExpanded = (index) => expandedOutRules.value[index] === true
const isInRuleExpanded = (index) => expandedInRules.value[index] === true
const toggleOutRule = (index) => {
  const next = [...expandedOutRules.value]
  next[index] = !isOutRuleExpanded(index)
  expandedOutRules.value = next
}
const toggleInRule = (index) => {
  const next = [...expandedInRules.value]
  next[index] = !isInRuleExpanded(index)
  expandedInRules.value = next
}
const displayRulePrice = (price) => {
  if (price === null || price === undefined || price === '') return '未设置'
  return String(price)
}
const outRuleSummary = (rule) =>
  `${rule?.seedName || '未选择鲜花'} · 价格 ${displayRulePrice(rule?.price)} · ${Math.max(1, Number(rule?.count) || 1)} 次`
const inRuleSummary = (rule) =>
  `${rule?.seedName || '未选择鲜花'} · 最高 ${displayRulePrice(rule?.price)} · ${Math.max(1, Number(rule?.count) || 1)} 个架子`

watch(
  () => props.modelValue,
  (val) => {
    localConfig.value = normalizeConfig(val)
  },
  { deep: true },
)

const updateConfig = () => {
  emit('update:modelValue', JSON.parse(JSON.stringify(localConfig.value)))
}

// ==================== 价格选项 ====================
const tradePriceLevels = Object.freeze(['低价', '平价', '高价'])

const getTradePriceOptions = (item) => {
  if (!item || item.seedId === null || item.seedId === undefined) return [0]
  if (Number(item.seedId) === -1) return tradePriceLevels
  if (Number(item.seedId) === -2) return [0]
  return flowerUtil.getTradePriceOptions(props.currentUser?.gameId, item.seedId)
}

// ==================== 花种选择 ====================
const showFlowerPicker = ref(false)
const searchSeed = ref('')
const editingItem = ref(null)
const filteredSeeds = ref([])

const getSeedOptions = () =>
  [...(props.availableSeeds || [])]
    .filter((seed) => flowerUtil.getTradePriceOptions(props.currentUser?.gameId, seed.value).length === 3)
    .map((seed) => ({ value: seed.value, text: seed.text }))

watch(
  () => props.availableSeeds,
  () => {
    filteredSeeds.value = getSeedOptions()
  },
  { immediate: true, deep: true },
)

const filterSeed = () => {
  const base = getSeedOptions()
  if (!searchSeed.value) {
    filteredSeeds.value = base
    return
  }
  const kw = searchSeed.value.toLowerCase()
  filteredSeeds.value = base.filter((f) => f.text?.toLowerCase().includes(kw))
}

const openFlowerPicker = (item) => {
  editingItem.value = item
  showFlowerPicker.value = true
  searchSeed.value = ''
  filterSeed()
}

const removeTextAfterBracket = (s) => {
  if (!s) return ''
  const i = s.indexOf('（')
  return i !== -1 ? s.substring(0, i).trim() : s
}

const confirmFlower = ({ selectedOptions }) => {
  const selected = selectedOptions?.[0]
  if (editingItem.value && selected) {
    editingItem.value.seedId = selected.value
    editingItem.value.seedName = removeTextAfterBracket(selected.text)
    editingItem.value.price = flowerUtil.getTradePriceOptions(
      props.currentUser?.gameId,
      selected.value,
    )[1] || 0
    updateConfig()
  }
  showFlowerPicker.value = false
}

const editOutFlower = (out) => openFlowerPicker(out)
const editInFlower = (inc) => openFlowerPicker(inc)

// ==================== 好友选择 ====================
const showFriendPicker = ref(false)
const searchFriend = ref('')
const filteredFriends = ref([])
const ownTradeTargets = computed(() =>
  filteredFriends.value.filter((option) => option.target?.accessType === 'OWN'),
)
const authorizedTradeTargets = computed(() =>
  filteredFriends.value.filter((option) => option.target?.accessType === 'AUTHORIZED'),
)

watch(
  () => props.friends,
  (list) => {
    filteredFriends.value = [{ value: '-1', text: '所有人' }, ...(list || [])]
  },
  { immediate: true, deep: true },
)

watch([tradeTargets, restrictedTargetPolicy], () => {
  if (!restrictedTargetPolicy.value) return
  filteredFriends.value = tradeTargets.value.map((target) => ({
    value: String(target.userId),
    text: target.nickName,
    target,
  }))
}, { immediate: true, deep: true })

const filterFriend = () => {
  if (restrictedTargetPolicy.value) {
    const keyword = searchFriend.value.toLowerCase()
    const options = tradeTargets.value.map((target) => ({
      value: String(target.userId),
      text: target.nickName,
      target,
    }))
    filteredFriends.value = keyword
      ? options.filter((option) => option.text?.toLowerCase().includes(keyword))
      : options
    return
  }
  const base = [{ value: '-1', text: '所有人' }, ...(props.friends || [])]
  if (!searchFriend.value) {
    filteredFriends.value = base
    return
  }
  const kw = searchFriend.value.toLowerCase()
  filteredFriends.value = base.filter((f) => f.text?.toLowerCase().includes(kw))
}

const editInFriend = async (inc) => {
  editingItem.value = inc
  showFriendPicker.value = true
  searchFriend.value = ''
  if (restrictedTargetPolicy.value) await loadTradeTargets()
  filterFriend()
}

const applySelectedFriend = (selectedOption) => {
  if (editingItem.value) {
    const target = selectedOption.target
    if (restrictedTargetPolicy.value && target) {
      editingItem.value.targetUserId = target.userId
      editingItem.value.targetOpenId = target.openId
      editingItem.value.targetName = target.nickName
      editingItem.value.accessType = target.accessType
      editingItem.value.grantId = target.grantId || null
      editingItem.value.grantVersion = target.grantVersion || null
    }
    // `userId` is the game's stall/open ID (an Integer in the Worker
    // protocol). The authorization target's system user ID belongs in
    // `targetUserId` and may be a Long larger than JavaScript's safe integer.
    editingItem.value.userId = restrictedTargetPolicy.value && target
      ? String(target.openId)
      : selectedOption.value
    editingItem.value.townName = selectedOption.text
    updateConfig()
  }
  showFriendPicker.value = false
}

const confirmFriend = ({ selectedOptions }) => applySelectedFriend(selectedOptions[0])
const selectTradeTarget = (option) => applySelectedFriend(option)

// ==================== 列表操作 ====================
const ensureTrade = () => {
  if (!localConfig.value.trade) localConfig.value.trade = { outs: [], ins: [] }
  if (!localConfig.value.trade.outs) localConfig.value.trade.outs = []
  if (!localConfig.value.trade.ins) localConfig.value.trade.ins = []
}

const addTradeOut = () => {
  ensureTrade()
  localConfig.value.trade.outs.push({
    ruleId: createRuleId(),
    seedId: '-2',
    seedName: '无',
    price: 0,
    count: 1,
    enable: true,
    password: '',
  })
  expandedOutRules.value = [...expandedOutRules.value, true]
  updateConfig()
}

const deleteTradeOut = (index) => {
  localConfig.value.trade.outs.splice(index, 1)
  const next = [...expandedOutRules.value]
  next.splice(index, 1)
  expandedOutRules.value = next
  updateConfig()
  showNotify({ type: 'success', message: '删除成功', duration: 1000 })
}

const addTradeIn = () => {
  ensureTrade()
  localConfig.value.trade.ins.push({
    userId: '-1',
    townName: '所有人',
    seedId: '-1',
    seedName: '所有花',
    price: 0,
    count: 1,
    // 深海交易规则必须先绑定本人/已授权账号，未完成时不能以启用状态提交。
    enable: !restrictedTargetPolicy.value,
    password: '',
  })
  const added = localConfig.value.trade.ins[localConfig.value.trade.ins.length - 1]
  added.enable = !restrictedTargetPolicy.value
  if (restrictedTargetPolicy.value) {
    added.userId = null
    added.townName = ''
    added.targetUserId = null
    added.targetOpenId = null
    added.targetName = ''
    added.accessType = null
    added.grantId = null
    added.grantVersion = null
  }
  expandedInRules.value = [...expandedInRules.value, true]
  updateConfig()
}

const showTradeInviteSheet = ref(false)
const inviteCreating = ref(false)
const inviteResult = ref(null)
const inviteUrl = ref('')
const inviteCopied = ref(false)
const inviteError = ref('')
const shareSupported = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
const currentBuyerName = computed(() =>
  props.currentUser?.nickName || props.currentUser?.userName || '当前游戏账号',
)
const currentGameName = computed(() =>
  gameLabel(props.currentUser?.gameId, '游戏账号'),
)
const formattedInviteExpiry = computed(() => {
  if (!inviteResult.value?.expiresAt) return '—'
  const date = new Date(inviteResult.value.expiresAt)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
})

const openTradeInviteSheet = () => {
  showFriendPicker.value = false
  inviteResult.value = null
  inviteUrl.value = ''
  inviteCopied.value = false
  inviteError.value = ''
  showTradeInviteSheet.value = true
}

const createTradeInvite = async () => {
  if (!props.currentUser?.id) return
  inviteCreating.value = true
  inviteError.value = ''
  try {
    const res = await request({
      url: '/market/trade/invite',
      method: 'POST',
      data: { buyerUserId: props.currentUser.id },
    })
    if (res.code !== 200 || !res.data?.token) throw new Error(res.remark || '创建邀请失败')
    inviteResult.value = res.data
    inviteUrl.value = `${window.location.origin}/trade/authorize?token=${encodeURIComponent(res.data.token)}`
  } catch (error) {
    inviteError.value = error.message || '创建邀请失败，请稍后重试'
  } finally {
    inviteCreating.value = false
  }
}

const copyInviteLink = async () => {
  try {
    if (!await copyClipboardText(inviteUrl.value)) throw new Error('copy failed')
    inviteCopied.value = true
    return true
  } catch {
    showNotify({ type: 'danger', message: '复制失败，请长按链接复制', duration: 2200 })
    return false
  }
}

const shareInviteLink = async () => {
  if (!shareSupported) {
    if (await copyInviteLink()) {
      showNotify({ type: 'primary', message: '链接已复制，请打开微信发送给好友', duration: 2600 })
    }
    return
  }
  try {
    await navigator.share({
      title: '开放交易账号',
      text: `${currentBuyerName.value} 邀请你开放游戏账号用于自动购买摊位商品`,
      url: inviteUrl.value,
    })
  } catch (error) {
    if (error?.name === 'AbortError') return
    if (await copyInviteLink()) {
      showNotify({ type: 'primary', message: '链接已复制，请打开微信发送给好友', duration: 2600 })
    }
  }
}

const deleteTradeIn = (index) => {
  localConfig.value.trade.ins.splice(index, 1)
  const next = [...expandedInRules.value]
  next.splice(index, 1)
  expandedInRules.value = next
  updateConfig()
  showNotify({ type: 'success', message: '删除成功', duration: 1000 })
}
</script>

<style scoped>
.shop-config-card {
  margin-bottom: 16px;
  overflow: hidden;
  font-family:
    -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Helvetica Neue', sans-serif;
}

.shop-config-card .apple-card-header {
  padding: 18px 18px 10px;
}

.shop-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.shop-card-subtitle {
  margin-top: 2px;
  color: #8e8e93;
  font-size: 12px;
  line-height: 1.4;
}

.trade-sections {
  display: grid;
  gap: 12px;
  padding: 6px 14px 14px;
}

.trade-section {
  overflow: hidden;
  border: 1px solid rgba(60, 60, 67, 0.07);
  border-radius: 18px;
  background: rgba(118, 118, 128, 0.055);
  transition:
    border-color 180ms ease,
    background-color 180ms ease,
    box-shadow 180ms ease;
}

.trade-section.is-active {
  border-color: rgba(var(--theme-link-rgb), 0.12);
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 8px 24px rgba(37, 45, 70, 0.055);
}

.trade-section-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  min-height: 72px;
  padding: 11px 15px;
}

.trade-section-copy {
  min-width: 0;
}

.trade-section-title {
  color: #1d1d1f;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.trade-section-desc {
  overflow: hidden;
  margin-top: 4px;
  color: #8e8e93;
  font-size: 12px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trade-section-body {
  padding: 0 12px 12px;
  border-top: 1px solid rgba(60, 60, 67, 0.07);
}

.trade-section-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 48px;
  padding: 7px 2px;
  color: #6e6e73;
  font-size: 12px;
  font-weight: 600;
}

.trade-section-toolbar > div {
  display: flex;
  align-items: center;
  gap: 7px;
}

.trade-rule-count {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  color: #8e8e93;
  background: rgba(118, 118, 128, 0.1);
  font-size: 11px;
  font-weight: 550;
}

.trade-empty {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 68px;
  margin-bottom: 9px;
  padding: 10px 12px;
  border: 1px dashed rgba(60, 60, 67, 0.13);
  border-radius: 14px;
  color: #a0a0a6;
  background: rgba(118, 118, 128, 0.035);
}

.trade-empty > .van-icon {
  flex: 0 0 auto;
  font-size: 25px;
}

.trade-empty div {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 3px;
}

.trade-empty strong {
  color: #6e6e73;
  font-size: 13px;
  font-weight: 600;
}

.trade-empty span {
  color: #9a9aa0;
  font-size: 11px;
  line-height: 1.4;
}

.trade-rule-list {
  display: grid;
  gap: 10px;
}

.trade-rule-card {
  padding: 12px;
  border: 1px solid rgba(60, 60, 67, 0.07);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 4px 14px rgba(37, 45, 70, 0.045);
}

.trade-rule-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 38px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(60, 60, 67, 0.065);
}

.trade-rule-actions {
  display: flex;
  align-items: center;
  min-width: 0;
}

.trade-rule-toggle {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 9px;
  min-width: 0;
  min-height: 44px;
  margin: -3px 0;
  padding: 3px 4px 3px 0;
  border: 0;
  border-radius: 11px;
  color: inherit;
  background: transparent;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.trade-rule-toggle:active {
  transform: scale(0.985);
}

.trade-rule-copy {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}

.trade-rule-copy strong,
.trade-rule-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trade-rule-copy strong {
  color: #1d1d1f;
  font-size: 13px;
  font-weight: 650;
}

.trade-rule-copy small {
  color: #8e8e93;
  font-size: 10px;
  line-height: 1.35;
}

.trade-rule-toggle > .van-icon {
  flex: 0 0 auto;
  color: #8e8e93;
  transition: color 140ms ease;
}

.trade-rule-index {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  color: var(--theme-link) !important;
  background: rgba(var(--theme-link-rgb), 0.09);
  font-size: 12px !important;
  font-weight: 700 !important;
}

.trade-rule-actions {
  flex: 0 0 auto;
  gap: 7px;
}

.trade-rule-card.is-collapsed .trade-rule-head {
  padding-bottom: 0;
  border-bottom-color: transparent;
}

.rule-reveal-enter-active,
.rule-reveal-leave-active {
  overflow: hidden;
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.16, 1, 0.3, 1),
    max-height 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.rule-reveal-enter-from,
.rule-reveal-leave-to {
  max-height: 0;
  opacity: 0;
  transform: translateY(-4px);
}

.rule-reveal-enter-to,
.rule-reveal-leave-from {
  max-height: 520px;
  opacity: 1;
  transform: translateY(0);
}

.trade-rule-enabled {
  color: #8e8e93;
  font-size: 10px;
}

.trade-delete-btn {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  margin: -5px -7px -5px 0;
  border: 0;
  border-radius: 12px;
  color: #ff3b30;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.trade-rule-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding-top: 11px;
}

.trade-field {
  min-width: 0;
}

.trade-field--selector {
  grid-column: 1 / -1;
}

.trade-field-label {
  margin: 0 3px 6px;
  color: #8e8e93;
  font-size: 11px;
  font-weight: 550;
  line-height: 1.25;
}

.trade-selector,
.trade-control-surface,
.trade-password-field {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  border: 0;
  border-radius: 12px;
  background: rgba(118, 118, 128, 0.075);
}

.trade-selector {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 12px;
  color: #1d1d1f;
  font-size: 14px;
  font-weight: 550;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.trade-selector span {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trade-selector .van-icon {
  flex: 0 0 auto;
  color: #b0b0b6;
}

.trade-control-surface {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px 7px;
}

.trade-control-surface :deep(.custom-stepper) {
  width: 100%;
  min-width: 0;
}

.trade-control-surface :deep(.van-stepper) {
  display: flex;
  width: 100%;
  justify-content: space-between;
}

.trade-control-surface :deep(.van-stepper__input) {
  flex: 1;
  width: 34px;
  background: transparent;
}

.trade-control-surface :deep(.van-stepper__minus),
.trade-control-surface :deep(.van-stepper__plus) {
  border-radius: 8px;
}

.trade-password-field {
  display: flex;
  align-items: center;
  padding: 0 11px;
  --van-field-input-text-color: #1d1d1f;
  --van-field-placeholder-text-color: #aeaeb2;
  --van-field-clear-icon-color: #aeaeb2;
  --van-field-background: transparent;
}

.trade-password-field :deep(.van-field__body) {
  width: 100%;
}

.trade-add-btn {
  margin-top: 10px;
}

.trade-selector,
.trade-add-btn,
.trade-delete-btn {
  transition:
    transform 100ms ease-out,
    background-color 140ms ease;
}

.trade-selector:active,
.trade-add-btn:active,
.trade-delete-btn:active {
  transform: scale(0.97);
}

.trade-selector:active,
.trade-add-btn:active {
  background: rgba(var(--theme-link-rgb), 0.14);
}

.trade-delete-btn:active {
  background: rgba(255, 59, 48, 0.1);
}

.section-reveal-enter-active,
.section-reveal-leave-active {
  transition:
    opacity 180ms ease,
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
  transform-origin: top center;
}

.section-reveal-enter-from,
.section-reveal-leave-to {
  opacity: 0;
  transform: translateY(-5px) scale(0.99);
}

.trade-picker-sheet {
  max-height: calc(82vh - 58px);
  overflow-y: auto;
  padding-bottom: max(12px, env(safe-area-inset-bottom));
  -webkit-overflow-scrolling: touch;
}

.search-field {
  width: auto;
  margin: 8px 16px 4px;
  padding: 11px 13px;
  border-radius: 13px;
  background: rgba(118, 118, 128, 0.08);
}

.custom-picker {
  height: 300px;
  padding: 0 8px 10px;
  background: transparent;
}

.trade-picker-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 250px;
  padding: 22px 28px 32px;
  text-align: center;
}

.trade-picker-state-icon {
  margin-bottom: 12px;
  color: #aeaeb2;
  font-size: 30px;
}

.trade-picker-state strong {
  margin-top: 12px;
  color: #1d1d1f;
  font-size: 15px;
  font-weight: 650;
}

.trade-picker-state span {
  margin-top: 6px;
  color: #8e8e93;
  font-size: 12px;
  line-height: 1.5;
}

.trade-picker-action {
  min-width: 112px;
  min-height: 40px;
  margin-top: 18px;
  padding: 0 16px;
  border: 0;
  border-radius: 12px;
  color: var(--theme-link);
  background: rgba(var(--theme-link-rgb), 0.09);
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.trade-account-picker {
  display: grid;
  gap: 18px;
  padding: 8px 16px max(20px, env(safe-area-inset-bottom));
}

.trade-account-group {
  overflow: hidden;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.78);
}

.trade-account-group h4 {
  margin: 0;
  padding: 10px 13px 7px;
  color: #8e8e93;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.trade-account-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 50px;
  padding: 0 13px;
  border: 0;
  border-top: 1px solid rgba(60, 60, 67, 0.07);
  color: #1d1d1f;
  background: transparent;
  font-size: 14px;
  font-weight: 550;
  text-align: left;
  cursor: pointer;
}

.trade-account-option .van-icon,
.trade-invite-entry > .van-icon {
  flex: 0 0 auto;
  color: #c7c7cc;
}

.trade-invite-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 64px;
  padding: 10px 13px;
  border: 0;
  border-radius: 14px;
  color: var(--theme-link);
  background: rgba(var(--theme-link-rgb), 0.08);
  text-align: left;
  cursor: pointer;
}

.trade-invite-entry > span {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 3px;
}

.trade-invite-entry strong {
  font-size: 14px;
  font-weight: 650;
}

.trade-invite-entry small {
  color: #6e9fd4;
  font-size: 11px;
  line-height: 1.35;
}

.trade-invite-sheet {
  max-height: calc(88vh - 58px);
  overflow-y: auto;
  padding: 4px 18px max(20px, env(safe-area-inset-bottom));
  -webkit-overflow-scrolling: touch;
}

.trade-invite-intro {
  margin: 4px 2px 16px;
  color: #6e6e73;
  font-size: 13px;
  line-height: 1.65;
}

.trade-permission-list {
  display: grid;
  gap: 1px;
  overflow: hidden;
  border-radius: 14px;
  background: rgba(118, 118, 128, 0.08);
}

.trade-permission-list > div {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 43px;
  padding: 0 13px;
  color: #3a3a3c;
  background: rgba(255, 255, 255, 0.68);
  font-size: 13px;
}

.trade-permission-list .van-icon {
  color: #34c759;
  font-size: 16px;
}

.trade-current-account {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 3px 12px;
  margin-top: 16px;
  padding: 13px 14px;
  border-radius: 14px;
  background: rgba(118, 118, 128, 0.08);
}

.trade-current-account small {
  grid-column: 1 / -1;
  color: #8e8e93;
  font-size: 11px;
}

.trade-current-account strong {
  overflow: hidden;
  color: #1d1d1f;
  font-size: 14px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trade-current-account span {
  color: #8e8e93;
  font-size: 12px;
}

.trade-invite-scope {
  margin: 8px 3px 0;
  color: #8e8e93;
  font-size: 11px;
  line-height: 1.5;
}

.trade-invite-error {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 11px;
  color: #c9342c;
  background: rgba(255, 59, 48, 0.08);
  font-size: 12px;
  line-height: 1.45;
}

.trade-primary-action,
.trade-secondary-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 48px;
  border: 0;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 650;
  cursor: pointer;
}

.trade-primary-action {
  margin-top: 18px;
  color: #fff;
  background: var(--theme-link);
}

.trade-primary-action:disabled {
  cursor: default;
  opacity: 0.62;
}

.trade-secondary-action {
  margin-top: 10px;
  color: var(--theme-link);
  background: rgba(var(--theme-link-rgb), 0.09);
}

.trade-secondary-action.is-copied {
  color: #248a3d;
  background: rgba(52, 199, 89, 0.1);
}

.trade-invite-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 0 18px;
  text-align: center;
}

.trade-invite-success > .van-icon {
  color: #34c759;
  font-size: 34px;
}

.trade-invite-success strong {
  margin-top: 10px;
  color: #1d1d1f;
  font-size: 17px;
  font-weight: 650;
}

.trade-invite-success span {
  margin-top: 4px;
  color: #8e8e93;
  font-size: 12px;
}

.trade-invite-result {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(118, 118, 128, 0.08);
}

.trade-invite-result small {
  color: #6e6e73;
  font-size: 11px;
}

.trade-invite-result p {
  overflow-wrap: anywhere;
  margin: 8px 0 0;
  color: #1d1d1f;
  font-size: 11px;
  line-height: 1.45;
}

.trade-invite-next {
  margin: 14px 4px 0;
  color: #8e8e93;
  font-size: 12px;
  line-height: 1.5;
  text-align: center;
}

.trade-account-option,
.trade-invite-entry,
.trade-primary-action,
.trade-secondary-action {
  transition:
    transform 100ms ease-out,
    background-color 140ms ease;
  -webkit-tap-highlight-color: transparent;
}

.trade-account-option:active,
.trade-invite-entry:active,
.trade-primary-action:active,
.trade-secondary-action:active {
  transform: scale(0.98);
}

@media (min-width: 680px) {
  .trade-rule-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .trade-field--selector {
    grid-column: span 2;
  }
}

@media (max-width: 430px) {
  .shop-config-card .apple-card-header {
    padding: 16px 14px 8px;
  }

  .trade-sections {
    gap: 10px;
    padding: 5px 10px 12px;
  }

  .trade-section {
    border-radius: 17px;
  }

  .trade-section-head {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 10px;
    min-height: 68px;
    padding: 10px 13px;
  }

  .trade-section-body {
    padding: 0 9px 10px;
  }

  .trade-rule-card {
    padding: 11px;
  }

  .trade-rule-enabled {
    display: none;
  }

  .trade-delete-btn {
    width: 38px;
    height: 38px;
    margin-right: -7px;
  }

  .trade-rule-grid {
    gap: 9px;
  }

  .trade-field--selector,
  .trade-field--password {
    grid-column: 1 / -1;
  }

}

@media (max-width: 350px) {
  .trade-section-desc {
    max-width: 180px;
  }

  .trade-rule-head {
    align-items: flex-start;
  }

  .trade-rule-actions {
    gap: 4px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .trade-section,
  .trade-selector,
  .trade-add-btn,
  .trade-delete-btn,
  .trade-rule-toggle,
  .trade-account-option,
  .trade-invite-entry,
  .trade-primary-action,
  .trade-secondary-action,
  .section-reveal-enter-active,
  .section-reveal-leave-active,
  .rule-reveal-enter-active,
  .rule-reveal-leave-active {
    transition: none;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .trade-section.is-active,
  .trade-rule-card {
    background: #fff;
  }
}
</style>

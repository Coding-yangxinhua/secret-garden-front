<template>
  <main class="prototype-page">
    <section class="prototype-context">
      <div class="prototype-nav"><span class="prototype-brand">秘密花园</span><span>账号配置</span><span class="prototype-nav-active">时长分配</span></div>
      <div class="context-card"><span class="context-avatar">林</span><div><strong>林间小屋</strong><span>奇幻果园 · 已绑定</span></div><span class="context-status">运行中</span></div>
    </section>

    <section class="stage" :key="`${current}-${revision}`">
      <component :is="variants[current].component" />
    </section>

    <nav ref="picker" class="proto-picker" aria-label="Prototype variants" :data-ready="pickerReady ? '' : undefined">
      <span class="proto-picker-highlight" aria-hidden="true"></span>
      <button v-for="(variant, index) in variants" :key="variant.name" class="proto-picker-item" :data-active="current === index ? '' : undefined" :aria-current="current === index ? 'true' : undefined" @click="setActive(index)">{{ variant.name }}</button>
      <span class="proto-picker-divider" aria-hidden="true"></span>
      <button class="proto-picker-item proto-picker-replay" aria-label="Replay animation (R)" @click="replay">↻</button>
    </nav>
  </main>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const current = ref(Math.max(0, Math.min(2, (Number(new URLSearchParams(location.search).get('v')) || 1) - 1)))
const revision = ref(0)
const pickerReady = ref(false)
const picker = ref(null)

const PaperTabs = {
  setup() {
    const mode = ref('subscription')
    const days = ref(1)
    const autoTopUp = ref(false)
    const inventory = computed(() => mode.value === 'subscription' ? 3 : 5)
    const remaining = computed(() => Math.max(0, inventory.value - days.value))
    const decrement = () => { days.value = Math.max(1, days.value - 1) }
    const increment = () => { days.value = Math.min(inventory.value, days.value + 1) }
    return { mode, days, autoTopUp, inventory, remaining, decrement, increment }
  },
  template: `
    <div class="allocation-sheet paper-variant">
      <div class="sheet-handle"></div><div class="sheet-kicker">分配时长</div><h1>林间小屋</h1><p class="sheet-subtitle">奇幻果园 · 固定 IP 已启用</p>
      <div class="paper-tabs"><button class="paper-tab" :class="{ active: mode === 'subscription' }" @click="mode = 'subscription'">订阅时长</button><button class="paper-tab" :class="{ active: mode === 'ip' }" @click="mode = 'ip'">固定 IP 时长</button></div>
      <div class="paper-panel"><div class="info-line"><div><b>当前库存</b><small>{{ mode === 'subscription' ? '可暂停订阅时长' : '不可暂停 IP 时长' }}</small></div><strong>{{ inventory }} <em>天</em></strong></div><button class="info-line info-button" @click="autoTopUp = !autoTopUp"><div><b>自动补充</b><small>不足时自动增加 24 小时</small></div><span class="fake-switch" :class="{ on: autoTopUp }"></span></button><div class="rule-line">订阅时长可暂停，固定 IP 时长按 24 小时使用。</div><div class="day-control"><button aria-label="减少一天" @click="decrement">−</button><div><strong>{{ days }}</strong><small>天</small></div><button aria-label="增加一天" @click="increment">＋</button></div><div class="after-line">分配后剩余 <b>{{ remaining }} 天</b> · 预计到期 <b>2026年11月4日</b></div><button class="demo-primary" @click="days = 1">确认分配</button><button class="demo-secondary" @click="days = 1">取消</button></div>
    </div>`,
}

const ChoiceCards = {
  setup() {
    const mode = ref('subscription')
    const days = ref(1)
    const inventory = computed(() => mode.value === 'subscription' ? 3 : 5)
    const remaining = computed(() => Math.max(0, inventory.value - days.value))
    const decrement = () => { days.value = Math.max(1, days.value - 1) }
    const increment = () => { days.value = Math.min(inventory.value, days.value + 1) }
    return { mode, days, inventory, remaining, decrement, increment }
  },
  template: `
    <div class="allocation-sheet cards-variant">
      <div class="sheet-handle"></div><div class="sheet-kicker">分配时长</div><h1>林间小屋</h1><p class="sheet-subtitle">先选择要分配的时长类型</p>
      <div class="choice-list"><button class="choice-card" :class="{ selected: mode === 'subscription' }" @click="mode = 'subscription'"><span class="choice-icon">⌁</span><span><b>订阅时长</b><small>可暂停 · 剩余 3 天</small></span><span v-if="mode === 'subscription'" class="choice-check">✓</span><span v-else class="choice-arrow">›</span></button><button class="choice-card" :class="{ selected: mode === 'ip' }" @click="mode = 'ip'"><span class="choice-icon">◈</span><span><b>固定 IP 时长</b><small>按 24 小时分配 · 剩余 5 天</small></span><span v-if="mode === 'ip'" class="choice-check">✓</span><span v-else class="choice-arrow">›</span></button></div>
      <div class="card-divider"></div><div class="selected-heading"><span>{{ mode === 'subscription' ? '订阅时长' : '固定 IP 时长' }}</span><small>分配 {{ days }} 天</small></div><div class="day-control large"><button aria-label="减少一天" @click="decrement">−</button><div><strong>{{ days }}</strong><small>天</small></div><button aria-label="增加一天" @click="increment">＋</button></div><div class="inventory-note">分配后剩余 {{ remaining }} 天 · 预计到期 2026年11月4日</div><button class="demo-primary" @click="days = 1">确认分配</button><button class="demo-secondary" @click="days = 1">取消</button>
    </div>`,
}

const FocusSwitcher = {
  setup() {
    const mode = ref('subscription')
    const days = ref(1)
    const autoTopUp = ref(true)
    const inventory = computed(() => mode.value === 'subscription' ? 3 : 5)
    const remaining = computed(() => Math.max(0, inventory.value - days.value))
    const decrement = () => { days.value = Math.max(1, days.value - 1) }
    const increment = () => { days.value = Math.min(inventory.value, days.value + 1) }
    return { mode, days, autoTopUp, inventory, remaining, decrement, increment }
  },
  template: `
    <div class="allocation-sheet focus-variant">
      <div class="sheet-handle"></div><div class="focus-head"><div><div class="sheet-kicker">分配到</div><h1>林间小屋</h1><p class="sheet-subtitle">奇幻果园</p></div><span class="focus-badge">固定 IP</span></div>
      <div class="focus-switch"><button :class="{ active: mode === 'subscription' }" @click="mode = 'subscription'">订阅</button><button :class="{ active: mode === 'ip' }" @click="mode = 'ip'">固定 IP</button></div><div class="focus-summary"><span>可用时长</span><strong>{{ inventory }}<span>天</span></strong><small>{{ mode === 'subscription' ? '可暂停订阅库存' : '不可暂停 IP 库存' }}</small></div><div class="focus-stepper"><button aria-label="减少一天" @click="decrement">−</button><div><strong>{{ days }}</strong><span>天</span><small>本次分配</small></div><button aria-label="增加一天" @click="increment">＋</button></div><button class="focus-toggle" @click="autoTopUp = !autoTopUp"><span><b>不足时自动补充</b><small>自动增加 24 小时</small></span><span class="fake-switch" :class="{ on: autoTopUp }"></span></button><p class="focus-result">分配后剩余 <b>{{ remaining }} 天</b> · 到期 2026年11月4日</p><button class="demo-primary" @click="days = 1">确认分配</button><button class="demo-secondary" @click="days = 1">取消</button>
    </div>`,
}

const variants = [
  { name: 'Paper Tabs', component: PaperTabs },
  { name: 'Choice Cards', component: ChoiceCards },
  { name: 'Focus Switcher', component: FocusSwitcher },
]

const moveHighlight = () => {
  const root = picker.value
  const item = root?.querySelectorAll('.proto-picker-item:not(.proto-picker-replay)')[current.value]
  const highlight = root?.querySelector('.proto-picker-highlight')
  if (!item || !highlight) return
  highlight.style.width = `${item.offsetWidth}px`
  highlight.style.transform = `translateX(${item.offsetLeft}px)`
}
const setActive = (index) => {
  current.value = index
  revision.value += 1
  const url = new URL(location.href)
  url.searchParams.set('v', String(index + 1))
  history.replaceState(null, '', url)
  nextTick(moveHighlight)
}
const replay = () => { revision.value += 1 }
const onKeydown = (event) => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable || event.metaKey || event.ctrlKey || event.altKey) return
  const number = Number(event.key)
  if (number >= 1 && number <= variants.length) setActive(number - 1)
  else if (event.key === 'ArrowRight') setActive((current.value + 1) % variants.length)
  else if (event.key === 'ArrowLeft') setActive((current.value + variants.length - 1) % variants.length)
  else if (event.key.toLowerCase() === 'r') replay()
}
onMounted(() => { nextTick(() => { moveHighlight(); requestAnimationFrame(() => requestAnimationFrame(() => { pickerReady.value = true })) }); window.addEventListener('resize', moveHighlight); window.addEventListener('keydown', onKeydown) })
onUnmounted(() => { window.removeEventListener('resize', moveHighlight); window.removeEventListener('keydown', onKeydown) })
</script>

<style scoped>
.prototype-page { min-height: 100dvh; background: #f2f2f7; color: #1d1d1f; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif; }
.prototype-context { max-width: 700px; margin: 0 auto; padding: 28px 20px 0; }
.prototype-nav { display: flex; gap: 18px; align-items: center; color: #8e8e93; font-size: 12px; }.prototype-brand { color: #1d1d1f; font-weight: 700; }.prototype-nav-active { color: #007aff; }
.context-card { display: flex; align-items: center; gap: 10px; margin-top: 26px; padding: 12px 14px; border-radius: 14px; background: rgba(255,255,255,.72); }.context-card div { display:grid; gap:2px; }.context-card strong { font-size: 14px; }.context-card span { color:#8e8e93; font-size:11px; }.context-avatar { display:grid; place-items:center; width:34px; height:34px; border-radius:11px; color:#fff!important; background:#007aff; font-size:14px!important; }.context-status { margin-left:auto; color:#34c759!important; }
.stage { min-height: 720px; display:grid; place-items:start center; padding: 42px 16px 110px; }
.allocation-sheet { width:min(420px,100%); padding: 12px 18px 18px; border-radius:28px 28px 0 0; background:#f2f2f7; box-shadow:0 12px 40px rgba(0,0,0,.1); animation: rise .35s cubic-bezier(.16,1,.3,1); }.sheet-handle { width:36px; height:5px; margin:0 auto 18px; border-radius:99px; background:#c7c7cc; }.sheet-kicker { color:#8e8e93; font-size:11px; letter-spacing:.3px; }.allocation-sheet h1 { margin:2px 0 0; font-size:22px; letter-spacing:0; }.sheet-subtitle { margin:3px 0 18px; color:#8e8e93; font-size:12px; }
.paper-tabs,.focus-switch { display:flex; padding:3px; border-radius:10px; background:#e5e5ea; }.paper-tab,.focus-switch button { flex:1; min-height:34px; border:0; border-radius:7px; background:transparent; color:#6b6b70; font:inherit; font-size:13px; }.paper-tab.active,.focus-switch button.active { background:#fff; color:#1d1d1f; box-shadow:0 1px 3px rgba(0,0,0,.1); }.paper-panel { margin-top:0; padding:18px 14px 10px; border-radius:0 0 16px 16px; background:#fff; }.info-line { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 0; border-bottom:1px solid #f0f0f2; }.info-line b,.selected-heading span { display:block; font-size:14px; font-weight:500; }.info-line small { display:block; margin-top:3px; color:#8e8e93; font-size:11px; }.info-line strong { font-size:22px; }.info-line em { color:#8e8e93; font-size:11px; font-style:normal; font-weight:400; }.fake-switch { width:36px; height:22px; border-radius:99px; background:#d1d1d6; }.fake-switch.on { background:#34c759; }.fake-switch.on:after { transform:translateX(14px); }.fake-switch:after { content:''; display:block; width:18px; height:18px; margin:2px; border-radius:50%; background:#fff; box-shadow:0 1px 3px rgba(0,0,0,.18); }.rule-line,.inventory-note,.focus-result { margin:12px 0; color:#8e8e93; font-size:11px; line-height:1.45; }.day-control { display:flex; align-items:center; justify-content:space-between; margin:14px 0; padding:8px; border-radius:13px; background:#f7f7fa; }.day-control button { width:38px; height:38px; border:0; border-radius:11px; background:#fff; color:#007aff; font-size:22px; }.day-control div { display:flex; align-items:baseline; gap:4px; }.day-control strong { font-size:28px; }.day-control small { color:#8e8e93; font-size:12px; }.day-control.large { margin:24px 0 12px; padding:12px 8px; }.day-control.large button { width:48px; height:48px; font-size:26px; }.card-divider { height:1px; margin:22px 0 16px; background:#e5e5ea; }.selected-heading { display:flex; justify-content:space-between; align-items:baseline; }.selected-heading small { color:#007aff; font-size:11px; }
.choice-list { display:grid; gap:9px; }.choice-card { display:flex; align-items:center; gap:11px; width:100%; min-height:62px; padding:10px 12px; border:1px solid rgba(60,60,67,.12); border-radius:14px; background:#fff; text-align:left; }.choice-card.selected { border-color:rgba(0,122,255,.45); box-shadow:0 0 0 2px rgba(0,122,255,.08); }.choice-icon { display:grid; place-items:center; width:32px; height:32px; border-radius:10px; background:#f2f2f7; color:#007aff; font-size:18px; }.choice-card b,.choice-card small { display:block; }.choice-card b { font-size:14px; }.choice-card small { margin-top:4px; color:#8e8e93; font-size:11px; }.choice-check,.choice-arrow { margin-left:auto; color:#007aff; font-size:18px; }.choice-check { width:21px; height:21px; display:grid; place-items:center; border-radius:50%; background:#007aff; color:#fff; font-size:12px; }.focus-head { display:flex; justify-content:space-between; align-items:flex-start; }.focus-badge { padding:5px 8px; border-radius:7px; background:#eaf2ff; color:#007aff; font-size:11px; }.focus-switch { margin:22px 0 18px; }.focus-summary { padding:16px; border-radius:16px; background:#fff; }.focus-summary span,.focus-summary small { display:block; color:#8e8e93; font-size:11px; }.focus-summary strong { display:block; margin:4px 0; font-size:34px; }.focus-summary strong span { display:inline; margin-left:3px; color:#8e8e93; font-size:13px; font-weight:400; }.focus-stepper { display:flex; align-items:center; justify-content:space-between; margin:12px 0; padding:12px 8px; border-radius:16px; background:#fff; }.focus-stepper div { text-align:center; }.focus-stepper strong { font-size:34px; }.focus-stepper span { margin-left:4px; color:#8e8e93; font-size:12px; }.focus-stepper small { display:block; margin-top:2px; color:#8e8e93; font-size:10px; }.focus-stepper button { width:46px; height:46px; border:0; border-radius:14px; background:#f2f2f7; color:#007aff; font-size:24px; }.focus-toggle { display:flex; align-items:center; justify-content:space-between; padding:14px 0; border-top:1px solid #e5e5ea; }.focus-toggle b,.focus-toggle small { display:block; }.focus-toggle b { font-size:13px; font-weight:500; }.focus-toggle small { margin-top:3px; color:#8e8e93; font-size:11px; }
.demo-primary { width:100%; height:42px; border:0; border-radius:13px; background:#007aff; color:#fff; font:inherit; font-size:15px; font-weight:600; }.demo-secondary { display:block; width:100%; height:38px; margin-top:5px; border:0; background:transparent; color:#007aff; font:inherit; font-size:14px; }.proto-picker { position:fixed; bottom:24px; left:50%; transform:translateX(-50%); z-index:2147483647; display:flex; align-items:center; gap:2px; padding:4px; border-radius:999px; background:rgba(10,10,10,.82); -webkit-backdrop-filter:blur(12px) saturate(1.4); backdrop-filter:blur(12px) saturate(1.4); box-shadow:0 0 0 1px rgba(255,255,255,.08) inset,0 8px 24px rgba(0,0,0,.24),0 2px 6px rgba(0,0,0,.12); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; font-size:13px; line-height:1; user-select:none; }.proto-picker-highlight { position:absolute; top:4px; left:0; height:28px; border-radius:999px; background:rgba(255,255,255,.12); will-change:transform; }.proto-picker[data-ready] .proto-picker-highlight { transition:transform 250ms cubic-bezier(.23,1,.32,1),width 250ms cubic-bezier(.23,1,.32,1); }.proto-picker-item { position:relative; display:flex; align-items:center; height:28px; padding:0 12px; border:0; border-radius:999px; background:transparent; color:rgba(255,255,255,.55); font:inherit; cursor:pointer; }.proto-picker-item[data-active] { color:#fff; }.proto-picker-divider { width:1px; height:16px; margin:0 4px; background:rgba(255,255,255,.12); }.proto-picker-replay { padding:0 10px; font-size:14px; }
@keyframes rise { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } } .info-button { width:100%; border-top:0; border-right:0; border-left:0; background:transparent; text-align:left; font:inherit; }.fake-switch { flex:0 0 auto; }.focus-toggle { display:flex; align-items:center; justify-content:space-between; width:100%; padding:14px 0; border:0; border-top:1px solid #e5e5ea; background:transparent; color:inherit; text-align:left; font:inherit; } @media (max-width:560px) { .prototype-context { padding:18px 14px 0; }.stage { padding:24px 8px 100px; min-height:700px; }.allocation-sheet { border-radius:24px 24px 0 0; padding-inline:14px; }.proto-picker { bottom:14px; } } @media (prefers-reduced-motion:reduce) { .allocation-sheet { animation:none; } }
</style>

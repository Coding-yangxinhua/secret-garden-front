<template>
  <div>
    <div v-if="moduleList.length > 1" class="swipe-indicator" aria-label="模块分页">
      <button
        v-for="(module, index) in moduleList"
        :key="module.key"
        type="button"
        class="swipe-dot"
        :class="{ active: currentIndex === index }"
        :aria-label="`切换到第 ${index + 1} 个模块`"
        :aria-current="currentIndex === index ? 'page' : undefined"
        @click="swipeToModule(index)"
      ></button>
    </div>

    <div
      ref="swipeAreaRef"
      class="swipe-area"
      :class="{ 'swipe-area-vertical': !isHorizontal }"
    >
      <Swiper
        v-if="isHorizontal"
        ref="swiperRef"
        class="swipe-track"
        :initial-slide="currentIndex"
        :speed="280"
        :threshold="8"
        :short-swipes="true"
        :long-swipes-ratio="0.18"
        :resistance-ratio="0.72"
        :auto-height="true"
        :watch-overflow="true"
        :observer="true"
        :observe-parents="true"
        :no-swiping-selector="SWIPE_EXCLUSIVE_CONTROL_SELECTOR"
        no-swiping-class="swiper-no-swiping"
        :allow-touch-move="isHorizontal"
        @swiper="onSwiperReady"
        @slide-change="onSwiperSlideChange"
        @touch-end="onSwiperTouchEnd"
      >
        <SwiperSlide
          v-for="module in moduleList"
          :key="module.key"
          :data-page-key="module.key"
          class="swipe-page"
        >
          <slot :name="module.key" :module="module" />
        </SwiperSlide>
      </Swiper>
      <div
        v-else
        ref="swipeTrackRef"
        class="swipe-track"
        :class="{ 'swipe-track-vertical': !isHorizontal }"
        :style="trackStyle"
      >
        <div
          v-for="module in moduleList"
          :key="module.key"
          :ref="(element) => setPageRef(element, module.key)"
          class="swipe-page"
          :class="{ 'swipe-page-vertical': !isHorizontal }"
          :data-page-key="module.key"
        >
          <slot :name="module.key" :module="module" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Swiper, SwiperSlide } from 'swiper/vue'
import 'swiper/css'

const props = defineProps({
  modelValue: { type: String, default: 'enable' },
  direction: { type: String, default: 'horizontal' },
  gameId: { type: Number, default: 1 },
  moduleDefs: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'update:direction'])

const READING_ANCHOR_TOLERANCE_PX = 2
const SWIPE_EXCLUSIVE_CONTROL_SELECTOR = [
  'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"])',
  'textarea',
  'select',
  '[role="slider"]',
  '.van-slider',
  '[contenteditable]:not([contenteditable="false"])',
  '[data-swipe-ignore]',
].join(',')

const swipeAreaRef = ref(null)
const swipeTrackRef = ref(null)
const swiperRef = ref(null)
const swiperInstance = ref(null)
const pageRefMap = new Map()

let resizeObserver = null
let layoutResizeObserver = null
let heightFrame = 0
let verticalScrollFrame = 0
let verticalScrollSettleTimer = 0
let observedModuleKey = null
let verticalNavigationTarget = null

const moduleList = computed(() => {
  if (!props.gameId) return []
  return props.moduleDefs.filter((module) => module.gameId.includes(props.gameId))
})

const currentIndex = computed(() => {
  const index = moduleList.value.findIndex((module) => module.key === props.modelValue)
  return index >= 0 ? index : 0
})

const isHorizontal = computed(() => props.direction === 'horizontal')

const trackStyle = computed(() => {
  if (isHorizontal.value) return undefined
  return {
    display: 'flex',
    flexDirection: 'column',
    flexWrap: 'nowrap',
    alignItems: 'stretch',
    width: '100%',
  }
})

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function onSwiperReady(swiper) {
  swiperInstance.value = swiper
  swiper.slideTo(currentIndex.value, 0)
  nextTick(() => {
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
}

function onSwiperTouchEnd() {
  nextTick(() => updateSwipeAreaHeight())
}

function onSwiperSlideChange(swiper) {
  const module = moduleList.value[swiper.activeIndex]
  if (!module || module.key === props.modelValue) return
  observedModuleKey = module.key
  emit('update:modelValue', module.key)
  nextTick(() => {
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
}

function swipeToModule(index) {
  const module = moduleList.value[index]
  if (!module || index === currentIndex.value) return

  if (!isHorizontal.value) {
    emit('update:modelValue', module.key)
    navigateVerticallyToModule(module.key)
    return
  }

  swiperInstance.value?.slideTo(index)
}

function getStickyTopOffset() {
  const fixedCard = document.querySelector('.fixed-top-card')
  const indicator = document.querySelector('.swipe-indicator')
  return (fixedCard?.offsetHeight || 0) + (indicator?.offsetHeight || 0) + 8
}

function getReadingAnchorY() {
  return Math.min(getViewportHeight() - 24, getStickyTopOffset())
}

function getModuleAtReadingAnchor() {
  const anchorY = getReadingAnchorY()
  let candidate = null

  for (const module of moduleList.value) {
    const page = pageRefMap.get(module.key)
    if (!page) continue
    const rect = page.getBoundingClientRect()
    if (rect.top <= anchorY + READING_ANCHOR_TOLERANCE_PX && rect.bottom > anchorY - READING_ANCHOR_TOLERANCE_PX) {
      return module
    }
    if (rect.top <= anchorY + READING_ANCHOR_TOLERANCE_PX) candidate = module
  }

  return candidate || moduleList.value[0] || null
}

function updateActiveModuleFromReadingPosition() {
  if (isHorizontal.value || verticalNavigationTarget) return
  const module = getModuleAtReadingAnchor()
  if (!module || module.key === props.modelValue) return
  observedModuleKey = module.key
  emit('update:modelValue', module.key)
}

function hasReachedVerticalNavigationTarget(key) {
  if (getModuleAtReadingAnchor()?.key === key) return true
  const page = pageRefMap.get(key)
  if (!page) return true
  const maxScrollY = Math.max(0, document.documentElement.scrollHeight - getViewportHeight())
  return window.scrollY >= maxScrollY - READING_ANCHOR_TOLERANCE_PX
}

function settleVerticalNavigation() {
  if (verticalScrollSettleTimer) clearTimeout(verticalScrollSettleTimer)
  verticalScrollSettleTimer = 0
  const target = verticalNavigationTarget
  if (target && !hasReachedVerticalNavigationTarget(target)) {
    scheduleVerticalNavigationSettlement()
    return
  }
  verticalNavigationTarget = null
  updateActiveModuleFromReadingPosition()
}

function scheduleVerticalNavigationSettlement() {
  if (verticalScrollSettleTimer) clearTimeout(verticalScrollSettleTimer)
  verticalScrollSettleTimer = window.setTimeout(settleVerticalNavigation, 140)
}

function navigateVerticallyToModule(key, behavior) {
  const index = moduleList.value.findIndex((module) => module.key === key)
  if (index < 0) return
  verticalNavigationTarget = key
  nextTick(() => {
    if (isHorizontal.value || verticalNavigationTarget !== key) return
    const page = pageRefMap.get(key)
    if (!page) return
    const top = page.getBoundingClientRect().top + window.scrollY - getStickyTopOffset()
    window.scrollTo({
      top,
      behavior: behavior || (prefersReducedMotion() ? 'auto' : 'smooth'),
    })
    scheduleVerticalNavigationSettlement()
  })
}

function onVerticalScroll() {
  if (isHorizontal.value) return
  if (verticalScrollFrame) return
  verticalScrollFrame = requestAnimationFrame(() => {
    verticalScrollFrame = 0
    if (!verticalNavigationTarget) updateActiveModuleFromReadingPosition()
  })
  if (verticalNavigationTarget) scheduleVerticalNavigationSettlement()
}

function onVerticalUserIntent() {
  if (!verticalNavigationTarget) return
  verticalNavigationTarget = null
  if (verticalScrollSettleTimer) clearTimeout(verticalScrollSettleTimer)
  verticalScrollSettleTimer = 0
  onVerticalScroll()
}

function setPageRef(element, key) {
  if (element) pageRefMap.set(key, element)
  else pageRefMap.delete(key)
}

function getViewportHeight() {
  return window.visualViewport?.height || window.innerHeight
}

function getWorkingAreaMinimumHeight(area) {
  const navHeight = document.querySelector('.bottom-nav')?.getBoundingClientRect().height || 0
  // Use the layout origin, not its scroll-shifted viewport position. Otherwise
  // switching from a scrolled long page makes that scroll distance part of a short page.
  const documentTop = area.getBoundingClientRect().top + window.scrollY
  const visibleSpace = getViewportHeight() - documentTop - navHeight
  return Math.max(0, Math.floor(visibleSpace))
}

function updateSwipeAreaHeight() {
  if (!isHorizontal.value) {
    if (swipeAreaRef.value) swipeAreaRef.value.style.height = ''
    if (swipeTrackRef.value) swipeTrackRef.value.style.height = ''
    return
  }
  if (heightFrame) cancelAnimationFrame(heightFrame)
  heightFrame = requestAnimationFrame(() => {
    heightFrame = 0
    const area = swipeAreaRef.value
    const swiper = swiperInstance.value
    const page = swiper?.slides?.[currentIndex.value]
    if (!area || !swiper || !page) return
    const height = Math.max(page.scrollHeight, getWorkingAreaMinimumHeight(area))
    swiper.wrapperEl.style.height = `${height}px`
    swiper.el.style.height = `${height}px`
    area.style.height = `${height}px`
  })
}

function observeCurrentPage() {
  resizeObserver?.disconnect()
  const page = pageRefMap.get(props.modelValue)
  if (page) resizeObserver?.observe(page)
}

function syncToCurrentIndex(animate = false) {
  if (!isHorizontal.value || !swiperInstance.value) return
  swiperInstance.value.slideTo(currentIndex.value, animate ? undefined : 0)
}

function onWindowResize() {
  syncToCurrentIndex(false)
  updateSwipeAreaHeight()
}

watch(
  () => props.modelValue,
  () => {
    nextTick(() => {
      if (observedModuleKey === props.modelValue) {
        observedModuleKey = null
      } else if (isHorizontal.value) {
        syncToCurrentIndex(true)
      } else if (!isHorizontal.value && verticalNavigationTarget !== props.modelValue) {
        navigateVerticallyToModule(props.modelValue)
      }
      observeCurrentPage()
      updateSwipeAreaHeight()
    })
  },
)

watch(
  () => props.direction,
  () => {
    swiperInstance.value?.update()
    verticalNavigationTarget = null
    if (verticalScrollSettleTimer) clearTimeout(verticalScrollSettleTimer)
    verticalScrollSettleTimer = 0
    nextTick(() => {
      if (isHorizontal.value) syncToCurrentIndex(false)
      else {
        navigateVerticallyToModule(props.modelValue, 'auto')
      }
      observeCurrentPage()
      updateSwipeAreaHeight()
    })
  },
)

watch(moduleList, () => nextTick(() => {
  swiperInstance.value?.update()
  syncToCurrentIndex(false)
}))

onMounted(() => {
  resizeObserver = new ResizeObserver(() => updateSwipeAreaHeight())
  layoutResizeObserver = new ResizeObserver(() => updateSwipeAreaHeight())
  nextTick(() => {
    syncToCurrentIndex(false)
    observeCurrentPage()
    const fixedTopCard = document.querySelector('.fixed-top-card')
    const indicator = document.querySelector('.swipe-indicator')
    const bottomNav = document.querySelector('.bottom-nav')
    if (fixedTopCard) layoutResizeObserver?.observe(fixedTopCard)
    if (indicator) layoutResizeObserver?.observe(indicator)
    if (bottomNav) layoutResizeObserver?.observe(bottomNav)
    updateSwipeAreaHeight()
  })
  window.addEventListener('resize', onWindowResize)
  window.addEventListener('scroll', onVerticalScroll, { passive: true })
  window.addEventListener('wheel', onVerticalUserIntent, { passive: true })
  window.addEventListener('touchstart', onVerticalUserIntent, { passive: true })
  window.visualViewport?.addEventListener('resize', onWindowResize)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  layoutResizeObserver?.disconnect()
  if (heightFrame) cancelAnimationFrame(heightFrame)
  if (verticalScrollFrame) cancelAnimationFrame(verticalScrollFrame)
  if (verticalScrollSettleTimer) clearTimeout(verticalScrollSettleTimer)
  window.removeEventListener('resize', onWindowResize)
  window.removeEventListener('scroll', onVerticalScroll)
  window.removeEventListener('wheel', onVerticalUserIntent)
  window.removeEventListener('touchstart', onVerticalUserIntent)
  window.visualViewport?.removeEventListener('resize', onWindowResize)
})
</script>

<style scoped>
.swipe-area {
  position: relative;
  width: 100%;
  margin-top: 4px;
  overflow: hidden;
  touch-action: pan-y pinch-zoom;
  overscroll-behavior-x: contain;
}

.swipe-area-vertical {
  overflow: visible;
  touch-action: pan-y pinch-zoom;
}

.swipe-track {
  width: 100%;
  height: 100%;
}

.swipe-track-vertical {
  position: static;
  width: 100% !important;
}

.swipe-page {
  width: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  padding: 0 8px;
}

.swipe-track :deep(.swiper-wrapper) {
  align-items: flex-start;
}

.swipe-track :deep(.swiper-slide) {
  height: auto;
  min-height: 100%;
}

.swipe-page-vertical {
  display: block !important;
  position: static;
  transform: none !important;
  will-change: auto !important;
}

.swipe-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 16px 4px;
}

.swipe-dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--theme-dot);
  cursor: pointer;
  transition:
    width 220ms ease,
    border-radius 220ms ease,
    background-color 160ms ease;
}

.swipe-dot.active {
  width: 18px;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--theme-accent), var(--theme-accent-end));
  box-shadow: 0 1px 4px rgba(var(--theme-accent-rgb), 0.3);
}

.swipe-dot:hover {
  background: var(--theme-dot-hover);
}

.swipe-dot.active:hover {
  background: linear-gradient(90deg, var(--theme-accent), var(--theme-accent-end));
}

@media (prefers-reduced-motion: reduce) {
  .swipe-dot {
    transition: none;
  }
}
</style>

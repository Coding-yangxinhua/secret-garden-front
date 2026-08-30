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
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerEnd"
      @pointercancel="onPointerCancel"
      @click.capture="onClickCapture"
    >
      <div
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

const props = defineProps({
  modelValue: { type: String, default: 'enable' },
  direction: { type: String, default: 'horizontal' },
  gameId: { type: Number, default: 1 },
  moduleDefs: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'update:direction'])

const AXIS_THRESHOLD_PX = 6
const DISTANCE_THRESHOLD_RATIO = 0.12
const MIN_DISTANCE_THRESHOLD_PX = 32
const VELOCITY_HISTORY_MS = 60
const VELOCITY_SAMPLE_COUNT = 12
const MOMENTUM_DECELERATION_RATE = 0.998
const SPRING_OMEGA = 18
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
const isAnimating = ref(false)
const pageRefMap = new Map()

let resizeObserver = null
let layoutResizeObserver = null
let heightFrame = 0
let animationFrame = 0
let gestureFrame = 0
let verticalScrollFrame = 0
let verticalScrollSettleTimer = 0
let animationToken = 0
let presentationX = 0
let visiblePageIndexes = new Set()
let observedModuleKey = null
let verticalNavigationTarget = null
let activePointerId = null
let tracking = false
let axis = null
let startX = 0
let startY = 0
let startPresentationX = 0
let gestureWidth = 0
let pendingPresentationX = null
let suppressClickUntil = 0
const velocitySamples = []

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

function getAreaWidth() {
  return swipeAreaRef.value?.clientWidth || window.innerWidth
}

function setVisiblePageIndexes(indexes) {
  if (!isHorizontal.value) {
    visiblePageIndexes = new Set()
    for (const page of pageRefMap.values()) {
      page.style.display = ''
      page.style.transform = ''
      page.style.willChange = ''
    }
    return
  }

  const pageCount = moduleList.value.length
  visiblePageIndexes = new Set(
    indexes.filter((index) => Number.isInteger(index) && index >= 0 && index < pageCount),
  )
  moduleList.value.forEach((module, index) => {
    const page = pageRefMap.get(module.key)
    if (!page) return
    const visible = visiblePageIndexes.has(index)
    page.style.display = visible ? 'block' : 'none'
    page.style.willChange = visible ? 'transform' : ''
    if (!visible) page.style.transform = ''
  })
}

function setVisibleWindow(centerIndex) {
  setVisiblePageIndexes([centerIndex - 1, centerIndex, centerIndex + 1])
}

function showTransitionPages(targetIndex) {
  const width = getAreaWidth()
  const sourceIndex = width > 0
    ? Math.max(0, Math.min(moduleList.value.length - 1, Math.round(-presentationX / width)))
    : currentIndex.value
  setVisiblePageIndexes([sourceIndex, targetIndex])
}

function applyPresentationX(value) {
  presentationX = value
  if (!isHorizontal.value) return
  const width = getAreaWidth()
  for (const index of visiblePageIndexes) {
    const module = moduleList.value[index]
    const page = module ? pageRefMap.get(module.key) : null
    if (page) page.style.transform = `translate3d(${index * width + value}px, 0, 0)`
  }
}

function schedulePresentationX(value) {
  pendingPresentationX = value
  if (gestureFrame) return
  gestureFrame = requestAnimationFrame(() => {
    gestureFrame = 0
    const nextX = pendingPresentationX
    pendingPresentationX = null
    if (nextX != null) applyPresentationX(nextX)
  })
}

function flushPresentationX() {
  if (gestureFrame) cancelAnimationFrame(gestureFrame)
  gestureFrame = 0
  const nextX = pendingPresentationX
  pendingPresentationX = null
  if (nextX != null) applyPresentationX(nextX)
}

function cancelSpring() {
  animationToken += 1
  if (animationFrame) cancelAnimationFrame(animationFrame)
  animationFrame = 0
  isAnimating.value = false
}

function springTo(targetX, initialVelocityPxMs = 0, onComplete) {
  flushPresentationX()
  cancelSpring()
  const fromX = presentationX
  if (prefersReducedMotion() || Math.abs(targetX - fromX) < 0.5) {
    applyPresentationX(targetX)
    onComplete?.()
    return
  }

  const token = ++animationToken
  const startedAt = performance.now()
  const delta = fromX - targetX
  const initialVelocity = initialVelocityPxMs * 1000
  const coefficient = initialVelocity + SPRING_OMEGA * delta
  isAnimating.value = true

  const tick = (now) => {
    if (token !== animationToken) return
    const elapsed = Math.min((now - startedAt) / 1000, 0.55)
    const decay = Math.exp(-SPRING_OMEGA * elapsed)
    const value = targetX + (delta + coefficient * elapsed) * decay
    const velocity = (initialVelocity - SPRING_OMEGA * coefficient * elapsed) * decay
    applyPresentationX(value)

    if ((Math.abs(value - targetX) < 0.35 && Math.abs(velocity) < 3) || elapsed >= 0.55) {
      applyPresentationX(targetX)
      animationFrame = 0
      isAnimating.value = false
      onComplete?.()
      return
    }
    animationFrame = requestAnimationFrame(tick)
  }

  animationFrame = requestAnimationFrame(tick)
}

function rubberBand(distance, dimension) {
  const constant = 0.55
  return (distance * dimension * constant) / (dimension + constant * Math.abs(distance))
}

function recordPointerSample(pointerX, now) {
  velocitySamples.push({ x: pointerX, time: now })
  const cutoff = now - VELOCITY_HISTORY_MS
  while (velocitySamples.length > 2 && velocitySamples[1].time < cutoff) {
    velocitySamples.shift()
  }
  if (velocitySamples.length > VELOCITY_SAMPLE_COUNT) velocitySamples.shift()
}

function getReleaseVelocity() {
  if (velocitySamples.length < 2) return 0
  const first = velocitySamples[0]
  const last = velocitySamples[velocitySamples.length - 1]
  const elapsed = last.time - first.time
  return elapsed > 0 ? (last.x - first.x) / elapsed : 0
}

function projectVelocity(velocityPxMs) {
  return velocityPxMs * MOMENTUM_DECELERATION_RATE / (1 - MOMENTUM_DECELERATION_RATE)
}

function settleToCurrentPage(initialVelocityPxMs = 0) {
  showTransitionPages(currentIndex.value)
  springTo(-currentIndex.value * getAreaWidth(), initialVelocityPxMs, () => {
    setVisibleWindow(currentIndex.value)
    applyPresentationX(presentationX)
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
}

function isPrimaryPointer(event) {
  return event.isPrimary !== false && (event.pointerType !== 'mouse' || event.button === 0)
}

function requiresExclusivePointer(target) {
  return target instanceof Element && Boolean(target.closest(SWIPE_EXCLUSIVE_CONTROL_SELECTOR))
}

function onPointerDown(event) {
  if (!isHorizontal.value || !isPrimaryPointer(event) || requiresExclusivePointer(event.target)) return
  cancelSpring()
  const width = getAreaWidth()
  const visualIndex = width > 0
    ? Math.max(0, Math.min(moduleList.value.length - 1, Math.round(-presentationX / width)))
    : currentIndex.value
  setVisibleWindow(visualIndex)
  applyPresentationX(presentationX)
  activePointerId = event.pointerId
  tracking = true
  axis = null
  startX = event.clientX
  startY = event.clientY
  startPresentationX = presentationX
  gestureWidth = getAreaWidth()
  velocitySamples.length = 0
  recordPointerSample(event.clientX, performance.now())
}

function onPointerMove(event) {
  if (!tracking || event.pointerId !== activePointerId) return
  const deltaX = event.clientX - startX
  const deltaY = event.clientY - startY
  const now = performance.now()
  recordPointerSample(event.clientX, now)

  if (!axis && Math.hypot(deltaX, deltaY) >= AXIS_THRESHOLD_PX) {
    axis = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical'
    if (axis === 'vertical') {
      tracking = false
      activePointerId = null
      if (swipeAreaRef.value?.hasPointerCapture?.(event.pointerId)) {
        swipeAreaRef.value.releasePointerCapture(event.pointerId)
      }
      settleToCurrentPage()
      return
    }
    swipeAreaRef.value?.setPointerCapture?.(event.pointerId)
  }
  if (axis !== 'horizontal') return

  event.preventDefault()
  const width = gestureWidth
  let nextX = startPresentationX + deltaX
  const firstPageX = 0
  const lastPageX = -(moduleList.value.length - 1) * width

  if (nextX > firstPageX) nextX = rubberBand(nextX - firstPageX, width) + firstPageX
  if (nextX < lastPageX) nextX = lastPageX + rubberBand(nextX - lastPageX, width)

  schedulePresentationX(nextX)
}

function onPointerEnd(event) {
  if (!tracking || event.pointerId !== activePointerId) return
  flushPresentationX()
  tracking = false
  activePointerId = null
  if (swipeAreaRef.value?.hasPointerCapture?.(event.pointerId)) {
    swipeAreaRef.value.releasePointerCapture(event.pointerId)
  }

  if (axis !== 'horizontal') {
    settleToCurrentPage()
    return
  }
  const now = performance.now()
  recordPointerSample(event.clientX, now)
  suppressClickUntil = now + 400
  const width = gestureWidth
  const index = currentIndex.value
  const pageX = -index * width
  const draggedDistance = presentationX - pageX
  const releaseVelocity = getReleaseVelocity()
  const projectedDistance = draggedDistance + projectVelocity(releaseVelocity)
  const threshold = Math.max(width * DISTANCE_THRESHOLD_RATIO, MIN_DISTANCE_THRESHOLD_PX)
  let targetIndex = index

  if (Math.abs(projectedDistance) > threshold) {
    targetIndex += projectedDistance < 0 ? 1 : -1
  }
  targetIndex = Math.max(0, Math.min(moduleList.value.length - 1, targetIndex))

  const targetModule = moduleList.value[targetIndex]
  if (targetModule && targetModule.key !== props.modelValue) {
    emit('update:modelValue', targetModule.key)
  }
  showTransitionPages(targetIndex)
  springTo(-targetIndex * width, releaseVelocity, () => {
    setVisibleWindow(targetIndex)
    applyPresentationX(presentationX)
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
}

function onPointerCancel(event) {
  if (!tracking || event.pointerId !== activePointerId) return
  flushPresentationX()
  tracking = false
  activePointerId = null
  if (swipeAreaRef.value?.hasPointerCapture?.(event.pointerId)) {
    swipeAreaRef.value.releasePointerCapture(event.pointerId)
  }
  settleToCurrentPage()
}

function onClickCapture(event) {
  if (performance.now() >= suppressClickUntil) return
  suppressClickUntil = 0
  event.preventDefault()
  event.stopPropagation()
}

function swipeToModule(index) {
  const module = moduleList.value[index]
  if (!module || index === currentIndex.value) return

  if (!isHorizontal.value) {
    emit('update:modelValue', module.key)
    navigateVerticallyToModule(module.key)
    return
  }

  cancelSpring()
  emit('update:modelValue', module.key)
  showTransitionPages(index)
  springTo(-index * getAreaWidth(), 0, () => {
    setVisibleWindow(index)
    applyPresentationX(presentationX)
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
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
  if (tracking) return
  if (heightFrame) cancelAnimationFrame(heightFrame)
  heightFrame = requestAnimationFrame(() => {
    heightFrame = 0
    const area = swipeAreaRef.value
    const track = swipeTrackRef.value
    const page = pageRefMap.get(props.modelValue)
    if (!area || !track || !page) return
    if (page.style.display === 'none') return
    const height = `${Math.max(page.scrollHeight, getWorkingAreaMinimumHeight(area))}px`
    area.style.height = height
    track.style.height = height
  })
}

function observeCurrentPage() {
  resizeObserver?.disconnect()
  const page = pageRefMap.get(props.modelValue)
  if (page) resizeObserver?.observe(page)
}

function syncToCurrentIndex(animate = false) {
  if (!isHorizontal.value || tracking) return
  const targetX = -currentIndex.value * getAreaWidth()
  if (animate) {
    showTransitionPages(currentIndex.value)
    springTo(targetX, 0, () => {
      setVisibleWindow(currentIndex.value)
      applyPresentationX(presentationX)
      observeCurrentPage()
      updateSwipeAreaHeight()
    })
  }
  else {
    cancelSpring()
    setVisibleWindow(currentIndex.value)
    applyPresentationX(targetX)
  }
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
      } else if (isHorizontal.value && !isAnimating.value && !tracking) {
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
    cancelSpring()
    verticalNavigationTarget = null
    if (verticalScrollSettleTimer) clearTimeout(verticalScrollSettleTimer)
    verticalScrollSettleTimer = 0
    nextTick(() => {
      if (isHorizontal.value) syncToCurrentIndex(false)
      else {
        setVisiblePageIndexes([])
        navigateVerticallyToModule(props.modelValue, 'auto')
      }
      observeCurrentPage()
      updateSwipeAreaHeight()
    })
  },
)

watch(moduleList, () => nextTick(() => syncToCurrentIndex(false)))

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
  cancelSpring()
  resizeObserver?.disconnect()
  layoutResizeObserver?.disconnect()
  if (heightFrame) cancelAnimationFrame(heightFrame)
  if (gestureFrame) cancelAnimationFrame(gestureFrame)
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
  position: relative;
  width: 100%;
}

.swipe-track-vertical {
  position: static;
  width: 100% !important;
}

.swipe-page {
  display: none;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  padding: 0 8px;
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
  background: #dccec7;
  cursor: pointer;
  transition:
    width 220ms ease,
    border-radius 220ms ease,
    background-color 160ms ease;
}

.swipe-dot.active {
  width: 18px;
  border-radius: 3px;
  background: linear-gradient(90deg, #c08ca8, #d4a0b8);
  box-shadow: 0 1px 4px rgba(180, 120, 140, 0.3);
}

.swipe-dot:hover {
  background: #c4a8b4;
}

.swipe-dot.active:hover {
  background: linear-gradient(90deg, #c08ca8, #d4a0b8);
}

@media (prefers-reduced-motion: reduce) {
  .swipe-dot {
    transition: none;
  }
}
</style>

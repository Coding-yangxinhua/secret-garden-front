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

const AXIS_THRESHOLD_PX = 10
const DISTANCE_THRESHOLD_RATIO = 0.18
const MIN_DISTANCE_THRESHOLD_PX = 42
const VELOCITY_THRESHOLD_PX_MS = 0.12
const VELOCITY_SAMPLE_INTERVAL_MS = 12
const VELOCITY_SAMPLE_COUNT = 5
const MOMENTUM_PROJECTION_MS = 220
const SPRING_OMEGA = 14
const INTERACTIVE_CONTROL_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'textarea',
  'select',
  'label',
  '[role="button"]',
  '[role="switch"]',
  '[contenteditable]:not([contenteditable="false"])',
  '[data-swipe-ignore]',
].join(',')

const swipeAreaRef = ref(null)
const swipeTrackRef = ref(null)
const isAnimating = ref(false)
const pageRefMap = new Map()

let resizeObserver = null
let heightFrame = 0
let animationFrame = 0
let animationToken = 0
let presentationX = 0
let activePointerId = null
let tracking = false
let axis = null
let startX = 0
let startY = 0
let startPresentationX = 0
let lastSampleX = 0
let lastSampleTime = 0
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

function applyPresentationX(value) {
  presentationX = value
  if (swipeTrackRef.value) {
    swipeTrackRef.value.style.transform = `translate3d(${value}px, 0, 0)`
  }
}

function cancelSpring() {
  animationToken += 1
  if (animationFrame) cancelAnimationFrame(animationFrame)
  animationFrame = 0
  isAnimating.value = false
}

function springTo(targetX, initialVelocityPxMs = 0, onComplete) {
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
    const elapsed = Math.min((now - startedAt) / 1000, 0.9)
    const decay = Math.exp(-SPRING_OMEGA * elapsed)
    const value = targetX + (delta + coefficient * elapsed) * decay
    const velocity = (initialVelocity - SPRING_OMEGA * coefficient * elapsed) * decay
    applyPresentationX(value)

    if ((Math.abs(value - targetX) < 0.35 && Math.abs(velocity) < 3) || elapsed >= 0.9) {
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

function recordVelocity(pointerX, now) {
  const elapsed = now - lastSampleTime
  if (elapsed < VELOCITY_SAMPLE_INTERVAL_MS) return
  velocitySamples.push((pointerX - lastSampleX) / elapsed)
  if (velocitySamples.length > VELOCITY_SAMPLE_COUNT) velocitySamples.shift()
  lastSampleX = pointerX
  lastSampleTime = now
}

function getReleaseVelocity() {
  if (!velocitySamples.length) return 0
  let weightedVelocity = 0
  let totalWeight = 0
  velocitySamples.forEach((velocity, index) => {
    const weight = index + 1
    weightedVelocity += velocity * weight
    totalWeight += weight
  })
  return weightedVelocity / totalWeight
}

function settleToCurrentPage(initialVelocityPxMs = 0) {
  springTo(-currentIndex.value * getAreaWidth(), initialVelocityPxMs, () => {
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
}

function isPrimaryPointer(event) {
  return event.isPrimary !== false && (event.pointerType !== 'mouse' || event.button === 0)
}

function isInteractiveControl(target) {
  return target instanceof Element && Boolean(target.closest(INTERACTIVE_CONTROL_SELECTOR))
}

function onPointerDown(event) {
  if (!isHorizontal.value || !isPrimaryPointer(event) || isInteractiveControl(event.target)) return
  cancelSpring()
  activePointerId = event.pointerId
  tracking = true
  axis = null
  startX = event.clientX
  startY = event.clientY
  startPresentationX = presentationX
  lastSampleX = event.clientX
  lastSampleTime = performance.now()
  velocitySamples.length = 0
  swipeAreaRef.value?.setPointerCapture?.(event.pointerId)
}

function onPointerMove(event) {
  if (!tracking || event.pointerId !== activePointerId) return
  const deltaX = event.clientX - startX
  const deltaY = event.clientY - startY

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
  }
  if (axis !== 'horizontal') return

  event.preventDefault()
  const width = getAreaWidth()
  let nextX = startPresentationX + deltaX
  const firstPageX = 0
  const lastPageX = -(moduleList.value.length - 1) * width

  if (nextX > firstPageX) nextX = rubberBand(nextX - firstPageX, width) + firstPageX
  if (nextX < lastPageX) nextX = lastPageX + rubberBand(nextX - lastPageX, width)

  applyPresentationX(nextX)
  recordVelocity(event.clientX, performance.now())

}

function onPointerEnd(event) {
  if (!tracking || event.pointerId !== activePointerId) return
  tracking = false
  activePointerId = null
  if (swipeAreaRef.value?.hasPointerCapture?.(event.pointerId)) {
    swipeAreaRef.value.releasePointerCapture(event.pointerId)
  }

  if (axis !== 'horizontal') {
    settleToCurrentPage()
    return
  }
  recordVelocity(event.clientX, performance.now())
  const width = getAreaWidth()
  const index = currentIndex.value
  const pageX = -index * width
  const draggedDistance = presentationX - pageX
  const releaseVelocity = getReleaseVelocity()
  const projectedDistance = draggedDistance + releaseVelocity * MOMENTUM_PROJECTION_MS
  const threshold = Math.max(width * DISTANCE_THRESHOLD_RATIO, MIN_DISTANCE_THRESHOLD_PX)
  let targetIndex = index

  if (Math.abs(projectedDistance) > threshold || Math.abs(releaseVelocity) > VELOCITY_THRESHOLD_PX_MS) {
    targetIndex += projectedDistance < 0 ? 1 : -1
  }
  targetIndex = Math.max(0, Math.min(moduleList.value.length - 1, targetIndex))

  const targetModule = moduleList.value[targetIndex]
  if (targetModule && targetModule.key !== props.modelValue) {
    emit('update:modelValue', targetModule.key)
  }
  springTo(-targetIndex * width, releaseVelocity, () => {
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
}

function onPointerCancel(event) {
  if (!tracking || event.pointerId !== activePointerId) return
  tracking = false
  activePointerId = null
  if (swipeAreaRef.value?.hasPointerCapture?.(event.pointerId)) {
    swipeAreaRef.value.releasePointerCapture(event.pointerId)
  }
  settleToCurrentPage()
}

function swipeToModule(index) {
  const module = moduleList.value[index]
  if (!module || index === currentIndex.value) return

  if (!isHorizontal.value) {
    emit('update:modelValue', module.key)
    nextTick(() => scrollToModule(index))
    return
  }

  cancelSpring()
  emit('update:modelValue', module.key)
  springTo(-index * getAreaWidth(), 0, () => {
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
}

function getStickyTopOffset() {
  const fixedCard = document.querySelector('.fixed-top-card')
  const indicator = document.querySelector('.swipe-indicator')
  return (fixedCard?.offsetHeight || 0) + (indicator?.offsetHeight || 0) + 8
}

function scrollToModule(index) {
  const page = swipeAreaRef.value?.querySelectorAll('.swipe-page')?.[index]
  if (!page) return
  const top = page.getBoundingClientRect().top + window.scrollY - getStickyTopOffset()
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

function setPageRef(element, key) {
  if (element) pageRefMap.set(key, element)
  else pageRefMap.delete(key)
}

function updateSwipeAreaHeight() {
  if (!isHorizontal.value || tracking) return
  if (heightFrame) cancelAnimationFrame(heightFrame)
  heightFrame = requestAnimationFrame(() => {
    heightFrame = 0
    const area = swipeAreaRef.value
    const page = pageRefMap.get(props.modelValue)
    if (!area || !page) return
    const topReserve = (document.querySelector('.fixed-top-card')?.offsetHeight || 0) + 176
    const minimum = Math.max(200, window.innerHeight - topReserve)
    area.style.minHeight = `${Math.max(page.scrollHeight, minimum)}px`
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
  if (animate) springTo(targetX)
  else {
    cancelSpring()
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
      if (isHorizontal.value && !isAnimating.value && !tracking) syncToCurrentIndex(true)
      observeCurrentPage()
      updateSwipeAreaHeight()
    })
  },
)

watch(
  () => props.direction,
  () => {
    cancelSpring()
    nextTick(() => {
      if (isHorizontal.value) syncToCurrentIndex(false)
      else if (swipeTrackRef.value) swipeTrackRef.value.style.transform = 'none'
      observeCurrentPage()
      updateSwipeAreaHeight()
    })
  },
)

watch(moduleList, () => nextTick(() => syncToCurrentIndex(false)))

onMounted(() => {
  resizeObserver = new ResizeObserver(() => updateSwipeAreaHeight())
  nextTick(() => {
    syncToCurrentIndex(false)
    observeCurrentPage()
    updateSwipeAreaHeight()
  })
  window.addEventListener('resize', onWindowResize)
})

onUnmounted(() => {
  cancelSpring()
  resizeObserver?.disconnect()
  if (heightFrame) cancelAnimationFrame(heightFrame)
  window.removeEventListener('resize', onWindowResize)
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
  display: flex;
  flex-flow: row nowrap;
  align-items: flex-start;
  width: 100%;
  will-change: transform;
  backface-visibility: hidden;
  contain: layout style;
}

.swipe-track-vertical {
  width: 100% !important;
  transform: none !important;
  will-change: auto;
}

.swipe-page {
  flex: 0 0 100%;
  width: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  padding: 0 8px;
}

.swipe-page-vertical {
  flex: none;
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

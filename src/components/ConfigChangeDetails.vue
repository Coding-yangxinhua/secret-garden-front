<template>
  <div class="audit-change-groups" :class="{ 'is-compact': compact }">
    <section v-for="group in groupedChanges" :key="group.module" class="audit-change-group">
      <div class="audit-change-group-header">
        <span>{{ group.module }}</span>
        <span class="audit-change-group-count">{{ group.changes.length }} 项</span>
      </div>
      <div class="audit-change-items">
        <div v-for="change in group.changes" :key="change.path" class="audit-change-item">
          <div class="audit-change-label">{{ configChangeLabel(change, displayContext) }}</div>
          <div class="audit-change-lines">
            <div
              v-for="(line, index) in summaryLines(change)"
              :key="`${change.path}-${index}`"
              class="audit-change-line"
              :class="{ 'has-transition': line.changed }"
            >
              <template v-if="line.changed">
                <span class="audit-change-before">{{ line.before }}</span>
                <app-icon class="audit-change-arrow" name="arrow" aria-hidden="true" />
                <span class="audit-change-after">{{ line.after }}</span>
              </template>
              <span v-else class="audit-change-description">{{ line.text }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  configChangeLabel,
  configChangeModule,
  configChangeSummary,
} from '@/utils/configAuditDisplay'

const props = defineProps({
  changes: { type: Array, default: () => [] },
  gameId: { type: [String, Number], default: '' },
  friends: { type: Array, default: () => [] },
  compact: { type: Boolean, default: false },
})

const displayContext = computed(() => ({
  gameId: props.gameId,
  friends: props.friends,
}))

const groupedChanges = computed(() => {
  const groups = new Map()
  props.changes.forEach((change) => {
    const module = configChangeModule(change, displayContext.value)
    if (!groups.has(module)) groups.set(module, [])
    groups.get(module).push(change)
  })
  return Array.from(groups, ([module, changes]) => ({ module, changes }))
})

const summaryLines = (change) =>
  String(configChangeSummary(change, displayContext.value) || '')
    .split('\n')
    .map((text) => {
      const separatorIndex = text.indexOf(' → ')
      if (separatorIndex < 0) return { changed: false, text }
      return {
        changed: true,
        before: text.slice(0, separatorIndex),
        after: text.slice(separatorIndex + 3),
      }
    })
</script>

<style scoped>
.audit-change-groups {
  --audit-change-accent: var(--config-audit-accent, var(--theme-primary));
  display: flex;
  flex-direction: column;
  gap: 18px;
  color: #1c1c1e;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.audit-change-group { min-width: 0; }
.audit-change-group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
  padding: 0 4px 6px;
  color: rgba(60, 60, 67, 0.62);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: 0;
}
.audit-change-group-count {
  flex: 0 0 auto;
  color: rgba(60, 60, 67, 0.42);
  font-variant-numeric: tabular-nums;
}
.audit-change-items {
  overflow: hidden;
  border: 1px solid rgba(60, 60, 67, 0.08);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
}
.audit-change-item {
  position: relative;
  padding: 12px 14px 13px;
}
.audit-change-item + .audit-change-item::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  left: 14px;
  height: 1px;
  background: rgba(60, 60, 67, 0.09);
}
.audit-change-label {
  color: #1c1c1e;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.audit-change-lines {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 6px;
}
.audit-change-line {
  min-width: 0;
  color: rgba(60, 60, 67, 0.68);
  font-size: 13px;
  line-height: 1.45;
  letter-spacing: 0;
  overflow-wrap: anywhere;
}
.audit-change-line.has-transition {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16px minmax(0, 1fr);
  align-items: baseline;
  gap: 5px;
}
.audit-change-before {
  min-width: 0;
  color: rgba(60, 60, 67, 0.52);
}
.audit-change-arrow {
  align-self: center;
  color: var(--audit-change-accent);
  font-size: 12px;
  text-align: center;
}
.audit-change-after {
  min-width: 0;
  color: #1c1c1e;
  font-weight: 600;
}
.is-compact { gap: 12px; }
.is-compact .audit-change-group-header {
  padding-bottom: 5px;
  font-size: 11px;
}
.is-compact .audit-change-items { background: rgba(255, 255, 255, 0.48); }
.is-compact .audit-change-item { padding: 10px 11px 11px; }
.is-compact .audit-change-item + .audit-change-item::before { left: 11px; }
.is-compact .audit-change-label,
.is-compact .audit-change-line { font-size: 12px; }
@media (prefers-contrast: more) {
  .audit-change-items {
    border-color: rgba(60, 60, 67, 0.34);
    background: #fff;
  }
}
@media (prefers-reduced-transparency: reduce) {
  .audit-change-items,
  .is-compact .audit-change-items { background: #fff; }
}
</style>

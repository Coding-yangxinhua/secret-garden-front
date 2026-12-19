<template>
  <section v-if="group" class="apple-card dragon-ball-fight-card">
    <div class="apple-card-header">
      <cute-icon :name="group.icon" size="20" color="var(--theme-action-text)" />
      <span class="apple-card-title">{{ group.title }}</span>
    </div>
    <div class="apple-card-content">
      <template v-for="field in group.fields" :key="field.key">
        <div class="apple-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title task-title">
              {{ field.title }}
              <button
                v-if="group.key === 'task'"
                type="button"
                class="task-help-button"
                aria-label="查看日常任务说明"
                @click="showTaskHelp = true"
              >
                <app-icon name="question-o" size="14" />
              </button>
            </div>
            <div class="apple-cell-label">{{ field.describe }}</div>
          </div>
          <div class="apple-cell-right">
            <van-switch
              :model-value="fieldValue(field)"
              :active-value="1"
              :inactive-value="0"
              :aria-label="field.title"
              size="22"
              @update:model-value="updateField(field.key, $event, field.configGroup)"
            />
          </div>
        </div>
        <div v-if="field.key === 'autoCrossServer'" class="apple-cell spy-cell">
          <div class="apple-cell-left">
            <div class="apple-cell-title">跨服侦查</div>
            <div class="apple-cell-label">免费模式用完每日免费次数，金币模式继续完成每日金币次数</div>
          </div>
          <div class="apple-segment" role="group" aria-label="跨服侦查模式">
            <button
              v-for="option in spyModeOptions"
              :key="option.value"
              type="button"
              class="apple-segment-btn"
              :class="{ active: value.worldBoss.spyMode === option.value }"
              :aria-pressed="value.worldBoss.spyMode === option.value"
              @click="updateField('spyMode', option.value, 'worldBoss')"
            >{{ option.text }}</button>
          </div>
        </div>
      </template>
      <div
        v-if="group.key === 'task' && value.dailyTask.status === 1"
        class="daily-task-options"
      >
        <RaceTaskSelector
          :accept-type-options="dailyTaskOptions"
          :accepts="value.dailyTask.taskIds"
          :tasks="[]"
          :task-statuses="{}"
          @update:accepts="updateField('taskIds', $event, 'dailyTask')"
        />
      </div>
      <SingleSelectField
        v-if="group.key === 'dragonBall' && value.dragonBall.wish.status === 1"
        v-model:show="showWishPicker"
        :model-value="value.dragonBall.wish.rewardType"
        label="许愿奖励"
        :options="wishRewardOptions"
        @update:model-value="updateField('wish.rewardType', $event)"
      />
    </div>
    <ModernSheet v-if="group.key === 'task'" v-model="showTaskHelp" title="日常任务说明">
      <div class="task-help-content" data-sheet-scroll>
        <p class="task-help-note">按勾选项目补足每日任务进度，已达成的任务自动领奖。买金币、买体力会消耗龙石，召唤只使用免费次数。</p>
        <dl class="task-help-list">
          <div v-for="option in dailyTaskOptions" :key="option.value" class="task-help-entry">
            <dt>{{ option.text }}</dt>
            <dd>{{ option.describe }}</dd>
          </div>
        </dl>
      </div>
    </ModernSheet>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import SingleSelectField from './SingleSelectField.vue'
import RaceTaskSelector from './RaceTaskSelector.vue'
import ModernSheet from './ModernSheet.vue'
import {
  dragonBallFightGroups,
  dailyTaskOptions,
  normalizeDragonBallFightConfig,
  spyModeOptions,
  wishRewardOptions,
} from '@/config/dragonBallFight'

const props = defineProps({
  moduleKey: { type: String, required: true },
  modelValue: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue'])
const showWishPicker = ref(false)
const showTaskHelp = ref(false)
const group = computed(() => dragonBallFightGroups.find((item) => item.moduleKey === props.moduleKey))
const value = computed(() => normalizeDragonBallFightConfig(props.modelValue))
const fieldValue = (field) => field.key.split('.').reduce(
  (item, key) => item?.[key], value.value[field.configGroup || group.value.key],
)
const updateField = (path, nextValue, configGroup = group.value.key) => {
  const next = normalizeDragonBallFightConfig(props.modelValue)
  const keys = path.split('.')
  const field = keys.pop()
  const target = keys.reduce((item, key) => item[key], next[configGroup])
  target[field] = nextValue
  emit('update:modelValue', next)
}
</script>

<style scoped>
.dragon-ball-fight-card {
  background: var(--theme-config-surface);
  margin-bottom: 16px;
}
.apple-cell-left {
  min-width: 0;
}
.daily-task-options {
  padding: 0 16px 12px;
}
.daily-task-options :deep(.guild-checkbox-frame) {
  border-color: var(--theme-border);
  background: var(--theme-config-surface);
}
.daily-task-options :deep(.guild-checkbox-item) {
  color: var(--theme-text-secondary);
}
.daily-task-options :deep(.guild-checkbox-item.checked) {
  color: var(--theme-action-text);
}
.daily-task-options :deep(.guild-checkbox-box) {
  border-color: var(--theme-border);
}
.daily-task-options :deep(.guild-checkbox-item:active) {
  background: var(--theme-tint);
}
.task-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.task-help-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--theme-text-secondary);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}
.task-help-button:focus-visible {
  outline: 2px solid var(--theme-action-text);
  outline-offset: 3px;
}
.task-help-content {
  max-height: 55vh;
  overflow-y: auto;
  padding: 2px 20px calc(18px + env(safe-area-inset-bottom));
  font-size: 12px;
  line-height: 1.65;
  color: var(--theme-text);
}
.task-help-note {
  margin: 0 0 14px;
  color: var(--theme-text-secondary);
}
.task-help-list {
  margin: 0;
}
.task-help-entry + .task-help-entry {
  margin-top: 10px;
}
.task-help-entry dt {
  font-weight: 600;
}
.task-help-entry dd {
  margin: 2px 0 0;
  color: var(--theme-text-secondary);
}
.daily-task-options :deep(.guild-checkbox-item.checked .guild-checkbox-box) {
  background: var(--theme-action-text);
  border-color: var(--theme-action-text);
}
.apple-cell-label {
  white-space: normal;
  line-height: 1.5;
}
.apple-cell-right {
  flex-shrink: 0;
  margin-left: 16px;
}
.spy-cell {
  flex-wrap: wrap;
  gap: 12px;
}
.spy-cell .apple-segment {
  flex-shrink: 0;
  margin-left: auto;
}
</style>

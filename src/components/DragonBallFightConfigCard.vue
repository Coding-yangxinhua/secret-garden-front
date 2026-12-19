<template>
  <section v-if="group" class="apple-card dragon-ball-fight-card">
    <div class="apple-card-header">
      <cute-icon :name="group.icon" size="20" color="var(--theme-action-text)" />
      <span class="apple-card-title">{{ group.title }}</span>
    </div>
    <div class="apple-card-content">
      <template v-for="field in group.fields" :key="field.key">
        <div class="apple-cell" :class="{ 'secondary-cell nested-cell': field.parentKey }">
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
        <template v-if="field.key === 'autoDonation' && value.family.autoDonation === 1">
          <div class="apple-cell secondary-cell donation-type-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">捐献档位</div>
              <div class="apple-cell-label">{{ selectedDonationType.describe }}</div>
            </div>
            <div class="apple-segment" role="group" aria-label="捐献档位">
              <button
                v-for="option in donationTypeOptions"
                :key="option.value"
                type="button"
                class="apple-segment-btn"
                :class="{ active: value.family.donationType === option.value }"
                :aria-pressed="value.family.donationType === option.value"
                :aria-label="option.describe"
                @click="updateField('donationType', option.value, 'family')"
              >{{ option.text }}</button>
            </div>
          </div>
          <div class="apple-cell secondary-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">每日捐献次数</div>
            </div>
            <div class="apple-cell-right">
              <CustomArrayStepper
                :model-value="value.family.donationCount"
                :min="1"
                :max="5"
                size="small"
                class="apple-stepper-wrap"
                @update:model-value="updateField('donationCount', $event, 'family')"
              />
            </div>
          </div>
        </template>
        <div v-if="field.key === 'autoSendDragonDiamondBag' && value.family.autoSendDragonDiamondBag === 1" class="bag-send-options">
          <div v-for="setting in bagSettings" :key="setting.key" class="apple-cell secondary-cell">
            <div class="apple-cell-left">
              <div class="apple-cell-title">{{ setting.label }}</div>
            </div>
            <div class="apple-segment" role="group" :aria-label="setting.label">
              <button
                v-for="option in setting.options"
                :key="option.value"
                type="button"
                class="apple-segment-btn"
                :class="{ active: value.family[setting.key] === option.value }"
                :aria-pressed="value.family[setting.key] === option.value"
                @click="updateField(setting.key, option.value, 'family')"
              >{{ option.text }}</button>
            </div>
          </div>
        </div>
        <div v-if="field.key === 'autoCrossServer'" class="apple-cell secondary-cell spy-cell">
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
import CustomArrayStepper from './CustomArrayStepper.vue'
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
const donationTypeOptions = [
  { value: 1, text: '金币 2万', describe: '每次 20000 金币' },
  { value: 2, text: '龙石 30', describe: '每次 30 龙石，需 VIP 1' },
  { value: 3, text: '龙石 200', describe: '每次 200 龙石，需 VIP 5' },
]
const bagSettings = [
  {
    key: 'dragonDiamondBagCount',
    label: '每日发送次数',
    options: [1, 2, 3].map((value) => ({ value, text: `${value} 次` })),
  },
  {
    key: 'dragonDiamondBagSize',
    label: '福袋大小',
    options: [288, 688].map((value) => ({ value, text: `${value} 钻` })),
  },
]
const group = computed(() => dragonBallFightGroups.find((item) => item.moduleKey === props.moduleKey))
const value = computed(() => normalizeDragonBallFightConfig(props.modelValue))
const selectedDonationType = computed(() => donationTypeOptions.find(
  (option) => option.value === value.value.family.donationType,
) || donationTypeOptions[0])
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
.secondary-cell .apple-cell-title,
:deep(.select-field-label),
:deep(.select-field-value) {
  font-size: 13px;
  font-weight: 400;
}
.secondary-cell .apple-cell-label {
  font-size: 11px;
}
.nested-cell {
  margin-left: 16px;
  padding-top: 8px;
  padding-bottom: 8px;
}
.bag-send-options {
  margin-left: 28px;
}
.donation-type-cell {
  flex-wrap: wrap;
  gap: 10px;
}
.donation-type-cell .apple-segment {
  flex-shrink: 0;
  margin-left: auto;
}
.donation-type-cell .apple-segment-btn {
  padding: 5px 8px;
  font-size: 12px;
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

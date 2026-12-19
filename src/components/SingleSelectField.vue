<template>
  <button
    :class="compact ? 'apple-disclosure-btn' : 'select-field'"
    type="button"
    :aria-label="label"
    @click="visible = true"
  >
    <span v-if="!compact" class="select-field-label">{{ label }}</span>
    <span
      :class="compact
        ? ['apple-disclosure-text', { 'apple-disclosure-text--placeholder': !selectedOption }]
        : 'select-field-value'"
    >{{ selectedText }}</span>
    <app-icon name="arrow" :size="compact ? 12 : 14" color="#c7c7cc" />
  </button>
  <SingleSelectSheet
    v-model="visible"
    :title="title || `选择${label}`"
    :options="options"
    :current-value="modelValue"
    @update:current-value="emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { computed } from 'vue'
import SingleSelectSheet from './SingleSelectSheet.vue'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  show: { type: Boolean, default: false },
  label: { type: String, required: true },
  title: { type: String, default: '' },
  placeholder: { type: String, default: '请选择' },
  options: { type: Array, default: () => [] },
  compact: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'update:show'])
const visible = computed({
  get: () => props.show,
  set: (value) => emit('update:show', value),
})
const selectedOption = computed(() =>
  props.options.find((option) => option.value === props.modelValue),
)
const selectedText = computed(() => selectedOption.value?.text ?? props.placeholder)
</script>

<style scoped>
.select-field {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 48px;
  padding: 8px 16px;
  gap: 12px;
  border: 0;
  background: transparent;
  text-align: left;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.select-field:active {
  background: rgba(var(--theme-primary-rgb), 0.04);
}
.select-field-label {
  flex-shrink: 0;
  color: var(--theme-text);
  font-size: 16px;
  font-weight: 500;
  white-space: nowrap;
}
.select-field-value {
  flex: 1;
  min-width: 0;
  margin-right: 8px;
  overflow: hidden;
  color: #636366;
  font-size: 16px;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (prefers-color-scheme: dark) {
  :global(:root:not([data-theme='amber'])) .select-field-label {
    color: #f2f2f7;
  }
  :global(:root:not([data-theme='amber'])) .select-field-value {
    color: #aeaeb2;
  }
}
</style>

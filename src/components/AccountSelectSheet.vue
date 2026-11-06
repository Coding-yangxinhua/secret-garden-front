<template>
  <SingleSelectSheet
    v-model="visible"
    :current-value="currentValue"
    :title="title"
    :options="options"
    @update:current-value="$emit('update:currentValue', $event)"
  />
</template>

<script setup>
import { computed } from 'vue'
import SingleSelectSheet from '@/components/SingleSelectSheet.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  currentValue: { type: [Number, String], default: '' },
  accounts: { type: Array, default: () => [] },
  title: { type: String, default: '选择游戏账号' },
})
const emit = defineEmits(['update:modelValue', 'update:currentValue'])
const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})
const options = computed(() => props.accounts.map((account) => ({
  value: String(account.id ?? account.userId ?? account.value),
  text: account.nickName || account.userName || account.accountName || account.text || account.openId || `账号 ${account.id ?? account.userId ?? account.value}`,
})))
</script>

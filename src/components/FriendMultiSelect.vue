<template>
  <div class="friend-multi-select">
    <button
      type="button"
      class="friend-select-trigger"
      aria-haspopup="dialog"
      @click="openSelector"
    >
      <span class="friend-select-copy">
        <strong>{{ label }}</strong>
        <small>{{ description }}</small>
      </span>
      <span class="friend-select-value">{{ selectionLabel }}</span>
      <app-icon name="angle-small-right" size="16" color="#A7AAB4" />
    </button>

    <ModernSheet
      v-model="showSelector"
      :title="title"
      :popup-style="{ height: 'min(78vh, 620px)' }"
      fill
    >
      <template #header-actions>
        <span class="friend-select-count">{{ headerCount }}</span>
      </template>

      <div class="friend-select-sheet">
        <label class="friend-select-search">
          <app-icon name="search" size="15" color="#86868B" />
          <input
            v-model="searchQuery"
            type="search"
            aria-label="搜索好友或游戏 ID"
            placeholder="搜索好友或游戏 ID"
          />
        </label>

        <div class="friend-select-list" data-sheet-scroll>
          <button
            v-if="allowAll && !searchQuery"
            type="button"
            class="friend-select-row"
            :class="{ selected: tempIds.length === 0 }"
            :aria-pressed="tempIds.length === 0"
            @click="tempIds = []"
          >
            <span class="friend-select-name">{{ allLabel }}</span>
            <app-icon
              v-if="tempIds.length === 0"
              name="success"
              size="17"
              color="#5f8f72"
            />
          </button>

          <button
            v-for="friend in filteredFriends"
            :key="friend.id"
            type="button"
            class="friend-select-row"
            :class="{ selected: tempIds.includes(friend.id) }"
            :aria-pressed="tempIds.includes(friend.id)"
            @click="toggleFriend(friend.id)"
          >
            <span class="friend-select-person">
              <span class="friend-select-name">{{ friend.name || friend.id }}</span>
              <small v-if="friend.name && showFriendId">{{ friend.id }}</small>
            </span>
            <app-icon
              v-if="tempIds.includes(friend.id)"
              name="success"
              size="17"
              color="#5f8f72"
            />
          </button>

          <div v-if="filteredFriends.length === 0" class="friend-select-empty">
            没有找到匹配的好友
          </div>
        </div>

        <div class="friend-select-footer">
          <span>{{ footerLabel }}</span>
          <button type="button" :disabled="required && tempIds.length === 0" @click="confirm">
            完成
          </button>
        </div>
      </div>
    </ModernSheet>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ModernSheet from './ModernSheet.vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  friends: { type: Array, default: () => [] },
  label: { type: String, required: true },
  description: { type: String, default: '' },
  title: { type: String, default: '选择好友' },
  required: { type: Boolean, default: false },
  allowAll: { type: Boolean, default: false },
  allLabel: { type: String, default: '所有其他人' },
  emptyText: { type: String, default: '选择好友' },
  showFriendId: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])
const showSelector = ref(false)
const searchQuery = ref('')
const tempIds = ref([])

const normalizedFriends = computed(() =>
  props.friends
    .map((friend) => ({
      id: Number(friend.userId ?? friend.value ?? friend.id),
      name: String(friend.townName ?? friend.text ?? friend.name ?? ''),
    }))
    .filter((friend) => Number.isInteger(friend.id)),
)

const filteredFriends = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return normalizedFriends.value
  return normalizedFriends.value.filter(
    (friend) => friend.name.toLowerCase().includes(query) || String(friend.id).includes(query),
  )
})

const selectionLabel = computed(() => {
  const count = props.modelValue?.length || 0
  if (count > 0) return `已选 ${count} 位`
  return props.allowAll ? props.allLabel : props.emptyText
})

const headerCount = computed(() =>
  props.allowAll && tempIds.value.length === 0 ? props.allLabel : `已选 ${tempIds.value.length} 位`,
)
const footerLabel = computed(() =>
  props.allowAll && tempIds.value.length === 0
    ? props.allLabel
    : `已选择 ${tempIds.value.length} 位好友`,
)

const openSelector = () => {
  tempIds.value = [...new Set((props.modelValue || []).map(Number).filter(Number.isInteger))]
  searchQuery.value = ''
  showSelector.value = true
}

const toggleFriend = (friendId) => {
  const index = tempIds.value.indexOf(friendId)
  if (index >= 0) tempIds.value.splice(index, 1)
  else tempIds.value.push(friendId)
}

const confirm = () => {
  if (props.required && tempIds.value.length === 0) return
  emit('update:modelValue', [...new Set(tempIds.value)])
  showSelector.value = false
  searchQuery.value = ''
}
</script>

<style scoped>
.friend-select-trigger {
  display: flex;
  width: 100%;
  min-height: 52px;
  align-items: center;
  gap: 8px;
  padding: 7px 0;
  border: 0;
  color: #1d1d1f;
  text-align: left;
  background: transparent;
  transition: background-color 120ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.friend-select-trigger:active {
  background: rgba(118, 118, 128, 0.06);
}

.friend-select-copy {
  min-width: 0;
  flex: 1;
}

.friend-select-copy strong {
  display: block;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.5;
  color: #262629;
}

.friend-select-copy small {
  display: block;
  margin-top: 3px;
  color: #6b6b70;
  font-size: 11px;
  line-height: 1.4;
}

.friend-select-value,
.friend-select-count {
  flex: none;
  color: #86868b;
  font-size: 12px;
  white-space: nowrap;
}

.friend-select-sheet {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.friend-select-search {
  display: flex;
  min-height: 38px;
  align-items: center;
  gap: 8px;
  margin: 0 16px 8px;
  padding: 0 11px;
  border-radius: 9px;
  background: rgba(118, 118, 128, 0.1);
}

.friend-select-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  color: #1d1d1f;
  font: inherit;
  font-size: 14px;
  background: transparent;
}

.friend-select-list {
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  padding: 0 16px;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.friend-select-row {
  display: flex;
  width: 100%;
  min-height: 48px;
  align-items: center;
  gap: 10px;
  padding: 8px 4px;
  border: 0;
  border-bottom: 1px solid rgba(60, 60, 67, 0.08);
  color: #1d1d1f;
  text-align: left;
  background: transparent;
  transition: background-color 120ms ease-out;
  -webkit-tap-highlight-color: transparent;
}

.friend-select-row:active {
  background: rgba(118, 118, 128, 0.07);
}

.friend-select-person {
  min-width: 0;
  flex: 1;
}

.friend-select-name {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  font-size: 14px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.friend-select-person small {
  display: block;
  margin-top: 2px;
  color: #8e8e93;
  font-size: 11px;
}

.friend-select-empty {
  padding: 32px 0;
  color: #8e8e93;
  font-size: 13px;
  text-align: center;
}

.friend-select-footer {
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
  padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid rgba(60, 60, 67, 0.1);
  background: rgba(250, 249, 251, 0.96);
}

.friend-select-footer span {
  min-width: 0;
  flex: 1;
  color: #6b6b70;
  font-size: 12px;
}

.friend-select-footer button {
  min-width: 76px;
  min-height: 38px;
  padding: 0 16px;
  border: 0;
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  background: #5f8f72;
  transition: transform 120ms cubic-bezier(0.23, 1, 0.32, 1), opacity 120ms ease-out;
}

.friend-select-footer button:active:not(:disabled) {
  transform: scale(0.97);
}

.friend-select-footer button:disabled {
  opacity: 0.38;
}

@media (max-width: 360px) {
  .friend-select-trigger {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .friend-select-copy {
    flex-basis: calc(100% - 24px);
  }

  .friend-select-value {
    margin-left: auto;
  }
}
</style>

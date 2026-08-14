<script setup>
import { computed, useAttrs } from 'vue'
import { Icon as VanIcon } from 'vant'
import CuteIcon from './CuteIcon.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [String, Number], default: '1em' },
  color: { type: String, default: undefined },
})

const attrs = useAttrs()

const cuteIconMappings = Object.freeze({
  'add-o': 'add',
  'apps-o': 'apps-add',
  arrow: 'angle-small-right',
  'arrow-down': 'arrow-down',
  'arrow-left': 'angle-small-left',
  'arrow-up': 'angle-small-up',
  'calendar-o': 'calendar-clock',
  'cart-o': 'cart',
  'check-circle-o': 'check-circle',
  checked: 'check-circle',
  'checkmark-circle': 'check-circle',
  'clock-o': 'clock-three',
  close: 'circle-xmark',
  'cluster-o': 'vector-alt',
  'contact-o': 'user',
  'coupon-o': 'gift-voucher',
  cross: 'cross-small',
  'delete-o': 'trash',
  edit: 'file-edit',
  exchange: 'refer',
  'fire-o': 'flame',
  'flag-o': 'flag-alt',
  'flower-o': 'flower',
  'friends-o': 'users',
  'gem-o': 'gem',
  'location-o': 'marker',
  list: 'notes',
  'list-o': 'notes',
  minus: 'minus-small',
  'more-o': 'circle-ellipsis',
  'orders-o': 'wishlist-heart',
  'pause-circle-o': 'pause',
  plus: 'plus-small',
  poweroff: 'login',
  records: 'log',
  'records-o': 'log',
  replay: 'refresh',
  search: 'search',
  'setting-o': 'settings',
  'share-o': 'undo',
  'shop-o': 'shop',
  'star-o': 'star',
  success: 'check-circle',
  'underway-o': 'clock-three',
  'user-o': 'user',
  'volume-o': 'volume',
  'wap-home-o': 'house-chimney',
  'warning-o': 'triangle-warning',
})

const cuteIconName = computed(() => cuteIconMappings[props.name])
// Keep the generic Vant sizing/style hook, but never add van-icon-<name>:
// those classes define ::before glyphs and would render a second icon.
const compatibilityClasses = ['van-icon']
</script>

<template>
  <CuteIcon
    v-if="cuteIconName"
    v-bind="attrs"
    :name="cuteIconName"
    :size="String(size)"
    :color="color || 'currentColor'"
    :class="compatibilityClasses"
  />
  <VanIcon v-else v-bind="attrs" :name="name" :size="size" :color="color" />
</template>

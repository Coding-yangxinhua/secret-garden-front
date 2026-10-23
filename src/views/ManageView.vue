<template>
  <ManageLayout
    :modules="availableModules"
    :active-key="activeTab"
    :current-module="currentModule"
    @change="switchTab"
    @refresh="refreshCurrentModule"
    @home="goHome"
  >
    <component :is="currentModule?.component" v-if="currentModule" ref="activeModuleRef" />
    <ManageEmptyState
      v-else
      title="暂无可用后台模块"
      description="当前账号没有后台权限。"
    />
  </ManageLayout>
</template>

<script setup>
import { computed, markRaw, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { showNotify } from 'vant'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageLayout from '@/components/manage/ManageLayout.vue'
import CardCodeManagePanel from '@/components/manage/modules/CardCodeManagePanel.vue'
import ChainShopManagePanel from '@/components/manage/modules/ChainShopManagePanel.vue'
import ConfigManagePanel from '@/components/manage/modules/ConfigManagePanel.vue'
import VersionManagePanel from '@/components/manage/modules/VersionManagePanel.vue'
import AnnouncementManagePanel from '@/components/manage/modules/AnnouncementManagePanel.vue'
import FeedbackManagePanel from '@/components/manage/modules/FeedbackManagePanel.vue'
import GameUserManagePanel from '@/components/manage/modules/GameUserManagePanel.vue'
import NodeManagePanel from '@/components/manage/modules/NodeManagePanel.vue'
import OperationPolicyPanel from '@/components/manage/modules/OperationPolicyPanel.vue'
import ProxyManagePanel from '@/components/manage/modules/ProxyManagePanel.vue'
import TimeGrantPanel from '@/components/manage/modules/TimeGrantPanel.vue'
import UsageCompensationPanel from '@/components/manage/modules/UsageCompensationPanel.vue'
import { useUserStore } from '@/stores/user'
import '@/assets/manage-console.css'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const { userInfo: systemUser } = storeToRefs(userStore)

const systemUserType = computed(() => Number(systemUser.value?.userType))
const canViewUserManage = computed(() => systemUserType.value === 1 || systemUserType.value === 2)

const moduleDefinitions = [
  {
    key: 'announcement',
    label: '公告发布',
    description: '发布公告并控制目标游戏与页面刷新',
    icon: 'volume-o',
    component: markRaw(AnnouncementManagePanel),
    permission: [2],
    refreshable: true,
  },
  {
    key: 'node',
    label: '节点管理',
    description: '节点状态、负载、配置与测试分流',
    icon: 'cluster-o',
    component: markRaw(NodeManagePanel),
    permission: [2],
    refreshable: true,
  },
  {
    key: 'version',
    label: '版本管理',
    description: 'Center、Worker 与前端版本发布',
    icon: 'upgrade',
    component: markRaw(VersionManagePanel),
    permission: [2],
    refreshable: true,
  },
  {
    key: 'config',
    label: '配置管理',
    description: '全局配置版本与 JSON 内容',
    icon: 'setting-o',
    component: markRaw(ConfigManagePanel),
    permission: [1, 2],
    refreshable: true,
  },
  {
    key: 'operationPolicy',
    label: '运营策略',
    description: '免费运行与首次开卡奖励规则',
    icon: 'gift-card-o',
    component: markRaw(OperationPolicyPanel),
    permission: [2],
    refreshable: true,
  },
  {
    key: 'chainShop',
    label: '链动小铺',
    description: '销售卡密库存、自动补货与收益数据',
    icon: 'shop-o',
    component: markRaw(ChainShopManagePanel),
    permission: [1, 2],
    refreshable: true,
  },
  {
    key: 'code',
    label: '兑换码生成',
    description: '卡密与兑换码生成工具',
    icon: 'coupon-o',
    component: markRaw(CardCodeManagePanel),
    permission: [1, 2],
    refreshable: true,
  },
  {
    key: 'grant',
    label: '时长发放',
    description: '补偿、赠送与系统时长发放',
    icon: 'clock-o',
    component: markRaw(TimeGrantPanel),
    permission: [2],
    refreshable: false,
  },
  {
    key: 'usageCompensation',
    label: '消耗补偿',
    description: '按计费消耗、游戏、节点和比例补偿订阅时长',
    icon: 'clock-o',
    component: markRaw(UsageCompensationPanel),
    permission: [2],
    refreshable: false,
  },
  {
    key: 'proxy',
    label: '代理 IP 管理',
    description: '代理池 Token 与 IP 列表',
    icon: 'exchange',
    component: markRaw(ProxyManagePanel),
    permission: [2],
    refreshable: true,
  },
  {
    key: 'feedback',
    label: '反馈管理',
    description: '用户反馈、处理状态与禁用功能',
    icon: 'comment-o',
    component: markRaw(FeedbackManagePanel),
    permission: [2],
    refreshable: true,
  },
  {
    key: 'gameUser',
    label: '账号管理',
    description: '系统账号、游戏账号归属与排查',
    icon: 'search',
    component: markRaw(GameUserManagePanel),
    permission: [1, 2],
    refreshable: true,
  },
]

const availableModules = computed(() =>
  moduleDefinitions.filter((item) => item.permission.includes(systemUserType.value)),
)

const defaultModuleKey = computed(() => availableModules.value[0]?.key || '')
const activeTab = ref(String(route.query.tab || defaultModuleKey.value || ''))
const activeModuleRef = ref(null)

const currentModule = computed(
  () => availableModules.value.find((module) => module.key === activeTab.value) || null,
)

const syncActiveTab = async (targetKey) => {
  const fallback = defaultModuleKey.value
  const aliases = { center: 'version', testNode: 'node' }
  const normalizedKey = aliases[targetKey] || targetKey
  const nextKey = availableModules.value.some((module) => module.key === normalizedKey)
    ? normalizedKey
    : fallback

  activeTab.value = nextKey
  if (route.query.tab !== nextKey) {
    await router.replace({ query: { ...route.query, tab: nextKey || undefined } })
  }
}

const switchTab = async (key) => {
  await syncActiveTab(key)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const refreshCurrentModule = () => {
  activeModuleRef.value?.refresh?.()
}

const goHome = () => {
  router.push({ name: 'home' })
}

watch(
  [systemUserType, availableModules],
  async () => {
    if (!canViewUserManage.value) {
      showNotify({ type: 'warning', message: '当前账号没有后台权限' })
      router.replace({ name: 'home' })
      return
    }
    await syncActiveTab(String(route.query.tab || activeTab.value || defaultModuleKey.value))
  },
  { immediate: true },
)

watch(
  () => route.query.tab,
  (tab) => {
    if (tab && tab !== activeTab.value) {
      syncActiveTab(String(tab))
    }
  },
)

watch(activeTab, () => {
  nextTick(() => {
    document.querySelector('.manage-content')?.focus?.()
  })
})
</script>

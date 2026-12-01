<template>
  <section class="manage-module version-manage">
    <ManageModuleHeader title="版本管理" description="集中管理 Center、Worker 与前端版本发布。" />
    <CenterManagePanel ref="centerRef" />
    <WorkerArtifactPanel ref="workerRef" :nodes="nodes" :games="games" />
    <FrontendArtifactPanel ref="frontendRef" :nodes="nodes" />
  </section>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { showNotify } from 'vant'
import request from '@/utils/request'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'
import CenterManagePanel from '@/components/manage/modules/CenterManagePanel.vue'
import WorkerArtifactPanel from '@/components/manage/modules/WorkerArtifactPanel.vue'
import FrontendArtifactPanel from '@/components/manage/modules/FrontendArtifactPanel.vue'
const games = [{ id: 1, name: '秘密花园' }, { id: 2, name: '深海花园' }, { id: 3, name: '我的花园世界' }, { id: 4, name: '奇幻果园' }]
const nodes = ref([])
const centerRef = ref(null); const workerRef = ref(null); const frontendRef = ref(null)
const loadNodes = async () => { try { const res = await request({ url: '/manage/status', method: 'GET' }); if (res.code === 200) nodes.value = Array.isArray(res.data) ? res.data : [] } catch (error) { showNotify({ type: 'danger', message: `节点列表加载失败：${error.message || error}` }) } }
const refresh = async () => { await loadNodes(); await Promise.all([centerRef.value?.refresh?.(), workerRef.value?.refresh?.(), frontendRef.value?.refresh?.()]) }
onMounted(loadNodes)
defineExpose({ refresh })
</script>
<style scoped>.version-manage{display:grid;gap:12px}.version-manage :deep(.artifact-panel),.version-manage :deep(.frontend-panel),.version-manage :deep(.center-manage){margin-bottom:0}</style>

<template>
  <div class="artifact-panel">
    <div class="artifact-head">
      <div>
        <strong>Worker JAR</strong>
        <p>版本号由数据库自动递增；按本次影响的游戏筛选节点。</p>
      </div>
      <button type="button" class="manage-btn manage-btn-primary" @click="openUpload">上传新版本</button>
    </div>

    <div v-if="visibleArtifacts.length" class="artifact-list">
      <div v-for="artifact in visibleArtifacts" :key="artifact.versionNo" class="artifact-row">
        <div>
          <strong>v{{ artifact.versionNo }}</strong>
          <span class="manage-badge" :class="artifact.status === 'READY' ? 'success' : 'danger'">{{ artifact.status }}</span>
          <span class="artifact-games">{{ gameScopeLabel(artifact) }}</span>
        </div>
        <div class="artifact-meta">{{ formatSize(artifact.sizeBytes) }} · {{ artifact.remark || '无备注' }}</div>
        <button type="button" class="manage-btn manage-btn-ghost" :disabled="artifact.status !== 'READY'" @click="openDeploy(artifact)">部署</button>
      </div>
    </div>
    <div v-else class="artifact-empty">还没有上传 Worker 程序版本。</div>

    <ModernSheet v-model="showSheet" :title="mode === 'upload' ? '上传 Worker JAR' : `部署 v${selectedArtifact?.versionNo}`">
      <form class="artifact-form" data-sheet-scroll @submit.prevent="submit">
        <label v-if="mode === 'upload'">JAR 文件<input ref="fileInput" type="file" accept=".jar,application/java-archive" required /></label>

        <fieldset>
          <legend>本次影响的游戏</legend>
          <label v-for="game in games" :key="game.id" class="check-row">
            <input v-model="affectedGameIds" type="checkbox" :value="game.id" :disabled="mode === 'deploy'" />{{ game.name }}
          </label>
          <small>不选表示公共/核心更新，会匹配全部受 Agent 管理的节点。</small>
        </fieldset>

        <label v-if="mode === 'upload'">备注<textarea v-model.trim="remark" rows="3" maxlength="1024" placeholder="本次修改内容" /></label>

        <fieldset>
          <legend>目标节点（{{ matchingNodes.length }}）</legend>
          <div class="target-tools"><button type="button" class="manage-btn manage-btn-ghost" @click="selectAllTargets">全选匹配节点</button></div>
          <label v-for="node in matchingNodes" :key="node.nodeId" class="check-row">
            <input v-model="targetNodeIds" type="checkbox" :value="node.nodeId" />
            {{ node.displayName || node.nodeId }}
            <span>{{ node.lifecycleState }} / {{ node.artifactApplyStatus || 'NOT_CONFIGURED' }}</span>
          </label>
          <small v-if="!matchingNodes.length">没有匹配且由 Agent 管理的节点。</small>
        </fieldset>

        <div class="artifact-actions">
          <button type="submit" class="manage-btn manage-btn-primary" :disabled="submitting || !targetNodeIds.length">
            {{ submitting ? '处理中…' : mode === 'upload' ? '上传并部署' : '部署此版本' }}
          </button>
        </div>
      </form>
    </ModernSheet>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import axios from 'axios'
import { sha256 } from 'js-sha256'
import { showNotify } from 'vant'
import request from '@/utils/request'
import ModernSheet from '@/components/ModernSheet.vue'

const props = defineProps({
  nodes: { type: Array, default: () => [] },
  games: { type: Array, default: () => [] },
})
const emit = defineEmits(['published'])

const artifacts = ref([])
const visibleArtifacts = computed(() => [...artifacts.value]
  .sort((left, right) => Number(right.versionNo) - Number(left.versionNo))
  .slice(0, 3))
const showSheet = ref(false)
const mode = ref('upload')
const selectedArtifact = ref(null)
const affectedGameIds = ref([])
const targetNodeIds = ref([])
const remark = ref('')
const fileInput = ref(null)
const submitting = ref(false)
const MAX_ARTIFACT_SIZE = 160 * 1024 * 1024
const ARTIFACT_UPLOAD_TIMEOUT = 60 * 60 * 1000
const uploadProgress = ref(0)
const HASH_CHUNK_SIZE = 4 * 1024 * 1024

const parseGames = (artifact) => {
  try { return JSON.parse(artifact.affectedGameIds || '[]') } catch { return [] }
}
const nodeGames = (node) => {
  try { return JSON.parse(node.desiredConfigJson || '{}').supportedGameIds || [] } catch { return [] }
}
const matchingNodes = computed(() => props.nodes.filter((node) => {
  if (!node.workerManaged || ['RETIRED', 'UNCONFIGURED'].includes(node.lifecycleState)) return false
  if (!affectedGameIds.value.length) return true
  const supported = nodeGames(node)
  return affectedGameIds.value.some((id) => supported.includes(id))
}))

watch(matchingNodes, (nodes) => {
  const allowed = new Set(nodes.map((node) => node.nodeId))
  targetNodeIds.value = targetNodeIds.value.filter((nodeId) => allowed.has(nodeId))
})

const loadArtifacts = async () => {
  const res = await request({ url: '/manage/worker-artifact/list', method: 'GET' })
  if (res.code === 200) artifacts.value = Array.isArray(res.data) ? res.data : []
}
const selectAllTargets = () => { targetNodeIds.value = matchingNodes.value.map((node) => node.nodeId) }
const selectOutdatedTargets = (versionNo) => {
  const targetVersion = Number(versionNo)
  targetNodeIds.value = matchingNodes.value
    .filter((node) => Number(node.appliedArtifactVersion || 0) !== targetVersion)
    .map((node) => node.nodeId)
}
const resetSheet = () => {
  affectedGameIds.value = []
  targetNodeIds.value = []
  remark.value = ''
  selectedArtifact.value = null
}
const openUpload = () => {
  resetSheet()
  mode.value = 'upload'
  selectAllTargets()
  showSheet.value = true
}
const openDeploy = (artifact) => {
  resetSheet()
  mode.value = 'deploy'
  selectedArtifact.value = artifact
  affectedGameIds.value = parseGames(artifact)
  selectOutdatedTargets(artifact.versionNo)
  showSheet.value = true
}
const legacyUpload = async () => {
  const file = fileInput.value?.files?.[0]
  if (!file) throw new Error('请选择 JAR 文件')
  if (file.size > MAX_ARTIFACT_SIZE) throw new Error('Worker JAR 不能超过 160MB')
  const data = new FormData()
  data.append('file', file)
  affectedGameIds.value.forEach((id) => data.append('affectedGameIds', String(id)))
  if (remark.value) data.append('remark', remark.value)
  const res = await request({
    url: '/manage/worker-artifact/upload', method: 'POST', data,
    timeout: ARTIFACT_UPLOAD_TIMEOUT,
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  if (res.code !== 200) throw new Error(res.remark || 'JAR 上传失败')
  return res.data
}
const calculateSha256 = async (file) => {
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    return [...new Uint8Array(digest)]
      .map((value) => value.toString(16).padStart(2, '0')).join('')
  }

  const hasher = sha256.create()
  for (let start = 0; start < file.size; start += HASH_CHUNK_SIZE) {
    const chunk = await file.slice(start, start + HASH_CHUNK_SIZE).arrayBuffer()
    hasher.update(new Uint8Array(chunk))
  }
  return hasher.hex()
}
const upload = async () => {
  const file = fileInput.value?.files?.[0]
  if (!file) throw new Error('请选择 JAR 文件')
  if (file.size > MAX_ARTIFACT_SIZE) throw new Error('Worker JAR 不能超过 160MB')
  uploadProgress.value = 0
  const params = new URLSearchParams({ sizeBytes: String(file.size) })
  affectedGameIds.value.forEach((id) => params.append('affectedGameIds', String(id)))
  if (remark.value) params.set('remark', remark.value)
  const init = await request({ url: `/manage/worker-artifact/upload/init?${params.toString()}`, method: 'POST' })
  if (init.code !== 200) throw new Error(init.remark || 'JAR 上传初始化失败')
  const version = init.data.versionNo
  try {
    const sha256 = await calculateSha256(file)
  const threshold = Number(init.data.multipartThreshold || 8 * 1024 * 1024)
  if (file.size < threshold) {
    if (!init.data.uploadUrl) throw new Error('上传地址不可用')
    let uploaded = false
    for (let attempt = 1; attempt <= 3 && !uploaded; attempt += 1) {
      try {
        await axios.put(init.data.uploadUrl, file, { timeout: ARTIFACT_UPLOAD_TIMEOUT, headers: { 'Content-Type': 'application/java-archive' }, onUploadProgress: (event) => { if (event.total) uploadProgress.value = Math.round(event.loaded * 100 / event.total) } })
        uploaded = true
      } catch (error) {
        if (attempt === 3) throw error
        await new Promise((resolve) => window.setTimeout(resolve, attempt * 1000))
      }
    }
    const complete = await request({ url: `/manage/worker-artifact/${version}/upload/complete`, method: 'POST', params: { sha256, sizeBytes: file.size } })
    if (complete.code !== 200) throw new Error(complete.remark || 'JAR 上传校验失败')
    return complete.data
  }
  const partSize = Number(init.data.partSize || 8 * 1024 * 1024)
  const count = Math.ceil(file.size / partSize)
  const parts = []
  for (let partNumber = 1; partNumber <= count; partNumber += 1) {
    const chunk = file.slice((partNumber - 1) * partSize, Math.min(partNumber * partSize, file.size))
    let etag = ''
    for (let attempt = 1; attempt <= 3 && !etag; attempt += 1) {
      try {
        const ticket = await request({ url: `/manage/worker-artifact/${init.data.versionNo}/upload/part-url`, method: 'POST', params: { partNumber } })
        const response = await axios.put(ticket.data, chunk, { timeout: ARTIFACT_UPLOAD_TIMEOUT, headers: { 'Content-Type': 'application/java-archive' } })
        etag = response.headers.etag || response.headers.ETag || ''
      } catch (error) {
        if (attempt === 3) throw error
        await new Promise((resolve) => window.setTimeout(resolve, attempt * 1000))
      }
    }
    if (!etag) throw new Error(`Worker 分片 ${partNumber} 上传失败`)
    parts.push({ partNumber, etag: etag.replaceAll('"', '') })
    uploadProgress.value = Math.round(partNumber * 100 / count)
  }
    const complete = await request({ url: `/manage/worker-artifact/${init.data.versionNo}/upload/multipart-complete`, method: 'POST', data: { sha256, sizeBytes: file.size, parts } })
    if (complete.code !== 200) throw new Error(complete.remark || 'JAR 上传校验失败')
    return complete.data
  } catch (error) {
    await request({ url: `/manage/worker-artifact/${version}/upload/fail`, method: 'POST', data: { stage: 'upload', message: error.message } }).catch(() => {})
    throw error
  }
}
const publish = async (artifact) => {
  const res = await request({
    url: `/manage/worker-artifact/${artifact.versionNo}/publish`, method: 'POST',
    data: { nodeIds: [...targetNodeIds.value] },
  })
  if (res.code !== 200) throw new Error(res.remark || '版本部署失败')
  return res.data
}
const submit = async () => {
  if (!targetNodeIds.value.length) return
  submitting.value = true
  try {
    const artifact = mode.value === 'upload' ? await upload() : selectedArtifact.value
    const result = await publish(artifact)
    showSheet.value = false
    await loadArtifacts()
    emit('published')
    const targetNodeIds = Array.isArray(result?.targetNodeIds) ? result.targetNodeIds : []
    showNotify({
      type: 'success',
      message: `v${result?.versionNo ?? artifact.versionNo} 已进入 ${targetNodeIds.length} 个节点的更新队列`,
    })
  } catch (error) {
    await loadArtifacts().catch(() => {})
    showNotify({ type: 'danger', message: error.message || 'Worker JAR 操作失败' })
  } finally { submitting.value = false }
}

const gameScopeLabel = (artifact) => {
  const ids = parseGames(artifact)
  if (!ids.length) return '公共/核心更新'
  return ids.map((id) => props.games.find((game) => game.id === id)?.name || `游戏 ${id}`).join('、')
}
const formatSize = (bytes) => {
  if (!bytes) return '0 B'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

onMounted(() => loadArtifacts().catch((error) => showNotify({ type: 'danger', message: error.message || '版本列表加载失败' })))
defineExpose({ refresh: loadArtifacts })
</script>

<style scoped>
.artifact-panel { margin-bottom:10px; padding:12px; border:1px solid var(--manage-border); border-radius:8px; background:#fff; }
.artifact-head { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.artifact-head p { margin:4px 0 0; color:var(--manage-muted); font-size:12px; }
.artifact-list { display:grid; gap:7px; margin-top:10px; }
.artifact-row { display:grid; grid-template-columns:minmax(0,1fr) minmax(160px,auto) auto; align-items:center; gap:10px; padding:8px; border-radius:7px; background:#f7faff; font-size:12px; }
.artifact-row strong { margin-right:7px; font-size:14px; }
.artifact-games,.artifact-meta { color:var(--manage-muted); }
.artifact-empty { margin-top:10px; color:var(--manage-muted); font-size:12px; }
.artifact-form { max-height:70vh; overflow:auto; padding:4px 16px 20px; }
.artifact-form > label { display:grid; gap:5px; margin-top:12px; font-size:13px; }
.artifact-form input[type='file'],.artifact-form textarea { box-sizing:border-box; width:100%; padding:8px; border:1px solid var(--manage-border); border-radius:7px; font:inherit; }
.artifact-form fieldset { margin:12px 0 0; padding:8px 10px; border:1px solid var(--manage-border); border-radius:7px; }
.artifact-form legend { padding:0 4px; font-size:13px; }
.check-row { display:flex; align-items:center; gap:7px; min-height:30px; font-size:13px; }
.check-row span { margin-left:auto; color:var(--manage-muted); font-size:11px; }
.artifact-form small { display:block; margin-top:5px; color:var(--manage-muted); }
.target-tools { display:flex; justify-content:flex-end; margin-bottom:4px; }
.artifact-actions {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  margin: 16px -16px -20px;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--manage-border);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 -8px 20px rgba(15, 23, 42, 0.06);
  backdrop-filter: blur(14px);
}
.artifact-actions .manage-btn { min-width: 120px; }
@media (max-width:768px) { .artifact-row { grid-template-columns:1fr auto; } .artifact-meta { grid-column:1 / -1; grid-row:2; } }
</style>

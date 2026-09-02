<template>
  <section class="manage-module center-manage">
    <ManageModuleHeader
      title="Center 管理"
      description="由指定 Agent 在 Center 进程之外执行重启、版本切换、健康检查与失败回滚。"
    />

    <div class="center-status-band" :class="statusTone">
      <div>
        <span>当前状态</span>
        <strong>{{ statusLabel }}</strong>
      </div>
      <div>
        <span>已应用版本</span>
        <strong>{{ deployment?.appliedArtifactVersion ? `v${deployment.appliedArtifactVersion}` : '未记录' }}</strong>
      </div>
      <div>
        <span>目标版本</span>
        <strong>{{ deployment?.desiredArtifactVersion ? `v${deployment.desiredArtifactVersion}` : '当前版本' }}</strong>
      </div>
      <div>
        <span>管理 Agent</span>
        <strong>{{ deployment?.managerNodeId || selectedNodeId || '未配置' }}</strong>
      </div>
    </div>

    <p v-if="deployment?.lastError" class="center-error">{{ deployment.lastError }}</p>

    <div class="center-toolbar">
      <label>
        执行 Agent
        <select v-model="selectedNodeId" class="manage-select" :disabled="busy">
          <option value="">请选择可用 Agent</option>
          <option v-for="nodeId in capableNodeIds" :key="nodeId" :value="nodeId">{{ nodeId }}</option>
        </select>
      </label>
      <div class="center-actions">
        <button type="button" class="manage-btn manage-btn-ghost" :disabled="loading" @click="loadStatus">刷新</button>
        <button type="button" class="manage-btn manage-btn-danger" :disabled="!selectedNodeId || busy" @click="restartCenter">
          重启 Center
        </button>
        <!-- Artifact upload is independent from an in-flight Center operation.
             A disconnected manager Agent must not prevent staging the next JAR. -->
        <button type="button" class="manage-btn manage-btn-primary" :disabled="uploading" @click="showUpload = true">
          上传新版本
        </button>
      </div>
    </div>

    <div v-if="visibleArtifacts.length" class="center-artifact-list">
      <div v-for="artifact in visibleArtifacts" :key="artifact.versionNo" class="center-artifact-row">
        <div>
          <strong>v{{ artifact.versionNo }}</strong>
          <span class="manage-badge" :class="artifact.status === 'READY' ? 'success' : 'danger'">{{ artifact.status }}</span>
        </div>
        <span>{{ formatSize(artifact.sizeBytes) }}</span>
        <span>{{ artifact.remark || '无备注' }}</span>
        <button
          type="button"
          class="manage-btn manage-btn-ghost"
          :disabled="artifact.status !== 'READY' || !selectedNodeId || busy"
          @click="applyArtifact(artifact)"
        >部署</button>
        <button
          v-if="artifact.status === 'UPLOADING'"
          type="button"
          class="manage-btn manage-btn-ghost"
          :disabled="busy"
          @click="reconcileUpload(artifact)"
        >重新校验</button>
      </div>
    </div>
    <ManageEmptyState v-else title="暂无 Center 版本" description="上传 JAR 后可选择版本部署。" />

    <ModernSheet v-model="showUpload" title="上传 Center JAR">
      <form class="center-upload-form" data-sheet-scroll @submit.prevent="uploadArtifactDirect">
        <label>JAR 文件<input ref="fileInput" type="file" accept=".jar,application/java-archive" required /></label>
        <label>备注<textarea v-model.trim="remark" rows="3" maxlength="1024" placeholder="本次修改内容" /></label>
        <div v-if="uploading" class="upload-progress" aria-live="polite">
          <div class="upload-progress-track"><span :style="{ width: `${uploadingProgress}%` }" /></div>
          <span>上传中 {{ uploadingProgress }}%</span>
        </div>
        <div class="center-sheet-actions">
          <button type="submit" class="manage-btn manage-btn-primary" :disabled="uploading">
            {{ uploading ? '上传中...' : '上传' }}
          </button>
        </div>
      </form>
    </ModernSheet>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import axios from 'axios'
import { sha256 } from 'js-sha256'
import { showConfirmDialog, showNotify } from 'vant'
import ManageEmptyState from '@/components/manage/ManageEmptyState.vue'
import ManageModuleHeader from '@/components/manage/ManageModuleHeader.vue'
import ModernSheet from '@/components/ModernSheet.vue'
import request from '@/utils/request'

const deployment = ref(null)
const artifacts = ref([])
const visibleArtifacts = computed(() => [...artifacts.value]
  .sort((left, right) => Number(right.versionNo) - Number(left.versionNo))
  .slice(0, 3))
const capableNodeIds = ref([])
const selectedNodeId = ref('')
const loading = ref(false)
const waitingForCenter = ref(false)
const showUpload = ref(false)
const uploading = ref(false)
const uploadingProgress = ref(0)
const fileInput = ref(null)
const remark = ref('')
const MAX_ARTIFACT_SIZE = 160 * 1024 * 1024
const ARTIFACT_UPLOAD_TIMEOUT = 60 * 60 * 1000
const ARTIFACT_UPLOAD_ATTEMPTS = 3
const MULTIPART_PART_SIZE = 8 * 1024 * 1024
const HASH_CHUNK_SIZE = 4 * 1024 * 1024
let pollGeneration = 0

const busy = computed(() => waitingForCenter.value
  || ['PENDING', 'DISPATCHED'].includes(deployment.value?.operationStatus))
const statusTone = computed(() => {
  if (['FAILED', 'ROLLED_BACK'].includes(deployment.value?.operationStatus)) return 'danger'
  if (busy.value) return 'warning'
  return capableNodeIds.value.length ? 'success' : 'muted'
})
const statusLabel = computed(() => {
  const status = deployment.value?.operationStatus
  if (waitingForCenter.value) return '正在等待服务恢复'
  return {
    PENDING: '等待 Agent 接收', DISPATCHED: '正在执行', SUCCEEDED: '运行正常',
    FAILED: '操作失败', ROLLED_BACK: '已回滚', IDLE: '运行正常',
  }[status] || (capableNodeIds.value.length ? '可管理' : '当前不可管理')
})

const applyView = (data) => {
  deployment.value = data?.deployment || null
  artifacts.value = Array.isArray(data?.artifacts) ? data.artifacts : []
  capableNodeIds.value = Array.isArray(data?.capableNodeIds) ? data.capableNodeIds : []
  if (!capableNodeIds.value.includes(selectedNodeId.value)) {
    selectedNodeId.value = capableNodeIds.value.includes(deployment.value?.managerNodeId)
      ? deployment.value.managerNodeId : (capableNodeIds.value[0] || '')
  }
}

const loadStatus = async (notify = true) => {
  loading.value = true
  try {
    const res = await request({ url: '/manage/center/status', method: 'GET', timeout: 10000 })
    if (res.code !== 200) throw new Error(res.remark || 'Center 状态加载失败')
    applyView(res.data)
    return true
  } catch (error) {
    if (notify) showNotify({ type: 'danger', message: error.message || 'Center 状态加载失败' })
    return false
  } finally {
    loading.value = false
  }
}

const waitForRecovery = async (previousOperationId, expectedOperationId = '') => {
  const generation = ++pollGeneration
  waitingForCenter.value = true
  for (let attempt = 0; attempt < 90 && generation === pollGeneration; attempt += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, 2000))
    if (!await loadStatus(false)) continue
    const current = deployment.value
    const operationMatches = expectedOperationId
      ? current?.operationId === expectedOperationId
      : current?.operationId && current.operationId !== previousOperationId
    if (operationMatches && ['SUCCEEDED', 'FAILED', 'ROLLED_BACK'].includes(current?.operationStatus)) {
      waitingForCenter.value = false
      showNotify({
        type: current.operationStatus === 'SUCCEEDED' ? 'success' : 'danger',
        message: current.operationStatus === 'SUCCEEDED'
          ? 'Center 已恢复并完成操作'
          : current.operationStatus === 'ROLLED_BACK' ? '新版本启动失败，已恢复上一版本' : 'Center 操作失败',
      })
      return
    }
  }
  if (generation === pollGeneration) {
    waitingForCenter.value = false
    showNotify({ type: 'warning', message: '仍未确认 Center 恢复，请检查 Agent 与容器日志' })
  }
}

const execute = async (url, confirmMessage) => {
  try {
    await showConfirmDialog({ title: '确认操作', message: confirmMessage })
  } catch {
    return
  }
  const previousOperationId = deployment.value?.operationId || ''
  let operationId = ''
  try {
    const res = await request({
      url, method: 'POST', data: { managerNodeId: selectedNodeId.value }, timeout: 15000,
    })
    if (res.code !== 200) {
      showNotify({ type: 'danger', message: res.remark || '操作提交失败' })
      return
    }
    operationId = res.data?.operationId || ''
    deployment.value = res.data
    showNotify({ type: 'success', message: '操作已由 Agent 接收，正在等待 Center 恢复' })
  } catch (error) {
    if (error?.response) {
      showNotify({ type: 'danger', message: error.message || '操作提交失败' })
      return
    }
    showNotify({ type: 'warning', message: '连接可能因 Center 重启中断，正在确认执行结果' })
  }
  waitForRecovery(previousOperationId, operationId)
}

const restartCenter = () => execute('/manage/center/restart', 'Center 会短暂不可用，确认立即重启？')
const applyArtifact = (artifact) => execute(
  `/manage/center/artifact/${artifact.versionNo}/apply`,
  `将 Center 更新到 v${artifact.versionNo}。启动失败时 Agent 会自动回滚，确认继续？`,
)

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

const uploadArtifactDirect = async () => {
  const file = fileInput.value?.files?.[0]
  if (!file || file.size > MAX_ARTIFACT_SIZE) return
  uploading.value = true
  let uploadVersion = 0
  let uploadStage = 'init'
  let failedPart = null
  try {
    const sha256 = await calculateSha256(file)
    const params = new URLSearchParams({ sizeBytes: String(file.size), sha256 })
    if (remark.value) params.set('remark', remark.value)
    const init = await request({ url: `/manage/center/artifact/upload/init?${params.toString()}`, method: 'POST' })
    if (init.code !== 200) throw new Error(init.remark || 'Center artifact upload initialization failed')
    uploadVersion = Number(init.data?.versionNo || 0)
    let uploaded = false
    const multipartThreshold = Number(init.data?.multipartThreshold || MULTIPART_PART_SIZE)
    if (file.size >= multipartThreshold) {
      const parts = []
      const count = Math.ceil(file.size / MULTIPART_PART_SIZE)
      for (let partNumber = 1; partNumber <= count; partNumber += 1) {
        uploadStage = 'part-url'
        failedPart = partNumber
        const chunk = file.slice((partNumber - 1) * MULTIPART_PART_SIZE, Math.min(partNumber * MULTIPART_PART_SIZE, file.size))
        let etag = ''
        for (let attempt = 1; attempt <= ARTIFACT_UPLOAD_ATTEMPTS && !etag; attempt += 1) {
          try {
            const ticket = await request({ url: `/manage/center/artifact/${init.data.versionNo}/upload/part-url`, method: 'POST', params: { partNumber } })
            uploadStage = 'part-put'
            const response = await axios.put(ticket.data, chunk, { timeout: ARTIFACT_UPLOAD_TIMEOUT, headers: { 'Content-Type': 'application/java-archive' } })
            etag = response.headers.etag || response.headers.ETag || ''
          } catch (error) {
            if (attempt === ARTIFACT_UPLOAD_ATTEMPTS) throw error
            await new Promise((resolve) => window.setTimeout(resolve, attempt * 1000))
          }
        }
        if (!etag) throw new Error(`Center 分片 ${partNumber} 上传失败`)
        parts.push({ partNumber, etag: etag.replaceAll('"', '') })
        uploadingProgress.value = Math.round(partNumber * 100 / count)
      }
      const completeMultipart = await request({ url: `/manage/center/artifact/${init.data.versionNo}/upload/multipart-complete`, method: 'POST', data: { sha256, sizeBytes: file.size, parts } })
      if (completeMultipart.code !== 200) throw new Error(completeMultipart.remark || 'Center multipart upload verification failed')
      showUpload.value = false
      remark.value = ''
      await loadStatus(false)
      showNotify({ type: 'success', message: `Center v${completeMultipart.data.versionNo} uploaded` })
      return
    }
    for (let attempt = 1; attempt <= ARTIFACT_UPLOAD_ATTEMPTS && !uploaded; attempt += 1) {
      try {
        uploadStage = 'single-put'
        await axios.put(init.data.uploadUrl, file, {
          timeout: ARTIFACT_UPLOAD_TIMEOUT,
          headers: { 'Content-Type': 'application/java-archive' },
          onUploadProgress: (event) => { if (event.total) uploadingProgress.value = Math.round(event.loaded * 100 / event.total) },
        })
        uploaded = true
      } catch (error) {
        if (attempt === ARTIFACT_UPLOAD_ATTEMPTS) throw error
        await new Promise((resolve) => window.setTimeout(resolve, attempt * 1500))
      }
    }
    const complete = await request({ url: `/manage/center/artifact/${init.data.versionNo}/upload/complete`, method: 'POST', params: { sha256, sizeBytes: file.size } })
    if (complete.code !== 200) throw new Error(complete.remark || 'Center artifact upload verification failed')
    showUpload.value = false
    remark.value = ''
    await loadStatus(false)
    showNotify({ type: 'success', message: `Center v${complete.data.versionNo} uploaded` })
  } catch (error) {
    const status = error?.response?.status || error?.request?.status || ''
    const detail = error?.response?.data?.message || error?.response?.data?.remark || error?.message || 'unknown error'
    if (uploadVersion) {
      await request({
        url: `/manage/center/artifact/${uploadVersion}/upload/fail`, method: 'POST',
        data: { stage: uploadStage, partNumber: failedPart, httpStatus: status || null, message: String(detail).slice(0, 800) },
      }).catch(() => {})
    }
    showNotify({ type: 'danger', message: `Center 上传失败（${uploadStage}${failedPart ? ` #${failedPart}` : ''}${status ? ` HTTP ${status}` : ''}）：${detail}` })
  } finally {
    uploading.value = false
  }
}

const reconcileUpload = async (artifact) => {
  try {
    const res = await request({
      url: `/manage/center/artifact/${artifact.versionNo}/upload/reconcile`, method: 'POST',
    })
    if (res.code !== 200) throw new Error(res.remark || '重新校验失败')
    await loadStatus(false)
    showNotify({ type: 'success', message: `Center v${artifact.versionNo} 已恢复为可部署` })
  } catch (error) {
    showNotify({ type: 'danger', message: error.message || '重新校验失败，请重新上传' })
  }
}

const formatSize = (bytes) => {
  if (!bytes) return '0 B'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

onMounted(async () => {
  await loadStatus()
  if (['PENDING', 'DISPATCHED'].includes(deployment.value?.operationStatus)) {
    waitForRecovery(deployment.value.operationId, deployment.value.operationId)
  }
})
onBeforeUnmount(() => { pollGeneration += 1 })
defineExpose({ refresh: loadStatus })
</script>

<style scoped>
.center-manage { display:grid; gap:12px; }
.center-status-band { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:1px; overflow:hidden; border:1px solid var(--manage-border); border-radius:8px; background:var(--manage-border); }
.center-status-band > div { min-width:0; padding:12px; background:#fff; }
.center-status-band span { display:block; color:var(--manage-muted); font-size:11px; }
.center-status-band strong { display:block; margin-top:5px; overflow:hidden; color:#27364d; font-size:14px; text-overflow:ellipsis; white-space:nowrap; }
.center-status-band.success { border-color:#b8dfc8; }
.center-status-band.warning { border-color:#ebcf91; }
.center-status-band.danger { border-color:#efb4b0; }
.center-error { margin:0; padding:9px 11px; border-radius:7px; background:#fff1f0; color:#b42318; font-size:12px; overflow-wrap:anywhere; }
.center-toolbar { display:flex; align-items:end; justify-content:space-between; gap:12px; }
.center-toolbar label { display:grid; flex:1; max-width:480px; gap:5px; color:var(--manage-muted); font-size:12px; }
.center-actions { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:7px; }
.manage-btn-danger { border-color:#d4483e; background:#d4483e; color:#fff; }
.center-artifact-list { display:grid; gap:1px; overflow:hidden; border:1px solid var(--manage-border); border-radius:8px; background:var(--manage-border); }
.center-artifact-row { display:grid; grid-template-columns:120px 100px minmax(0,1fr) auto; align-items:center; gap:10px; min-height:48px; padding:7px 10px; background:#fff; color:var(--manage-muted); font-size:12px; }
.center-artifact-row strong { margin-right:7px; color:var(--manage-text); font-size:14px; }
.center-upload-form { display:grid; gap:14px; padding:4px 16px 20px; }
.center-upload-form label { display:grid; gap:6px; font-size:13px; }
.center-upload-form input,.center-upload-form textarea { box-sizing:border-box; width:100%; padding:8px; border:1px solid var(--manage-border); border-radius:7px; font:inherit; }
.upload-progress { display:flex; align-items:center; gap:10px; color:var(--manage-muted); font-size:12px; }
.upload-progress-track { flex:1; height:5px; overflow:hidden; border-radius:3px; background:#e8ebf0; }
.upload-progress-track span { display:block; height:100%; background:#3478f6; transition:width .2s ease; }
.center-sheet-actions { display:flex; justify-content:flex-end; }
@media (max-width:768px) {
  .center-status-band { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .center-toolbar { align-items:stretch; flex-direction:column; }
  .center-toolbar label { max-width:none; }
  .center-actions { justify-content:stretch; }
  .center-actions .manage-btn { flex:1; }
  .center-artifact-row { grid-template-columns:80px 1fr auto; }
  .center-artifact-row > span:nth-child(3) { grid-column:1 / -1; grid-row:2; }
}
</style>

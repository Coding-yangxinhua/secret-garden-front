import axios from 'axios'

const attempts = 3
const defaultPartSize = 8 * 1024 * 1024
const defaultMultipartThreshold = 8 * 1024 * 1024

const describeError = (error) => ({
  httpStatus: error?.response?.status || error?.request?.status || null,
  message: String(error?.response?.data?.message || error?.response?.data?.remark || error?.message || 'network error').slice(0, 800),
})

export async function uploadArtifact({ file, init, partUrl, complete, completeDirect, fail, contentType, onProgress }) {
  const ticket = await init(file)
  const version = Number(ticket.versionNo)
  const threshold = Number(ticket.multipartThreshold || defaultMultipartThreshold)
  const partSize = Number(ticket.partSize || defaultPartSize)
  let failureReported = false
  try {
    if (file.size < threshold) {
      if (!ticket.uploadUrl) throw new Error('上传地址不可用')
      let lastError
      for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
          await axios.put(ticket.uploadUrl, file, { timeout: 15 * 60 * 1000, headers: { 'Content-Type': contentType },
            onUploadProgress: (event) => { if (event.total) onProgress?.(Math.round(event.loaded * 100 / event.total)) } })
          onProgress?.(100)
          return await (completeDirect || complete)(version, file, [])
        } catch (error) {
          lastError = error
          if (attempt < attempts) await new Promise((resolve) => window.setTimeout(resolve, attempt * 1000))
        }
      }
      const detail = describeError(lastError)
      await fail?.({ version, stage: 'direct-put', ...detail })
      failureReported = true
      throw new Error(`文件上传失败${detail.httpStatus ? `（HTTP ${detail.httpStatus}）` : ''}：${detail.message}`)
    }
    const count = Math.ceil(file.size / partSize)
    const parts = []
    for (let partNumber = 1; partNumber <= count; partNumber += 1) {
      const chunk = file.slice((partNumber - 1) * partSize, Math.min(partNumber * partSize, file.size))
      let etag = ''
      let lastError
      for (let attempt = 1; attempt <= attempts && !etag; attempt += 1) {
        try {
          const url = await partUrl(version, partNumber)
          const response = await axios.put(url, chunk, {
            timeout: 15 * 60 * 1000,
            headers: { 'Content-Type': contentType },
          })
          etag = response.headers.etag || response.headers.ETag || ''
        } catch (error) {
          lastError = error
          if (attempt < attempts) await new Promise((resolve) => window.setTimeout(resolve, attempt * 1000))
        }
      }
      if (!etag) {
        const detail = describeError(lastError)
        await fail?.({ version, stage: 'part-put', partNumber, ...detail })
        throw new Error(`分片 ${partNumber} 上传失败${detail.httpStatus ? `（HTTP ${detail.httpStatus}）` : ''}：${detail.message}`)
      }
      parts.push({ partNumber, etag: etag.replaceAll('"', '') })
      onProgress?.(Math.round(partNumber * 100 / count))
    }
    return await complete(version, file, parts)
  } catch (error) {
    if (!failureReported && !error?.message?.startsWith('分片 ')) {
      const detail = describeError(error)
      await fail?.({ version, stage: 'complete', ...detail })
    }
    throw error
  }
}

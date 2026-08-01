import {
  configDomainLabel,
  configDomainMetadata,
  configDomainModule,
  resolveMetadataValueMap,
} from './domainMetadata'

const isMissing = (value) => value === null || value === undefined || value === ''
const isEnabled = (value) => value === true || Number(value) === 1

const formatValue = (path, value, context) => {
  if (isMissing(value)) return '未设置'
  const metadata = configDomainMetadata(path)
  if (metadata.format) return metadata.format(value, context)
  if (metadata.type === 'switch') return isEnabled(value) ? '开启' : '关闭'
  const values = resolveMetadataValueMap(metadata, context)
  if (values && Object.prototype.hasOwnProperty.call(values, value)) return values[value]
  return metadata.unit ? `${value} ${metadata.unit}` : String(value)
}

export default {
  matches: (change) => Boolean(configDomainMetadata(change.path))
    && !Array.isArray(change.beforeValue)
    && !Array.isArray(change.afterValue),
  module: (change, context = {}) => configDomainModule(change.path, context),
  label: (change, context = {}) => configDomainLabel(change.path, context),
  summary: (change, context = {}) => (
    `${formatValue(change.path, change.beforeValue, context)}`
    + ` → ${formatValue(change.path, change.afterValue, context)}`
  ),
}


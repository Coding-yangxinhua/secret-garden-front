import { ref } from 'vue'

const DEFAULT_ENTRY = Object.freeze({
  path: '/',
  brandName: '莳花小助手',
  layoutId: null,
  themeId: 'garden',
  bindGameIds: null,
  hiddenMenuItems: [],
})

export const entryProfile = ref({ ...DEFAULT_ENTRY })

const normalizeEntryPath = (path) => {
  if (typeof path !== 'string' || !path.trim()) return '/'
  const segments = path.trim().split('/').filter(Boolean)
  return segments.length ? '/' + segments.join('/') : '/'
}

export const entryPathFor = (pagePath) => {
  const path = pagePath.startsWith('/') ? pagePath : '/' + pagePath
  return entryProfile.value.path === '/' ? path : entryProfile.value.path + (path === '/' ? '' : path)
}

export const initializeEntryContext = async () => {
  const configuredApiBase = import.meta.env.VITE_API_BASE_URL || '/sg/'
  const apiBase = configuredApiBase.endsWith('/')
    ? configuredApiBase.slice(0, -1)
    : configuredApiBase
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4000)

  try {
    const response = await fetch(
      apiBase + '/site/entry?path=' + encodeURIComponent(window.location.pathname),
      { signal: controller.signal },
    )
    const result = await response.json()
    if (response.ok && result?.code === 200 && result.data) {
      const profile = result.data
      entryProfile.value = {
        ...DEFAULT_ENTRY,
        ...profile,
        path: normalizeEntryPath(profile.path),
        brandName: profile.brandName?.trim() || DEFAULT_ENTRY.brandName,
        themeId: ['garden', 'amber'].includes(profile.themeId) ? profile.themeId : 'garden',
        bindGameIds: Array.isArray(profile.bindGameIds)
          ? [...new Set(profile.bindGameIds.map(Number).filter(Number.isInteger))]
          : null,
        hiddenMenuItems: Array.isArray(profile.hiddenMenuItems)
          ? profile.hiddenMenuItems.filter((item) => typeof item === 'string')
          : [],
      }
    }
  } catch {
    entryProfile.value = { ...DEFAULT_ENTRY }
  } finally {
    clearTimeout(timeout)
  }

  document.title = entryProfile.value.brandName
  // 放在根元素上，使 teleport 到 body 的弹层也能继承主题。
  document.documentElement.dataset.theme = entryProfile.value.themeId
  return entryProfile.value
}

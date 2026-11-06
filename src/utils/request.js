import axios from 'axios'
import { showNotify } from 'vant'

import router from '@/router'
import { useUserStore } from '@/stores/user'

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json;charset=UTF-8',
  },
})

const selectedGameUserIdFromStorage = () => {
  try {
    const user = JSON.parse(localStorage.getItem('userInfo') || 'null')
    const accountKey = user?.id || user?.userName
    const manageAccess = router.currentRoute.value.name === 'manageInspect'
      || router.currentRoute.value.query?.manageAccess === 'true'
    const storage = manageAccess ? sessionStorage : localStorage
    return storage.getItem(accountKey ? `currentUserId:${accountKey}` : 'currentUserId')
      || storage.getItem('currentUserId')
      || ''
  } catch {
    return ''
  }
}

let isHandlingAuthExpired = false

const isAuthExpiredCode = (code) => code === 401 || code === '401'

const getCurrentPath = () => {
  const { pathname, search, hash } = window.location
  return `${pathname}${search}${hash}`
}

const handleAuthExpired = async (message = '登录已过期，请重新登录', { silent = false } = {}) => {
  if (isHandlingAuthExpired) return
  isHandlingAuthExpired = true

  const userStore = useUserStore()
  const hadToken = userStore.isLogin
  if (hadToken) userStore.markSessionExpired()

  if (!silent) showNotify({ type: 'warning', message, duration: 2500 })

  if (router.currentRoute.value.name !== 'login') {
    await router.replace({
      name: 'login',
      query: { redirect: getCurrentPath() },
    })
  }

  setTimeout(() => {
    isHandlingAuthExpired = false
  }, 1000)
}

service.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    const token = userStore.getToken

    if (token) {
      config.headers.Authorization = token
    }

    const selectedGameUserId = userStore.selectedGameUserId || selectedGameUserIdFromStorage()
    if (selectedGameUserId && !config.headers['X-Game-User-Id']) {
      config.headers['X-Game-User-Id'] = String(selectedGameUserId)
    }
    if (router.currentRoute.value.name === 'manageInspect'
      || router.currentRoute.value.query?.manageAccess === 'true') {
      config.headers['X-Manage-Access'] = 'true'
    }

    return config
  },
  (error) => Promise.reject(error),
)

service.interceptors.response.use(
  (response) => {
    if (response.status === 204) {
      return { code: 204, data: null }
    }

    const refreshedToken = response.headers?.['x-refreshed-token']
    if (refreshedToken) useUserStore().updateToken(refreshedToken)

    const res = response.data

    if (isAuthExpiredCode(res?.code)) {
      handleAuthExpired(res?.remark || res?.message, { silent: !useUserStore().isLogin })
    }

    return res
  },
  (error) => {
    const status = error.response?.status
    const data = error.response?.data

    if (status === 401 || isAuthExpiredCode(data?.code)) {
      error.isAuthError = true
      const hadAuthorization = Boolean(error.config?.headers?.Authorization)
      handleAuthExpired(data?.remark || data?.message, { silent: !hadAuthorization })
    }

    return Promise.reject(error)
  },
)

export default service

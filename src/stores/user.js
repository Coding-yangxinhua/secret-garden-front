import { defineStore } from 'pinia'

const loadUserFromStorage = () => {
  const stored = localStorage.getItem('userInfo')
  return stored ? JSON.parse(stored) : null
}

const selectedGameUserStorageKey = (user) => {
  const accountKey = user?.id || user?.userName
  return accountKey ? `currentUserId:${accountKey}` : 'currentUserId'
}

const loadSelectedGameUserId = (user, manageAccess = false) => {
  const key = selectedGameUserStorageKey(user)
  const storage = manageAccess ? sessionStorage : localStorage
  return storage.getItem(key) || storage.getItem('currentUserId') || ''
}

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: loadUserFromStorage(),
    selectedGameUserId: '',
    sessionExpired: false,
  }),

  actions: {
    hydrate(manageAccess = false) {
      this.selectedGameUserId = loadSelectedGameUserId(this.userInfo, manageAccess)
    },
    setUserInfo(user) {
      this.userInfo = user
      this.selectedGameUserId = loadSelectedGameUserId(user)
      this.sessionExpired = false
      localStorage.setItem('userInfo', JSON.stringify(user))
    },

    updateUserInfo(partial) {
      if (!this.userInfo) return
      this.userInfo = { ...this.userInfo, ...partial }
      localStorage.setItem('userInfo', JSON.stringify(this.userInfo))
    },

    updateToken(token) {
      if (!this.userInfo || !token) return
      this.userInfo = { ...this.userInfo, token }
      localStorage.setItem('userInfo', JSON.stringify(this.userInfo))
    },

    clearUserInfo() {
      this.userInfo = null
      this.selectedGameUserId = ''
      localStorage.removeItem('userInfo')
    },

    setSelectedGameUserId(userId, manageAccess = false) {
      this.selectedGameUserId = userId == null || userId === '' ? '' : String(userId)
      const storage = manageAccess ? sessionStorage : localStorage
      const key = selectedGameUserStorageKey(this.userInfo)
      if (this.selectedGameUserId) storage.setItem(key, this.selectedGameUserId)
      else storage.removeItem(key)
      if (key !== 'currentUserId') storage.removeItem('currentUserId')
    },

    markSessionExpired() {
      this.sessionExpired = true
      this.clearUserInfo()
    },
  },

  getters: {
    getToken(state) {
      return state.userInfo?.token || ''
    },

    isLogin(state) {
      return !!state.userInfo?.token
    },
  },
})

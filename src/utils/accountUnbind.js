import request from '@/utils/request'

const requireSuccess = (response, fallback) => {
  if (response?.code !== 200) {
    throw new Error(response?.remark || response?.message || fallback)
  }
  return response.data
}

const disabledAutomationConfig = (source) => {
  const config = JSON.parse(JSON.stringify(source || {}))
  config.enable = 0
  config.login ||= {}
  config.login.relogin ||= {}
  config.login.scheduled ||= {}
  config.login.loop ||= {}
  config.login.relogin.status = 0
  config.login.scheduled.status = 0
  config.login.loop.status = 0
  return config
}

/** Disable every automatic start source, request STOP, then release ownership. */
export const unbindGameAccount = async (userId) => {
  if (userId == null) throw new Error('游戏账号不存在')
  const query = `userId=${encodeURIComponent(userId)}`
  const headers = { 'X-Game-User-Id': String(userId) }

  const bootstrap = requireSuccess(
    await request({ method: 'GET', url: '/config/get', headers }),
    '读取账号配置失败',
  )
  if (!bootstrap?.config) throw new Error('未找到账号配置，已取消解绑')

  requireSuccess(
    await request({
      method: 'POST',
      url: '/config/update',
      headers,
      data: {
        config: disabledAutomationConfig(bootstrap.config),
        userAlts: bootstrap.userAlts || [],
      },
    }),
    '关闭自动启用配置失败',
  )

  const intent = requireSuccess(
    await request({
      method: 'POST',
      url: '/config/session/intent',
      data: { desiredState: 'STOP', allOwned: false, userIds: [userId] },
    }),
    '停止账号失败',
  )
  const accountResult = intent?.accounts?.find((item) => String(item.userId) === String(userId))
  if (!accountResult?.success) {
    throw new Error(accountResult?.message || '停止账号失败，已取消解绑')
  }

  return requireSuccess(
    await request({ method: 'GET', url: `/user/unbind?${query}` }),
    '解绑失败',
  )
}

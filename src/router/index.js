import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import ManageView from '@/views/ManageView.vue'
import LoginView from '@/views/LoginView.vue'
import LogView from '@/views/LogView.vue'
import { entryProfile } from '@/config/entryContext'

const routes = [
  {
    path: '/',
    name: 'home',
    meta: { requiresAuth: true },
    component: HomeView,
  },
  {
    path: '/log',
    name: 'log',
    meta: { requiresAuth: true },
    component: LogView,
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
  },
  {
    path: '/manage',
    name: 'manage',
    meta: { requiresAuth: true },
    component: ManageView,
  },
  {
    path: '/manage/inspect',
    name: 'manageInspect',
    meta: { requiresAuth: true, manageAccess: true },
    component: HomeView,
  },
  {
    path: '/manage/feedback',
    name: 'manageFeedback',
    meta: { requiresAuth: true },
    component: () => import('@/views/ManageFeedbackView.vue'),
  },
  {
    path: '/feedback',
    name: 'feedback',
    meta: { requiresAuth: true },
    component: () => import('@/views/FeedbackView.vue'),
  },
  {
    path: '/trade/authorize',
    name: 'tradeAuthorize',
    component: () => import('@/views/TradeAuthorizeView.vue'),
  },
  {
    path: '/profile',
    name: 'profile',
    meta: { requiresAuth: true },
    component: () => import('@/views/ProfileView.vue'),
  },
  {
    path: '/test-node-config',
    name: 'testNodeConfig',
    meta: { requiresAuth: true },
    component: () => import('@/components/TestNodeConfig.vue'),
  },
  {
    path: '/prototypes/allocation',
    name: 'allocationPrototype',
    component: () => import('@/views/AllocationPrototypeView.vue'),
  },
]

const router = createRouter({
  history: createWebHistory('/'), // 确保 base 为 '/'
  routes,
})

const entryPagePaths = new Map([
  ['home', '/'],
  ['login', '/login'],
  ['log', '/log'],
  ['feedback', '/feedback'],
  ['profile', '/profile'],
])

export const configureEntryRoutes = (profile) => {
  const entryPath = profile.path
  if (!entryPath || entryPath === '/') return

  for (const route of routes) {
    if (!entryPagePaths.has(route.name)) continue
    router.removeRoute(route.name)
    const pagePath = entryPagePaths.get(route.name)
    const entryRoutePath = entryPath + (pagePath === '/' ? '' : pagePath)
    const alias = pagePath === '/'
      ? [entryRoutePath, entryRoutePath + '/']
      : entryRoutePath
    router.addRoute({ ...route, alias })
  }
}

const readStoredToken = () => {
  try {
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || 'null')
    return userInfo?.token || ''
  } catch {
    return ''
  }
}

router.beforeEach((to) => {
  const entryPath = entryProfile.value.path
  const canonicalPagePath = entryPagePaths.get(to.name)
  if (entryPath !== '/' && canonicalPagePath && to.path === canonicalPagePath) {
    return {
      path: entryPath + (canonicalPagePath === '/' ? '' : canonicalPagePath),
      query: to.query,
      hash: to.hash,
      replace: true,
    }
  }

  if (!to.meta.requiresAuth || readStoredToken()) return true
  return {
    name: 'login',
    query: { redirect: to.fullPath },
  }
})

router.afterEach(() => {
  const isEntryPage = entryPagePaths.has(router.currentRoute.value.name)
  document.documentElement.dataset.theme = isEntryPage ? entryProfile.value.themeId : 'garden'
})

export default router

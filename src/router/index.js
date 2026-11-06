import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import ManageView from '@/views/ManageView.vue'
import LoginView from '@/views/LoginView.vue'
import LogView from '@/views/LogView.vue'

const router = createRouter({
  history: createWebHistory('/'), // 确保 base 为 '/'
  routes: [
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
  ],
})

const readStoredToken = () => {
  try {
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || 'null')
    return userInfo?.token || ''
  } catch {
    return ''
  }
}

router.beforeEach((to) => {
  if (!to.meta.requiresAuth || readStoredToken()) return true
  return {
    name: 'login',
    query: { redirect: to.fullPath },
  }
})

export default router

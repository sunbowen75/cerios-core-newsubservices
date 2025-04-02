import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { useUserStore, useDrawerStore,useNavigationStore,useRouteStore } from '../store/index'
import { reactive } from 'vue'
import { getGlobalState } from '../shared/globalStateManager'
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper'
const routes = [
  // {
  //   path: '/',
  //   name: 'Home',
  //   component: () => import('../views/Home.vue')
  // },
  {
    name: '登录',
    path: '/Login',
    icon: () => h(AppleFilled),
    component: () => import('../views/Login.vue')
  },
  {
    path: '/:catchAll(.*)',
    name: 'not-found',
    component: () => import('../views/NotFond.vue')
  }
]

function findRootPath(routes, targetPath) {
  function recursiveSearch(routeList, currentRootPath) {
    for (const route of routeList) {
      if (route.path === targetPath) {
        return currentRootPath || route.path // 找到目标路径，返回当前根节点路径
      }
      if (route.children && route.children.length > 0) {
        // 继续在子节点中搜索
        const result = recursiveSearch(route.children, currentRootPath || route.path)
        if (result) {
          return result // 如果在子节点中找到了，返回结果
        }
      }
    }
    return null // 未找到目标路径
  }

  // 从根节点开始搜索
  return recursiveSearch(routes, '') || '/'
}

// const router = createRouter({
//   history: createWebHistory(process.env.BASE_URL),
//   routes
// })
const router = createRouter({
  history: createWebHistory(qiankunWindow.__POWERED_BY_QIANKUN__ ? `/${import.meta.env.VITE_APP_APPNAME}` : '/'),
  routes
})
router.beforeEach(async (to, from, next) => {
  var userStore = reactive({})
  var drawerStore = reactive({})
  var navigationStore = reactive({})
  const routeStore = useRouteStore()
  if (!qiankunWindow.__POWERED_BY_QIANKUN__) {
    userStore = useUserStore()
    drawerStore = useDrawerStore()
    navigationStore = useNavigationStore()
  } else {
    // 获取全局状态
    const globalState = getGlobalState()
    if (globalState) {
      userStore = globalState.userStore
      drawerStore = globalState.drawerStore
      navigationStore = globalState.navigationStore
    }
  }
  await routeStore.loadRoutes(userStore.userRoles)
  const currentTimeMillis = new Date().getTime()
  const current = Math.floor(currentTimeMillis / 1000)
  const expiration = userStore.expiration_timestamp === undefined ? 0 : userStore.expiration_timestamp
  if (to.path != '/Login') {
    if (current >= expiration || userStore.access_token == '') {
      userStore.removeUserMessage()
      next({ path: '/Login' })
    } else {
      if (to.path == '/') {
        if (from.fullPath == '/') {
          next(`${import.meta.env.VITE_HOMEPAGEPATH}`)
          drawerStore.setFoldmenu([`${import.meta.env.VITE_HOMEPAGEPATHFOLDMENU}`, `${import.meta.env.VITE_HOMEPAGEPATH}`])
          drawerStore.changeSelected([`${import.meta.env.VITE_HOMEPAGEPATH}`])
          if (
            !navigationStore.tabs.some((element) => {
              return element.key === `${import.meta.env.VITE_HOMEPAGEPATH}`
            })
          ) {
            navigationStore.addTabs({
              key: `${import.meta.env.VITE_HOMEPAGEPATH}`,
              title: `${import.meta.env.VITE_HOMEPAGETABS_title}`,
              path: `${import.meta.env.VITE_HOMEPAGEPATH}`,
              i18nKey: `${import.meta.env.VITE_HOMEPAGETABS_i18nKey}`
            })
          }
          return
        } else {
          //跳回主应用（点击综合首页tab）
          window.location.href = '/'
        }
      }
      drawerStore.AddSelectFirstMenuPath([findRootPath(routeStore.routes, to.path)])
      drawerStore.changeSelected([to.path])

      //判断展开节点
      if (to.matched.length > 1) {
        var foldmenuStr = []
        for (let index = 1; index < to.matched.length; index++) {
          const element = to.matched[index];
          foldmenuStr.push(element.path)
        }
        drawerStore.setFoldmenu(foldmenuStr)
      }
      next()
    }
  } else {
    next()
  }
})
export default router

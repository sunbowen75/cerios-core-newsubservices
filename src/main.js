import { createApp, ref } from 'vue'
/* 引入全局css配置文件 */
import '@/assets/css/common.css'
import App from './App.vue'
import 'ant-design-vue/dist/reset.css'
import router from './router'
import pinia from './store/index'
import { setupI18n } from './lang/i18n.js'
import { initAxiosInstances } from './utils/request.js'
import actions from './shared/actions'
import { renderWithQiankun, qiankunWindow } from 'vite-plugin-qiankun/dist/helper'
import { useUserStore, useDrawerStore, useRouteStore, useNavigationStore } from './store/index'
import { initGlobalStateListener, clearGlobalStateListener, addGlobalStateListener } from './shared/globalStateManager'

// 引入SurelyVue
import '@surely-vue/table/dist/index.less'
import STable from '@surely-vue/table'
import { setLicenseKey } from '@surely-vue/table'
setLicenseKey(import.meta.env.VITE_STABLESECRIT)

let instance = null
var userStore = ref({})
var navigationStore = ref({})
var drawerStore = ref({})

async function render(props = {}) {
  const { container } = props
  instance = createApp(App)
  instance.use(STable)
  instance.use(pinia)
  const routeStore = useRouteStore()

  if (qiankunWindow.__POWERED_BY_QIANKUN__) {
    actions.setActions(props)
    console.log('获取全局Store')
    //获取全局状态
    await addGlobalStateListener((state, prev) => {
      userStore = state.userStore
      drawerStore = state.useDrawerStore
      navigationStore = state.navigationStore
    })
  } else {
    userStore = useUserStore()
    navigationStore = useNavigationStore()
    drawerStore = useDrawerStore()
  }

  initAxiosInstances(userStore)

  const i18n = await setupI18n(navigationStore.language)

  function addRoutesRecursively(route) {
    // 直接添加当前路由到 Vue Router
    router.addRoute(route)
    // 如果存在子路由，递归添加每个子路由
    if (route.children && route.children.length > 0) {
      route.children.forEach((childRoute) => {
        // 递归调用，继续处理子路由
        addRoutesRecursively({
          ...childRoute,
          path: childRoute.path
        })
      })
    }
  }
  if (userStore.access_token != '') {
    //获取动态路由
    await routeStore.loadRoutes(userStore.userRoles)
    routeStore.routes.forEach((route) => {
      addRoutesRecursively(route)
    })
  }

  instance.use(router)
  instance.use(i18n)
  instance.mount(container ? container.querySelector(`#${import.meta.env.VITE_APP_APPNAME}-subApp`) : `#${import.meta.env.VITE_APP_APPNAME}-subApp`)
}

// 如何独立运行微应用？
if (!qiankunWindow.__POWERED_BY_QIANKUN__) {
  console.log('并不是qiankun渲染')
  render()
}

const handleMainAppEvent = (event) => {
  const { menu, path } = event.detail
  if (menu == `/${import.meta.env.VITE_APP_APPNAME}`) {
    // 使用 Vue Router 跳转路由
    router.push(path)
  }
}

renderWithQiankun({
  mount(props) {
    render(props)
    if (qiankunWindow.__POWERED_BY_QIANKUN__) {
      initGlobalStateListener(props)
      window.addEventListener('main-app-trigger-route', handleMainAppEvent)
    }
  },
  bootstrap() {
    console.log('%c', 'color:green;', ' ChildOne bootstrap')
  },
  update() {
    console.log('%c', 'color:green;', ' ChildOne update')
  },
  unmount(props) {
    instance.unmount()
    instance = null
    if (qiankunWindow.__POWERED_BY_QIANKUN__) {
      clearGlobalStateListener()
      window.removeEventListener('main-app-trigger-route', handleMainAppEvent)
    }
  }
})

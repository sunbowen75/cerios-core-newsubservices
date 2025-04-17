<template>
  <div class="SubVue3Demo">
    <layout v-if="!isQiankun && userStore.access_token" style="height: 96px; width: 100vw">
      <a-layout-header class="DemoAppHeader" :class="drawerStore.theme == 'light' ? 'lightColor' : 'darkColor'">
        <div class="HeaderContent">
          <div style="width: 220px; margin-left: 10px">
            <a-image :src="avatarImageURL" :preview="false" />
          </div>

          <div class="IconF">
            <div class="IconS" @click="showDrawer">
              <div><SettingOutlined :class="drawerStore.theme == 'dark' ? 'darkColorFont' : ''" style="font-size: 16px" /></div>
            </div>
            <div class="IconS" @click="logoff">
              <div><PoweroffOutlined :class="drawerStore.theme == 'dark' ? 'darkColorFont' : ''" style="font-size: 16px" /></div>
            </div>
            <div class="loginname">{{ userStore.loginname }}</div>
          </div>
        </div>
      </a-layout-header>
    </layout>
    <a-layout style="height: calc(100vh - 96px)" v-if="userStore.access_token">
      <a-layout-sider class="SubSider" :class="drawerStore.theme == 'light' ? 'lightColor' : 'darkColor'" :width="drawerStore.menuwidth">
        <a-menu
          class="SubMenuStyle"
          v-model:openKeys="drawerStore.foldmenu"
          v-model:selectedKeys="drawerStore.selected"
          :style="{ width: drawerStore.menuwidth }"
          mode="inline"
          :theme="drawerStore.theme"
          :items="items"
          @click="menuClick"
          @select="menuSelect"
        ></a-menu>
      </a-layout-sider>
      <div class="menuBGWaterLogo"></div>
      <a-layout>
        <a-layout-content>
          <a-config-provider :locale="navigationStore.language == 'zh' ? zhCN : enUS">
            <div style="height: calc(100vh - 96px - 35px)">
              <router-view v-slot="{ Component }">
                <keep-alive :include="includedComponents">
                  <component :is="Component" :key="route.path"></component>
                </keep-alive>
              </router-view>
            </div>
          </a-config-provider>
        </a-layout-content>
        <a-layout-footer class="SubFooterCss"> <span style="margin-right: 20px">Copyright © 2024 中冶京诚数字科技（北京）有限公司</span></a-layout-footer>
      </a-layout>
    </a-layout>
    <a-layout v-else>
      <router-view></router-view>
    </a-layout>
  </div>
  <!-- 退出弹窗 -->
  <div>
    <a-modal style="height: 500px" v-model:open="exitModal" title="提示" @ok="handleOk">
      <p>确认退出吗？</p>
    </a-modal>
  </div>
  <div>
    <PublicDrawers></PublicDrawers>
  </div>
</template>

<script setup>
import { ref, watch, watchEffect, h, computed } from 'vue'
import * as Icons from '@ant-design/icons-vue'
import { useDrawerStore, useUserStore, useRouteStore, useNavigationStore } from './store/index.js'
import { useGlobalState } from './shared/useGlobalState'
import { useI18n } from 'vue-i18n'
import { useRouter, useRoute } from 'vue-router'
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper.js'

/* 获取Logo图片 */
import { createFromIconfontCN, SettingOutlined, PoweroffOutlined } from '@ant-design/icons-vue'
import PublicDrawers from '@/components/PublicDrawers.vue'
import avatarImageW from '@/assets/images/NewLogo.png'
import avatarImageB from '@/assets/images/NewLogoW.png'
import { Layout } from 'ant-design-vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import 'dayjs/locale/zh-cn'
import { message } from 'ant-design-vue'

const i18n = useI18n()
var isQiankun = qiankunWindow.__POWERED_BY_QIANKUN__
const router = useRouter()
const route = useRoute()
const { globalStore } = useGlobalState()

var userStore = ref({})
var drawerStore = ref({})
var navigationStore = ref({})
var avatarImageURL = ref('')
const MyIcon = ref({})
const routeStore = useRouteStore()
if (!isQiankun) {
  userStore = useUserStore()
  drawerStore = useDrawerStore()
  navigationStore = useNavigationStore()
  avatarImageURL.value = drawerStore.theme == 'light' ? avatarImageW : avatarImageB
  /* 自定义Icon图标 */
  MyIcon.value = createFromIconfontCN({
    scriptUrl: '//at.alicdn.com/t/c/font_4403016_8cg3gq786vb.js' // 在 iconfont.cn 上生成
  })
} else {
  watchEffect(() => {
    if (globalStore.value) {
      userStore.value = globalStore.value.userStore
      drawerStore.value = globalStore.value.drawerStore
      navigationStore.value = globalStore.value.navigationStore
    }
  })
}

const keepAliveComponents = ref([])
// 计算属性：根据路由元信息动态决定缓存的组件
const includedComponents = computed(() => {
  // 可以根据路由的 meta 信息或其他业务逻辑来控制缓存
  // 假设路由有 meta 信息控制是否缓存
  if (route.meta.IsKeepAlive) {
    keepAliveComponents.value.push(route.meta.KeepAliveName) // 路由名称作为缓存组件
  } else {
    //判断是不是存在缓存
    var index = keepAliveComponents.value.indexOf(route.meta.KeepAliveName)
    if (index !== -1) {
      keepAliveComponents.value.splice(index, 1)
    }
  }
  // 也可以在此根据其他条件进行动态添加/删除组件
  return keepAliveComponents.value
})

const menuClick = (val) => {
  if (isQiankun) {
    if (
      navigationStore.value.tabs.length < 9 ||
      navigationStore.value.tabs.some((element) => {
        return element.key === val.key
      })
    ) {
      router.push({ path: val.item.path })
    }
  }else{
    router.push({ path: val.item.path })
  }
}

const menuSelect = (val) => {
  if (isQiankun) {
    if (
      !navigationStore.value.tabs.some((element) => {
        return element.key === val.key
      })
    ) {
      if (navigationStore.value.tabs.length >= 9) {
        message.warn('最多打开10个选项卡，请关闭一些后重试')
        return
      }
      navigationStore.value.addTabs({
        key: val.key,
        title: val.item.title,
        path: val.item.path,
        i18nKey: val.item.i18nKey
      })
    }
    drawerStore.value.changeSelected(val.selectedKeys)
    drawerStore.value.setFoldmenu(val.keyPath)
  } else {
    if (
      !navigationStore.tabs.some((element) => {
        return element.key === val.key
      })
    ) {
      navigationStore.addTabs({
        key: val.key,
        title: val.item.title,
        path: val.item.path,
        i18nKey: val.item.i18nKey
      })
    }
    drawerStore.changeSelected(val.selectedKeys)
    drawerStore.setFoldmenu(val.keyPath)
  }
}

// 动态映射图标
const getIconComponent = (iconName) => {
  return Icons[iconName] ? Icons[iconName] : Icons['QuestionCircleOutlined'] // 提供一个默认图标
}

//构造菜单Item数据
const generateMenuData = (routes) => {
  return routes.map((route) => {
    const menuItem = {
      key: route.path || route.name,
      label: route.i18nKey == '' ? route.name : i18n.t(route.i18nKey),
      title: route.i18nKey == '' ? route.name : i18n.t(route.i18nKey), //route.name
      path: route.path,
      i18nKey: route.i18nKey
    }
    if (route.icon) {
      // 在你的动态菜单项配置中使用
      menuItem.icon = () => {
        const IconComponent = getIconComponent(route.icon) // 获取对应的图标组件
        return h(IconComponent)
      }
    }
    if (route.children && route.children.length > 0) {
      menuItem.children = generateMenuData(route.children)
    }
    return menuItem
  })
}

var items = ref([])
async function loadMenuItems() {
  if (!isQiankun) {
    if (userStore.access_token == '') {
      return
    }
    await routeStore.loadRoutes(userStore.userRoles)
  } else {
    if (userStore.value.access_token == '') {
      return
    }
    await routeStore.loadRoutes(userStore.value.userRoles)
  }
  const buildRouteSource = routeStore.routes.filter((item) => item.path == `/${import.meta.env.VITE_APP_APPNAME}`)
  const matchedItem = buildRouteSource.length > 0 ? buildRouteSource[0].children : []
  items.value = generateMenuData(matchedItem)
}
loadMenuItems()

/* 监听语言变化重新加载Menu菜单 */
if (!isQiankun) {
  watch(
    () => navigationStore.language,
    () => {
      i18n.locale.value = navigationStore.language
      loadMenuItems()
    }
  )

  watch(
    () => userStore.access_token,
    () => {
      loadMenuItems()
    }
  )

  /* 监听主题变化加载背景图片 */
  watch(
    () => drawerStore.theme,
    () => {
      avatarImageURL.value = drawerStore.theme == 'dark' ? avatarImageW : avatarImageB
    }
  )
} else {
  watch(
    () => navigationStore.value.language,
    () => {
      i18n.locale.value = navigationStore.value.language
      loadMenuItems()
    }
  )
}

/* 展示设置抽屉 */
const showDrawer = () => {
  drawerStore.setOpen(true)
}
/* 退出按钮相关 */
const exitModal = ref(false)
const logoff = () => {
  exitModal.value = true
}

const handleOk = () => {
  const mainRouter = useRouteStore()
  navigationStore.removeAllTab()
  exitModal.value = false
  userStore.removeUserMessage()
  mainRouter.clearnRoutes()
  router.push({ path: '/Login' })
  drawerStore.AddSelectFirstMenuPath(['/'])
}
</script>
<style lang="scss">
.SubVue3Demo {
  .SubSider {
    .SubMenuStyle {
      max-height: calc(100vh - 96px);
      overflow-y: auto;
      background-color: #043684;

      .ant-menu-sub {
        background-color: #051a5a;
      }
      .ant-menu-item-selected {
        background: linear-gradient(to right, #80c3f7, #2e72ba, #2a6cb3);
        border-radius: 5px;
      }
    }

    // 整个滚动条区域
    ::-webkit-scrollbar {
      width: 5px;
      background-color: rgb(161, 162, 162);
      border-radius: 5px;
    }

    // 滚动轴区域
    ::-webkit-scrollbar-thumb {
      background-color: rgb(202, 202, 202);
      border-radius: 5px;
    }
  }

  .menuBGWaterLogo {
    background-image: url('/src/assets/images/menuBG.png');
    background-size: contain;
    background-repeat: no-repeat;
    background-position: center;
    pointer-events: none;
    position: absolute;
    bottom: 0px;
    left: 0px;
    height: calc(100vh - 180px);
    width: 120px;
  }

  // .tabsClass {
  //   .ant-tabs-nav {
  //     margin: 0px !important;
  //   }
  // }

  .SubFooterCss {
    text-align: right;
    height: 35px;
    line-height: 35px;
    background-color: #e3e3e3 !important;
    bottom: 0px;
    right: 0px;
    padding: 0px !important;
  }

  .DemoAppHeader {
    padding-inline: 0px !important;
    height: 96px;
    line-height: 96px;

    .HeaderContent {
      width: 100vw;
      display: flex;
      justify-content: space-between;
      z-index: 99;
      background-image: url('/src/assets/images/HeaderBG.png');
    }

    .IconF {
      display: flex;
      margin-right: 20px;
      .IconS {
        text-align: center;
        width: 40px;
      }
      .IconS:hover {
        background-color: rgb(230, 229, 229);
        cursor: pointer;
      }

      .loginname {
        font-size: 18px;
        font-weight: 700;
        text-align: center;
        line-height: 96px;
        margin: 0 10px;
        cursor: pointer;
        color: #fff;
        width: 130px;
      }
    }
  }
}
</style>

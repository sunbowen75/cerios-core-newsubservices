import { defineStore } from 'pinia'
import { useGetPermissionAsync } from '../api/permission'
import { h } from 'vue'

const buildChildren = (item) => {
  return item.map((subItem) => {
    if (subItem.menuDtos && subItem.menuDtos.length > 0) {
      return {
        name: subItem.functionName,
        icon: subItem.icon,
        path: subItem.route,
        i18nKey: `message.route.XT${subItem.functionCode}`,
        children: buildChildren(subItem.menuDtos)
      }
    } else {
      // return {
      //   name: subItem.functionName,
      //   icon: () => h(subItem.icon),
      //   path: subItem.route,
      //   i18nKey: `message.route.XT${subItem.id}`,
      //   component: () => import(/* @vite-ignore */ `${subItem.routeFile}`),
      // }

      const modules = import.meta.glob('/src/views/**/**.vue')
      return {
        name: subItem.functionName,
        icon: subItem.icon,
        path: subItem.route,
        i18nKey: `message.route.XT${subItem.functionCode}`,
        // component: modules[`/src/views${subItem.route}.vue`]
        component: modules[`${subItem.routeFile}`]
      }
    }
  })
}

export const useRouteStore = defineStore({
  id: 'mainRouter',
  state: () => ({
    routes: [] // 存储路由配置的状态
  }),
  actions: {
    async loadRoutes(userRoles) {
      var dynamicRoutes = []
      const obj = {
        accurate: 1,
        roleids: userRoles
      }
      var routeData = await useGetPermissionAsync(obj)
      var routeMap = routeData.data.map((item) => {
        return {
          name: item.subSysName,
          path: `/${item.sysCode}`,
          i18nKey: `message.route.XT${item.sysCode}`,
          icon: item.SubSysIcon,
          children: buildChildren(item.menuDtos)
        }
      })
      routeMap.forEach((element) => {
        dynamicRoutes.push(element)
      })
      this.routes = dynamicRoutes
    },
    clearnRoutes() {
      this.routes = []
    }
  }
})

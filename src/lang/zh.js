import { useGetPermissionAsync } from '../api/permission'


const zh = {
  message: {
    /* 路由相关 */
    route: {
      homePage: '首页',
      ComprehensiveHomePage: '综合首页',
      RecentlyUsed: '最近使用',
      MyCollection: '我的收藏',
      MenuList: '菜单列表',
      Guidebook: '指导手册'
    },
    /* 各个弹窗标题相关 */
    modelTitle: {
      statusSettings: '状态设置'
    },
    /* 设置弹出抽屉相关 */
    setting: {
      language: '语言',
      theme: '主题',
      breadcrumbs: '面包屑',
      menuStyle: '菜单样式',
      off: '隐藏',
      on: '显示',
      menuWidth: '菜单栏宽度（样式非horizontal生效）'
    },
    drawer: {
      SaveAndClose: '保存并关闭',
      Save: '保存',
      Cancel: '取消',
      ChangePassword: '修改密码',
      TotalOf: '共',
      Items: '条'
    }
  }
}

function extractData(item, result = {}) {
  // 存储当前层的sysInfoId和subSysName
  result[`XT${item.sysCode}`] = item.subSysName

  // 检查是否存在menuDtos
  if (item.menuDtos && item.menuDtos.length > 0) {
    item.menuDtos.forEach((menu) => {
      // 存储当前menu的id和functionName
      result[`XT${menu.functionCode}`] = menu.functionName

      // 如果存在嵌套的menuDtos，递归调用此函数
      if (menu.menuDtos && menu.menuDtos.length > 0) {
        menu.menuDtos.forEach((subMenu) => {
          extractData({ sysCode: subMenu.functionCode, subSysName: subMenu.functionName, menuDtos: subMenu.menuDtos }, result)
        })
      }
    })
  }

  return result
}
getData()
async function getData() {
  const obj = {
    accurate: 1,
    roleids: [import.meta.env.VITE_SPECIALSIGN]
  }
  const infoList = await useGetPermissionAsync(obj)
  const zhMesObj = infoList.data.reduce((acc, item) => {
    return extractData(item, acc)
  }, {})

  //合并
  mergeRoutes(zh, zhMesObj)
}

//合并message.route
function mergeRoutes(zh, result) {
  Object.keys(result).forEach((key) => {
    // 如果key在zh.message.route中不存在，或者你需要更新它的值
    zh.message.route[key] = result[key]
  })
}

export default zh

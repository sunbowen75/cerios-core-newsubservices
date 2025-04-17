import { useGetPermissionAsync } from '../api/permission'

const en = {
  message: {
    route: {
      homePage: 'Home Page',
      ComprehensiveHomePage: 'Comprehensive HomePage',
      RecentlyUsed: 'Recently Used',
      MyCollection: 'My Collection',
      MenuList: 'Menu List',
      Guidebook: 'Guidebook'
    },
    /* 各个弹窗标题相关 */
    modelTitle: {
      statusSettings: 'Status Settings'
    },
    setting: {
      language: 'language',
      theme: 'theme',
      breadcrumbs: 'breadcrumbs',
      menuStyle: 'menu Style',
      off: 'OFF',
      on: 'ON',
      menuWidth: 'Menu Width'
    },
    drawer: {
      SaveAndClose: 'Save And Close', //保存并关闭
      Save: 'Save', //保存
      Cancel: 'Cancel', //取消
      ChangePassword: 'Change Password',
      TotalOf: 'total of',
      Items: 'items'
    }
  }
}

function extractData(item, result = {}) {
  // 存储当前层的sysInfoId和subSysName
  result[`XT${item.sysCode}`] = item.subSysEnglishName

  // 检查是否存在menuDtos
  if (item.menuDtos && item.menuDtos.length > 0) {
    item.menuDtos.forEach((menu) => {
      // 存储当前menu的id和functionName
      result[`XT${menu.functionCode}`] = menu.englishName

      // 如果存在嵌套的menuDtos，递归调用此函数
      if (menu.menuDtos && menu.menuDtos.length > 0) {
        menu.menuDtos.forEach((subMenu) => {
          extractData({ sysCode: subMenu.functionCode, subSysEnglishName: subMenu.englishName, menuDtos: subMenu.menuDtos }, result)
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
  const enMesObj = infoList.data.reduce((acc, item) => {
    return extractData(item, acc)
  }, {})

  //合并
  mergeRoutes(en, enMesObj)
}

//合并message.route
function mergeRoutes(en, result) {
  Object.keys(result).forEach((key) => {
    // 如果key在en.message.route中不存在，或者你需要更新它的值
    en.message.route[key] = result[key]
  })
}

export default en

// export async function initEn() {
//   await processDataAndUpdateEnAsync();
//   return en;
// }

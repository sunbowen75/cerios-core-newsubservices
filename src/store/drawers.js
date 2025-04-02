import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useDrawerStore = defineStore(
  'drawersSub',
  () => {
    //抽屉是否开启
    const open = ref(false)
    const setOpen = (newOpen) => {
      open.value = newOpen
    }
    //皮肤颜色
    const theme = ref('dark')
    const setTheme = (newTheme) => {
      theme.value = newTheme
    }
    //菜单样式
    const menumode = ref('inline')
    const chengeMode = (newMode) => {
      menumode.value = newMode
    }
    //基于menumode派生的计算属性
    var menuwidth = ref(200)
    const setMenuWidth = (newVal) => {
      menuwidth.value = newVal
    }
    //当前菜单选中
    const selected = ref(['/'])
    const changeSelected = (newSelected) => {
      selected.value = newSelected
    }
    //当前菜单展开
    const foldmenu = ref([])
    const setFoldmenu = (newFoldmenu) => {
      foldmenu.value = newFoldmenu
    }
    //面包屑的显示与隐藏
    const displaybread = ref(false)
    const setBread = (newbread) => {
      displaybread.value = newbread
    }
    //存储选中一级菜单
    var selectFirstMenuPath = ref(['/'])
    const AddSelectFirstMenuPath = (pathName) => {
      selectFirstMenuPath.value = pathName
    }

    return {
      open,
      setOpen,
      theme,
      setTheme,
      menumode,
      chengeMode,
      menuwidth,
      setMenuWidth,
       selected,
      changeSelected,
      foldmenu,
      setFoldmenu,
      displaybread,
      setBread,
      selectFirstMenuPath,
      AddSelectFirstMenuPath,
    }
  },
  {
    persist: true,
  }
)
